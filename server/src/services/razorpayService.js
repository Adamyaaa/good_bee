import crypto from 'crypto';
import Razorpay from 'razorpay';

let clientOverride = null;

/**
 * Allows automated tests to inject a deterministic Razorpay SDK mock client.
 */
export function setRazorpayClientForTesting(mockClient) {
  clientOverride = mockClient;
}

export function getRazorpayCredentials() {
  const keyId = String(process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = String(process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  return { keyId, keySecret, webhookSecret };
}

export function isRazorpayConfigured() {
  const { keyId, keySecret } = getRazorpayCredentials();
  return Boolean(keyId && keySecret);
}

export function getRazorpayMode(keyId = getRazorpayCredentials().keyId) {
  if (!keyId) return 'unconfigured';
  if (keyId.startsWith('rzp_live_')) return 'live';
  if (keyId.startsWith('rzp_test_')) return 'test';
  return 'custom';
}

export function getRazorpayPublicStatus() {
  const { keyId, keySecret, webhookSecret } = getRazorpayCredentials();
  const configured = Boolean(keyId && keySecret);
  return {
    configured,
    mode: configured ? getRazorpayMode(keyId) : 'unconfigured',
    keyId: configured ? keyId : null,
    webhookConfigured: Boolean(webhookSecret)
  };
}

function getRazorpayClient() {
  if (clientOverride) return clientOverride;
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    const err = new Error(
      'Razorpay credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.'
    );
    err.statusCode = 503;
    err.code = 'RAZORPAY_NOT_CONFIGURED';
    throw err;
  }
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret
  });
}

export function verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const { keySecret } = getRazorpayCredentials();
  if (!keySecret) return false;
  if (
    typeof razorpayOrderId !== 'string' ||
    typeof razorpayPaymentId !== 'string' ||
    typeof razorpaySignature !== 'string' ||
    !razorpayOrderId.trim() ||
    !razorpayPaymentId.trim() ||
    !/^[a-f0-9]{64}$/i.test(razorpaySignature)
  ) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest();
  const received = Buffer.from(razorpaySignature, 'hex');

  if (expected.length !== received.length) return false;
  return crypto.timingSafeEqual(expected, received);
}

export function verifyWebhookSignature(rawBody, signatureHeader) {
  const { webhookSecret } = getRazorpayCredentials();
  if (!webhookSecret) return false;
  if (!rawBody || typeof signatureHeader !== 'string' || !/^[a-f0-9]{64}$/i.test(signatureHeader)) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest();
  const received = Buffer.from(signatureHeader, 'hex');

  if (expected.length !== received.length) return false;
  return crypto.timingSafeEqual(expected, received);
}

export class RazorpayService {
  static async createOrder({ amountInr, currency = 'INR', receipt, notes = {} }) {
    const { keyId } = getRazorpayCredentials();
    const client = getRazorpayClient();

    const amountPaise = Math.round(Number(amountInr) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      const err = new Error('Razorpay requires an order total of at least ₹1.00 (100 paise).');
      err.statusCode = 400;
      throw err;
    }

    const rzpOrder = await client.orders.create({
      amount: amountPaise,
      currency: String(currency || 'INR').toUpperCase(),
      receipt: String(receipt).slice(0, 40),
      notes
    });

    return {
      key: keyId,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      amountInr: Number((Number(rzpOrder.amount) / 100).toFixed(2)),
      currency: rzpOrder.currency,
      status: rzpOrder.status,
      mode: getRazorpayMode(keyId)
    };
  }

  static async fetchAndVerifyPayment({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    expectedAmountInr,
    expectedCurrency = 'INR'
  }) {
    if (!isRazorpayConfigured() && !clientOverride) {
      const err = new Error('Razorpay credentials are not configured on the server.');
      err.statusCode = 503;
      err.code = 'RAZORPAY_NOT_CONFIGURED';
      throw err;
    }

    const validSig = verifyCheckoutSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    });
    if (!validSig) {
      return {
        verified: false,
        reason: 'INVALID_SIGNATURE',
        message: 'Invalid Razorpay payment signature.'
      };
    }

    const client = getRazorpayClient();
    const payment = await client.payments.fetch(razorpayPaymentId);
    const expectedPaise = Math.round(Number(expectedAmountInr) * 100);
    const expectedCur = String(expectedCurrency || 'INR').toUpperCase();

    if (
      !payment ||
      payment.order_id !== razorpayOrderId ||
      Number(payment.amount) !== expectedPaise ||
      String(payment.currency || '').toUpperCase() !== expectedCur
    ) {
      return {
        verified: false,
        reason: 'PAYMENT_MISMATCH',
        message: 'Payment amount, currency, or order reference did not match.',
        payment
      };
    }

    if (payment.status === 'captured') {
      return {
        verified: true,
        pendingCapture: false,
        gatewayStatus: 'captured',
        payment
      };
    }

    if (payment.status === 'authorized') {
      return {
        verified: false,
        pendingCapture: true,
        gatewayStatus: 'authorized',
        message: 'Payment is authorized by the bank and awaiting capture.',
        payment
      };
    }

    return {
      verified: false,
      pendingCapture: false,
      gatewayStatus: payment.status || 'failed',
      reason: 'NOT_CAPTURED',
      message: `Payment not confirmed (status: ${payment.status || 'unknown'}).`,
      payment
    };
  }

  static async reconcileOrderWithGateway({
    razorpayOrderId,
    expectedAmountInr,
    expectedCurrency = 'INR'
  }) {
    if (!razorpayOrderId) {
      return { captured: false, authorized: false, status: 'NO_GATEWAY_ORDER' };
    }
    const client = getRazorpayClient();
    const expectedPaise = Math.round(Number(expectedAmountInr) * 100);
    const expectedCur = String(expectedCurrency || 'INR').toUpperCase();

    const response = await client.orders.fetchPayments(razorpayOrderId);
    const payments = Array.isArray(response?.items) ? response.items : [];

    const matchingPayments = payments.filter(
      (p) =>
        p &&
        p.order_id === razorpayOrderId &&
        Number(p.amount) === expectedPaise &&
        String(p.currency || '').toUpperCase() === expectedCur
    );

    const captured = matchingPayments.find((p) => p.status === 'captured');
    if (captured) {
      return { captured: true, authorized: false, payment: captured };
    }

    const authorized = matchingPayments.find((p) => p.status === 'authorized');
    if (authorized) {
      return { captured: false, authorized: true, payment: authorized };
    }

    const latest = matchingPayments[0] || payments[0] || null;
    return {
      captured: false,
      authorized: false,
      status: latest?.status || 'created',
      payment: latest
    };
  }

  static async refundPayment({ razorpayPaymentId, amountInr = null, notes = {} }) {
    if (!razorpayPaymentId) {
      const err = new Error('Razorpay payment ID is required to issue a refund.');
      err.statusCode = 400;
      throw err;
    }
    const client = getRazorpayClient();
    const payload = { notes };
    if (amountInr !== null && amountInr !== undefined && Number(amountInr) > 0) {
      payload.amount = Math.round(Number(amountInr) * 100);
    }
    return client.payments.refund(razorpayPaymentId, payload);
  }
}
