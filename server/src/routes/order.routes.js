import crypto from 'crypto';
import { Router } from 'express';
import {
  listProducts,
  createOrder,
  findOrder,
  findOrderByRazorpayOrderId,
  findOrderByRazorpayPaymentId,
  findOrderByShippingRef,
  listCustomerOrders,
  updateOrder,
  markOrderPaidAtomically,
  recordWebhookEventOnce,
  deductProductStock,
  getSiteContent
} from '../db/repo.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { DynamicQrService } from '../services/qrService.js';
import {
  RazorpayService,
  isRazorpayConfigured,
  getRazorpayCredentials,
  verifyWebhookSignature
} from '../services/razorpayService.js';
import {
  ShippingService,
  getShippingCredentials,
  isShippingConfigured,
  verifyShippingWebhookToken,
  mapCarrierStatusToOrderStatus,
  sanitizeTrackingEvents
} from '../services/shippingService.js';
import { WhatsAppService } from '../services/whatsappService.js';
import { ORDER_STATUS, ROLES } from '../config/constants.js';
import { getCheckoutTokenSecret } from '../config/env.js';
import { calculateTrustedOrderTotals, normalizePaymentMethod } from '../utils/orderPricing.js';

const router = Router();

export function createCheckoutAccessToken(orderId, createdAt) {
  return crypto
    .createHmac('sha256', getCheckoutTokenSecret())
    .update(`${orderId}:${createdAt || ''}`)
    .digest('hex');
}

function verifyCheckoutAccessToken(order, token) {
  if (!order || typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
    return false;
  }
  const expected = createCheckoutAccessToken(order.id, order.createdAt);
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(token, 'hex'));
}

function canAccessOrderForPayment(order, req, checkoutToken) {
  if (!order) return false;
  if (req.user?.role === ROLES.ADMIN) return true;
  if (order.customerId) {
    if (req.user && req.user.id === order.customerId) return true;
    return verifyCheckoutAccessToken(order, checkoutToken);
  }
  return verifyCheckoutAccessToken(order, checkoutToken);
}

function sanitizeOrderResponse(order) {
  if (!order) return order;
  const {
    razorpaySignature,
    shippingProvider,
    shippingOrderId,
    shippingShipmentId,
    shippingLabelUrl,
    ...safeOrder
  } = order;
  return safeOrder;
}

async function maybeAutoCreateShipment(order) {
  try {
    const creds = getShippingCredentials();
    if (!creds.autoCreate || !isShippingConfigured() || !order || order.shippingShipmentId) {
      return;
    }
    const created = await ShippingService.createShipmentOrder(order);
    await updateOrder(order.id, created);
  } catch (err) {
    console.warn('[Shipping] Auto-create skipped for', order?.id, '-', err.message);
  }
}

async function deductStockForOrderOnce(order) {
  if (!order || !Array.isArray(order.items)) return;
  if (order.paymentMeta?.stockDeducted) return;
  for (const item of order.items) {
    await deductProductStock(item.productId || item.id, item.quantity);
  }
  await updateOrder(order.id, {
    paymentMeta: {
      ...(order.paymentMeta || {}),
      stockDeducted: true,
      stockDeductedAt: new Date().toISOString()
    }
  }).catch(() => {});
}

