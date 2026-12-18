import { CATALOG_PRODUCTS } from '../db/catalogProducts.js';

const BUILTIN_STOREFRONT_COUPONS = [
  { code: 'BOTANICAL10', discountPct: 10, minOrder: 0, active: true },
  { code: 'BEE10', discountPct: 10, minOrder: 0, active: true },
  { code: 'ELENA10', discountPct: 10, minOrder: 0, active: true },
  { code: 'HONEY15', discountPct: 15, minOrder: 0, active: true },
  { code: 'PUREBEE15', discountPct: 15, minOrder: 1500, active: true }
];

export function normalizePaymentMethod(rawMethod) {
  const clean = String(rawMethod || 'DYNAMIC_UPI_QR').trim().toUpperCase();
  if (clean === 'RAZORPAY' || clean === 'ONLINE' || clean === 'CARD_UPI_NETBANKING') {
    return 'RAZORPAY';
  }
  if (clean === 'CASH_ON_DELIVERY' || clean === 'COD') {
    return 'COD';
  }
  return 'DYNAMIC_UPI_QR';
}

function findMatchedCoupon(promoterCode, siteCoupons = []) {
  const code = String(promoterCode || '').trim().toUpperCase();
  if (!code) return null;

  const merged = new Map();
  for (const c of BUILTIN_STOREFRONT_COUPONS) {
    merged.set(c.code.toUpperCase(), c);
  }
  if (Array.isArray(siteCoupons)) {
    for (const c of siteCoupons) {
      if (c?.code) {
        merged.set(String(c.code).trim().toUpperCase(), c);
      }
    }
  }

  const found = merged.get(code);
  if (!found || found.active === false) return null;
  return {
    code,
    discountPct: Number(found.discountPct || 0),
    minOrder: Number(found.minOrder ?? found.minSubtotal ?? 0)
  };
}

/**
 * Computes authoritative line items, subtotal, coupon discount, shipping, and payable total
 * strictly from server-side catalog prices and platform rules (never client-supplied totals).
 */
export function calculateTrustedOrderTotals({
  items = [],
  allProducts = [],
  siteContent = {},
  promoterCode = ''
}) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Order must contain at least one item.');
    err.statusCode = 400;
    throw err;
  }

  const catalog = Array.isArray(allProducts) && allProducts.length > 0 ? allProducts : CATALOG_PRODUCTS;
  const freeThreshold = Number(siteContent.freeDeliveryThreshold || 999);

  let subtotal = 0;
  const requestedQtyByProduct = new Map();
  const verifiedItems = items.map((item) => {
    const targetId = item?.productId || item?.id || item?.product?.id || item?.slug;
    const itemTitle = String(item?.title || item?.product?.title || '').trim().toLowerCase();

    const product =
      catalog.find((p) => p.id === targetId || p.slug === targetId) ||
      (itemTitle ? catalog.find((p) => String(p.title || '').trim().toLowerCase() === itemTitle) : null);

    if (!product) {
      const err = new Error(`Product not found in active catalog: ${targetId || itemTitle || 'unknown'}`);
      err.statusCode = 400;
      throw err;
    }

    if (product.status && product.status !== 'PUBLISHED') {
      const err = new Error(`Product "${product.title}" is not currently available for sale.`);
      err.statusCode = 400;
      err.code = 'PRODUCT_UNAVAILABLE';
      throw err;
    }

    const unitPrice = Number(product.price);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      const err = new Error(`Invalid catalog pricing for product: ${product.title}`);
      err.statusCode = 400;
      throw err;
    }

    const rawQty = parseInt(item?.quantity ?? 1, 10);
    const quantity = Math.min(99, Math.max(1, Number.isFinite(rawQty) ? rawQty : 1));
    const cumulativeQty = (requestedQtyByProduct.get(product.id) || 0) + quantity;
    requestedQtyByProduct.set(product.id, cumulativeQty);

    if (typeof product.stock === 'number' && product.stock < cumulativeQty) {
      const err = new Error(
        product.stock <= 0
          ? `"${product.title}" is currently out of stock.`
          : `Insufficient stock for "${product.title}". Available: ${product.stock}, Requested: ${cumulativeQty}.`
      );
      err.statusCode = 400;
      err.code = 'INSUFFICIENT_STOCK';
      throw err;
    }

    const lineTotal = Math.round(unitPrice * quantity);
    subtotal += lineTotal;

    return {
      productId: product.id,
      title: product.title,
      volume: product.volume || '',
      price: unitPrice,
      quantity,
      subtotal: lineTotal,
      image: product.image || ''
    };
  });

  let discount = 0;
  let appliedPromoterCode = null;
  if (promoterCode && String(promoterCode).trim()) {
    const coupon = findMatchedCoupon(promoterCode, siteContent.coupons);
    if (coupon && subtotal >= coupon.minOrder) {
      discount = Math.round(subtotal * (coupon.discountPct / 100));
      appliedPromoterCode = coupon.code;
    }
  }

  const shipping = subtotal >= freeThreshold ? 0 : 99;
  const total = Math.max(0, subtotal - discount + shipping);

  return {
    verifiedItems,
    subtotal,
    discount,
    shipping,
    total,
    currency: 'INR',
    appliedPromoterCode
  };
}
