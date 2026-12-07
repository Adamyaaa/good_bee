import { Router } from 'express';
import {
  listProducts,
  findUserById,
  updateUserById,
  getPlatformConfig,
  listDealerOrders,
  createDealerOrder,
  deductProductStock
} from '../db/repo.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES, PRODUCT_STATUS } from '../config/constants.js';

const router = Router();

// Gated to DEALER and ADMIN
router.use(requireAuth, requireRole([ROLES.DEALER, ROLES.ADMIN]));

function computeDealerTierPricing(baseMarginPct, product, qty) {
  const baseMrp = Number(product.mrp || Math.round(Number(product.price || 0) * 1.25));
  const cleanQty = Math.max(5, Number(qty) || 5);
  const tierBoost = cleanQty >= 50 ? 5 : cleanQty >= 25 ? 3 : 0;
  const effectivePct = Math.min(45, Math.max(5, Number(baseMarginPct || 18) + tierBoost));
  const unitPrice = Math.round(baseMrp * (1 - effectivePct / 100));
  return {
    baseMrp,
    discountPct: Number(effectivePct.toFixed(1)),
    unitPrice
  };
}

function calculateCreditUsage(orders = [], creditLimit = 250000) {
  const usedCredit = orders
    .filter((o) => {
      const st = String(o.status || '').toUpperCase();
      const terms = String(o.paymentTerms || '').toLowerCase();
      return st !== 'CANCELLED' && st !== 'DELIVERED' && st !== 'SETTLED' && !terms.includes('settled');
    })
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const limit = Number(creditLimit || 250000);
  return {
    creditLimit: limit,
    usedCredit,
    availableCredit: Math.max(0, limit - usedCredit)
  };
}