// POST /api/v1/orders/razorpay/webhook - Verified Razorpay webhook handler (raw body signature check)
router.post('/razorpay/webhook', async (req, res, next) => {
  try {
    const { webhookSecret } = getRazorpayCredentials();
    if (!webhookSecret) {
      return res.status(503).json({ error: 'Razorpay webhook secret is not configured.' });
    }

    const signature = req.get('x-razorpay-signature');
    const rawBody = req.rawBody || (Buffer.isBuffer(req.body) ? req.body : null);
    if (!rawBody || !verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ error: 'Invalid Razorpay webhook signature.' });
    }

    const payload = Buffer.isBuffer(req.body) ? JSON.parse(rawBody.toString('utf8')) : req.body || {};
    const eventType = String(payload.event || '').trim();
    const paymentEntity = payload.payload?.payment?.entity || null;
    const orderEntity = payload.payload?.order?.entity || null;
    const refundEntity = payload.payload?.refund?.entity || null;

    const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id || null;
    const razorpayPaymentId = paymentEntity?.id || refundEntity?.payment_id || null;
    const eventId =
      req.get('x-razorpay-event-id') ||
      crypto.createHash('sha256').update(rawBody).digest('hex');

    const isNewEvent = await recordWebhookEventOnce({
      eventId,
      eventType,
      razorpayOrderId,
      razorpayPaymentId,
      payload
    });

    if (!isNewEvent) {
      return res.json({ received: true, duplicate: true });
    }

    let order = razorpayOrderId ? await findOrderByRazorpayOrderId(razorpayOrderId) : null;
    if (!order && razorpayPaymentId) {
      order = await findOrderByRazorpayPaymentId(razorpayPaymentId);
    }
    if (!order) {
      const receiptId = paymentEntity?.notes?.internalOrderId || orderEntity?.receipt;
      if (receiptId) order = await findOrder(receiptId);
    }

    if (!order) {
      return res.json({ received: true, ignored: true, reason: 'ORDER_NOT_FOUND' });
    }

    const expectedPaise = Math.round(Number(order.total) * 100);
    const expectedCurrency = String(order.currency || 'INR').toUpperCase();

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      if (paymentEntity) {
        const amtOk = Number(paymentEntity.amount) === expectedPaise;
        const curOk = String(paymentEntity.currency || '').toUpperCase() === expectedCurrency;
        if (!amtOk || !curOk) {
          return res.status(400).json({ error: 'Webhook payment amount or currency mismatch.' });
        }
      }

      const { order: updated, transitionedToPaid } = await markOrderPaidAtomically(order.id, {
        gateway: 'RAZORPAY',
        razorpayOrderId: razorpayOrderId || order.razorpayOrderId,
        razorpayPaymentId: razorpayPaymentId || order.razorpayPaymentId,
        paymentGatewayStatus: 'captured',
        paidAt: new Date().toISOString(),
        paymentMeta: {
          ...(order.paymentMeta || {}),
          method: paymentEntity?.method || order.paymentMeta?.method || null,
          lastWebhookEvent: eventType,
          reconciledAt: new Date().toISOString()
        }
      });

      if (transitionedToPaid) {
        await deductStockForOrderOnce(updated);
        await maybeAutoCreateShipment(updated);
      }
      return res.json({ received: true, processed: true, orderId: order.id });
    }

    if (eventType === 'payment.authorized') {
      if (!['PAID', 'PAYMENT_VERIFIED', 'REFUNDED'].includes(order.paymentStatus)) {
        await updateOrder(order.id, {
          gateway: 'RAZORPAY',
          paymentStatus: 'AUTHORIZED',
          paymentGatewayStatus: 'authorized',
          razorpayPaymentId: razorpayPaymentId || order.razorpayPaymentId,
          paymentMeta: {
            ...(order.paymentMeta || {}),
            method: paymentEntity?.method || null,
            lastWebhookEvent: eventType
          }
        });
      }
      return res.json({ received: true, processed: true, orderId: order.id });
    }

    if (eventType === 'payment.failed') {
      if (!['PAID', 'PAYMENT_VERIFIED', 'REFUNDED'].includes(order.paymentStatus)) {
        const failureReason =
          paymentEntity?.error_description ||
          paymentEntity?.error_reason ||
          'Payment failed at Razorpay gateway';
        await updateOrder(order.id, {
          gateway: 'RAZORPAY',
          paymentStatus: 'FAILED',
          paymentGatewayStatus: 'failed',
          razorpayPaymentId: razorpayPaymentId || order.razorpayPaymentId,
          paymentFailureReason: failureReason,
          paymentMeta: {
            ...(order.paymentMeta || {}),
            errorCode: paymentEntity?.error_code || null,
            lastWebhookEvent: eventType
          }
        });
      }
      return res.json({ received: true, processed: true, orderId: order.id });
    }

    if (eventType === 'refund.processed' || eventType === 'refund.created') {
      const refundedInr = Number(refundEntity?.amount || 0) / 100;
      const totalRefunded = Math.min(Number(order.total), refundedInr || Number(order.refundedAmount || 0));
      const isFullRefund = refundedInr >= Number(order.total) || totalRefunded >= Number(order.total);
      await updateOrder(order.id, {
        refundId: refundEntity?.id || order.refundId,
        refundStatus: refundEntity?.status || 'processed',
        refundedAmount: isFullRefund ? Number(order.total) : totalRefunded,
        paymentStatus: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
        paymentGatewayStatus: 'refunded',
        ...(isFullRefund ? { orderStatus: ORDER_STATUS.CANCELLED } : {})
      });
      return res.json({ received: true, processed: true, orderId: order.id });
    }

    return res.json({ received: true, ignored: true, event: eventType });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/orders/shipping-webhook - White-label behind-the-scenes courier status webhook
