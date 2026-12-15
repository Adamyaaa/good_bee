import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import express from 'express';

import orderRoutes from '../src/routes/order.routes.js';
import configRoutes from '../src/routes/config.routes.js';
import adminRoutes from '../src/routes/admin.routes.js';
import { signToken } from '../src/middleware/auth.js';
import { store } from '../src/db/store.js';
import { setRazorpayClientForTesting } from '../src/services/razorpayService.js';

const TEST_KEY_ID = 'rzp_test_goodbee_demo123';
const TEST_KEY_SECRET = 'goodbee_test_secret_abc987';
const TEST_WEBHOOK_SECRET = 'goodbee_webhook_secret_xyz456';

function signCheckout(orderId, paymentId, secret = TEST_KEY_SECRET) {
  return crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

function signWebhook(rawBodyString, secret = TEST_WEBHOOK_SECRET) {
  return crypto
    .createHmac('sha256', secret)
    .update(rawBodyString)
    .digest('hex');
}

function buildTestApp() {
  const app = express();
  app.use(
    express.json({
      limit: '5mb',
      verify: (req, res, buf) => {
        if (req.originalUrl && req.originalUrl.includes('/razorpay/webhook')) {
          req.rawBody = buf;
        }
      }
    })
  );
  app.use('/api/v1/orders', orderRoutes);
  app.use('/api/v1/config', configRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use((err, req, res, next) => {
    res.status(err.statusCode || 500).json({ error: err.message });
  });
  return app;
}

async function startTestServer() {
  const app = buildTestApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return {
    server,
    baseUrl: `http://127.0.0.1:${addr.port}`
  };
}

function makeFakeRazorpayClient() {
  const state = {
    seq: 1,
    orders: new Map(),
    payments: new Map(),
    refunds: new Map(),
    lastCreatePayload: null
  };

  const client = {
    state,
    orders: {
      create: async (payload) => {
        state.lastCreatePayload = payload;
        const id = `order_rzp_${state.seq++}`;
        const rec = {
          id,
          amount: payload.amount,
          currency: payload.currency,
          receipt: payload.receipt,
          status: 'created',
          notes: payload.notes || {}
        };
        state.orders.set(id, rec);
        return rec;
      },
      fetchPayments: async (razorpayOrderId) => {
        const items = [];
        for (const p of state.payments.values()) {
          if (p.order_id === razorpayOrderId) items.push(p);
        }
        return { entity: 'collection', count: items.length, items };
      }
    },
    payments: {
      fetch: async (paymentId) => {
        const found = state.payments.get(paymentId);
        if (!found) {
          throw new Error(`Payment not found: ${paymentId}`);
        }
        return found;
      },
      refund: async (paymentId, payload = {}) => {
        const payment = state.payments.get(paymentId);
        if (!payment) throw new Error('Payment missing');
        const refundId = `rfnd_${state.seq++}`;
        const refund = {
          id: refundId,
          payment_id: paymentId,
          amount: payload.amount || payment.amount,
          currency: payment.currency,
          status: 'processed',
          notes: payload.notes || {}
        };
        state.refunds.set(refundId, refund);
        return refund;
      }
    }
  };

  return client;
}

test('Razorpay integration QA checklist (config, pricing, verify, auth, webhooks, reconcile, refunds)', async (t) => {
  const { server, baseUrl } = await startTestServer();
  const fakeRzp = makeFakeRazorpayClient();

  const savedEnv = {
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET
  };

  const adminUser = store.users.find((u) => u.role === 'ADMIN');
  const customerUser = store.users.find((u) => u.role === 'CUSTOMER') || {
    id: 'usr_customer_test_1',
    name: 'Customer One',
    email: 'customer@goodbee.com',
    role: 'CUSTOMER'
  };
  if (!store.users.find((u) => u.id === customerUser.id)) {
    store.users.push(customerUser);
  }
  const secondCustomer = {
    id: 'usr_customer_test_2',
    name: 'Customer Two',
    email: 'other@goodbee.com',
    role: 'CUSTOMER'
  };
  store.users.push(secondCustomer);

  const adminToken = signToken(adminUser);
  const customerToken = signToken(customerUser);
  const secondCustomerToken = signToken(secondCustomer);

  const targetProduct = store.products[0];
  assert.ok(targetProduct, 'Catalog must contain a test product');
  const initialStock = targetProduct.stock;

  t.after(async () => {
    setRazorpayClientForTesting(null);
    process.env.RAZORPAY_KEY_ID = savedEnv.RAZORPAY_KEY_ID || '';
    process.env.RAZORPAY_KEY_SECRET = savedEnv.RAZORPAY_KEY_SECRET || '';
    process.env.RAZORPAY_WEBHOOK_SECRET = savedEnv.RAZORPAY_WEBHOOK_SECRET || '';
    targetProduct.stock = initialStock;
    await new Promise((resolve) => server.close(resolve));
  });

  await t.test('1. Unconfigured credentials return clean status without crashing or exposing secrets', async () => {
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    setRazorpayClientForTesting(null);

    const cfgRes = await fetch(`${baseUrl}/api/v1/config/public`);
    assert.equal(cfgRes.status, 200);
    const cfg = await cfgRes.json();
    assert.equal(cfg.payment.razorpay.configured, false);
    assert.equal(cfg.payment.razorpay.mode, 'unconfigured');
    assert.equal(cfg.payment.razorpay.keyId, null);

    const orderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: targetProduct.id, quantity: 1 }],
        customerName: 'Guest Tester',
        customerEmail: 'guest@example.com',
        customerPhone: '+919900112233',
        paymentMethod: 'RAZORPAY'
      })
    });
    assert.equal(orderRes.status, 503);
    const orderData = await orderRes.json();
    assert.equal(orderData.code, 'RAZORPAY_NOT_CONFIGURED');
  });

  // Configure test credentials + mock SDK client for remaining tests
  process.env.RAZORPAY_KEY_ID = TEST_KEY_ID;
  process.env.RAZORPAY_KEY_SECRET = TEST_KEY_SECRET;
  process.env.RAZORPAY_WEBHOOK_SECRET = TEST_WEBHOOK_SECRET;
  setRazorpayClientForTesting(fakeRzp);

  await t.test('2. Public config exposes keyId and test mode, never keySecret', async () => {
    const cfgRes = await fetch(`${baseUrl}/api/v1/config/public`);
    assert.equal(cfgRes.status, 200);
    const bodyText = await cfgRes.text();
    assert.equal(bodyText.includes(TEST_KEY_SECRET), false);
    assert.equal(bodyText.includes(TEST_WEBHOOK_SECRET), false);
    const cfg = JSON.parse(bodyText);
    assert.equal(cfg.payment.razorpay.configured, true);
    assert.equal(cfg.payment.razorpay.mode, 'test');
    assert.equal(cfg.payment.razorpay.keyId, TEST_KEY_ID);
    assert.equal(cfg.payment.razorpay.webhookConfigured, true);
  });

  await t.test('3. Order creation ignores client-tampered price/discount and computes server total in paise', async () => {
    const expectedSubtotal = targetProduct.price * 2;
    const expectedShipping = expectedSubtotal >= 999 ? 0 : 99;
    const expectedTotal = expectedSubtotal + expectedShipping;

    const res = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        items: [{ productId: targetProduct.id, price: 1, quantity: 2 }],
        discount: 99999,
        total: 1,
        customerName: 'Tamper Check',
        customerEmail: 'customer@goodbee.com',
        customerPhone: '+919876543204',
        shippingAddress: { street: '12 Main Rd', city: 'Mumbai', state: 'Maharashtra', pincode: '400001' },
        paymentMethod: 'RAZORPAY'
      })
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.order.total, expectedTotal);
    assert.equal(data.order.discount, 0);
    assert.equal(data.razorpay.amount, expectedTotal * 100);
    assert.equal(data.razorpay.currency, 'INR');
    assert.equal(data.razorpay.mode, 'test');
  });

  await t.test('4. Signature verification, mismatched amount, unauthorized access, and single stock deduction', async () => {
    const stockBefore = targetProduct.stock;
    const createRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        items: [{ productId: targetProduct.id, quantity: 2 }],
        customerName: 'Customer One',
        customerEmail: 'customer@goodbee.com',
        customerPhone: '+919876543204',
        paymentMethod: 'RAZORPAY'
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    const orderId = created.order.id;
    const rzpOrderId = created.razorpay.orderId;
    const expectedPaise = created.razorpay.amount;

    // 4a. Unauthorized customer cannot verify or create retry order
    const unauthRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secondCustomerToken}`
      },
      body: JSON.stringify({
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: 'pay_unauth_1',
        razorpay_signature: signCheckout(rzpOrderId, 'pay_unauth_1')
      })
    });
    assert.equal(unauthRes.status, 403);

    // 4b. Invalid signature is rejected
    fakeRzp.state.payments.set('pay_bad_sig', {
      id: 'pay_bad_sig',
      order_id: rzpOrderId,
      amount: expectedPaise,
      currency: 'INR',
      status: 'captured'
    });
    const badSigRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: 'pay_bad_sig',
        razorpay_signature: '0'.repeat(64)
      })
    });
    assert.equal(badSigRes.status, 400);
    assert.equal(targetProduct.stock, stockBefore);

    // 4c. Mismatched amount is rejected even with valid signature
    fakeRzp.state.payments.set('pay_mismatch_amt', {
      id: 'pay_mismatch_amt',
      order_id: rzpOrderId,
      amount: 100, // INR 1 instead of full total
      currency: 'INR',
      status: 'captured'
    });
    const mismatchRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: 'pay_mismatch_amt',
        razorpay_signature: signCheckout(rzpOrderId, 'pay_mismatch_amt')
      })
    });
    assert.equal(mismatchRes.status, 400);
    assert.equal(targetProduct.stock, stockBefore);

    // 4d. Cancelled checkout / retry reuses existing Razorpay order cleanly
    const retryRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({})
    });
    assert.equal(retryRes.status, 200);
    const retryData = await retryRes.json();
    assert.equal(retryData.razorpay.orderId, rzpOrderId);

    // 4e. Valid captured payment succeeds and deducts stock exactly once
    const validPayId = 'pay_captured_card_001';
    fakeRzp.state.payments.set(validPayId, {
      id: validPayId,
      order_id: rzpOrderId,
      amount: expectedPaise,
      currency: 'INR',
      status: 'captured',
      method: 'card',
      card: { last4: '1007' }
    });
    const verifyRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: validPayId,
        razorpay_signature: signCheckout(rzpOrderId, validPayId)
      })
    });
    assert.equal(verifyRes.status, 200);
    const verified = await verifyRes.json();
    assert.equal(verified.success, true);
    assert.equal(verified.order.paymentStatus, 'PAID');
    assert.equal(verified.order.razorpayPaymentId, validPayId);
    assert.equal(targetProduct.stock, stockBefore - 2);

    // 4f. Duplicate verify call does not double-deduct stock
    const dupVerifyRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: validPayId,
        razorpay_signature: signCheckout(rzpOrderId, validPayId)
      })
    });
    assert.equal(dupVerifyRes.status, 200);
    assert.equal(targetProduct.stock, stockBefore - 2);
  });

  await t.test('5. Authorized-not-captured payment stays pending until captured webhook arrives (and deduplicates)', async () => {
    const stockBefore = targetProduct.stock;
    const createRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: targetProduct.id, quantity: 1 }],
        customerName: 'Guest Patron',
        customerEmail: 'guest@example.com',
        customerPhone: '+919911223344',
        paymentMethod: 'RAZORPAY'
      })
    });
    const created = await createRes.json();
    const orderId = created.order.id;
    const rzpOrderId = created.razorpay.orderId;
    const expectedPaise = created.razorpay.amount;
    const checkoutToken = created.checkoutToken;

    const authPayId = 'pay_upi_auth_only';
    fakeRzp.state.payments.set(authPayId, {
      id: authPayId,
      order_id: rzpOrderId,
      amount: expectedPaise,
      currency: 'INR',
      status: 'authorized',
      method: 'upi',
      vpa: 'success@razorpay'
    });

    const verifyAuthRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: authPayId,
        razorpay_signature: signCheckout(rzpOrderId, authPayId),
        checkoutToken
      })
    });
    assert.equal(verifyAuthRes.status, 202);
    const authData = await verifyAuthRes.json();
    assert.equal(authData.pendingCapture, true);
    assert.equal(authData.order.paymentStatus, 'AUTHORIZED');
    assert.equal(targetProduct.stock, stockBefore);

    // Invalid webhook signature is rejected
    const capturePayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: authPayId,
            order_id: rzpOrderId,
            amount: expectedPaise,
            currency: 'INR',
            status: 'captured',
            method: 'upi'
          }
        }
      }
    });
    const badHookRes = await fetch(`${baseUrl}/api/v1/orders/razorpay/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': 'f'.repeat(64),
        'x-razorpay-event-id': 'evt_capture_1'
      },
      body: capturePayload
    });
    assert.equal(badHookRes.status, 400);
    assert.equal(targetProduct.stock, stockBefore);

    // Valid webhook marks PAID & deducts stock once
    const goodHookRes = await fetch(`${baseUrl}/api/v1/orders/razorpay/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': signWebhook(capturePayload),
        'x-razorpay-event-id': 'evt_capture_1'
      },
      body: capturePayload
    });
    assert.equal(goodHookRes.status, 200);
    const hookBody1 = await goodHookRes.json();
    assert.equal(hookBody1.processed, true);
    assert.equal(targetProduct.stock, stockBefore - 1);

    // Duplicate webhook delivery is deduplicated cleanly
    const dupHookRes = await fetch(`${baseUrl}/api/v1/orders/razorpay/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': signWebhook(capturePayload),
        'x-razorpay-event-id': 'evt_capture_1'
      },
      body: capturePayload
    });
    assert.equal(dupHookRes.status, 200);
    const hookBody2 = await dupHookRes.json();
    assert.equal(hookBody2.duplicate, true);
    assert.equal(targetProduct.stock, stockBefore - 1);
  });

  await t.test('6. Browser closed after payment reconciliation + Admin refund flow', async () => {
    const stockBefore = targetProduct.stock;
    const createRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: targetProduct.id, quantity: 1 }],
        customerName: 'Interrupted Browser Guest',
        customerEmail: 'interrupted@example.com',
        customerPhone: '+919988776655',
        paymentMethod: 'RAZORPAY'
      })
    });
    const created = await createRes.json();
    const orderId = created.order.id;
    const rzpOrderId = created.razorpay.orderId;
    const expectedPaise = created.razorpay.amount;
    const checkoutToken = created.checkoutToken;

    // Customer closes tab right after Razorpay captured payment
    const payId = 'pay_reconcile_999';
    fakeRzp.state.payments.set(payId, {
      id: payId,
      order_id: rzpOrderId,
      amount: expectedPaise,
      currency: 'INR',
      status: 'captured',
      method: 'netbanking'
    });

    const reconcileRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/reconcile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checkoutToken })
    });
    assert.equal(reconcileRes.status, 200);
    const recData = await reconcileRes.json();
    assert.equal(recData.paid, true);
    assert.equal(recData.order.paymentStatus, 'PAID');
    assert.equal(targetProduct.stock, stockBefore - 1);

    // Admin issues full refund via Razorpay
    const refundRes = await fetch(`${baseUrl}/api/v1/admin/orders/${orderId}/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ amount: created.order.total })
    });
    assert.equal(refundRes.status, 200);
    const refundData = await refundRes.json();
    assert.equal(refundData.order.paymentStatus, 'REFUNDED');
    assert.equal(refundData.order.status, 'CANCELLED');
    assert.ok(refundData.order.refundId);
  });

  await t.test('7. Failed payment marks order FAILED without losing order for retry', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: targetProduct.id, quantity: 1 }],
        customerName: 'Retry Guest',
        customerEmail: 'retry@example.com',
        customerPhone: '+919911002200',
        paymentMethod: 'RAZORPAY'
      })
    });
    const created = await createRes.json();
    const orderId = created.order.id;

    const failRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/failed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentId: 'pay_failed_upi',
        reason: 'UPI collect expired (failure@razorpay)',
        code: 'BAD_REQUEST_ERROR',
        checkoutToken: created.checkoutToken
      })
    });
    assert.equal(failRes.status, 200);
    const failData = await failRes.json();
    assert.equal(failData.order.paymentStatus, 'FAILED');

    // Retrying creates a fresh Razorpay order for the same Good Bee order
    const retryRes = await fetch(`${baseUrl}/api/v1/orders/${orderId}/razorpay/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checkoutToken: created.checkoutToken })
    });
    assert.equal(retryRes.status, 200);
    const retryData = await retryRes.json();
    assert.notEqual(retryData.razorpay.orderId, created.razorpay.orderId);
    assert.equal(retryData.order.paymentStatus, 'PENDING_PAYMENT');
  });

  await t.test('8. Valid coupon code discounts total on server and charges exact discounted paise in Razorpay', async () => {
    const qty = Math.max(1, Math.ceil(1600 / targetProduct.price));
    const expectedSubtotal = targetProduct.price * qty;
    const expectedDiscount = Math.round(expectedSubtotal * 0.15);
    const expectedShipping = expectedSubtotal >= 999 ? 0 : 99;
    const expectedTotal = expectedSubtotal - expectedDiscount + expectedShipping;

    const res = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        items: [{ productId: targetProduct.id, quantity: qty }],
        promoterCode: 'PUREBEE15',
        customerName: 'Coupon Tester',
        customerEmail: 'customer@goodbee.com',
        customerPhone: '+919876543204',
        paymentMethod: 'RAZORPAY'
      })
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.order.promoterCode, 'PUREBEE15');
    assert.equal(data.order.discount, expectedDiscount);
    assert.equal(data.order.total, expectedTotal);
    assert.equal(data.razorpay.amount, expectedTotal * 100);
  });
});