// GET /api/v1/dealer/catalog
router.get('/catalog', async (req, res, next) => {
  try {
    const [matchedUser, products, config] = await Promise.all([
      findUserById(req.user.id),
      listProducts({ status: PRODUCT_STATUS.PUBLISHED }),
      getPlatformConfig()
    ]);

    const dealerCode = matchedUser?.dealerCode || req.user.dealerCode || 'DLR-MUM-01';
    const existingOrders = await listDealerOrders(dealerCode);

    const effectiveMargin =
      matchedUser && matchedUser.commissionMarginPct !== undefined && matchedUser.commissionMarginPct !== null
        ? Number(matchedUser.commissionMarginPct)
        : req.user.commissionMarginPct !== undefined && req.user.commissionMarginPct !== null
        ? Number(req.user.commissionMarginPct)
        : Number(config.rules?.dealerCommissionPct || 18);

    const creditSummary = calculateCreditUsage(existingOrders, matchedUser?.creditLimit ?? req.user.creditLimit ?? 250000);

    const catalog = products.map((p) => {
      const baseRate = computeDealerTierPricing(effectiveMargin, p, 10);
      return {
        ...p,
        retailPrice: p.price,
        baseMrp: baseRate.baseMrp,
        wholesalePrice: baseRate.unitPrice,
        dealerMarginPct: effectiveMargin,
        minOrderQuantity: 5
      };
    });

    res.json({
      dealerName: matchedUser?.name || req.user.name,
      dealerCompany: matchedUser?.companyName || req.user.companyName,
      dealerCode,
      gstNumber: matchedUser?.gstNumber || req.user.gstNumber || '',
      phone: matchedUser?.phone || req.user.phone || '',
      city: matchedUser?.city || req.user.city || '',
      state: matchedUser?.state || req.user.state || '',
      dealerTier: matchedUser?.tier || req.user.tier || 'Standard Wholesale Partner',
      discountPct: effectiveMargin,
      tierRates: {
        tier1Pct: Number(Math.min(45, effectiveMargin).toFixed(1)),
        tier2Pct: Number(Math.min(45, effectiveMargin + 3).toFixed(1)),
        tier3Pct: Number(Math.min(45, effectiveMargin + 5).toFixed(1))
      },
      creditSummary,
      catalog
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/dealer/orders
router.get('/orders', async (req, res, next) => {
  try {
    const dealerCode =
      req.user.role === ROLES.ADMIN && req.query.dealerCode
        ? req.query.dealerCode
        : req.user.dealerCode || req.query.dealerCode || 'DLR-MUM-01';
    const [orders, matchedUser] = await Promise.all([
      listDealerOrders(dealerCode),
      findUserById(req.user.id)
    ]);
    const creditSummary = calculateCreditUsage(orders, matchedUser?.creditLimit ?? 250000);
    res.json({ count: orders.length, orders, creditSummary });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/dealer/orders
router.post('/orders', async (req, res, next) => {
  try {
    const body = req.body || {};
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      return res.status(400).json({ error: 'Purchase order must include at least one SKU.' });
    }

    const [matchedUser, products, config] = await Promise.all([
      findUserById(req.user.id),
      listProducts({ status: PRODUCT_STATUS.PUBLISHED }),
      getPlatformConfig()
    ]);

    const dealerCode = matchedUser?.dealerCode || req.user.dealerCode || body.dealerCode || 'DLR-MUM-01';
    const existingOrders = await listDealerOrders(dealerCode);
    const creditSummary = calculateCreditUsage(existingOrders, matchedUser?.creditLimit ?? 250000);

    const effectiveMargin =
      matchedUser && matchedUser.commissionMarginPct !== undefined && matchedUser.commissionMarginPct !== null
        ? Number(matchedUser.commissionMarginPct)
        : Number(config.rules?.dealerCommissionPct || 18);

    let subtotal = 0;
    let totalUnits = 0;
    const verifiedItems = [];

    for (const item of rawItems) {
      const targetId = item.productId || item.id || item.product?.id;
      const qty = Math.floor(Number(item.qty ?? item.quantity ?? 0));
      if (!qty || qty < 5) {
        return res.status(400).json({
          error: `Minimum Order Quantity (MOQ) is 5 units per SKU (${item.title || targetId}).`
        });
      }

      const product = products.find((p) => p.id === targetId || p.title === item.title);
      if (!product) {
        return res.status(404).json({ error: `Product not found in active catalog: ${item.title || targetId}` });
      }
      if (typeof product.stock === 'number' && product.stock < qty) {
        return res.status(400).json({
          error: `Insufficient batch stock for "${product.title}". Available: ${product.stock} units, Requested: ${qty} units.`
        });
      }

      const pricing = computeDealerTierPricing(effectiveMargin, product, qty);
      subtotal += pricing.unitPrice * qty;
      totalUnits += qty;
      verifiedItems.push({
        productId: product.id,
        sku: product.sku,
        title: product.title,
        qty,
        baseMrp: pricing.baseMrp,
        discountPct: pricing.discountPct,
        wholesalePrice: pricing.unitPrice
      });
    }

    const gst = Math.round(subtotal * 0.18);
    const totalAmount = subtotal + gst;

    if (totalAmount > creditSummary.availableCredit) {
      return res.status(400).json({
        error: `PO total (₹${totalAmount.toLocaleString('en-IN')}) exceeds available Net-30 credit line (₹${creditSummary.availableCredit.toLocaleString('en-IN')}).`
      });
    }

    for (const vi of verifiedItems) {
      await deductProductStock(vi.productId, vi.qty);
    }

    const newOrder = {
      id: body.id || `GB-PO-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      dealerId: req.user.id,
      dealerCode,
      dealerName: matchedUser?.companyName || matchedUser?.name || req.user.name,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      totalUnits,
      subtotal,
      gst,
      totalAmount,
      status: 'PROCESSING',
      courier: 'Pending Regional Dispatch',
      trackingNo: 'Pending Assignment',
      paymentTerms: 'Net-30 Invoice Dispatched',
      items: verifiedItems
    };

    const created = await createDealerOrder(newOrder);

    if (matchedUser) {
      await updateUserById(matchedUser.id, {
        totalOrders: Number(matchedUser.totalOrders || 0) + 1,
        totalSpend: Number(matchedUser.totalSpend || 0) + totalAmount
      });
    }

    res.status(201).json({
      message: 'Purchase order created successfully and inventory reserved.',
      order: created,
      creditSummary: {
        creditLimit: creditSummary.creditLimit,
        usedCredit: creditSummary.usedCredit + totalAmount,
        availableCredit: Math.max(0, creditSummary.availableCredit - totalAmount)
      }
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/dealer/profile - Editable wholesaler business details
router.put('/profile', async (req, res, next) => {
  try {
    const { name, companyName, phone, gstNumber, city, state } = req.body || {};
    const patch = {};
    if (name !== undefined && String(name).trim()) patch.name = String(name).trim();
    if (companyName !== undefined && String(companyName).trim()) patch.companyName = String(companyName).trim();
    if (phone !== undefined) patch.phone = String(phone).trim();
    if (gstNumber !== undefined) patch.gstNumber = String(gstNumber).trim().toUpperCase();
    if (city !== undefined) patch.city = String(city).trim();
    if (state !== undefined) patch.state = String(state).trim();

    const updated = await updateUserById(req.user.id, patch);
    if (!updated) {
      return res.status(404).json({ error: 'Wholesaler account not found.' });
    }
    res.json({
      message: 'Wholesaler business profile updated successfully.',
      profile: updated
    });
  } catch (err) {
    next(err);
  }
});

export default router;