router.post('/shipping-webhook', async (req, res, next) => {
  try {
    const { webhookToken } = getShippingCredentials();
    if (!webhookToken) {
      return res.status(503).json({ error: 'Shipping webhook token is not configured.' });
    }

    const tokenHeader = req.get('x-api-key') || req.get('x-shipping-token') || '';
    if (!verifyShippingWebhookToken(tokenHeader)) {
      return res.status(401).json({ error: 'Invalid webhook authentication token.' });
    }

    const payload = req.body || {};
    const awbCode = payload.awb || payload.awb_code || null;
    const shipmentId = payload.shipment_id || null;
    const orderIdRef = payload.order_id || payload.channel_order_id || null;

    let order = await findOrderByShippingRef({
      awbCode,
      shipmentId,
      shippingOrderId: orderIdRef
    });
    if (!order && orderIdRef) {
      order = await findOrder(String(orderIdRef));
    }

    if (!order) {
      return res.json({ received: true, ignored: true, reason: 'ORDER_NOT_FOUND' });
    }

    const rawStatus = payload.current_status || payload.shipment_status || payload.status || '';
    const mappedOrderStatus = mapCarrierStatusToOrderStatus(rawStatus, payload.current_status_id ?? payload.shipment_status_id);
    const scans = Array.isArray(payload.scans) ? sanitizeTrackingEvents(payload.scans) : null;
    const nextPatch = {
      ...(awbCode ? { awbCode: String(awbCode) } : {}),
      ...(shipmentId ? { shippingShipmentId: String(shipmentId) } : {}),
      ...(payload.courier_name ? { courierName: String(payload.courier_name).replace(/shiprocket/gi, 'courier partner').trim() } : {}),
      ...(rawStatus ? { shippingStatus: String(rawStatus).replace(/shiprocket/gi, 'courier partner').trim() } : {}),
      ...(payload.etd || payload.edd ? { estimatedDelivery: String(payload.etd || payload.edd) } : {}),
      ...(scans && scans.length > 0 ? { trackingEvents: scans } : {})
    };

    if (mappedOrderStatus && order.orderStatus !== ORDER_STATUS.DELIVERED) {
      nextPatch.orderStatus = mappedOrderStatus;
      if (mappedOrderStatus === ORDER_STATUS.DELIVERED) {
        nextPatch.deliveredAt = new Date().toISOString();
      }
    }

    await updateOrder(order.id, nextPatch);
    return res.json({ received: true, processed: true, orderId: order.id });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/orders - Create an order with server-trusted totals
router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      items = [],
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      promoterCode,
      paymentMethod: rawPaymentMethod = 'DYNAMIC_UPI_QR'
    } = req.body || {};

    const paymentMethod = normalizePaymentMethod(rawPaymentMethod);

    if (paymentMethod === 'RAZORPAY' && !isRazorpayConfigured()) {
      return res.status(503).json({
        error:
          'Online payment gateway is temporarily unavailable. Please select Direct UPI QR or Cash on Delivery.',
        code: 'RAZORPAY_NOT_CONFIGURED'
      });
    }

    const [allProducts, siteContent] = await Promise.all([
      listProducts(),
      getSiteContent().catch(() => ({}))
    ]);

    const pricing = calculateTrustedOrderTotals({
      items,
      allProducts,
      siteContent,
      promoterCode
    });

    if (paymentMethod === 'RAZORPAY' && pricing.total < 1) {
      return res.status(400).json({
        error: 'Online Razorpay checkout requires an order total of at least ₹1.00.'
      });
    }

    const orderId = `GB-ORD-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`;
    const cleanEmail = String(customerEmail || (req.user ? req.user.email : '')).trim().toLowerCase();
    const cleanPhone = String(customerPhone || (req.user ? req.user.phone : '')).trim();
    const cleanName = String(customerName || (req.user ? req.user.name : 'Valued Patron')).trim();
    const createdAt = new Date().toISOString();

    let razorpayPayload = null;
    if (paymentMethod === 'RAZORPAY') {
      const gwOrder = await RazorpayService.createOrder({
        amountInr: pricing.total,
        currency: pricing.currency,
        receipt: orderId,
        notes: {
          internalOrderId: orderId,
          customerEmail: cleanEmail,
          customerPhone: cleanPhone
        }
      });
      razorpayPayload = {
        key: gwOrder.key,
        orderId: gwOrder.razorpayOrderId,
        amount: gwOrder.amount,
        amountInr: gwOrder.amountInr,
        currency: gwOrder.currency,
        mode: gwOrder.mode
      };
    }

    const newOrder = {
      id: orderId,
      customerId: req.user ? req.user.id : null,
      customerName: cleanName,
      customerEmail: cleanEmail,
      customerPhone: cleanPhone,
      shippingAddress: shippingAddress || {
        street: '',
        city: '',
        state: '',
        pincode: ''
      },
      items: pricing.verifiedItems,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      shipping: pricing.shipping,
      total: pricing.total,
      currency: pricing.currency,
      promoterCode: pricing.appliedPromoterCode,
      paymentMethod,
      gateway: paymentMethod === 'RAZORPAY' ? 'RAZORPAY' : paymentMethod === 'DYNAMIC_UPI_QR' ? 'UPI_QR' : 'COD',
      razorpayOrderId: razorpayPayload?.orderId || null,
      paymentGatewayStatus: razorpayPayload ? 'created' : null,
      paymentStatus:
        paymentMethod === 'COD' ? 'PENDING_ON_DELIVERY' : 'PENDING_PAYMENT',
      upiRef: null,
      orderStatus:
        paymentMethod === 'COD' ? ORDER_STATUS.PROCESSING : ORDER_STATUS.PENDING_PAYMENT,
      createdAt
    };

    let created = await createOrder(newOrder);
    if (paymentMethod === 'COD') {
      await deductStockForOrderOnce(created);
      created = (await findOrder(created.id)) || created;
    }
    const checkoutToken = createCheckoutAccessToken(created.id, created.createdAt);

    let qrData = null;
    if (paymentMethod === 'DYNAMIC_UPI_QR') {
      qrData = await DynamicQrService.generateUpiPaymentQr({
        orderId: created.id,
        amount: created.total,
        customNote: `Good Bee Order ${created.id}`
      });
    }

    const whatsappSupportUrl = WhatsAppService.createOrderSupportUrl(
      created.id,
      created.total,
      siteContent.whatsappNumber
    );

    res.status(201).json({
      order: sanitizeOrderResponse(created),
      razorpay: razorpayPayload,
      dynamicQr: qrData,
      checkoutToken,
      whatsappSupportUrl
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message, code: err.code });
    }
    next(err);
  }
});

