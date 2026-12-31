import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import {
  listOrders,
  findOrder,
  updateOrder,
  markOrderPaidAtomically,
  deductProductStock,
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  listSubmissions,
  findSubmission,
  updateSubmission,
  listDealerOrders,
  findDealerOrder,
  updateDealerOrder,
  listRestockOrders,
  findRestockOrder,
  createRestockOrder,
  updateRestockOrder,
  restockProductStock,
  getPlatformConfig,
  savePlatformConfig,
  getSiteContent,
  saveSiteContent,
  listUsers,
  findUserByEmail,
  findUserById,
  createUser,
  updateUserById,
  listRoleApplications,
  findRoleApplication,
  updateRoleApplication,
  listVisitorLeads,
  updateVisitorLead,
  deleteVisitorLead
} from '../db/repo.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES, PRODUCT_STATUS, ORDER_STATUS } from '../config/constants.js';
import { ELEVATABLE_ROLES, PARTNER_APPLICATION_ROLES, buildRoleElevationPatch } from '../utils/roleElevation.js';
import { RazorpayService, isRazorpayConfigured, getRazorpayPublicStatus } from '../services/razorpayService.js';
import { ShippingService, isShippingConfigured, getShippingAdminStatus } from '../services/shippingService.js';

const router = Router();

// Gated strictly to ADMIN
router.use(requireAuth, requireRole([ROLES.ADMIN]));

