const ACTIVE_SESSION_KEY = 'goodbee_active_abandoned_session';
const ABANDONED_CARTS_KEY = 'goodbee_abandoned_carts';
const SESSION_ID_KEY = 'goodbee_abandoned_session_id';

export function getOrCreateAbandonedSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_ID_KEY);
    if (!id) {
      id = `cart_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      sessionStorage.setItem(SESSION_ID_KEY, id);
    }
    return id;
  } catch {
    return `cart_${Date.now()}`;
  }
}

export function upsertAbandonedCartSession({
  items = [],
  subtotal = 0,
  total = 0,
  customerName = '',
  customerEmail = '',
  customerPhone = '',
  pincode = '',
  city = '',
  state = ''
}) {
  if (!Array.isArray(items) || items.length === 0) return;

  try {
    const sessionId = getOrCreateAbandonedSessionId();
    const existing = JSON.parse(localStorage.getItem(ABANDONED_CARTS_KEY) || '[]');
    const prevMatch = existing.find((c) => c.id === sessionId);

    const sessionRecord = {
      id: sessionId,
      customerName: customerName || prevMatch?.customerName || 'Guest Shopper',
      customerEmail: customerEmail || prevMatch?.customerEmail || '',
      customerPhone: customerPhone || prevMatch?.customerPhone || '',
      items: items.map((it) => ({
        id: it.id || it.product?.id,
        title: it.title || it.product?.title,
        price: it.price || it.product?.price,
        quantity: it.quantity,
        volume: it.volume || it.product?.volume,
        image: it.image || it.product?.image
      })),
      subtotal,
      total,
      pincode: pincode || prevMatch?.pincode || '',
      city: city || prevMatch?.city || '',
      state: state || prevMatch?.state || '',
      abandonedAt: new Date().toISOString(),
      status: 'LEFT_IN_CART'
    };

    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(sessionRecord));

    const filtered = existing.filter((c) => {
      if (c.id === sessionId) return false;
      if (sessionRecord.customerEmail && c.customerEmail === sessionRecord.customerEmail) return false;
      return true;
    });
    localStorage.setItem(ABANDONED_CARTS_KEY, JSON.stringify([sessionRecord, ...filtered.slice(0, 19)]));
  } catch {}
}

export function clearAbandonedCartSession({ email = '', phone = '' } = {}) {
  try {
    const sessionId = sessionStorage.getItem(SESSION_ID_KEY);
    localStorage.removeItem(ACTIVE_SESSION_KEY);
    const existing = JSON.parse(localStorage.getItem(ABANDONED_CARTS_KEY) || '[]');
    const remaining = existing.filter((c) => {
      if (sessionId && c.id === sessionId) return false;
      if (email && c.customerEmail === email) return false;
      if (phone && c.customerPhone === phone) return false;
      return true;
    });
    localStorage.setItem(ABANDONED_CARTS_KEY, JSON.stringify(remaining));
    sessionStorage.removeItem(SESSION_ID_KEY);
  } catch {}
}