// GET /api/v1/orders/my - Authenticated customer order history
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const orders = await listCustomerOrders({ userId: req.user.id, email: req.user.email });
    res.json({ count: orders.length, orders: orders.map(sanitizeOrderResponse) });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/orders/track?q=... - Public order tracking by Order ID or phone
router.get('/track', async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.status(400).json({ error: 'Order ID or phone number is required.' });
    }
    const order = await findOrder(q);
    if (!order) {
      return res.status(404).json({ error: 'No matching order found for that ID or mobile number.' });
    }
    res.json({ order: sanitizeOrderResponse(order) });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/orders/:id - Get order details
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const order = await findOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.customerId && req.user && req.user.id !== order.customerId && req.user.role !== ROLES.ADMIN) {
      return res.status(403).json({ error: 'You are not authorized to access this order.' });
    }
    res.json({ order: sanitizeOrderResponse(order) });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/orders/:id/razorpay/order - Create or reuse a Razorpay order for an existing pending DB order
router.post('/:id/razorpay/order', optionalAuth, async (req, res, next) => {
  try {
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        error: 'Razorpay credentials are not configured yet.',
        code: 'RAZORPAY_NOT_CONFIGURED'
      });
    }

    const order = await findOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const checkoutToken = req.body?.checkoutToken || req.get('x-checkout-token');
    if (!canAccessOrderForPayment(order, req, checkoutToken)) {
      return res.status(403).json({ error: 'Unauthorized access to order payment session.' });
    }
    if (['PAID', 'PAYMENT_VERIFIED'].includes(order.paymentStatus)) {
      return res.status(400).json({ error: 'This order has already been paid.' });
    }

    const { keyId } = getRazorpayCredentials();
    if (order.razorpayOrderId && order.paymentStatus !== 'FAILED') {
      return res.json({
        order: sanitizeOrderResponse(order),
        razorpay: {
          key: keyId,
          orderId: order.razorpayOrderId,
          amount: Math.round(Number(order.total) * 100),
          amountInr: Number(order.total),
          currency: order.currency || 'INR',
          mode: keyId.startsWith('rzp_live_') ? 'live' : 'test'
        }
      });
    }

    const gwOrder = await RazorpayService.createOrder({
      amountInr: order.total,
      currency: order.currency || 'INR',
      receipt: order.id,
      notes: {
        internalOrderId: order.id,
        customerEmail: order.customerEmail || '',
        customerPhone: order.customerPhone || ''
      }
    });

    const updated = await updateOrder(order.id, {
      paymentMethod: 'RAZORPAY',
      gateway: 'RAZORPAY',
      razorpayOrderId: gwOrder.razorpayOrderId,
      paymentGatewayStatus: 'created',
      paymentStatus: 'PENDING_PAYMENT',
      paymentFailureReason: null
    });

    res.json({
      order: sanitizeOrderResponse(updated),
      razorpay: {
        key: gwOrder.key,
        orderId: gwOrder.razorpayOrderId,
        amount: gwOrder.amount,
        amountInr: gwOrder.amountInr,
        currency: gwOrder.currency,
        mode: gwOrder.mode
      }
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message, code: err.code });
    }
    next(err);
  }
});