// GET /api/v1/admin/analytics - High-level metrics
router.get('/analytics', async (req, res, next) => {
  try {
    const [orders, products, submissions, users, config, visitorLeads] = await Promise.all([
      listOrders(),
      listProducts(),
      listSubmissions(),
      listUsers(),
      getPlatformConfig(),
      listVisitorLeads()
    ]);

    const threshold = config.rules?.lowStockSafetyThreshold || 15;
    const totalRevenue = orders
      .filter((o) => o.paymentStatus === 'PAID' || o.paymentStatus === 'PAYMENT_VERIFIED')
      .reduce((sum, o) => sum + (o.total || 0), 0);
    const grossOrderValue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
    const pendingOrders = orders.filter((o) => (o.status || o.orderStatus) === 'PROCESSING').length;
    const pendingApprovalsCount = submissions.filter((s) => s.status === PRODUCT_STATUS.PENDING_REVIEW).length;
    const lowStockProducts = products.filter((p) => (p.stock ?? 0) <= (p.lowStockThreshold || threshold));

    res.json({
      revenue: totalRevenue,
      ordersCount: orders.length,
      customersCount: users.filter((u) => u.role === ROLES.CUSTOMER).length,
      producersCount: users.filter((u) => u.role === ROLES.PRODUCER).length,
      dealersCount: users.filter((u) => u.role === ROLES.DEALER).length,
      promotersCount: users.filter((u) => u.role === ROLES.PROMOTER).length,
      publishedProductsCount: products.filter((p) => p.status === PRODUCT_STATUS.PUBLISHED).length,
      pendingApprovalsCount,
      lowStockCount: lowStockProducts.length,
      visitorLeadsCount: visitorLeads.length,
      metrics: {
        totalRevenue: grossOrderValue || totalRevenue,
        totalOrders: orders.length,
        pendingOrders,
        activeProducts: products.length,
        lowStockAlerts: lowStockProducts.length,
        averageOrderValue: Math.round((grossOrderValue || totalRevenue) / Math.max(orders.length, 1))
      },
      recentOrders: orders.slice(0, 5),
      lowStockList: lowStockProducts,
      razorpayStatus: getRazorpayPublicStatus(),
      shippingStatus: getShippingAdminStatus()
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/orders
router.get('/orders', async (req, res, next) => {
  try {
    const orders = (await listOrders()).map(({ razorpaySignature, ...safe }) => safe);
    res.json({ count: orders.length, orders });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/orders/:id/reconcile-payment - Sync payment status from Razorpay gateway
router.post('/orders/:id/reconcile-payment', async (req, res, next) => {
  try {
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        error: 'Razorpay credentials are not configured yet.',
        code: 'RAZORPAY_NOT_CONFIGURED'
      });
    }
    const existing = await findOrder(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (!existing.razorpayOrderId) {
      return res.status(400).json({ error: 'Order does not have a Razorpay gateway order ID.' });
    }
    const gw = await RazorpayService.reconcileOrderWithGateway({
      razorpayOrderId: existing.razorpayOrderId,
      expectedAmountInr: existing.total,
      expectedCurrency: existing.currency || 'INR'
    });
    if (gw.captured && gw.payment) {
      const { order: updated, transitionedToPaid } = await markOrderPaidAtomically(existing.id, {
        gateway: 'RAZORPAY',
        razorpayOrderId: existing.razorpayOrderId,
        razorpayPaymentId: gw.payment.id,
        paymentGatewayStatus: 'captured',
        paidAt: new Date().toISOString()
      });
      if (transitionedToPaid && !updated.paymentMeta?.stockDeducted && Array.isArray(updated.items)) {
        for (const item of updated.items) {
          await deductProductStock(item.productId || item.id, item.quantity);
        }
        await updateOrder(updated.id, {
          paymentMeta: {
            ...(updated.paymentMeta || {}),
            stockDeducted: true,
            stockDeductedAt: new Date().toISOString()
          }
        });
      }
      const refreshed = (await findOrder(existing.id)) || updated;
      const { razorpaySignature, ...safeOrder } = refreshed;
      return res.json({ message: 'Order reconciled and marked PAID.', paid: true, order: safeOrder });
    }
    if (gw.authorized && gw.payment) {
      const updated = await updateOrder(existing.id, {
        paymentStatus: 'AUTHORIZED',
        paymentGatewayStatus: 'authorized',
        razorpayPaymentId: gw.payment.id
      });
      const { razorpaySignature, ...safeOrder } = updated;
      return res.json({ message: 'Payment is authorized, awaiting capture.', paid: false, order: safeOrder });
    }
    const { razorpaySignature, ...safeExisting } = existing;
    return res.json({
      message: `Gateway status is currently "${gw.status}".`,
      paid: false,
      order: safeExisting
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/orders/:id/confirm-qr - Admin verifies & marks Dynamic UPI QR payment PAID
router.post('/orders/:id/confirm-qr', async (req, res, next) => {
  try {
    const existing = await findOrder(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (existing.paymentMethod !== 'DYNAMIC_UPI_QR') {
      return res.status(400).json({ error: 'Only Dynamic UPI QR orders can be confirmed via this endpoint.' });
    }
    if (['PAID', 'PAYMENT_VERIFIED'].includes(existing.paymentStatus)) {
      const { razorpaySignature, ...safeExisting } = existing;
      return res.json({ message: 'UPI QR order is already marked PAID.', order: safeExisting });
    }

    const upiRef = String(req.body?.upiRef || existing.upiRef || '').trim();
    if (!upiRef) {
      return res.status(400).json({ error: 'A UPI transaction reference / UTR is required to confirm payment.' });
    }

    const { order: updated, transitionedToPaid } = await markOrderPaidAtomically(existing.id, {
      gateway: 'UPI_QR',
      upiRef,
      paymentGatewayStatus: 'verified_by_admin',
      paidAt: new Date().toISOString(),
      paymentMeta: {
        ...(existing.paymentMeta || {}),
        verificationState: 'ADMIN_VERIFIED',
        verifiedBy: req.user.email,
        verifiedAt: new Date().toISOString()
      }
    });

    if (transitionedToPaid && !updated.paymentMeta?.stockDeducted && Array.isArray(updated.items)) {
      for (const item of updated.items) {
        await deductProductStock(item.productId || item.id, item.quantity);
      }
      await updateOrder(updated.id, {
        paymentMeta: {
          ...(updated.paymentMeta || {}),
          stockDeducted: true,
          stockDeductedAt: new Date().toISOString()
        }
      });
    }

    const refreshed = (await findOrder(existing.id)) || updated;
    const { razorpaySignature, ...safeOrder } = refreshed;
    res.json({
      message: `UPI QR payment confirmed for Order #${existing.id} (UTR: ${upiRef}).`,
      order: safeOrder
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/orders/:id/reject-qr - Admin rejects unverified/invalid UPI UTR
router.post('/orders/:id/reject-qr', async (req, res, next) => {
  try {
    const existing = await findOrder(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (['PAID', 'PAYMENT_VERIFIED', 'REFUNDED'].includes(existing.paymentStatus)) {
      return res.status(400).json({ error: 'Cannot reject an order that is already paid or refunded.' });
    }
    const reason = String(req.body?.reason || 'UPI transaction reference could not be verified.').trim().slice(0, 300);
    const updated = await updateOrder(existing.id, {
      gateway: 'UPI_QR',
      paymentStatus: 'FAILED',
      paymentGatewayStatus: 'rejected_by_admin',
      paymentFailureReason: reason,
      orderStatus: ORDER_STATUS.PENDING_PAYMENT,
      paymentMeta: {
        ...(existing.paymentMeta || {}),
        verificationState: 'ADMIN_REJECTED',
        rejectedBy: req.user.email,
        rejectedAt: new Date().toISOString()
      }
    });
    const { razorpaySignature, ...safeOrder } = updated;
    res.json({
      message: `UPI QR reference rejected for Order #${existing.id}.`,
      order: safeOrder
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/orders/:id/refund - Issue a full or partial Razorpay refund
router.post('/orders/:id/refund', async (req, res, next) => {
  try {
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        error: 'Razorpay credentials are not configured yet.',
        code: 'RAZORPAY_NOT_CONFIGURED'
      });
    }
    const existing = await findOrder(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (!existing.razorpayPaymentId) {
      return res.status(400).json({ error: 'No Razorpay payment ID recorded on this order.' });
    }
    if (!['PAID', 'PAYMENT_VERIFIED', 'PARTIALLY_REFUNDED'].includes(existing.paymentStatus)) {
      return res.status(400).json({ error: 'Only paid orders can be refunded via Razorpay.' });
    }

    const requestedAmount = req.body?.amount ? Number(req.body.amount) : Number(existing.total);
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0 || requestedAmount > Number(existing.total)) {
      return res.status(400).json({ error: 'Refund amount must be between ₹1 and the order total.' });
    }

    const refund = await RazorpayService.refundPayment({
      razorpayPaymentId: existing.razorpayPaymentId,
      amountInr: requestedAmount,
      notes: {
        internalOrderId: existing.id,
        initiatedBy: req.user.email
      }
    });

    const isFullRefund = requestedAmount >= Number(existing.total);
    const updated = await updateOrder(existing.id, {
      refundId: refund.id,
      refundStatus: refund.status || 'processed',
      refundedAmount: requestedAmount,
      paymentStatus: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
      paymentGatewayStatus: 'refunded',
      ...(isFullRefund ? { orderStatus: ORDER_STATUS.CANCELLED } : {})
    });
    const { razorpaySignature, ...safeOrder } = updated;
    res.json({
      message: `Refund ${refund.id} initiated for ₹${requestedAmount.toLocaleString('en-IN')}.`,
      refund,
      order: safeOrder
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    next(err);
  }
});

// PUT /api/v1/admin/orders/:id/status
router.put('/orders/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, paymentStatus } = req.body;
    const updated = await updateOrder(id, {
      status,
      paymentStatus,
      ...(status === 'DELIVERED' ? { deliveredAt: new Date().toISOString() } : {})
    });
    if (!updated) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const { razorpaySignature, ...safeOrder } = updated;
    res.json({
      message: `Order #${id} status updated to ${safeOrder.status}.`,
      order: safeOrder
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/orders/:id/shipment/create - Create behind-the-scenes courier booking
router.post('/orders/:id/shipment/create', async (req, res, next) => {
  try {
    if (!isShippingConfigured()) {
      return res.status(503).json({
        error: 'Shipping fulfillment credentials are not configured yet.',
        code: 'SHIPPING_NOT_CONFIGURED'
      });
    }
    const existing = await findOrder(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    if (existing.shippingShipmentId) {
      const { razorpaySignature, ...safeExisting } = existing;
      return res.json({
        message: `Shipment already booked for Order #${existing.id}.`,
        alreadyCreated: true,
        order: safeExisting
      });
    }

    const shipment = await ShippingService.createShipmentOrder(existing);
    let patch = { ...shipment };

    if (req.body?.assignAwb && shipment.shippingShipmentId) {
      const awbInfo = await ShippingService.assignCourierAndSchedulePickup({
        shipmentId: shipment.shippingShipmentId,
        courierId: req.body?.courierId || null
      });
      patch = {
        ...patch,
        awbCode: awbInfo.awbCode,
        courierName: awbInfo.courierName || patch.courierName,
        shippingStatus: awbInfo.shippingStatus,
        orderStatus: ORDER_STATUS.SHIPPED
      };
    }

    const updated = await updateOrder(existing.id, patch);
    const { razorpaySignature, ...safeOrder } = updated;
    res.json({
      message: patch.awbCode
        ? `Shipment booked & courier assigned (AWB: ${patch.awbCode}) for Order #${existing.id}.`
        : `Shipment booking created for Order #${existing.id}. Assign courier to generate AWB.`,
      order: safeOrder
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message, code: err.code });
    }
    next(err);
  }
});

// POST /api/v1/admin/orders/:id/shipment/awb - Assign courier, generate AWB & schedule pickup
router.post('/orders/:id/shipment/awb', async (req, res, next) => {
  try {
    if (!isShippingConfigured()) {
      return res.status(503).json({
        error: 'Shipping fulfillment credentials are not configured yet.',
        code: 'SHIPPING_NOT_CONFIGURED'
      });
    }
    const existing = await findOrder(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });
    if (!existing.shippingShipmentId) {
      return res.status(400).json({ error: 'Create the shipment booking first before assigning a courier.' });
    }

    const awbInfo = await ShippingService.assignCourierAndSchedulePickup({
      shipmentId: existing.shippingShipmentId,
      courierId: req.body?.courierId || null
    });

    const updated = await updateOrder(existing.id, {
      awbCode: awbInfo.awbCode,
      courierName: awbInfo.courierName || existing.courierName,
      shippingStatus: awbInfo.shippingStatus,
      orderStatus: ORDER_STATUS.SHIPPED
    });
    const { razorpaySignature, ...safeOrder } = updated;
    res.json({
      message: awbInfo.pickupScheduled
        ? `Courier assigned (AWB: ${awbInfo.awbCode}) and pickup scheduled.`
        : `Courier assigned (AWB: ${awbInfo.awbCode}). Schedule pickup from courier dashboard if needed.`,
      pickupScheduled: awbInfo.pickupScheduled,
      order: safeOrder
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message, code: err.code });
    }
    next(err);
  }
});

// GET /api/v1/admin/orders/:id/shipment/label - Admin-only shipping label PDF URL
router.get('/orders/:id/shipment/label', async (req, res, next) => {
  try {
    if (!isShippingConfigured()) {
      return res.status(503).json({
        error: 'Shipping fulfillment credentials are not configured yet.',
        code: 'SHIPPING_NOT_CONFIGURED'
      });
    }
    const existing = await findOrder(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });
    if (existing.shippingLabelUrl) {
      return res.json({ labelUrl: existing.shippingLabelUrl });
    }
    const { labelUrl } = await ShippingService.generateLabel({ shipmentId: existing.shippingShipmentId });
    await updateOrder(existing.id, { shippingLabelUrl: labelUrl });
    res.json({ labelUrl });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message, code: err.code });
    }
    next(err);
  }
});

// POST /api/v1/admin/orders/:id/shipment/sync - Refresh live tracking status on demand
router.post('/orders/:id/shipment/sync', async (req, res, next) => {
  try {
    if (!isShippingConfigured()) {
      return res.status(503).json({
        error: 'Shipping fulfillment credentials are not configured yet.',
        code: 'SHIPPING_NOT_CONFIGURED'
      });
    }
    const existing = await findOrder(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });
    if (!existing.awbCode) {
      return res.status(400).json({ error: 'No AWB number is assigned to this order yet.' });
    }

    const tracking = await ShippingService.trackByAwb({ awbCode: existing.awbCode });
    const patch = {
      ...(tracking.courierName ? { courierName: tracking.courierName } : {}),
      ...(tracking.shippingStatus ? { shippingStatus: tracking.shippingStatus } : {}),
      ...(tracking.estimatedDelivery ? { estimatedDelivery: tracking.estimatedDelivery } : {}),
      ...(tracking.trackingEvents?.length ? { trackingEvents: tracking.trackingEvents } : {})
    };
    if (tracking.orderStatus && existing.orderStatus !== ORDER_STATUS.DELIVERED) {
      patch.orderStatus = tracking.orderStatus;
      if (tracking.orderStatus === ORDER_STATUS.DELIVERED) {
        patch.deliveredAt = new Date().toISOString();
      }
    }

    const updated = await updateOrder(existing.id, patch);
    const { razorpaySignature, ...safeOrder } = updated;
    res.json({
      message: `Tracking refreshed for Order #${existing.id}: ${tracking.shippingStatus || safeOrder.status}.`,
      order: safeOrder
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message, code: err.code });
    }
    next(err);
  }
});

// POST /api/v1/admin/orders/:id/shipment/cancel - Cancel unshipped courier booking
router.post('/orders/:id/shipment/cancel', async (req, res, next) => {
  try {
    if (!isShippingConfigured()) {
      return res.status(503).json({
        error: 'Shipping fulfillment credentials are not configured yet.',
        code: 'SHIPPING_NOT_CONFIGURED'
      });
    }
    const existing = await findOrder(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });
    if (!existing.shippingOrderId) {
      return res.status(400).json({ error: 'Order has no courier booking to cancel.' });
    }
    if (existing.orderStatus === ORDER_STATUS.DELIVERED) {
      return res.status(400).json({ error: 'Cannot cancel a delivered shipment.' });
    }

    await ShippingService.cancelOrders({ shippingOrderIds: [existing.shippingOrderId] });
    const updated = await updateOrder(existing.id, {
      shippingStatus: 'CANCELLED',
      orderStatus: ORDER_STATUS.CANCELLED
    });
    const { razorpaySignature, ...safeOrder } = updated;
    res.json({
      message: `Courier booking cancelled for Order #${existing.id}.`,
      order: safeOrder
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message, code: err.code });
    }
    next(err);
  }
});

// GET /api/v1/admin/products
router.get('/products', async (req, res, next) => {
  try {
    const products = await listProducts();
    res.json({ count: products.length, products });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/products
router.post('/products', async (req, res, next) => {
  try {
    const body = req.body;
    const baseSlug = (body.title || 'formulation')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const newProduct = {
      id: `gb_prod_${Date.now()}`,
      title: body.title || 'Untitled Formulation',
      subtitle: body.subtitle || '100% Natural Formulation',
      slug,
      sku: body.sku || `GB-${Date.now().toString().slice(-5)}`,
      category: body.category || 'Cold Processed Soaps',
      concerns: Array.isArray(body.concerns)
        ? body.concerns
        : typeof body.concerns === 'string'
        ? body.concerns.split(',').map((s) => s.trim()).filter(Boolean)
        : ['Barrier Repair'],
      price: Number(body.price) || 290,
      mrp: Number(body.mrp) || Math.round((Number(body.price) || 290) * 1.25),
      volume: body.volume || '100 g',
      rating: null,
      reviewsCount: 0,
      stock: Number(body.stock ?? 30),
      lowStockThreshold: Number(body.lowStockThreshold || 10),
      badge: body.badge || '100% Natural',
      status: PRODUCT_STATUS.PUBLISHED,
      shortDescription: body.shortDescription || body.description || '100% Natural botanical formulation.',
      description: body.description || body.shortDescription || '100% Natural botanical formulation.',
      ingredients: Array.isArray(body.ingredients)
        ? body.ingredients
        : typeof body.ingredients === 'string'
        ? body.ingredients.split(',').map((s) => s.trim()).filter(Boolean)
        : ['Pure Botanical Extracts'],
      ritual: body.ritual || 'Massage gently into skin during your morning or evening routine.',
      researchNotes: body.researchNotes || 'Active-stabilization verified pure botanical extract.',
      image: body.image || '/product_media/clear-skin-soap-1.jpg',
      gallery: Array.isArray(body.gallery) && body.gallery.length > 0 ? body.gallery : [body.image || '/product_media/clear-skin-soap-1.jpg']
    };

    const created = await createProduct(newProduct);
    res.status(201).json({ message: 'Product added successfully to live catalog.', product: created });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/products/:id
router.put('/products/:id', async (req, res, next) => {
  try {
    const body = req.body;
    const patch = { ...body };
    if (body.price !== undefined) patch.price = Number(body.price);
    if (body.mrp !== undefined) patch.mrp = Number(body.mrp);
    if (body.stock !== undefined) patch.stock = Number(body.stock);
    if (body.lowStockThreshold !== undefined) patch.lowStockThreshold = Number(body.lowStockThreshold);
    if (typeof body.ingredients === 'string') {
      patch.ingredients = body.ingredients.split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (typeof body.concerns === 'string') {
      patch.concerns = body.concerns.split(',').map((s) => s.trim()).filter(Boolean);
    }

    const updated = await updateProduct(req.params.id, patch);
    if (!updated) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ message: 'Product updated successfully.', product: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/admin/products/:id
router.delete('/products/:id', async (req, res, next) => {
  try {
    const deleted = await deleteProduct(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ message: 'Product removed from catalog.' });
  } catch (err) {
    next(err);
  }
});

// GET & PUT /api/v1/admin/site-content
router.get('/site-content', async (req, res, next) => {
  try {
    const content = await getSiteContent();
    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.put('/site-content', async (req, res, next) => {
  try {
    const content = await saveSiteContent(req.body || {});
    res.json({ message: 'Site content and live copy updated successfully.', content });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/submissions - Full submission review queue
router.get('/submissions', async (req, res, next) => {
  try {
    const submissions = await listSubmissions();
    res.json({ count: submissions.length, submissions });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/submissions/:id/decide - Approve, Reject, or Request Revision
router.post('/submissions/:id/decide', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { decision, reason = '' } = req.body;

    const submission = await findSubmission(id);
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found in review queue.' });
    }

    const config = await getPlatformConfig();

    if (decision === 'APPROVE') {
      const updatedSub = await updateSubmission(id, {
        status: PRODUCT_STATUS.APPROVED,
        adminNotes: reason || 'Formulation and batch specification verified. Approved for public catalog.',
        reviewedAt: new Date().toISOString()
      });

      const baseSlug = (submission.title || 'formulation')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

      const newProduct = {
        id: `gb_prod_${Date.now()}`,
        title: submission.title,
        subtitle: 'Artisanal Partner Formulation',
        slug,
        sku: `GB-${submission.category.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`,
        category: submission.category,
        concerns: submission.concerns || ['Barrier Repair'],
        price: submission.price,
        mrp: submission.mrp || Math.round(submission.price * 1.25),
        volume: submission.volume || '50 ml',
        rating: null,
        reviewsCount: 0,
        stock: submission.stock ?? 50,
        lowStockThreshold: config.rules?.lowStockSafetyThreshold || 10,
        badge: 'Partner Craft',
        status: PRODUCT_STATUS.PUBLISHED,
        producerId: submission.producerId,
        producerName: submission.producerName,
        shortDescription: submission.description,
        description: submission.description,
        ingredients:
          typeof submission.ingredients === 'string'
            ? submission.ingredients.split(',').map((s) => s.trim()).filter(Boolean)
            : submission.ingredients || [],
        ritual: 'Apply gently to clean skin daily.',
        researchNotes: submission.batchDoc
          ? `${submission.batchDoc} verified by Good Bee Quality Review.`
          : 'Batch authenticated by Good Bee Quality Review.',
        manufacturingProcess: submission.manufacturingProcess || 'Artisanal low-temperature botanical processing.',
        image: submission.image || '/product_media/clear-skin-soap-1.jpg',
        gallery: submission.gallery && submission.gallery.length > 0 ? submission.gallery : [submission.image || '/product_media/clear-skin-soap-1.jpg'],
        fieldPhotos: submission.fieldPhotos || [],
        fieldVideos: submission.fieldVideos || [],
        processingUnitPhotos: submission.processingUnitPhotos || [],
        accreditations: submission.accreditations || [],
        farmerStory: submission.farmerStory || null
      };

      const publishedProduct = await createProduct(newProduct);

      return res.json({
        message: 'Product approved and immediately published to the Good Bee storefront catalog!',
        submission: updatedSub,
        publishedProduct
      });
    } else if (decision === 'REJECT') {
      const updatedSub = await updateSubmission(id, {
        status: PRODUCT_STATUS.REJECTED,
        adminNotes: reason || 'Does not meet 100% natural purity standard or required documentation.',
        reviewedAt: new Date().toISOString()
      });

      return res.json({
        message: 'Product rejected. Producer has been notified with the feedback comment.',
        submission: updatedSub
      });
    } else if (decision === 'REVISION') {
      const updatedSub = await updateSubmission(id, {
        status: 'REVISIONS_REQUESTED',
        adminNotes: reason || 'Please provide higher-resolution product images and certified batch lab reports.',
        reviewedAt: new Date().toISOString()
      });

      return res.json({
        message: 'Revision requested from producer with feedback notes.',
        submission: updatedSub
      });
    } else {
      return res.status(400).json({ error: 'Invalid decision. Must be APPROVE, REJECT, or REVISION.' });
    }
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/inventory - Inventory matrix
router.get('/inventory', async (req, res, next) => {
  try {
    const [products, config] = await Promise.all([listProducts(), getPlatformConfig()]);
    const defaultThreshold = config.rules?.lowStockSafetyThreshold || 10;
    const inventory = products.map((p) => {
      const threshold = p.lowStockThreshold || defaultThreshold;
      return {
        id: p.id,
        sku: p.sku,
        title: p.title,
        category: p.category,
        image: p.image,
        stock: p.stock ?? 0,
        price: p.price,
        mrp: p.mrp,
        threshold,
        lowStockThreshold: threshold,
        isLowStock: (p.stock ?? 0) <= threshold,
        status: p.status
      };
    });

    res.json({ count: inventory.length, inventory });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/inventory/:id - Adjust stock/price
router.put('/inventory/:id', async (req, res, next) => {
  try {
    const { stock, threshold, lowStockThreshold, price, mrp } = req.body;
    const patch = {};
    if (stock !== undefined) patch.stock = Number(stock);
    if (threshold !== undefined) patch.lowStockThreshold = Number(threshold);
    if (lowStockThreshold !== undefined) patch.lowStockThreshold = Number(lowStockThreshold);
    if (price !== undefined) patch.price = Number(price);
    if (mrp !== undefined) patch.mrp = Number(mrp);

    const product = await updateProduct(req.params.id, patch);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ message: 'Inventory updated successfully.', product });
  } catch (err) {
    next(err);
  }
});

// GET & PUT /api/v1/admin/rules
router.get('/rules', async (req, res, next) => {
  try {
    const config = await getPlatformConfig();
    res.json({ rules: config.rules });
  } catch (err) {
    next(err);
  }
});

router.put('/rules', async (req, res, next) => {
  try {
    const allowed = [
      'dealerCommissionPct',
      'promoterCommissionPct',
      'loyaltyPointsPerRupee',
      'loyaltyRedeemValuePerPoint',
      'lowStockSafetyThreshold'
    ];
    const rulesPatch = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) rulesPatch[k] = Number(req.body[k]);
    });
    const updated = await savePlatformConfig({ rules: rulesPatch });
    res.json({ message: 'Platform business rules updated successfully.', rules: updated.rules });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/wholesalers
router.get('/wholesalers', async (req, res, next) => {
  try {
    const [users, config] = await Promise.all([listUsers(), getPlatformConfig()]);
    const defaultPct = config.rules?.dealerCommissionPct || 18;
    const wholesalers = users
      .filter((u) => u.role === ROLES.DEALER)
      .map((w) => ({
        ...w,
        companyName: w.companyName || w.name,
        dealerCode: w.dealerCode || `DLR-${w.id.slice(-4).toUpperCase()}`,
        gstNumber: w.gstNumber || '27AABCU0000R1ZX',
        tier: w.tier || 'Gold Tier Partner',
        commissionMarginPct: w.commissionMarginPct !== undefined ? Number(w.commissionMarginPct) : defaultPct,
        city: w.city || 'Mumbai',
        state: w.state || 'Maharashtra'
      }));

    res.json({
      wholesalers,
      count: wholesalers.length,
      defaultMarginPct: defaultPct
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/wholesalers/:id/commission
router.put('/wholesalers/:id/commission', async (req, res, next) => {
  try {
    const { marginPct } = req.body;
    if (marginPct === undefined || isNaN(marginPct)) {
      return res.status(400).json({ error: 'Valid numeric margin percentage is required.' });
    }
    const clampedMargin = Math.min(Math.max(Number(marginPct), 5), 45);
    const dealer = await findUserById(req.params.id);
    if (!dealer || dealer.role !== ROLES.DEALER) {
      return res.status(404).json({ error: 'Wholesaler not found.' });
    }

    const updated = await updateUserById(req.params.id, { commissionMarginPct: clampedMargin });
    res.json({
      message: `Updated commission margin for ${updated.companyName || updated.name} to ${clampedMargin}%`,
      wholesaler: updated
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/wholesalers
router.post('/wholesalers', async (req, res, next) => {
  try {
    const {
      name,
      companyName,
      email,
      phone,
      dealerCode,
      gstNumber,
      tier = 'Gold Tier Partner',
      commissionMarginPct = 20,
      city = 'Mumbai',
      state = 'Maharashtra'
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Wholesaler name and email are required.' });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(400).json({ error: 'A partner with this email already exists.' });
    }

    const initialPassword =
      req.body?.password && String(req.body.password).length >= 8
        ? String(req.body.password)
        : crypto.randomBytes(12).toString('base64url');
    const passwordHash = await bcrypt.hash(initialPassword, 10);
    const newDealer = {
      id: `usr_dealer_${Date.now()}`,
      name,
      companyName: companyName || name,
      email: email.trim().toLowerCase(),
      passwordHash,
      password: passwordHash,
      role: ROLES.DEALER,
      dealerCode: dealerCode || `DLR-${city.slice(0, 3).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`,
      gstNumber: gstNumber || `27AABC${Math.floor(1000 + Math.random() * 9000)}R1ZM`,
      tier,
      commissionMarginPct: Number(commissionMarginPct) || 20,
      city,
      state,
      phone: phone || '+919876543200',
      totalOrders: 0,
      totalSpend: 0,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    const created = await createUser(newDealer);
    res.status(201).json({
      message: `Wholesaler ${created.companyName} registered with ${created.commissionMarginPct}% margin.`,
      wholesaler: created
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/wholesalers/:id
router.put('/wholesalers/:id', async (req, res, next) => {
  try {
    const dealer = await findUserById(req.params.id);
    if (!dealer || dealer.role !== ROLES.DEALER) {
      return res.status(404).json({ error: 'Wholesaler not found.' });
    }
    const patch = {};
    const updatable = ['name', 'companyName', 'email', 'phone', 'dealerCode', 'gstNumber', 'tier', 'commissionMarginPct', 'city', 'state', 'status'];
    updatable.forEach((f) => {
      if (req.body[f] !== undefined) {
        patch[f] = f === 'commissionMarginPct' ? Math.min(Math.max(Number(req.body[f]), 5), 45) : req.body[f];
      }
    });
    const updated = await updateUserById(req.params.id, patch);
    res.json({ message: 'Wholesaler profile updated successfully.', wholesaler: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const users = await listUsers();
    res.json({ users, count: users.length });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/users/:id/role
router.put('/users/:id/role', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body || {};

    if (!ELEVATABLE_ROLES.includes(role)) {
      return res.status(400).json({ error: `Invalid role. Allowed roles are: ${ELEVATABLE_ROLES.join(', ')}` });
    }

    const existing = await findUserById(id);
    if (!existing) {
      return res.status(404).json({ error: 'User not found.' });
    }
    if (existing.role === ROLES.ADMIN) {
      return res.status(403).json({ error: 'Administrator accounts are superuser protected.' });
    }

    const config = await getPlatformConfig();
    const patch = buildRoleElevationPatch(existing, role, req.body || {}, config);

    const updated = await updateUserById(id, patch);
    res.json({
      message: `User role updated to ${role} successfully!`,
      user: updated
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/role-applications - Partner & role upgrade application queue
router.get('/role-applications', async (req, res, next) => {
  try {
    const statusFilter = req.query.status ? String(req.query.status).toUpperCase() : null;
    const all = await listRoleApplications();
    const pendingCount = all.filter((a) => a.status === 'PENDING').length;
    const applications =
      statusFilter && statusFilter !== 'ALL' ? all.filter((a) => a.status === statusFilter) : all;

    res.json({
      count: applications.length,
      pendingCount,
      applications
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/role-applications/:id/decide - Approve or Reject a partner application
router.post('/role-applications/:id/decide', async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const decision = String(body.decision || '').trim().toUpperCase();

    const application = await findRoleApplication(id);
    if (!application) {
      return res.status(404).json({ error: 'Role application not found.' });
    }
    if (application.status !== 'PENDING') {
      return res.status(400).json({ error: `This application has already been ${application.status.toLowerCase()}.` });
    }

    const now = new Date().toISOString();

    if (decision === 'REJECT') {
      const updatedApp = await updateRoleApplication(id, {
        status: 'REJECTED',
        adminNotes: String(body.adminNotes || '').trim() || 'Application declined after administrative review.',
        reviewedByUserId: req.user.id,
        reviewedByName: req.user.name,
        reviewedAt: now
      });
      return res.json({
        message: `Application from ${application.applicantName} declined. Account role remains ${application.currentRole}.`,
        application: updatedApp
      });
    }

    if (decision !== 'APPROVE') {
      return res.status(400).json({ error: 'Invalid decision. Must be APPROVE or REJECT.' });
    }

    const applicant = await findUserById(application.userId);
    if (!applicant) {
      return res.status(404).json({ error: 'Applicant user account no longer exists.' });
    }
    if (applicant.role === ROLES.ADMIN) {
      return res.status(403).json({ error: 'Administrator accounts cannot be modified through role applications.' });
    }

    const targetRole = String(body.roleOverride || application.requestedRole).trim().toUpperCase();
    if (!PARTNER_APPLICATION_ROLES.includes(targetRole)) {
      return res.status(400).json({ error: `Invalid target role: ${targetRole}` });
    }

    const config = await getPlatformConfig();
    const userPatch = buildRoleElevationPatch(
      applicant,
      targetRole,
      {
        companyName: body.companyName !== undefined ? body.companyName : application.companyName,
        gstNumber: body.gstNumber !== undefined ? body.gstNumber : application.gstNumber,
        city: body.city !== undefined ? body.city : application.city,
        state: body.state !== undefined ? body.state : application.state,
        phone: application.applicantPhone,
        tier: body.tier !== undefined ? body.tier : application.requestedTier,
        commissionMarginPct: body.commissionMarginPct,
        dealerCode: body.dealerCode,
        labCertId: body.labCertId !== undefined ? body.labCertId : application.labCertId,
        referralCode: body.referralCode,
        partnerCode: body.partnerCode,
        vehicleType: application.vehicleType,
        vehicleNumber: application.vehicleNumber,
        deliveryZone: body.deliveryZone !== undefined ? body.deliveryZone : application.deliveryZone
      },
      config
    );

    const updatedUser = await updateUserById(applicant.id, userPatch);
    const updatedApp = await updateRoleApplication(id, {
      status: 'APPROVED',
      adminNotes: String(body.adminNotes || '').trim() || `Approved and upgraded to ${targetRole}.`,
      reviewedByUserId: req.user.id,
      reviewedByName: req.user.name,
      reviewedAt: now
    });

    res.json({
      message: `Approved! ${updatedUser.name}'s account has been upgraded to ${targetRole}.`,
      application: updatedApp,
      user: updatedUser
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/dealer-orders - All B2B wholesale purchase orders
router.get('/dealer-orders', async (req, res, next) => {
  try {
    const orders = await listDealerOrders(req.query.dealerCode || null);
    res.json({ count: orders.length, orders });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/dealer-orders/:id/status - Dispatch / deliver / settle B2B PO
router.put('/dealer-orders/:id/status', async (req, res, next) => {
  try {
    const existing = await findDealerOrder(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Wholesale purchase order not found.' });
    }
    const patch = {};
    if (req.body.status !== undefined) patch.status = String(req.body.status).toUpperCase();
    if (req.body.courier !== undefined) patch.courier = String(req.body.courier).trim();
    if (req.body.trackingNo !== undefined) patch.trackingNo = String(req.body.trackingNo).trim();
    if (req.body.paymentTerms !== undefined) patch.paymentTerms = String(req.body.paymentTerms).trim();

    const updated = await updateDealerOrder(req.params.id, patch);
    res.json({ message: `Wholesale PO ${updated.id} updated.`, order: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/restock-orders - All supplier restock orders
router.get('/restock-orders', async (req, res, next) => {
  try {
    const restockOrders = await listRestockOrders();
    res.json({ count: restockOrders.length, restockOrders });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/restock-orders - Request stock replenishment batch from supplier
router.post('/restock-orders', async (req, res, next) => {
  try {
    const { productId, producerId = 'usr_producer_1', requestedQty = 25, unitCost, lotNumber, notes } = req.body || {};
    const products = await listProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) {
      return res.status(404).json({ error: 'Target product not found.' });
    }

    const supplier = await findUserById(producerId);
    const qty = Math.max(5, Number(requestedQty) || 25);
    const costPerUnit = Number(unitCost || Math.round(Number(product.price || 400) * 0.45));
    const grossAmount = costPerUnit * qty;
    const tdsDeduction = Math.round(grossAmount * 0.02);
    const netPayable = grossAmount - tdsDeduction;

    const restock = await createRestockOrder({
      id: `RST-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      producerId: supplier?.id || producerId,
      producerName: supplier?.companyName || supplier?.name || 'Aura Botanica Bio-Labs',
      productId: product.id,
      productTitle: product.title,
      sku: product.sku || '',
      lotNumber: lotNumber || `LOT-2026-${Math.floor(100 + Math.random() * 900)}`,
      requestedQty: qty,
      unitCost: costPerUnit,
      grossAmount,
      tdsDeduction,
      netPayable,
      status: 'REQUESTED',
      payoutStatus: 'ESCROW_HOLD_QC',
      utrNumber: 'Pending Dispatch & QC Sign-off',
      paymentMode: 'Direct Bank RTGS',
      notes: notes || `Admin replenishment PO for ${product.title}`
    });

    res.status(201).json({ message: `Restock PO ${restock.id} sent to supplier.`, restockOrder: restock });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/restock-orders/:id/receive - Mark supplier batch received, add stock, settle payout
router.put('/restock-orders/:id/receive', async (req, res, next) => {
  try {
    const existing = await findRestockOrder(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Restock order not found.' });
    }
    if (existing.status === 'RECEIVED') {
      return res.status(400).json({ error: 'Restock order has already been received and settled.' });
    }

    if (existing.productId) {
      await restockProductStock(existing.productId, existing.requestedQty);
    }

    const now = new Date().toISOString();
    const updated = await updateRestockOrder(existing.id, {
      status: 'RECEIVED',
      payoutStatus: 'SETTLED',
      utrNumber: req.body?.utrNumber || `GBRTGS${Date.now().toString().slice(-8)}`,
      receivedAt: now,
      settledAt: now
    });

    res.json({
      message: `Batch received (+${existing.requestedQty} units added to stock) and supplier payout settled.`,
      restockOrder: updated
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/visitor-leads - List captured storefront visitor phone numbers
router.get('/visitor-leads', async (req, res, next) => {
  try {
    const leads = await listVisitorLeads({
      status: req.query.status || null,
      search: req.query.search || ''
    });
    res.json({ count: leads.length, leads });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/visitor-leads/:id - Update visitor lead follow-up status or notes
router.put('/visitor-leads/:id', async (req, res, next) => {
  try {
    const allowedStatuses = ['NEW', 'CONTACTED', 'CONVERTED'];
    const rawStatus = req.body?.status !== undefined ? String(req.body.status).trim().toUpperCase() : undefined;
    if (rawStatus !== undefined && !allowedStatuses.includes(rawStatus)) {
      return res.status(400).json({ error: `Status must be one of: ${allowedStatuses.join(', ')}` });
    }
    const updated = await updateVisitorLead(req.params.id, {
      status: rawStatus,
      notes: req.body?.notes
    });
    if (!updated) {
      return res.status(404).json({ error: 'Visitor lead not found.' });
    }
    res.json({ message: 'Visitor lead updated.', lead: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/admin/visitor-leads/:id - Remove a visitor lead record
router.delete('/visitor-leads/:id', async (req, res, next) => {
  try {
    const removed = await deleteVisitorLead(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: 'Visitor lead not found.' });
    }
    res.json({ message: 'Visitor lead removed.', id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
