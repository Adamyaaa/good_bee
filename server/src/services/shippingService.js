import crypto from 'crypto';
import { ORDER_STATUS } from '../config/constants.js';

const DEFAULT_API_BASE = 'https://apiv2.shiprocket.in/v1/external';
const TOKEN_TTL_MS = 8 * 24 * 60 * 60 * 1000; // Refresh before Shiprocket's 10-day token expiry

let fetchOverride = null;
let cachedToken = null;
let cachedTokenExpiresAt = 0;

/**
 * Allows automated unit tests to inject a deterministic fetch implementation.
 */
export function setShippingFetchForTesting(mockFetch) {
  fetchOverride = mockFetch;
  cachedToken = null;
  cachedTokenExpiresAt = 0;
}

export function clearShippingTokenCache() {
  cachedToken = null;
  cachedTokenExpiresAt = 0;
}

function getFetch() {
  return fetchOverride || globalThis.fetch;
}

export function getShippingCredentials() {
  const email = String(process.env.SHIPROCKET_EMAIL || '').trim();
  const password = String(process.env.SHIPROCKET_PASSWORD || '').trim();
  const pickupLocation = String(process.env.SHIPROCKET_PICKUP_LOCATION || 'Primary').trim();
  const pickupPincode = String(process.env.SHIPROCKET_PICKUP_PINCODE || '').replace(/\D/g, '').slice(0, 6);
  const webhookToken = String(process.env.SHIPROCKET_WEBHOOK_TOKEN || '').trim();
  const autoCreate = String(process.env.SHIPROCKET_AUTO_CREATE || '').trim().toLowerCase() === 'true';
  const apiBase = String(process.env.SHIPROCKET_API_BASE || DEFAULT_API_BASE).trim().replace(/\/+$/, '');

  const defaultWeightKg = Math.max(0.05, Number(process.env.SHIPROCKET_DEFAULT_WEIGHT_KG) || 0.5);
  const defaultLengthCm = Math.max(1, Number(process.env.SHIPROCKET_DEFAULT_LENGTH_CM) || 15);
  const defaultBreadthCm = Math.max(1, Number(process.env.SHIPROCKET_DEFAULT_BREADTH_CM) || 12);
  const defaultHeightCm = Math.max(1, Number(process.env.SHIPROCKET_DEFAULT_HEIGHT_CM) || 10);

  return {
    email,
    password,
    pickupLocation,
    pickupPincode,
    webhookToken,
    autoCreate,
    apiBase,
    defaultWeightKg,
    defaultLengthCm,
    defaultBreadthCm,
    defaultHeightCm
  };
}

export function isShippingConfigured() {
  const { email, password } = getShippingCredentials();
  return Boolean(email && password);
}

/**
 * Internal admin-only readiness summary (never exposed on public storefront endpoints).
 */
export function getShippingAdminStatus() {
  const creds = getShippingCredentials();
  const configured = Boolean(creds.email && creds.password);
  return {
    configured,
    pickupLocation: configured ? creds.pickupLocation : null,
    pickupPincodeConfigured: Boolean(creds.pickupPincode),
    webhookConfigured: Boolean(creds.webhookToken),
    autoCreate: creds.autoCreate
  };
}

export function verifyShippingWebhookToken(receivedToken) {
  const { webhookToken } = getShippingCredentials();
  if (!webhookToken || typeof receivedToken !== 'string' || !receivedToken.trim()) {
    return false;
  }
  const a = Buffer.from(webhookToken, 'utf8');
  const b = Buffer.from(receivedToken.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function scrubVendorBranding(text) {
  if (!text) return '';
  return String(text)
    .replace(/shiprocket/gi, 'courier partner')
    .replace(/https?:\/\/[^\s]*shiprocket[^\s]*/gi, '')
    .trim();
}

function normalizeTenDigitPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length > 10) return digits.slice(-10);
  return '';
}

function splitFullName(fullName) {
  const parts = String(fullName || 'Customer').trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0] || 'Customer';
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : '-';
  return { firstName, lastName };
}

function formatCarrierDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function authenticate(forceRefresh = false) {
  if (!forceRefresh && cachedToken && Date.now() < cachedTokenExpiresAt) {
    return cachedToken;
  }

  const { email, password, apiBase } = getShippingCredentials();
  if (!email || !password) {
    const err = new Error('Shipping fulfillment credentials are not configured on the server.');
    err.statusCode = 503;
    err.code = 'SHIPPING_NOT_CONFIGURED';
    throw err;
  }

  const res = await getFetch()(`${apiBase}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) {
    const err = new Error(scrubVendorBranding(data.message || data.error) || 'Failed to authenticate with shipping provider.');
    err.statusCode = 502;
    err.code = 'SHIPPING_AUTH_FAILED';
    throw err;
  }

  cachedToken = data.token;
  cachedTokenExpiresAt = Date.now() + TOKEN_TTL_MS;
  return cachedToken;
}

async function carrierRequest(path, { method = 'GET', body = null, queryParams = null } = {}, retryOn401 = true) {
  const { apiBase } = getShippingCredentials();
  const token = await authenticate(false);

  const url = new URL(`${apiBase}${path}`);
  if (queryParams) {
    for (const [k, v] of Object.entries(queryParams)) {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    }
  }

  const res = await getFetch()(url.toString(), {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });

  if (res.status === 401 && retryOn401) {
    await authenticate(true);
    return carrierRequest(path, { method, body, queryParams }, false);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = scrubVendorBranding(data.message || data.error || (data.errors ? JSON.stringify(data.errors) : ''));
    const err = new Error(msg || `Shipping provider request failed (HTTP ${res.status}).`);
    err.statusCode = res.status >= 400 && res.status < 500 ? 400 : 502;
    err.code = 'SHIPPING_API_ERROR';
    throw err;
  }
  return data;
}

export function mapCarrierStatusToOrderStatus(rawStatus, statusId = null) {
  const code = statusId !== null && statusId !== undefined ? Number(statusId) : null;
  if (code === 7) return ORDER_STATUS.DELIVERED;
  if (code === 8 || code === 9 || code === 10 || code === 12) return ORDER_STATUS.CANCELLED;
  if ([6, 17, 18, 19, 20, 21, 22, 38, 42].includes(code)) return ORDER_STATUS.SHIPPED;

  const s = String(rawStatus || '').trim().toUpperCase();
  if (!s) return null;
  if (s.includes('DELIVERED') && !s.includes('UNDELIVERED') && !s.includes('RTO')) {
    return ORDER_STATUS.DELIVERED;
  }
  if (s.includes('CANCELLED') || s.includes('CANCELED') || s.includes('RTO DELIVERED') || s.includes('LOST')) {
    return ORDER_STATUS.CANCELLED;
  }
  if (
    s.includes('SHIPPED') ||
    s.includes('TRANSIT') ||
    s.includes('OUT FOR DELIVERY') ||
    s.includes('PICKED UP') ||
    s.includes('DISPATCHED') ||
    s.includes('REACHED AT DESTINATION')
  ) {
    return ORDER_STATUS.SHIPPED;
  }
  return ORDER_STATUS.PROCESSING;
}

export function sanitizeTrackingEvents(rawScans = []) {
  if (!Array.isArray(rawScans)) return [];
  return rawScans
    .map((scan) => ({
      status: scrubVendorBranding(scan?.['sr-status-label'] || scan?.status || scan?.activity || ''),
      activity: scrubVendorBranding(scan?.activity || scan?.status || ''),
      location: scrubVendorBranding(scan?.location || ''),
      timestamp: scan?.date || scan?.timestamp || null
    }))
    .filter((e) => e.activity || e.status)
    .slice(0, 25);
}

export function buildCarrierOrderPayload(order) {
  const creds = getShippingCredentials();
  const addr = typeof order.shippingAddress === 'object' && order.shippingAddress ? order.shippingAddress : {};
  const { firstName, lastName } = splitFullName(order.customerName);
  const phone = normalizeTenDigitPhone(order.customerPhone || addr.phone);
  const pincode = String(addr.pincode || '').replace(/\D/g, '').slice(0, 6);
  const street = String(addr.street || addr.address || addr.line1 || '').trim();
  const city = String(addr.city || '').trim();
  const state = String(addr.state || '').trim();

  if (!street || !city || !state || !/^[1-9][0-9]{5}$/.test(pincode) || phone.length !== 10) {
    const err = new Error('Order is missing a complete shipping address (street, city, state, 6-digit pincode) or 10-digit phone number.');
    err.statusCode = 400;
    err.code = 'INVALID_SHIPPING_ADDRESS';
    throw err;
  }

  const isCod = ['COD', 'CASH_ON_DELIVERY'].includes(String(order.paymentMethod || '').toUpperCase());
  const orderItems = (Array.isArray(order.items) ? order.items : []).map((item, idx) => ({
    name: String(item.title || item.name || `Good Bee Product ${idx + 1}`).slice(0, 120),
    sku: String(item.sku || item.productId || item.id || `GB-ITEM-${idx + 1}`).slice(0, 50),
    units: Math.max(1, parseInt(item.quantity ?? 1, 10) || 1),
    selling_price: Math.max(0, Number(item.price || 0)),
    discount: 0,
    tax: 0
  }));

  if (orderItems.length === 0) {
    const err = new Error('Order has no items to ship.');
    err.statusCode = 400;
    throw err;
  }

  const itemsSubtotal = orderItems.reduce((sum, i) => sum + i.selling_price * i.units, 0);

  return {
    order_id: order.id,
    order_date: formatCarrierDate(order.createdAt || new Date()),
    pickup_location: creds.pickupLocation,
    billing_customer_name: firstName,
    billing_last_name: lastName,
    billing_address: street.slice(0, 190),
    billing_city: city,
    billing_pincode: pincode,
    billing_state: state,
    billing_country: 'India',
    billing_email: String(order.customerEmail || 'care@goodbee.online').trim(),
    billing_phone: phone,
    shipping_is_billing: true,
    order_items: orderItems,
    payment_method: isCod ? 'COD' : 'Prepaid',
    shipping_charges: Math.max(0, Number(order.shipping || 0)),
    giftwrap_charges: 0,
    transaction_charges: 0,
    total_discount: Math.max(0, Number(order.discount || 0)),
    sub_total: itemsSubtotal || Number(order.subtotal || order.total || 0),
    length: creds.defaultLengthCm,
    breadth: creds.defaultBreadthCm,
    height: creds.defaultHeightCm,
    weight: creds.defaultWeightKg
  };
}

export class ShippingService {
  /**
   * Checks live courier serviceability for a destination pincode.
   * Returns null if unconfigured or missing pickup pincode so callers fall back silently.
   */
  static async checkServiceability({ deliveryPincode, cod = true, weightKg = null }) {
    const creds = getShippingCredentials();
    if (!isShippingConfigured() || !/^[1-9][0-9]{5}$/.test(creds.pickupPincode)) {
      return null;
    }

    const cleanPin = String(deliveryPincode || '').replace(/\D/g, '').slice(0, 6);
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      return null;
    }

    const data = await carrierRequest('/courier/serviceability/', {
      method: 'GET',
      queryParams: {
        pickup_postcode: creds.pickupPincode,
        delivery_postcode: cleanPin,
        cod: cod ? 1 : 0,
        weight: weightKg || creds.defaultWeightKg
      }
    });

    const couriers = Array.isArray(data?.data?.available_courier_companies)
      ? data.data.available_courier_companies
      : [];

    if (couriers.length === 0) {
      return {
        serviceable: false,
        codAvailable: false,
        etaDaysMin: null,
        etaDaysMax: null
      };
    }

    const dayValues = couriers
      .map((c) => parseInt(c.estimated_delivery_days, 10))
      .filter((n) => Number.isFinite(n) && n > 0);
    const minDays = dayValues.length > 0 ? Math.min(...dayValues) : 3;
    const maxDays = dayValues.length > 0 ? Math.max(minDays + 1, Math.min(...dayValues) + 2) : 5;
    const codAvailable = couriers.some((c) => Number(c.cod) === 1);
    const sample = couriers[0];

    return {
      serviceable: true,
      codAvailable,
      city: sample?.city || null,
      state: sample?.state || null,
      etaDaysMin: minDays,
      etaDaysMax: maxDays,
      etaLabel: minDays <= 2 ? `Express ${minDays}–${maxDays} Days` : `Est. ${minDays}–${maxDays} Business Days`
    };
  }

  static async createShipmentOrder(order) {
    const payload = buildCarrierOrderPayload(order);
    const data = await carrierRequest('/orders/create/adhoc', {
      method: 'POST',
      body: payload
    });

    return {
      shippingProvider: 'SHIPROCKET',
      shippingOrderId: data.order_id ? String(data.order_id) : null,
      shippingShipmentId: data.shipment_id ? String(data.shipment_id) : null,
      shippingStatus: scrubVendorBranding(data.status || 'NEW') || 'NEW',
      awbCode: data.awb_code ? String(data.awb_code) : null,
      courierName: data.courier_name ? scrubVendorBranding(data.courier_name) : null
    };
  }

  static async assignCourierAndSchedulePickup({ shipmentId, courierId = null }) {
    if (!shipmentId) {
      const err = new Error('Shipment must be created before assigning a courier.');
      err.statusCode = 400;
      throw err;
    }

    const awbBody = { shipment_id: Number(shipmentId) || shipmentId };
    if (courierId) awbBody.courier_id = Number(courierId) || courierId;

    const awbRes = await carrierRequest('/courier/assign/awb', {
      method: 'POST',
      body: awbBody
    });

    const awbData = awbRes?.response?.data || awbRes?.data || awbRes || {};
    const awbCode = awbData.awb_code ? String(awbData.awb_code) : null;
    const courierName = awbData.courier_name ? scrubVendorBranding(awbData.courier_name) : null;

    if (!awbCode) {
      const err = new Error(scrubVendorBranding(awbRes?.message) || 'Courier partner could not assign an AWB yet. Check wallet balance and pickup address.');
      err.statusCode = 502;
      throw err;
    }

    let pickupScheduled = false;
    try {
      await carrierRequest('/courier/generate/pickup', {
        method: 'POST',
        body: { shipment_id: [Number(shipmentId) || shipmentId] }
      });
      pickupScheduled = true;
    } catch {
      pickupScheduled = false;
    }

    return {
      awbCode,
      courierName,
      shippingStatus: pickupScheduled ? 'PICKUP_SCHEDULED' : 'AWB_ASSIGNED',
      pickupScheduled
    };
  }

  static async generateLabel({ shipmentId }) {
    if (!shipmentId) {
      const err = new Error('Shipment must be created before generating a shipping label.');
      err.statusCode = 400;
      throw err;
    }

    const res = await carrierRequest('/courier/generate/label', {
      method: 'POST',
      body: { shipment_id: [Number(shipmentId) || shipmentId] }
    });

    const labelUrl = res?.label_url || null;
    if (!labelUrl) {
      const err = new Error(scrubVendorBranding(res?.message) || 'Label is not ready yet. Ensure a courier AWB is assigned.');
      err.statusCode = 400;
      throw err;
    }
    return { labelUrl };
  }

  static async trackByAwb({ awbCode }) {
    if (!awbCode) {
      const err = new Error('No AWB tracking number assigned to this order yet.');
      err.statusCode = 400;
      throw err;
    }

    const res = await carrierRequest(`/courier/track/awb/${encodeURIComponent(awbCode)}`, {
      method: 'GET'
    });

    const td = res?.tracking_data || {};
    const shipmentTrack = Array.isArray(td.shipment_track) ? td.shipment_track[0] || {} : {};
    const rawStatus = shipmentTrack.current_status || td.shipment_status || '';
    const events = sanitizeTrackingEvents(td.shipment_track_activities || []);
    const etd = shipmentTrack.edd || shipmentTrack.etd || null;

    return {
      courierName: shipmentTrack.courier_name ? scrubVendorBranding(shipmentTrack.courier_name) : null,
      shippingStatus: scrubVendorBranding(String(rawStatus || '')) || null,
      orderStatus: mapCarrierStatusToOrderStatus(rawStatus, td.shipment_status),
      estimatedDelivery: etd ? String(etd) : null,
      trackingEvents: events
    };
  }

  static async cancelOrders({ shippingOrderIds = [] }) {
    const ids = shippingOrderIds.filter(Boolean).map((id) => Number(id) || id);
    if (ids.length === 0) {
      const err = new Error('No shipment order ID found to cancel.');
      err.statusCode = 400;
      throw err;
    }
    await carrierRequest('/orders/cancel', {
      method: 'POST',
      body: { ids }
    });
    return { cancelled: true };
  }
}