// POST /api/v1/orders/:id/razorpay/verify - Verify Razorpay Checkout signature & captured payment
router.post('/:id/razorpay/verify', optionalAuth, async (req, res, next) => {
  try {
    const {
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
      checkoutToken
    } = req.body || {};

    const order = await findOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }

    if (!canAccessOrderForPayment(order, req, checkoutToken || req.get('x-checkout-token'))) {
      return res.status(403).json({ success: false, error: 'Unauthorized access to order.' });
    }

    if (!order.razorpayOrderId || razorpayOrderId !== order.razorpayOrderId) {
      return res.status(400).json({
        success: false,
        error: 'Razorpay order ID does not match this order.'
      });
    }

    if (['PAID', 'PAYMENT_VERIFIED'].includes(order.paymentStatus)) {
      return res.json({
        success: true,
        verified: true,
        alreadyPaid: true,
        paymentId: order.razorpayPaymentId || razorpayPaymentId,
        order: sanitizeOrderResponse(order)
      });
    }

    const result = await RazorpayService.fetchAndVerifyPayment({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      expectedAmountInr: order.total,
      expectedCurrency: order.currency || 'INR'
    });

    if (result.verified) {
      const { order: updated, transitionedToPaid } = await markOrderPaidAtomically(order.id, {
        gateway: 'RAZORPAY',
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        paymentGatewayStatus: result.gatewayStatus || 'captured',
        paidAt: new Date().toISOString(),
        paymentMeta: {
          ...(order.paymentMeta || {}),
          method: result.payment?.method || null,
          vpa: result.payment?.vpa || null,
          cardLast4: result.payment?.card?.last4 || null,
          bank: result.payment?.bank || null,
          wallet: result.payment?.wallet || null,
          verifiedVia: 'CHECKOUT_HANDLER'
        }
      });

      if (transitionedToPaid) {
        await deductStockForOrderOnce(updated);
        await maybeAutoCreateShipment(updated);
      }

      return res.json({
        success: true,
        verified: true,
        paymentId: razorpayPaymentId,
        order: sanitizeOrderResponse(updated)
      });
    }

    if (result.pendingCapture) {
      const updated = await updateOrder(order.id, {
        gateway: 'RAZORPAY',
        paymentStatus: 'AUTHORIZED',
        paymentGatewayStatus: 'authorized',
        razorpayPaymentId,
        razorpaySignature,
        orderStatus: ORDER_STATUS.PENDING_PAYMENT
      });
      return res.status(202).json({
        success: false,
        pendingCapture: true,
        message: result.message || 'Payment authorized and awaiting capture.',
        order: sanitizeOrderResponse(updated)
      });
    }

    return res.status(400).json({
      success: false,
      error: result.message || 'Payment not confirmed.',
      reason: result.reason || 'VERIFICATION_FAILED'
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, error: err.message, code: err.code });
    }
    next(err);
  }
});

// POST /api/v1/orders/:id/razorpay/failed - Record gateway failure while keeping order recoverable
router.post('/:id/razorpay/failed', optionalAuth, async (req, res, next) => {
  try {
    const order = await findOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const checkoutToken = req.body?.checkoutToken || req.get('x-checkout-token');
    if (!canAccessOrderForPayment(order, req, checkoutToken)) {
      return res.status(403).json({ error: 'Unauthorized access to order.' });
    }
    if (['PAID', 'PAYMENT_VERIFIED', 'REFUNDED'].includes(order.paymentStatus)) {
      return res.json({ order: sanitizeOrderResponse(order) });
    }

    const { paymentId, reason, code } = req.body || {};
    const updated = await updateOrder(order.id, {
      paymentStatus: 'FAILED',
      paymentGatewayStatus: 'failed',
      razorpayPaymentId: paymentId || order.razorpayPaymentId,
      paymentFailureReason: String(reason || 'Checkout payment failed').slice(0, 300),
      paymentMeta: {
        ...(order.paymentMeta || {}),
        errorCode: code || null
      }
    });

    res.json({ order: sanitizeOrderResponse(updated) });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/orders/:id/razorpay/reconcile - Reconcile order status directly from Razorpay
router.post('/:id/razorpay/reconcile', optionalAuth, async (req, res, next) => {
  try {
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        error: 'Razorpay credentials are not configured.',
        code: 'RAZORPAY_NOT_CONFIGURED'
      });
    }
    const order = await findOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const checkoutToken = req.body?.checkoutToken || req.get('x-checkout-token');
    if (!canAccessOrderForPayment(order, req, checkoutToken)) {
      return res.status(403).json({ error: 'Unauthorized access to order.' });
    }
    if (['PAID', 'PAYMENT_VERIFIED'].includes(order.paymentStatus)) {
      return res.json({ reconciled: true, paid: true, order: sanitizeOrderResponse(order) });
    }
    if (!order.razorpayOrderId) {
      return res.status(400).json({ error: 'Order does not have a Razorpay order reference.' });
    }

    const gwStatus = await RazorpayService.reconcileOrderWithGateway({
      razorpayOrderId: order.razorpayOrderId,
      expectedAmountInr: order.total,
      expectedCurrency: order.currency || 'INR'
    });

    if (gwStatus.captured && gwStatus.payment) {
      const { order: updated, transitionedToPaid } = await markOrderPaidAtomically(order.id, {
        gateway: 'RAZORPAY',
        razorpayOrderId: order.razorpayOrderId,
        razorpayPaymentId: gwStatus.payment.id,
        paymentGatewayStatus: 'captured',
        paidAt: new Date().toISOString(),
        paymentMeta: {
          ...(order.paymentMeta || {}),
          method: gwStatus.payment.method || null,
          verifiedVia: 'RECONCILE_POLL'
        }
      });
      if (transitionedToPaid) {
        await deductStockForOrderOnce(updated);
        await maybeAutoCreateShipment(updated);
      }
      return res.json({ reconciled: true, paid: true, order: sanitizeOrderResponse(updated) });
    }

    if (gwStatus.authorized && gwStatus.payment) {
      const updated = await updateOrder(order.id, {
        paymentStatus: 'AUTHORIZED',
        paymentGatewayStatus: 'authorized',
        razorpayPaymentId: gwStatus.payment.id
      });
      return res.status(202).json({
        reconciled: true,
        paid: false,
        pendingCapture: true,
        message: 'Payment is authorized and awaiting capture.',
        order: sanitizeOrderResponse(updated)
      });
    }

    return res.json({
      reconciled: true,
      paid: false,
      status: gwStatus.status,
      order: sanitizeOrderResponse(order)
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message, code: err.code });
    }
    next(err);
  }
});

// POST /api/v1/orders/:id/dynamic-qr - Regenerate or fetch fresh Dynamic UPI QR (access-controlled)
router.post('/:id/dynamic-qr', optionalAuth, async (req, res, next) => {
  try {
    const order = await findOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const checkoutToken = req.body?.checkoutToken || req.get('x-checkout-token');
    if (!canAccessOrderForPayment(order, req, checkoutToken)) {
      return res.status(403).json({ error: 'Unauthorized access to order payment session.' });
    }
    if (['PAID', 'PAYMENT_VERIFIED', 'REFUNDED'].includes(order.paymentStatus)) {
      return res.status(400).json({ error: 'This order has already been paid.' });
    }

    const qrData = await DynamicQrService.generateUpiPaymentQr({
      orderId: order.id,
      amount: order.total,
      customNote: `Good Bee Order ${order.id}`
    });

    res.json({ dynamicQr: qrData });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/orders/:id/verify-qr - Submit UPI UTR for Admin verification (never self-marks PAID)
router.post('/:id/verify-qr', optionalAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const rawUpiRef = req.body?.upiRef;
    const checkoutToken = req.body?.checkoutToken || req.get('x-checkout-token');
    const existing = await findOrder(id);

    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (!canAccessOrderForPayment(existing, req, checkoutToken)) {
      return res.status(403).json({ error: 'Unauthorized access to order payment session.' });
    }
    if (['PAID', 'PAYMENT_VERIFIED'].includes(existing.paymentStatus)) {
      return res.json({
        success: true,
        verified: true,
        alreadyPaid: true,
        message: 'Payment already verified for this order.',
        order: sanitizeOrderResponse(existing)
      });
    }

    const cleanUpiRef = String(rawUpiRef || '').trim();
    if (!/^[a-zA-Z0-9._-]{6,64}$/.test(cleanUpiRef)) {
      return res.status(400).json({
        error: 'Please enter a valid UPI Transaction ID / UTR (6–64 alphanumeric characters).'
      });
    }

    const updated = await updateOrder(existing.id, {
      gateway: 'UPI_QR',
      paymentStatus: 'PENDING_VERIFICATION',
      paymentGatewayStatus: 'pending_verification',
      upiRef: cleanUpiRef,
      orderStatus: ORDER_STATUS.PENDING_PAYMENT,
      paymentFailureReason: null,
      paymentMeta: {
        ...(existing.paymentMeta || {}),
        utrSubmittedAt: new Date().toISOString(),
        verificationState: 'AWAITING_ADMIN_CONFIRMATION'
      }
    });

    res.status(202).json({
      success: true,
      verified: false,
      pendingVerification: true,
      message: 'UPI transaction reference submitted. Our team will confirm receipt and verify your order shortly.',
      order: sanitizeOrderResponse(updated)
    });
  } catch (err) {
    next(err);
  }
});

export default router;
