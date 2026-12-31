import { query, isConnected } from './pg.js';
import { store } from './store.js';
import { ORDER_STATUS, PRODUCT_STATUS, ROLES } from '../config/constants.js';

function toIso(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

function parseJson(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

export function mapUserRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role,
    phone: r.phone || '',
    companyName: r.company_name || '',
    labCertId: r.lab_cert_id || '',
    dealerCode: r.dealer_code || '',
    gstNumber: r.gst_number || '',
    tier: r.tier || '',
    commissionMarginPct: r.commission_margin_pct !== null && r.commission_margin_pct !== undefined ? Number(r.commission_margin_pct) : undefined,
    loyaltyPoints: r.loyalty_points || 0,
    referralCode: r.referral_code || '',
    city: r.city || '',
    state: r.state || '',
    pincode: r.pincode || '',
    partnerCode: r.partner_code || '',
    vehicleType: r.vehicle_type || '',
    vehicleNumber: r.vehicle_number || '',
    deliveryZone: r.delivery_zone || '',
    dutyStatus: r.duty_status || 'ON_DUTY',
    totalOrders: r.total_orders || 0,
    totalSpend: r.total_spend !== null && r.total_spend !== undefined ? Number(r.total_spend) : 0,
    earnings: r.earnings !== null && r.earnings !== undefined ? Number(r.earnings) : 0,
    creditLimit: r.credit_limit !== null && r.credit_limit !== undefined ? Number(r.credit_limit) : 250000,
    title: r.title || '',
    addresses: parseJson(r.addresses, []),
    wishlist: parseJson(r.wishlist, []),
    status: r.status || 'ACTIVE',
    createdAt: toIso(r.created_at)
  };
}

export function sanitizeUser(u) {
  if (!u) return null;
  const { password, passwordSecondary, passwordHash, password_hash, ...safe } = u;
  return safe;
}

export function mapProductRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    title: r.title,
    subtitle: r.subtitle || '',
    slug: r.slug,
    sku: r.sku,
    category: r.category,
    concerns: parseJson(r.concerns, []),
    price: Number(r.price),
    mrp: Number(r.mrp),
    volume: r.volume || '',
    rating: r.rating !== null && r.rating !== undefined ? Number(r.rating) : null,
    reviewsCount: r.reviews_count || 0,
    stock: r.stock ?? 0,
    lowStockThreshold: r.low_stock_threshold ?? 10,
    badge: r.badge || '',
    shortDescription: r.short_description || '',
    description: r.description || '',
    ingredients: parseJson(r.ingredients, []),
    ritual: r.ritual || '',
    researchNotes: r.research_notes || '',
    image: r.image,
    gallery: parseJson(r.gallery, r.image ? [r.image] : []),
    fieldPhotos: parseJson(r.field_photos, []),
    fieldVideos: parseJson(r.field_videos, []),
    processingUnitPhotos: parseJson(r.processing_unit_photos, []),
    accreditations: parseJson(r.accreditations, []),
    farmerStory: parseJson(r.farmer_story, null),
    manufacturingProcess: r.manufacturing_process || '',
    productDetails: parseJson(r.product_details, null),
    producerId: r.producer_id || null,
    producerName: r.producer_name || null,
    status: r.status || PRODUCT_STATUS.PUBLISHED,
    createdAt: toIso(r.created_at)
  };
}

export function mapOrderRow(r) {
  if (!r) return null;
  const status = r.order_status || ORDER_STATUS.PROCESSING;
  return {
    id: r.id,
    customerId: r.customer_id,
    customerName: r.customer_name,
    customerEmail: r.customer_email,
    customerPhone: r.customer_phone,
    items: parseJson(r.items, []),
    subtotal: Number(r.subtotal),
    discount: Number(r.discount || 0),
    shipping: Number(r.shipping || 0),
    total: Number(r.total),
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    gateway: r.gateway || null,
    currency: r.currency || 'INR',
    razorpayOrderId: r.razorpay_order_id || null,
    razorpayPaymentId: r.razorpay_payment_id || null,
    razorpaySignature: r.razorpay_signature || null,
    paymentGatewayStatus: r.payment_gateway_status || null,
    paymentFailureReason: r.payment_failure_reason || null,
    refundId: r.refund_id || null,
    refundStatus: r.refund_status || null,
    refundedAmount: Number(r.refunded_amount || 0),
    paymentMeta: parseJson(r.payment_meta, {}),
    upiRef: r.upi_ref,
    orderStatus: status,
    status,
    shippingAddress: parseJson(r.shipping_address, {}),
    shippingProvider: r.shipping_provider || null,
    shippingOrderId: r.shipping_order_id || null,
    shippingShipmentId: r.shipping_shipment_id || null,
    awbCode: r.awb_code || null,
    courierName: r.courier_name || null,
    shippingStatus: r.shipping_status || null,
    shippingLabelUrl: r.shipping_label_url || null,
    estimatedDelivery: r.estimated_delivery || null,
    trackingEvents: parseJson(r.tracking_events, []),
    promoterCode: r.promoter_code,
    promoterId: r.promoter_id,
    dealerId: r.dealer_id,
    paidAt: toIso(r.paid_at),
    deliveredAt: toIso(r.delivered_at),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at)
  };
}

export function mapDealerOrderRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    dealerId: r.dealer_id,
    dealerCode: r.dealer_code,
    dealerName: r.dealer_name,
    items: parseJson(r.items, []),
    totalUnits: r.total_units || 0,
    subtotal: Number(r.subtotal),
    gst: Number(r.gst || 0),
    totalAmount: Number(r.total_amount),
    status: r.status,
    courier: r.courier,
    trackingNo: r.tracking_no,
    paymentTerms: r.payment_terms,
    date: r.date_label || (r.created_at ? new Date(r.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''),
    createdAt: toIso(r.created_at)
  };
}

export function mapSubmissionRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    producerId: r.producer_id,
    producerName: r.producer_name,
    labCertId: r.lab_cert_id || '',
    title: r.title || r.product_name || '',
    category: r.category,
    concerns: parseJson(r.concerns, []),
    price: Number(r.price || 0),
    mrp: Number(r.mrp || 0),
    volume: r.volume || '',
    stock: r.stock ?? 50,
    ingredients: r.ingredients || '',
    description: r.description || '',
    image: r.image || '',
    gallery: parseJson(r.gallery, r.image ? [r.image] : []),
    fieldPhotos: parseJson(r.field_photos, []),
    fieldVideos: parseJson(r.field_videos, []),
    processingUnitPhotos: parseJson(r.processing_unit_photos, []),
    processingUnitVideos: parseJson(r.processing_unit_videos, []),
    accreditations: parseJson(r.accreditations, []),
    farmerStory: parseJson(r.farmer_story, ''),
    lotNumber: r.lot_number || r.batch_lot || '',
    origin: r.origin || r.botanical_origin || '',
    harvestSeason: r.harvest_season || '',
    activePurity: r.active_purity || '',
    coaStatus: r.coa_status || '',
    batchDoc: r.batch_doc || '',
    gcMsReportUrl: r.gc_ms_report_url || '',
    certOfAnalysisUrl: r.cert_of_analysis_url || '',
    manufacturingProcess: r.manufacturing_process || '',
    status: r.status || PRODUCT_STATUS.PENDING_REVIEW,
    adminNotes: r.admin_notes || '',
    submittedAt: toIso(r.submitted_at || r.created_at),
    reviewedAt: toIso(r.reviewed_at)
  };
}

export function mapDeliveryRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    orderId: r.order_id,
    deliveryPartnerId: r.delivery_partner_id,
    deliveryPartnerName: r.delivery_partner_name || '',
    providerType: r.provider_type || 'IN_HOUSE',
    orderPreparationStatus: r.order_preparation_status || 'PREPARING',
    deliveryStatus: r.delivery_status || 'ASSIGNED',
    customerName: r.customer_name || '',
    customerPhone: r.customer_phone || '',
    shippingAddress: parseJson(r.shipping_address, {}),
    pickupLocation: parseJson(r.pickup_location, {}),
    items: parseJson(r.items, []),
    totalAmount: Number(r.total_amount || 0),
    deliveryNotes: r.delivery_notes || '',
    assignedAt: toIso(r.assigned_at),
    readyForPickupAt: toIso(r.ready_for_pickup_at),
    pickedUpAt: toIso(r.picked_up_at),
    outForDeliveryAt: toIso(r.out_for_delivery_at),
    deliveredAt: toIso(r.delivered_at),
    failedAt: toIso(r.failed_at),
    failureReason: r.failure_reason,
    failureRemarks: r.failure_remarks,
    flaggedForAdminReview: Boolean(r.flagged_for_admin_review),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at)
  };
}

// --- Users ---
export async function findUserById(id) {
  if (isConnected()) {
    const res = await query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
    if (res.rows.length > 0) return mapUserRow(res.rows[0]);
    return null;
  }
  return store.users.find((u) => u.id === id) || null;
}

export async function findUserByEmail(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (isConnected()) {
    const res = await query('SELECT * FROM users WHERE LOWER(TRIM(email)) = $1 LIMIT 1', [cleanEmail]);
    if (res.rows.length > 0) return mapUserRow(res.rows[0]);
    return null;
  }
  return store.users.find((u) => (u.email || '').trim().toLowerCase() === cleanEmail) || null;
}

export async function createUser(u) {
  if (isConnected()) {
    await query(
      `INSERT INTO users (
        id, name, email, password_hash, role, phone, company_name, lab_cert_id,
        dealer_code, gst_number, tier, commission_margin_pct, loyalty_points,
        referral_code, city, state, pincode, addresses, wishlist, status
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
      [
        u.id,
        u.name,
        u.email.toLowerCase(),
        u.passwordHash,
        u.role || ROLES.CUSTOMER,
        u.phone || null,
        u.companyName || null,
        u.labCertId || null,
        u.dealerCode || null,
        u.gstNumber || null,
        u.tier || null,
        u.commissionMarginPct ?? 0,
        u.loyaltyPoints ?? 0,
        u.referralCode || null,
        u.city || null,
        u.state || null,
        u.pincode || null,
        JSON.stringify(Array.isArray(u.addresses) ? u.addresses : []),
        JSON.stringify(Array.isArray(u.wishlist) ? u.wishlist : []),
        u.status || 'ACTIVE'
      ]
    );
    return findUserById(u.id);
  }
  store.users.push({
    ...u,
    pincode: u.pincode || '',
    addresses: Array.isArray(u.addresses) ? u.addresses : [],
    wishlist: Array.isArray(u.wishlist) ? u.wishlist : []
  });
  return u;
}

export async function listUsers() {
  if (isConnected()) {
    const res = await query('SELECT * FROM users ORDER BY created_at DESC');
    return res.rows.map((r) => sanitizeUser(mapUserRow(r)));
  }
  return store.users.map(sanitizeUser);
}

export async function updateUserById(id, fields) {
  if (isConnected()) {
    const current = await findUserById(id);
    if (!current) return null;
    const merged = { ...current, ...fields };
    await query(
      `UPDATE users SET
        name = $1, email = $2, role = $3, phone = $4, company_name = $5,
        lab_cert_id = $6, dealer_code = $7, gst_number = $8, tier = $9, commission_margin_pct = $10,
        referral_code = $11, partner_code = $12, title = $13,
        city = $14, state = $15, pincode = $16, addresses = $17, wishlist = $18,
        total_orders = $19, total_spend = $20, credit_limit = $21,
        vehicle_type = $22, vehicle_number = $23,
        delivery_zone = $24, duty_status = $25, status = $26, updated_at = CURRENT_TIMESTAMP
      WHERE id = $27`,
      [
        merged.name,
        merged.email,
        merged.role,
        merged.phone || null,
        merged.companyName || null,
        merged.labCertId || null,
        merged.dealerCode || null,
        merged.gstNumber || null,
        merged.tier || null,
        merged.commissionMarginPct ?? 0,
        merged.referralCode || null,
        merged.partnerCode || null,
        merged.title || null,
        merged.city || null,
        merged.state || null,
        merged.pincode || null,
        JSON.stringify(Array.isArray(merged.addresses) ? merged.addresses : []),
        JSON.stringify(Array.isArray(merged.wishlist) ? merged.wishlist : []),
        merged.totalOrders ?? 0,
        merged.totalSpend ?? 0,
        merged.creditLimit ?? 250000,
        merged.vehicleType || null,
        merged.vehicleNumber || null,
        merged.deliveryZone || null,
        merged.dutyStatus || 'ON_DUTY',
        merged.status || 'ACTIVE',
        id
      ]
    );
    return sanitizeUser(await findUserById(id));
  }
  const idx = store.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  store.users[idx] = { ...store.users[idx], ...fields };
  return sanitizeUser(store.users[idx]);
}

// --- Products & Reviews ---
export async function listProducts(filters = {}) {
  let list;
  if (isConnected()) {
    const res = await query('SELECT * FROM products ORDER BY created_at DESC');
    list = res.rows.map(mapProductRow);
  } else {
    list = [...store.products];
  }

  const { status, category, concern, badge, search, sort } = filters;
  if (status) {
    list = list.filter((p) => (p.status || PRODUCT_STATUS.PUBLISHED) === status);
  }
  if (category && category !== 'All') {
    list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }
  if (concern && concern !== 'All') {
    const q = concern.toLowerCase();
    list = list.filter(
      (p) =>
        p.concerns?.some((c) => c.toLowerCase() === q || c.toLowerCase().includes(q) || q.includes(c.toLowerCase())) ||
        p.category?.toLowerCase() === q
    );
  }
  if (badge) {
    list = list.filter((p) => p.badge && p.badge.toLowerCase() === badge.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase();
    list = list.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.subtitle?.toLowerCase().includes(q) ||
        p.shortDescription?.toLowerCase().includes(q) ||
        p.ingredients?.some((ing) => ing.toLowerCase().includes(q))
    );
  }
  if (sort === 'price_asc' || sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc' || sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else if (sort === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));

  return list;
}

export async function findProduct(idOrSlug) {
  if (isConnected()) {
    const res = await query('SELECT * FROM products WHERE id = $1 OR slug = $1 LIMIT 1', [idOrSlug]);
    return res.rows.length > 0 ? mapProductRow(res.rows[0]) : null;
  }
  return store.products.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || null;
}

export async function createProduct(p) {
  if (isConnected()) {
    await query(
      `INSERT INTO products (
        id, title, subtitle, slug, sku, category, concerns, price, mrp, volume,
        rating, reviews_count, stock, low_stock_threshold, badge, short_description,
        description, ingredients, ritual, research_notes, image, gallery,
        field_photos, field_videos, processing_unit_photos, accreditations,
        farmer_story, manufacturing_process, product_details, producer_id, producer_name, status
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
        $11,$12,$13,$14,$15,$16,
        $17,$18,$19,$20,$21,$22,
        $23,$24,$25,$26,
        $27,$28,$29,$30,$31,$32
      )`,
      [
        p.id,
        p.title,
        p.subtitle || '',
        p.slug,
        p.sku,
        p.category,
        JSON.stringify(p.concerns || []),
        p.price,
        p.mrp,
        p.volume || '50 ml',
        p.rating ?? null,
        p.reviewsCount || 0,
        p.stock ?? 30,
        p.lowStockThreshold ?? 10,
        p.badge || '100% Natural',
        p.shortDescription || '',
        p.description || '',
        JSON.stringify(p.ingredients || []),
        p.ritual || '',
        p.researchNotes || '',
        p.image,
        JSON.stringify(p.gallery || [p.image]),
        JSON.stringify(p.fieldPhotos || []),
        JSON.stringify(p.fieldVideos || []),
        JSON.stringify(p.processingUnitPhotos || []),
        JSON.stringify(p.accreditations || []),
        p.farmerStory ? JSON.stringify(p.farmerStory) : null,
        p.manufacturingProcess || '',
        p.productDetails ? JSON.stringify(p.productDetails) : '{}',
        p.producerId || null,
        p.producerName || null,
        p.status || PRODUCT_STATUS.PUBLISHED
      ]
    );
    return findProduct(p.id);
  }
  store.products.unshift(p);
  return p;
}

export async function updateProduct(idOrSlug, fields) {
  if (isConnected()) {
    const current = await findProduct(idOrSlug);
    if (!current) return null;
    const m = { ...current, ...fields };
    await query(
      `UPDATE products SET
        title = $1, subtitle = $2, category = $3, concerns = $4, price = $5, mrp = $6,
        volume = $7, stock = $8, low_stock_threshold = $9, badge = $10,
        short_description = $11, description = $12, ingredients = $13, ritual = $14,
        research_notes = $15, image = $16, gallery = $17, field_photos = $18,
        field_videos = $19, processing_unit_photos = $20, product_details = $21, status = $22,
        rating = $23, reviews_count = $24, updated_at = CURRENT_TIMESTAMP
      WHERE id = $25`,
      [
        m.title,
        m.subtitle || '',
        m.category,
        JSON.stringify(m.concerns || []),
        Number(m.price),
        Number(m.mrp),
        m.volume || '',
        Number(m.stock ?? 0),
        Number(m.lowStockThreshold ?? 10),
        m.badge || '',
        m.shortDescription || '',
        m.description || '',
        JSON.stringify(m.ingredients || []),
        m.ritual || '',
        m.researchNotes || '',
        m.image,
        JSON.stringify(m.gallery || [m.image]),
        JSON.stringify(m.fieldPhotos || []),
        JSON.stringify(m.fieldVideos || []),
        JSON.stringify(m.processingUnitPhotos || []),
        JSON.stringify(m.productDetails || {}),
        m.status || PRODUCT_STATUS.PUBLISHED,
        m.rating ?? null,
        m.reviewsCount || 0,
        current.id
      ]
    );
    return findProduct(current.id);
  }
  const idx = store.products.findIndex((p) => p.id === idOrSlug || p.slug === idOrSlug);
  if (idx === -1) return null;
  store.products[idx] = { ...store.products[idx], ...fields };
  return store.products[idx];
}

export async function deleteProduct(id) {
  if (isConnected()) {
    const res = await query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
    return res.rowCount > 0;
  }
  const before = store.products.length;
  store.products = store.products.filter((p) => p.id !== id);
  return store.products.length < before;
}

export async function listReviews(productId) {
  if (isConnected()) {
    const res = await query(
      'SELECT * FROM reviews WHERE product_id = $1 ORDER BY created_at DESC',
      [productId]
    );
    return res.rows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      userId: r.user_id,
      authorName: r.author_name,
      authorCity: r.author_city,
      rating: r.rating,
      headline: r.headline,
      comment: r.comment,
      verifiedPurchase: r.verified_purchase,
      date: r.created_at
        ? new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : '',
      createdAt: r.created_at
    }));
  }
  return (store.reviews && store.reviews[productId]) || [];
}

export async function createReview(reviewObj) {
  if (isConnected()) {
    await query(
      `INSERT INTO reviews (id, product_id, user_id, author_name, author_city, rating, headline, comment, verified_purchase, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'APPROVED')`,
      [
        reviewObj.id,
        reviewObj.productId,
        reviewObj.userId || null,
        reviewObj.authorName,
        reviewObj.authorCity || 'Verified Buyer',
        reviewObj.rating,
        reviewObj.headline || '',
        reviewObj.comment,
        Boolean(reviewObj.verifiedPurchase)
      ]
    );
    const statsRes = await query(
      'SELECT COUNT(*)::int AS cnt, ROUND(AVG(rating)::numeric, 1) AS avg_rating FROM reviews WHERE product_id = $1',
      [reviewObj.productId]
    );
    const cnt = statsRes.rows[0]?.cnt || 1;
    const avg = Number(statsRes.rows[0]?.avg_rating || reviewObj.rating);
    await query('UPDATE products SET rating = $1, reviews_count = $2 WHERE id = $3', [avg, cnt, reviewObj.productId]);
    return { review: reviewObj, rating: avg, reviewsCount: cnt };
  }
  store.reviews = store.reviews || {};
  store.reviews[reviewObj.productId] = store.reviews[reviewObj.productId] || [];
  store.reviews[reviewObj.productId].unshift(reviewObj);
  const all = store.reviews[reviewObj.productId];
  const avg = Math.round((all.reduce((s, r) => s + r.rating, 0) / all.length) * 10) / 10;
  const prod = store.products.find((p) => p.id === reviewObj.productId);
  if (prod) {
    prod.rating = avg;
    prod.reviewsCount = all.length;
  }
  return { review: reviewObj, rating: avg, reviewsCount: all.length };
}

// --- Orders ---
export async function listOrders() {
  if (isConnected()) {
    const res = await query('SELECT * FROM orders ORDER BY created_at DESC');
    return res.rows.map(mapOrderRow);
  }
  return [...store.orders];
}

export async function listCustomerOrders({ userId, email }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (isConnected()) {
    const res = await query(
      `SELECT * FROM orders
       WHERE ($1::text IS NOT NULL AND customer_id = $1)
          OR ($2::text <> '' AND LOWER(TRIM(customer_email)) = $2)
       ORDER BY created_at DESC`,
      [userId || null, cleanEmail]
    );
    return res.rows.map(mapOrderRow);
  }
  return store.orders.filter(
    (o) =>
      (userId && o.customerId === userId) ||
      (cleanEmail && (o.customerEmail || '').trim().toLowerCase() === cleanEmail)
  );
}

export async function findOrder(idOrPhone) {
  const q = String(idOrPhone || '').trim();
  if (!q) return null;
  if (isConnected()) {
    const digits = q.replace(/[^0-9]/g, '');
    const res = await query(
      `SELECT * FROM orders
       WHERE LOWER(id) = LOWER($1)
          OR ($2::text <> '' AND regexp_replace(COALESCE(customer_phone,''), '[^0-9]', '', 'g') LIKE '%' || $2)
       ORDER BY created_at DESC LIMIT 1`,
      [q, digits.length >= 6 ? digits : '']
    );
    return res.rows.length > 0 ? mapOrderRow(res.rows[0]) : null;
  }
  const digits = q.replace(/[^0-9]/g, '');
  return (
    store.orders.find(
      (o) =>
        o.id?.toLowerCase() === q.toLowerCase() ||
        (digits.length >= 6 && (o.customerPhone || '').replace(/[^0-9]/g, '').includes(digits))
    ) || null
  );
}

export async function findOrderByRazorpayOrderId(razorpayOrderId) {
  const cleanId = String(razorpayOrderId || '').trim();
  if (!cleanId) return null;
  if (isConnected()) {
    const res = await query('SELECT * FROM orders WHERE razorpay_order_id = $1 LIMIT 1', [cleanId]);
    return res.rows.length > 0 ? mapOrderRow(res.rows[0]) : null;
  }
  return store.orders.find((o) => o.razorpayOrderId === cleanId) || null;
}

export async function findOrderByRazorpayPaymentId(razorpayPaymentId) {
  const cleanId = String(razorpayPaymentId || '').trim();
  if (!cleanId) return null;
  if (isConnected()) {
    const res = await query('SELECT * FROM orders WHERE razorpay_payment_id = $1 LIMIT 1', [cleanId]);
    return res.rows.length > 0 ? mapOrderRow(res.rows[0]) : null;
  }
  return store.orders.find((o) => o.razorpayPaymentId === cleanId) || null;
}

export async function findOrderByShippingRef({ awbCode = null, shipmentId = null, shippingOrderId = null } = {}) {
  const cleanAwb = awbCode ? String(awbCode).trim() : '';
  const cleanShip = shipmentId ? String(shipmentId).trim() : '';
  const cleanOrd = shippingOrderId ? String(shippingOrderId).trim() : '';
  if (!cleanAwb && !cleanShip && !cleanOrd) return null;

  if (isConnected()) {
    const res = await query(
      `SELECT * FROM orders
       WHERE ($1::text <> '' AND awb_code = $1)
          OR ($2::text <> '' AND shipping_shipment_id = $2)
          OR ($3::text <> '' AND shipping_order_id = $3)
       ORDER BY created_at DESC LIMIT 1`,
      [cleanAwb, cleanShip, cleanOrd]
    );
    return res.rows.length > 0 ? mapOrderRow(res.rows[0]) : null;
  }
  return (
    store.orders.find(
      (o) =>
        (cleanAwb && o.awbCode === cleanAwb) ||
        (cleanShip && String(o.shippingShipmentId || '') === cleanShip) ||
        (cleanOrd && String(o.shippingOrderId || '') === cleanOrd)
    ) || null
  );
}

export async function createOrder(o) {
  if (isConnected()) {
    await query(
      `INSERT INTO orders (
        id, customer_id, customer_name, customer_email, customer_phone,
        items, subtotal, discount, shipping, total, payment_method,
        payment_status, gateway, currency, razorpay_order_id, razorpay_payment_id,
        razorpay_signature, payment_gateway_status, payment_failure_reason,
        payment_meta, upi_ref, order_status, shipping_address,
        promoter_code, promoter_id, dealer_id, created_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27)`,
      [
        o.id,
        o.customerId || null,
        o.customerName,
        o.customerEmail || '',
        o.customerPhone || '',
        JSON.stringify(o.items || []),
        o.subtotal,
        o.discount || 0,
        o.shipping || 0,
        o.total,
        o.paymentMethod || 'DYNAMIC_UPI_QR',
        o.paymentStatus || 'PENDING_PAYMENT',
        o.gateway || null,
        o.currency || 'INR',
        o.razorpayOrderId || null,
        o.razorpayPaymentId || null,
        o.razorpaySignature || null,
        o.paymentGatewayStatus || null,
        o.paymentFailureReason || null,
        JSON.stringify(o.paymentMeta || {}),
        o.upiRef || null,
        o.orderStatus || ORDER_STATUS.PENDING_PAYMENT,
        JSON.stringify(o.shippingAddress || {}),
        o.promoterCode || null,
        o.promoterId || null,
        o.dealerId || null,
        o.createdAt || new Date().toISOString()
      ]
    );
    return findOrder(o.id);
  }
  const normalized = {
    gateway: null,
    currency: 'INR',
    razorpayOrderId: null,
    razorpayPaymentId: null,
    razorpaySignature: null,
    paymentGatewayStatus: null,
    paymentFailureReason: null,
    refundId: null,
    refundStatus: null,
    refundedAmount: 0,
    paymentMeta: {},
    shippingProvider: null,
    shippingOrderId: null,
    shippingShipmentId: null,
    awbCode: null,
    courierName: null,
    shippingStatus: null,
    shippingLabelUrl: null,
    estimatedDelivery: null,
    trackingEvents: [],
    ...o
  };
  store.orders.unshift(normalized);
  return normalized;
}

export async function updateOrder(id, fields) {
  if (isConnected()) {
    const current = await findOrder(id);
    if (!current) return null;
    const status = fields.status || fields.orderStatus || current.orderStatus;
    const paymentStatus = fields.paymentStatus !== undefined ? fields.paymentStatus : current.paymentStatus;
    const upiRef = fields.upiRef !== undefined ? fields.upiRef : current.upiRef;
    const paidAt = fields.paidAt !== undefined ? fields.paidAt : current.paidAt;
    const deliveredAt = fields.deliveredAt !== undefined ? fields.deliveredAt : current.deliveredAt;
    const gateway = fields.gateway !== undefined ? fields.gateway : current.gateway;
    const currency = fields.currency !== undefined ? fields.currency : (current.currency || 'INR');
    const razorpayOrderId = fields.razorpayOrderId !== undefined ? fields.razorpayOrderId : current.razorpayOrderId;
    const razorpayPaymentId = fields.razorpayPaymentId !== undefined ? fields.razorpayPaymentId : current.razorpayPaymentId;
    const razorpaySignature = fields.razorpaySignature !== undefined ? fields.razorpaySignature : current.razorpaySignature;
    const paymentGatewayStatus = fields.paymentGatewayStatus !== undefined ? fields.paymentGatewayStatus : current.paymentGatewayStatus;
    const paymentFailureReason = fields.paymentFailureReason !== undefined ? fields.paymentFailureReason : current.paymentFailureReason;
    const refundId = fields.refundId !== undefined ? fields.refundId : current.refundId;
    const refundStatus = fields.refundStatus !== undefined ? fields.refundStatus : current.refundStatus;
    const refundedAmount = fields.refundedAmount !== undefined ? fields.refundedAmount : (current.refundedAmount || 0);
    const paymentMeta = fields.paymentMeta !== undefined ? fields.paymentMeta : (current.paymentMeta || {});
    const shippingProvider = fields.shippingProvider !== undefined ? fields.shippingProvider : current.shippingProvider;
    const shippingOrderId = fields.shippingOrderId !== undefined ? fields.shippingOrderId : current.shippingOrderId;
    const shippingShipmentId = fields.shippingShipmentId !== undefined ? fields.shippingShipmentId : current.shippingShipmentId;
    const awbCode = fields.awbCode !== undefined ? fields.awbCode : current.awbCode;
    const courierName = fields.courierName !== undefined ? fields.courierName : current.courierName;
    const shippingStatus = fields.shippingStatus !== undefined ? fields.shippingStatus : current.shippingStatus;
    const shippingLabelUrl = fields.shippingLabelUrl !== undefined ? fields.shippingLabelUrl : current.shippingLabelUrl;
    const estimatedDelivery = fields.estimatedDelivery !== undefined ? fields.estimatedDelivery : current.estimatedDelivery;
    const trackingEvents = fields.trackingEvents !== undefined ? fields.trackingEvents : (current.trackingEvents || []);

    await query(
      `UPDATE orders SET
        order_status = $1, payment_status = $2, upi_ref = $3,
        paid_at = $4, delivered_at = $5, gateway = $6, currency = $7,
        razorpay_order_id = $8, razorpay_payment_id = $9, razorpay_signature = $10,
        payment_gateway_status = $11, payment_failure_reason = $12,
        refund_id = $13, refund_status = $14, refunded_amount = $15,
        payment_meta = $16,
        shipping_provider = $17, shipping_order_id = $18, shipping_shipment_id = $19,
        awb_code = $20, courier_name = $21, shipping_status = $22,
        shipping_label_url = $23, estimated_delivery = $24, tracking_events = $25::jsonb,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $26`,
      [
        status,
        paymentStatus,
        upiRef,
        paidAt || null,
        deliveredAt || null,
        gateway || null,
        currency,
        razorpayOrderId || null,
        razorpayPaymentId || null,
        razorpaySignature || null,
        paymentGatewayStatus || null,
        paymentFailureReason || null,
        refundId || null,
        refundStatus || null,
        Number(refundedAmount || 0),
        JSON.stringify(paymentMeta || {}),
        shippingProvider || null,
        shippingOrderId || null,
        shippingShipmentId || null,
        awbCode || null,
        courierName || null,
        shippingStatus || null,
        shippingLabelUrl || null,
        estimatedDelivery || null,
        JSON.stringify(Array.isArray(trackingEvents) ? trackingEvents : []),
        current.id
      ]
    );
    return findOrder(current.id);
  }
  const order = store.orders.find((o) => o.id === id);
  if (!order) return null;
  if (fields.status || fields.orderStatus) {
    order.orderStatus = fields.status || fields.orderStatus;
    order.status = order.orderStatus;
  }
  const copyKeys = [
    'paymentStatus',
    'upiRef',
    'paidAt',
    'deliveredAt',
    'gateway',
    'currency',
    'razorpayOrderId',
    'razorpayPaymentId',
    'razorpaySignature',
    'paymentGatewayStatus',
    'paymentFailureReason',
    'refundId',
    'refundStatus',
    'refundedAmount',
    'paymentMeta',
    'shippingProvider',
    'shippingOrderId',
    'shippingShipmentId',
    'awbCode',
    'courierName',
    'shippingStatus',
    'shippingLabelUrl',
    'estimatedDelivery',
    'trackingEvents'
  ];
  for (const key of copyKeys) {
    if (fields[key] !== undefined) {
      order[key] = fields[key];
    }
  }
  order.updatedAt = new Date().toISOString();
  return order;
}

/**
 * Transitions an unpaid order to PAID atomically so concurrent client verify + webhook
 * callbacks can deduct inventory strictly once.
 */
export async function markOrderPaidAtomically(orderId, fields = {}) {
  const paidAt = fields.paidAt || new Date().toISOString();
  const nextStatus = fields.orderStatus || fields.status || ORDER_STATUS.PROCESSING;

  if (isConnected()) {
    const res = await query(
      `UPDATE orders SET
        payment_status = 'PAID',
        order_status = $1,
        gateway = COALESCE($2, gateway),
        razorpay_order_id = COALESCE($3, razorpay_order_id),
        razorpay_payment_id = COALESCE($4, razorpay_payment_id),
        razorpay_signature = COALESCE($5, razorpay_signature),
        payment_gateway_status = COALESCE($6, payment_gateway_status),
        upi_ref = COALESCE($7, upi_ref),
        payment_failure_reason = NULL,
        paid_at = COALESCE(paid_at, $8::timestamptz),
        payment_meta = COALESCE($9::jsonb, payment_meta),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $10
        AND payment_status NOT IN ('PAID', 'PAYMENT_VERIFIED', 'REFUNDED')
      RETURNING *`,
      [
        nextStatus,
        fields.gateway || null,
        fields.razorpayOrderId || null,
        fields.razorpayPaymentId || null,
        fields.razorpaySignature || null,
        fields.paymentGatewayStatus || null,
        fields.upiRef || null,
        paidAt,
        fields.paymentMeta ? JSON.stringify(fields.paymentMeta) : null,
        orderId
      ]
    );
    if (res.rows.length > 0) {
      return { order: mapOrderRow(res.rows[0]), transitionedToPaid: true };
    }
    const existing = await findOrder(orderId);
    return { order: existing, transitionedToPaid: false };
  }

  const order = store.orders.find((o) => o.id === orderId);
  if (!order) return { order: null, transitionedToPaid: false };
  if (['PAID', 'PAYMENT_VERIFIED', 'REFUNDED'].includes(order.paymentStatus)) {
    return { order, transitionedToPaid: false };
  }
  order.paymentStatus = 'PAID';
  order.orderStatus = nextStatus;
  order.status = nextStatus;
  if (fields.gateway) order.gateway = fields.gateway;
  if (fields.razorpayOrderId) order.razorpayOrderId = fields.razorpayOrderId;
  if (fields.razorpayPaymentId) order.razorpayPaymentId = fields.razorpayPaymentId;
  if (fields.razorpaySignature) order.razorpaySignature = fields.razorpaySignature;
  if (fields.paymentGatewayStatus) order.paymentGatewayStatus = fields.paymentGatewayStatus;
  if (fields.upiRef) order.upiRef = fields.upiRef;
  order.paymentFailureReason = null;
  order.paidAt = order.paidAt || paidAt;
  if (fields.paymentMeta) order.paymentMeta = fields.paymentMeta;
  order.updatedAt = new Date().toISOString();
  return { order, transitionedToPaid: true };
}

export async function recordWebhookEventOnce({
  eventId,
  eventType,
  razorpayOrderId = null,
  razorpayPaymentId = null,
  payload = {}
}) {
  const cleanId = String(eventId || '').trim();
  if (!cleanId) return true;
  if (isConnected()) {
    const res = await query(
      `INSERT INTO payment_webhook_events (
        event_id, event_type, razorpay_order_id, razorpay_payment_id, payload
      ) VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT (event_id) DO NOTHING
      RETURNING event_id`,
      [cleanId, eventType || 'unknown', razorpayOrderId, razorpayPaymentId, JSON.stringify(payload || {})]
    );
    return res.rows.length > 0;
  }
  store.webhookEvents = store.webhookEvents || new Map();
  if (store.webhookEvents.has(cleanId)) {
    return false;
  }
  store.webhookEvents.set(cleanId, {
    eventId: cleanId,
    eventType,
    razorpayOrderId,
    razorpayPaymentId,
    processedAt: new Date().toISOString()
  });
  return true;
}

export async function deductProductStock(productId, quantity) {
  if (!productId) return false;
  const qty = Math.max(1, Number(quantity) || 1);
  if (isConnected()) {
    const res = await query(
      `UPDATE products
       SET stock = stock - $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND stock >= $1
       RETURNING stock`,
      [qty, productId]
    );
    if (res.rows.length > 0) return true;
    await query(
      'UPDATE products SET stock = GREATEST(0, stock - $1), updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [qty, productId]
    );
    return false;
  }
  const prod = store.products.find((p) => p.id === productId);
  if (!prod) return false;
  const hadEnough = Number(prod.stock || 0) >= qty;
  prod.stock = Math.max(0, Number(prod.stock || 0) - qty);
  return hadEnough;
}

export async function restockProductStock(productId, quantity) {
  if (!productId) return;
  const qty = Math.max(1, Number(quantity) || 1);
  if (isConnected()) {
    await query(
      'UPDATE products SET stock = stock + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [qty, productId]
    );
    return;
  }
  const prod = store.products.find((p) => p.id === productId);
  if (prod) prod.stock = (prod.stock || 0) + qty;
}

// --- Dealer B2B Orders ---
export async function listDealerOrders(dealerCode) {
  if (isConnected()) {
    const res = dealerCode
      ? await query('SELECT * FROM dealer_orders WHERE dealer_code = $1 ORDER BY created_at DESC', [dealerCode])
      : await query('SELECT * FROM dealer_orders ORDER BY created_at DESC');
    return res.rows.map(mapDealerOrderRow);
  }
  const all = store.dealerOrders || [];
  return dealerCode ? all.filter((o) => o.dealerCode === dealerCode) : all;
}

export async function findDealerOrder(id) {
  if (isConnected()) {
    const res = await query('SELECT * FROM dealer_orders WHERE id = $1 LIMIT 1', [id]);
    return res.rows.length > 0 ? mapDealerOrderRow(res.rows[0]) : null;
  }
  return (store.dealerOrders || []).find((o) => o.id === id) || null;
}

export async function updateDealerOrder(id, fields) {
  if (isConnected()) {
    const current = await findDealerOrder(id);
    if (!current) return null;
    const m = { ...current, ...fields };
    await query(
      `UPDATE dealer_orders SET
        status = $1, courier = $2, tracking_no = $3, payment_terms = $4
       WHERE id = $5`,
      [m.status, m.courier, m.trackingNo, m.paymentTerms, current.id]
    );
    return findDealerOrder(current.id);
  }
  const idx = (store.dealerOrders || []).findIndex((o) => o.id === id);
  if (idx === -1) return null;
  store.dealerOrders[idx] = { ...store.dealerOrders[idx], ...fields };
  return store.dealerOrders[idx];
}

export async function createDealerOrder(d) {
  if (isConnected()) {
    await query(
      `INSERT INTO dealer_orders (
        id, dealer_id, dealer_code, dealer_name, items, total_units,
        subtotal, gst, total_amount, status, courier, tracking_no,
        payment_terms, date_label
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        d.id,
        d.dealerId || null,
        d.dealerCode,
        d.dealerName || null,
        JSON.stringify(d.items || []),
        d.totalUnits || 0,
        d.subtotal || 0,
        d.gst || 0,
        d.totalAmount || 0,
        d.status || 'PROCESSING',
        d.courier || 'Pending Regional Dispatch',
        d.trackingNo || 'Pending Assignment',
        d.paymentTerms || 'Net-30 Invoice Dispatched',
        d.date || 'Today'
      ]
    );
    const res = await query('SELECT * FROM dealer_orders WHERE id = $1', [d.id]);
    return mapDealerOrderRow(res.rows[0]);
  }
  store.dealerOrders = store.dealerOrders || [];
  store.dealerOrders.unshift(d);
  return d;
}

// --- Supplier Submissions ---
export async function listSubmissions(producerId = null) {
  if (isConnected()) {
    const res = producerId
      ? await query('SELECT * FROM supplier_submissions WHERE producer_id = $1 ORDER BY submitted_at DESC', [producerId])
      : await query('SELECT * FROM supplier_submissions ORDER BY submitted_at DESC');
    return res.rows.map(mapSubmissionRow);
  }
  return producerId
    ? store.submissions.filter((s) => s.producerId === producerId)
    : [...store.submissions];
}

export async function findSubmission(id) {
  if (isConnected()) {
    const res = await query('SELECT * FROM supplier_submissions WHERE id = $1 LIMIT 1', [id]);
    return res.rows.length > 0 ? mapSubmissionRow(res.rows[0]) : null;
  }
  return store.submissions.find((s) => s.id === id) || null;
}

export async function createSubmission(s) {
  if (isConnected()) {
    await query(
      `INSERT INTO supplier_submissions (
        id, producer_id, producer_name, lab_cert_id, title, product_name,
        category, concerns, price, mrp, volume, stock, ingredients,
        description, image, gallery, field_photos, field_videos,
        processing_unit_photos, processing_unit_videos, accreditations,
        farmer_story, lot_number, origin, harvest_season, active_purity,
        coa_status, batch_doc, gc_ms_report_url, cert_of_analysis_url,
        manufacturing_process, status, admin_notes, submitted_at
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34
      )`,
      [
        s.id,
        s.producerId || null,
        s.producerName,
        s.labCertId || null,
        s.title,
        s.title,
        s.category,
        JSON.stringify(s.concerns || []),
        Number(s.price || 0),
        Number(s.mrp || 0),
        s.volume || '50 ml',
        Number(s.stock ?? 30),
        typeof s.ingredients === 'string' ? s.ingredients : JSON.stringify(s.ingredients || []),
        s.description || '',
        s.image || '',
        JSON.stringify(s.gallery || (s.image ? [s.image] : [])),
        JSON.stringify(s.fieldPhotos || []),
        JSON.stringify(s.fieldVideos || []),
        JSON.stringify(s.processingUnitPhotos || []),
        JSON.stringify(s.processingUnitVideos || []),
        JSON.stringify(s.accreditations || []),
        s.farmerStory ? JSON.stringify(s.farmerStory) : null,
        s.lotNumber || null,
        s.origin || null,
        s.harvestSeason || null,
        s.activePurity || null,
        s.coaStatus || null,
        s.batchDoc || null,
        s.gcMsReportUrl || null,
        s.certOfAnalysisUrl || null,
        s.manufacturingProcess || null,
        s.status || PRODUCT_STATUS.PENDING_REVIEW,
        s.adminNotes || '',
        s.submittedAt || new Date().toISOString()
      ]
    );
    return findSubmission(s.id);
  }
  store.submissions.unshift(s);
  return s;
}

export async function updateSubmission(id, fields) {
  if (isConnected()) {
    const current = await findSubmission(id);
    if (!current) return null;
    const m = { ...current, ...fields };
    await query(
      `UPDATE supplier_submissions SET
        title = $1, product_name = $1, category = $2, concerns = $3, price = $4,
        mrp = $5, volume = $6, stock = $7, ingredients = $8, description = $9,
        image = $10, gallery = $11, field_photos = $12, field_videos = $13,
        processing_unit_photos = $14, processing_unit_videos = $15,
        accreditations = $16, farmer_story = $17, gc_ms_report_url = $18,
        cert_of_analysis_url = $19, status = $20,
        admin_notes = $21, submitted_at = $22, reviewed_at = $23, updated_at = CURRENT_TIMESTAMP
      WHERE id = $24`,
      [
        m.title,
        m.category,
        JSON.stringify(m.concerns || []),
        Number(m.price || 0),
        Number(m.mrp || 0),
        m.volume || '',
        Number(m.stock ?? 30),
        typeof m.ingredients === 'string' ? m.ingredients : JSON.stringify(m.ingredients || []),
        m.description || '',
        m.image || '',
        JSON.stringify(m.gallery || (m.image ? [m.image] : [])),
        JSON.stringify(m.fieldPhotos || []),
        JSON.stringify(m.fieldVideos || []),
        JSON.stringify(m.processingUnitPhotos || []),
        JSON.stringify(m.processingUnitVideos || []),
        JSON.stringify(m.accreditations || []),
        m.farmerStory ? JSON.stringify(m.farmerStory) : null,
        m.gcMsReportUrl || null,
        m.certOfAnalysisUrl || null,
        m.status,
        m.adminNotes || '',
        m.submittedAt || new Date().toISOString(),
        m.reviewedAt || null,
        id
      ]
    );
    return findSubmission(id);
  }
  const idx = store.submissions.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  store.submissions[idx] = { ...store.submissions[idx], ...fields };
  return store.submissions[idx];
}

export async function deleteSubmission(id) {
  if (isConnected()) {
    const res = await query('DELETE FROM supplier_submissions WHERE id = $1 RETURNING id', [id]);
    return res.rows.length > 0;
  }
  const idx = store.submissions.findIndex((s) => s.id === id);
  if (idx === -1) return false;
  store.submissions.splice(idx, 1);
  return true;
}

// --- Supplier Restock Orders & Payout Settlements ---
function mapRestockRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    producerId: r.producer_id,
    producerName: r.producer_name || '',
    productId: r.product_id || null,
    productTitle: r.product_title,
    sku: r.sku || '',
    lotNumber: r.lot_number || '',
    requestedQty: r.requested_qty || 0,
    unitCost: Number(r.unit_cost || 0),
    grossAmount: Number(r.gross_amount || 0),
    tdsDeduction: Number(r.tds_deduction || 0),
    netPayable: Number(r.net_payable || 0),
    status: r.status || 'REQUESTED',
    payoutStatus: r.payout_status || 'PENDING',
    utrNumber: r.utr_number || '',
    paymentMode: r.payment_mode || 'Direct Bank RTGS',
    notes: r.notes || '',
    dispatchedAt: toIso(r.dispatched_at),
    receivedAt: toIso(r.received_at),
    settledAt: toIso(r.settled_at),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at)
  };
}

export async function listRestockOrders(producerId = null) {
  if (isConnected()) {
    const res = producerId
      ? await query('SELECT * FROM supplier_restock_orders WHERE producer_id = $1 ORDER BY created_at DESC', [producerId])
      : await query('SELECT * FROM supplier_restock_orders ORDER BY created_at DESC');
    return res.rows.map(mapRestockRow);
  }
  const all = store.restockOrders || [];
  return producerId ? all.filter((r) => r.producerId === producerId) : [...all];
}

export async function findRestockOrder(id) {
  if (isConnected()) {
    const res = await query('SELECT * FROM supplier_restock_orders WHERE id = $1 LIMIT 1', [id]);
    return res.rows.length > 0 ? mapRestockRow(res.rows[0]) : null;
  }
  return (store.restockOrders || []).find((r) => r.id === id) || null;
}

export async function createRestockOrder(r) {
  if (isConnected()) {
    await query(
      `INSERT INTO supplier_restock_orders (
        id, producer_id, producer_name, product_id, product_title, sku, lot_number,
        requested_qty, unit_cost, gross_amount, tds_deduction, net_payable,
        status, payout_status, utr_number, payment_mode, notes, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [
        r.id,
        r.producerId || null,
        r.producerName || '',
        r.productId || null,
        r.productTitle,
        r.sku || '',
        r.lotNumber || '',
        Number(r.requestedQty || 25),
        Number(r.unitCost || 0),
        Number(r.grossAmount || 0),
        Number(r.tdsDeduction || 0),
        Number(r.netPayable || 0),
        r.status || 'REQUESTED',
        r.payoutStatus || 'PENDING',
        r.utrNumber || '',
        r.paymentMode || 'Direct Bank RTGS',
        r.notes || '',
        r.createdAt || new Date().toISOString()
      ]
    );
    return findRestockOrder(r.id);
  }
  store.restockOrders = store.restockOrders || [];
  store.restockOrders.unshift(r);
  return r;
}

export async function updateRestockOrder(id, fields) {
  if (isConnected()) {
    const current = await findRestockOrder(id);
    if (!current) return null;
    const m = { ...current, ...fields };
    await query(
      `UPDATE supplier_restock_orders SET
        lot_number = $1, status = $2, payout_status = $3, utr_number = $4,
        notes = $5, dispatched_at = $6, received_at = $7, settled_at = $8,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $9`,
      [
        m.lotNumber || '',
        m.status,
        m.payoutStatus,
        m.utrNumber || '',
        m.notes || '',
        m.dispatchedAt || null,
        m.receivedAt || null,
        m.settledAt || null,
        current.id
      ]
    );
    return findRestockOrder(current.id);
  }
  const idx = (store.restockOrders || []).findIndex((r) => r.id === id);
  if (idx === -1) return null;
  store.restockOrders[idx] = { ...store.restockOrders[idx], ...fields, updatedAt: new Date().toISOString() };
  return store.restockOrders[idx];
}

// --- Site Content & Platform Config ---
export async function getSiteContent() {
  if (isConnected()) {
    const res = await query("SELECT config_data FROM site_content WHERE id = 'primary_storefront' LIMIT 1");
    if (res.rows.length > 0) {
      return { ...store.siteContent, ...parseJson(res.rows[0].config_data, {}) };
    }
  }
  return { ...store.siteContent };
}

export async function saveSiteContent(patch) {
  const current = await getSiteContent();
  const updated = { ...current, ...patch, updatedAt: new Date().toISOString() };
  if (isConnected()) {
    await query(
      `INSERT INTO site_content (id, config_data, updated_at)
       VALUES ('primary_storefront', $1, CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET config_data = EXCLUDED.config_data, updated_at = CURRENT_TIMESTAMP`,
      [JSON.stringify(updated)]
    );
  } else {
    store.siteContent = updated;
  }
  return updated;
}

export async function getPlatformConfig() {
  if (isConnected()) {
    const res = await query("SELECT config_data FROM site_content WHERE id = 'platform_config' LIMIT 1");
    if (res.rows.length > 0) {
      const parsed = parseJson(res.rows[0].config_data, {});
      return {
        payment: { ...store.config.payment, ...(parsed.payment || {}) },
        whatsapp: { ...store.config.whatsapp, ...(parsed.whatsapp || {}) },
        rules: { ...store.config.rules, ...(parsed.rules || {}) }
      };
    }
  }
  return {
    payment: { ...store.config.payment },
    whatsapp: { ...store.config.whatsapp },
    rules: { ...store.config.rules }
  };
}

export async function savePlatformConfig(patch) {
  const current = await getPlatformConfig();
  const updated = {
    payment: { ...current.payment, ...(patch.payment || {}) },
    whatsapp: { ...current.whatsapp, ...(patch.whatsapp || {}) },
    rules: { ...current.rules, ...(patch.rules || {}) }
  };
  if (isConnected()) {
    await query(
      `INSERT INTO site_content (id, config_data, updated_at)
       VALUES ('platform_config', $1, CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET config_data = EXCLUDED.config_data, updated_at = CURRENT_TIMESTAMP`,
      [JSON.stringify(updated)]
    );
  } else {
    store.config = updated;
  }
  return updated;
}

// --- Delivery Partner Logistics ---
export async function listDeliveryAssignments({ partnerId, isAdmin, status, search } = {}) {
  let list;
  if (isConnected()) {
    const res = isAdmin
      ? await query('SELECT * FROM delivery_assignments ORDER BY created_at DESC')
      : await query('SELECT * FROM delivery_assignments WHERE delivery_partner_id = $1 ORDER BY created_at DESC', [partnerId]);
    list = res.rows.map(mapDeliveryRow);
  } else {
    list = store.deliveryAssignments.filter((a) => isAdmin || a.deliveryPartnerId === partnerId);
  }

  if (status && status !== 'ALL') {
    if (status === 'PREPARING') {
      list = list.filter((a) => a.deliveryStatus === 'WAITING_FOR_PICKUP');
    } else {
      list = list.filter((a) => a.deliveryStatus === status);
    }
  }

  if (search) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (a) =>
        a.orderId?.toLowerCase().includes(q) ||
        a.customerName?.toLowerCase().includes(q) ||
        a.shippingAddress?.pincode?.includes(q)
    );
  }

  return list;
}

export async function findDeliveryAssignment(idOrOrderId) {
  if (isConnected()) {
    const res = await query(
      'SELECT * FROM delivery_assignments WHERE id = $1 OR order_id = $1 LIMIT 1',
      [idOrOrderId]
    );
    return res.rows.length > 0 ? mapDeliveryRow(res.rows[0]) : null;
  }
  return store.deliveryAssignments.find((a) => a.id === idOrOrderId || a.orderId === idOrOrderId) || null;
}

export async function updateDeliveryAssignment(id, fields, historyEntry) {
  if (isConnected()) {
    const current = await findDeliveryAssignment(id);
    if (!current) return null;
    const m = { ...current, ...fields };
    await query(
      `UPDATE delivery_assignments SET
        delivery_status = $1, picked_up_at = $2, out_for_delivery_at = $3,
        delivered_at = $4, delivery_notes = $5, failed_at = $6,
        failure_reason = $7, failure_remarks = $8, flagged_for_admin_review = $9,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $10`,
      [
        m.deliveryStatus,
        m.pickedUpAt || null,
        m.outForDeliveryAt || null,
        m.deliveredAt || null,
        m.deliveryNotes || null,
        m.failedAt || null,
        m.failureReason || null,
        m.failureRemarks || null,
        Boolean(m.flaggedForAdminReview),
        current.id
      ]
    );
    if (historyEntry) {
      await query(
        `INSERT INTO delivery_status_history (
          id, assignment_id, previous_status, new_status, changed_by_user_id, changed_by_name, timestamp, remarks
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          historyEntry.id,
          current.id,
          historyEntry.previousStatus || null,
          historyEntry.newStatus,
          historyEntry.changedByUserId,
          historyEntry.changedByName || null,
          historyEntry.timestamp || new Date().toISOString(),
          historyEntry.remarks || null
        ]
      );
    }
    return findDeliveryAssignment(current.id);
  }
  const idx = store.deliveryAssignments.findIndex((a) => a.id === id || a.orderId === id);
  if (idx === -1) return null;
  store.deliveryAssignments[idx] = { ...store.deliveryAssignments[idx], ...fields };
  if (historyEntry) store.deliveryStatusHistory.unshift(historyEntry);
  return store.deliveryAssignments[idx];
}

export async function listDeliveryHistoryEntries(assignmentId = null, limit = 10) {
  if (isConnected()) {
    const res = assignmentId
      ? await query('SELECT * FROM delivery_status_history WHERE assignment_id = $1 ORDER BY timestamp DESC', [assignmentId])
      : await query('SELECT * FROM delivery_status_history ORDER BY timestamp DESC LIMIT $1', [limit]);
    return res.rows.map((r) => ({
      id: r.id,
      assignmentId: r.assignment_id,
      previousStatus: r.previous_status,
      newStatus: r.new_status,
      changedByUserId: r.changed_by_user_id,
      changedByName: r.changed_by_name,
      timestamp: r.timestamp,
      remarks: r.remarks
    }));
  }
  if (assignmentId) {
    return store.deliveryStatusHistory.filter((h) => h.assignmentId === assignmentId);
  }
  return store.deliveryStatusHistory.slice(0, limit);
}

export async function listDeliveryNotifications({ partnerId, isAdmin }) {
  if (isConnected()) {
    const res = isAdmin
      ? await query('SELECT * FROM delivery_notifications ORDER BY created_at DESC')
      : await query('SELECT * FROM delivery_notifications WHERE delivery_partner_id = $1 ORDER BY created_at DESC', [partnerId]);
    return res.rows.map((r) => ({
      id: r.id,
      deliveryPartnerId: r.delivery_partner_id,
      assignmentId: r.assignment_id,
      orderId: r.order_id,
      title: r.title,
      message: r.message,
      type: r.type,
      isRead: Boolean(r.is_read),
      createdAt: r.created_at
    }));
  }
  return store.deliveryNotifications.filter((n) => isAdmin || n.deliveryPartnerId === partnerId);
}

export async function markDeliveryNotificationRead(id, { partnerId, isAdmin }) {
  if (isConnected()) {
    const res = await query('SELECT * FROM delivery_notifications WHERE id = $1 LIMIT 1', [id]);
    if (res.rows.length === 0) return { status: 404 };
    const row = res.rows[0];
    if (row.delivery_partner_id !== partnerId && !isAdmin) return { status: 403 };
    await query('UPDATE delivery_notifications SET is_read = TRUE WHERE id = $1', [id]);
    return {
      status: 200,
      notification: {
        id: row.id,
        deliveryPartnerId: row.delivery_partner_id,
        assignmentId: row.assignment_id,
        orderId: row.order_id,
        title: row.title,
        message: row.message,
        type: row.type,
        isRead: true,
        createdAt: row.created_at
      }
    };
  }
  const notif = store.deliveryNotifications.find((n) => n.id === id);
  if (!notif) return { status: 404 };
  if (notif.deliveryPartnerId !== partnerId && !isAdmin) return { status: 403 };
  notif.isRead = true;
  return { status: 200, notification: notif };
}

export async function markAllDeliveryNotificationsRead({ partnerId, isAdmin }) {
  if (isConnected()) {
    if (isAdmin) {
      await query('UPDATE delivery_notifications SET is_read = TRUE');
    } else {
      await query('UPDATE delivery_notifications SET is_read = TRUE WHERE delivery_partner_id = $1', [partnerId]);
    }
    return;
  }
  store.deliveryNotifications.forEach((n) => {
    if (isAdmin || n.deliveryPartnerId === partnerId) n.isRead = true;
  });
}

// --- Partner & Role Upgrade Applications ---
export function mapRoleApplicationRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    userId: r.user_id,
    applicantName: r.applicant_name,
    applicantEmail: r.applicant_email,
    applicantPhone: r.applicant_phone || '',
    currentRole: r.current_role || ROLES.CUSTOMER,
    requestedRole: r.requested_role,
    companyName: r.company_name || '',
    gstNumber: r.gst_number || '',
    labCertId: r.lab_cert_id || '',
    city: r.city || '',
    state: r.state || '',
    vehicleType: r.vehicle_type || '',
    vehicleNumber: r.vehicle_number || '',
    deliveryZone: r.delivery_zone || '',
    requestedTier: r.requested_tier || '',
    portfolioUrl: r.portfolio_url || '',
    experienceNotes: r.experience_notes || '',
    status: r.status || 'PENDING',
    adminNotes: r.admin_notes || '',
    reviewedByUserId: r.reviewed_by_user_id || null,
    reviewedByName: r.reviewed_by_name || '',
    reviewedAt: toIso(r.reviewed_at),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at)
  };
}

export async function listRoleApplications({ userId = null, status = null } = {}) {
  let list;
  if (isConnected()) {
    if (userId) {
      const res = await query(
        'SELECT * FROM role_applications WHERE user_id = $1 ORDER BY created_at DESC',
        [userId]
      );
      list = res.rows.map(mapRoleApplicationRow);
    } else if (status && status !== 'ALL') {
      const res = await query(
        'SELECT * FROM role_applications WHERE status = $1 ORDER BY created_at DESC',
        [status]
      );
      list = res.rows.map(mapRoleApplicationRow);
    } else {
      const res = await query('SELECT * FROM role_applications ORDER BY created_at DESC');
      list = res.rows.map(mapRoleApplicationRow);
    }
  } else {
    list = [...(store.roleApplications || [])];
    if (userId) list = list.filter((a) => a.userId === userId);
  }

  if (status && status !== 'ALL') {
    list = list.filter((a) => a.status === status);
  }
  return list;
}

export async function findRoleApplication(id) {
  if (isConnected()) {
    const res = await query('SELECT * FROM role_applications WHERE id = $1 LIMIT 1', [id]);
    return res.rows.length > 0 ? mapRoleApplicationRow(res.rows[0]) : null;
  }
  return (store.roleApplications || []).find((a) => a.id === id) || null;
}

export async function findPendingRoleApplication(userId, requestedRole) {
  if (isConnected()) {
    const res = await query(
      `SELECT * FROM role_applications WHERE user_id = $1 AND requested_role = $2 AND status = 'PENDING' LIMIT 1`,
      [userId, requestedRole]
    );
    return res.rows.length > 0 ? mapRoleApplicationRow(res.rows[0]) : null;
  }
  return (
    (store.roleApplications || []).find(
      (a) => a.userId === userId && a.requestedRole === requestedRole && a.status === 'PENDING'
    ) || null
  );
}

export async function createRoleApplication(app) {
  if (isConnected()) {
    await query(
      `INSERT INTO role_applications (
        id, user_id, applicant_name, applicant_email, applicant_phone,
        "current_role", requested_role, company_name, gst_number, lab_cert_id,
        city, state, vehicle_type, vehicle_number, delivery_zone,
        requested_tier, portfolio_url, experience_notes, status, created_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
      [
        app.id,
        app.userId,
        app.applicantName,
        app.applicantEmail,
        app.applicantPhone || null,
        app.currentRole || ROLES.CUSTOMER,
        app.requestedRole,
        app.companyName || null,
        app.gstNumber || null,
        app.labCertId || null,
        app.city || null,
        app.state || null,
        app.vehicleType || null,
        app.vehicleNumber || null,
        app.deliveryZone || null,
        app.requestedTier || null,
        app.portfolioUrl || null,
        app.experienceNotes || null,
        app.status || 'PENDING',
        app.createdAt || new Date().toISOString()
      ]
    );
    return findRoleApplication(app.id);
  }
  store.roleApplications = store.roleApplications || [];
  const created = {
    ...app,
    status: app.status || 'PENDING',
    createdAt: app.createdAt || new Date().toISOString(),
    updatedAt: app.createdAt || new Date().toISOString()
  };
  store.roleApplications.unshift(created);
  return created;
}

export async function updateRoleApplication(id, fields) {
  if (isConnected()) {
    const current = await findRoleApplication(id);
    if (!current) return null;
    const m = { ...current, ...fields };
    await query(
      `UPDATE role_applications SET
        status = $1, admin_notes = $2, reviewed_by_user_id = $3,
        reviewed_by_name = $4, reviewed_at = $5, updated_at = CURRENT_TIMESTAMP
      WHERE id = $6`,
      [
        m.status,
        m.adminNotes || null,
        m.reviewedByUserId || null,
        m.reviewedByName || null,
        m.reviewedAt || null,
        current.id
      ]
    );
    return findRoleApplication(current.id);
  }
  const idx = (store.roleApplications || []).findIndex((a) => a.id === id);
  if (idx === -1) return null;
  store.roleApplications[idx] = {
    ...store.roleApplications[idx],
    ...fields,
    updatedAt: new Date().toISOString()
  };
  return store.roleApplications[idx];
}

// --- Cloud Media & Document Assets (AWS S3) ---
export function mapMediaAssetRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    s3Key: r.s3_key,
    publicUrl: r.public_url || null,
    scope: r.scope,
    mimeType: r.mime_type,
    sizeBytes: Number(r.size_bytes || 0),
    isPrivate: Boolean(r.is_private),
    originalFilename: r.original_filename || '',
    uploadedByUserId: r.uploaded_by_user_id || null,
    uploadedByName: r.uploaded_by_name || '',
    uploadedByRole: r.uploaded_by_role || '',
    entityType: r.entity_type || null,
    entityId: r.entity_id || null,
    createdAt: toIso(r.created_at)
  };
}

export async function listMediaAssets({ scope = null, userId = null, includePrivate = true, limit = 150 } = {}) {
  if (isConnected()) {
    const clauses = [];
    const params = [];
    if (scope && scope !== 'ALL') {
      params.push(scope);
      clauses.push(`scope = $${params.length}`);
    }
    if (userId) {
      params.push(userId);
      clauses.push(`uploaded_by_user_id = $${params.length}`);
    }
    if (!includePrivate) {
      clauses.push('is_private = FALSE');
    }
    params.push(Math.min(500, Math.max(1, Number(limit) || 150)));
    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const res = await query(
      `SELECT * FROM media_assets ${whereSql} ORDER BY created_at DESC LIMIT $${params.length}`,
      params
    );
    return res.rows.map(mapMediaAssetRow);
  }

  let list = [...(store.mediaAssets || [])];
  if (scope && scope !== 'ALL') list = list.filter((a) => a.scope === scope);
  if (userId) list = list.filter((a) => a.uploadedByUserId === userId);
  if (!includePrivate) list = list.filter((a) => !a.isPrivate);
  return list.slice(0, limit);
}

export async function findMediaAssetByIdOrKey(idOrKey) {
  if (!idOrKey) return null;
  if (isConnected()) {
    const res = await query(
      'SELECT * FROM media_assets WHERE id = $1 OR s3_key = $1 LIMIT 1',
      [idOrKey]
    );
    return res.rows.length > 0 ? mapMediaAssetRow(res.rows[0]) : null;
  }
  return (store.mediaAssets || []).find((a) => a.id === idOrKey || a.s3Key === idOrKey) || null;
}

export async function createMediaAsset(asset) {
  if (isConnected()) {
    await query(
      `INSERT INTO media_assets (
        id, s3_key, public_url, scope, mime_type, size_bytes, is_private,
        original_filename, uploaded_by_user_id, uploaded_by_name, uploaded_by_role,
        entity_type, entity_id, created_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      ON CONFLICT (s3_key) DO UPDATE SET
        public_url = EXCLUDED.public_url,
        scope = EXCLUDED.scope,
        mime_type = EXCLUDED.mime_type,
        size_bytes = EXCLUDED.size_bytes`,
      [
        asset.id,
        asset.s3Key,
        asset.publicUrl || null,
        asset.scope,
        asset.mimeType,
        Number(asset.sizeBytes || 0),
        Boolean(asset.isPrivate),
        asset.originalFilename || '',
        asset.uploadedByUserId || null,
        asset.uploadedByName || '',
        asset.uploadedByRole || '',
        asset.entityType || null,
        asset.entityId || null,
        asset.createdAt || new Date().toISOString()
      ]
    );
    return findMediaAssetByIdOrKey(asset.s3Key);
  }
  store.mediaAssets = store.mediaAssets || [];
  const existingIdx = store.mediaAssets.findIndex((a) => a.s3Key === asset.s3Key);
  const record = { ...asset, createdAt: asset.createdAt || new Date().toISOString() };
  if (existingIdx >= 0) store.mediaAssets[existingIdx] = record;
  else store.mediaAssets.unshift(record);
  return record;
}

export async function deleteMediaAsset(id) {
  if (isConnected()) {
    const res = await query('DELETE FROM media_assets WHERE id = $1 RETURNING *', [id]);
    return res.rows.length > 0 ? mapMediaAssetRow(res.rows[0]) : null;
  }
  store.mediaAssets = store.mediaAssets || [];
  const idx = store.mediaAssets.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  const [removed] = store.mediaAssets.splice(idx, 1);
  return removed;
}

// --- Storefront Visitor Phone Leads ---
export function mapVisitorLeadRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    phone: r.phone,
    normalizedPhone: r.normalized_phone,
    source: r.source || 'STARTUP_PROMPT',
    userId: r.user_id || null,
    userName: r.user_name || '',
    voucherCode: r.voucher_code || '',
    notes: r.notes || '',
    status: r.status || 'NEW',
    submissionCount: Number(r.submission_count || 1),
    lastSeenAt: toIso(r.last_seen_at),
    createdAt: toIso(r.created_at)
  };
}

export async function upsertVisitorLead({
  phone,
  normalizedPhone,
  source = 'STARTUP_PROMPT',
  userId = null,
  userName = null,
  voucherCode = ''
}) {
  const now = new Date().toISOString();
  const id = `lead_${normalizedPhone}`;

  if (isConnected()) {
    const res = await query(
      `INSERT INTO visitor_leads (
        id, phone, normalized_phone, source, user_id, user_name, voucher_code,
        status, submission_count, last_seen_at, created_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,'NEW',1,$8,$8)
      ON CONFLICT (normalized_phone) DO UPDATE SET
        phone = EXCLUDED.phone,
        source = COALESCE(NULLIF(EXCLUDED.source, ''), visitor_leads.source),
        user_id = COALESCE(EXCLUDED.user_id, visitor_leads.user_id),
        user_name = COALESCE(NULLIF(EXCLUDED.user_name, ''), visitor_leads.user_name),
        voucher_code = COALESCE(NULLIF(EXCLUDED.voucher_code, ''), visitor_leads.voucher_code),
        submission_count = visitor_leads.submission_count + 1,
        last_seen_at = CURRENT_TIMESTAMP
      RETURNING *`,
      [id, phone, normalizedPhone, source, userId, userName || null, voucherCode || null, now]
    );
    return mapVisitorLeadRow(res.rows[0]);
  }

  store.visitorLeads = store.visitorLeads || [];
  const idx = store.visitorLeads.findIndex((l) => l.normalizedPhone === normalizedPhone);
  if (idx >= 0) {
    const existing = store.visitorLeads[idx];
    const updated = {
      ...existing,
      phone,
      source: source || existing.source,
      userId: userId || existing.userId,
      userName: userName || existing.userName,
      voucherCode: voucherCode || existing.voucherCode,
      submissionCount: Number(existing.submissionCount || 1) + 1,
      lastSeenAt: now
    };
    store.visitorLeads[idx] = updated;
    return updated;
  }

  const created = {
    id,
    phone,
    normalizedPhone,
    source,
    userId: userId || null,
    userName: userName || '',
    voucherCode: voucherCode || '',
    notes: '',
    status: 'NEW',
    submissionCount: 1,
    lastSeenAt: now,
    createdAt: now
  };
  store.visitorLeads.unshift(created);
  return created;
}

export async function listVisitorLeads({ status = null, search = '', limit = 300 } = {}) {
  let list;
  if (isConnected()) {
    const clauses = [];
    const params = [];
    if (status && status !== 'ALL') {
      params.push(status.toUpperCase());
      clauses.push(`status = $${params.length}`);
    }
    params.push(Math.min(500, Math.max(1, Number(limit) || 300)));
    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const res = await query(
      `SELECT * FROM visitor_leads ${whereSql} ORDER BY last_seen_at DESC LIMIT $${params.length}`,
      params
    );
    list = res.rows.map(mapVisitorLeadRow);
  } else {
    list = [...(store.visitorLeads || [])].sort(
      (a, b) => new Date(b.lastSeenAt || b.createdAt || 0) - new Date(a.lastSeenAt || a.createdAt || 0)
    );
    if (status && status !== 'ALL') {
      list = list.filter((l) => (l.status || 'NEW').toUpperCase() === status.toUpperCase());
    }
    list = list.slice(0, limit);
  }

  if (search) {
    const q = search.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    list = list.filter(
      (l) =>
        l.phone?.toLowerCase().includes(q) ||
        (digits && l.normalizedPhone?.includes(digits)) ||
        l.userName?.toLowerCase().includes(q) ||
        l.source?.toLowerCase().includes(q) ||
        l.notes?.toLowerCase().includes(q)
    );
  }

  return list;
}

export async function updateVisitorLead(id, { status, notes } = {}) {
  if (isConnected()) {
    const existingRes = await query('SELECT * FROM visitor_leads WHERE id = $1 LIMIT 1', [id]);
    if (existingRes.rows.length === 0) return null;
    const current = mapVisitorLeadRow(existingRes.rows[0]);
    const nextStatus = status ? String(status).trim().toUpperCase() : current.status;
    const nextNotes = notes !== undefined ? String(notes).trim() : current.notes;
    const res = await query(
      'UPDATE visitor_leads SET status = $1, notes = $2 WHERE id = $3 RETURNING *',
      [nextStatus, nextNotes, id]
    );
    return mapVisitorLeadRow(res.rows[0]);
  }
  store.visitorLeads = store.visitorLeads || [];
  const idx = store.visitorLeads.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  store.visitorLeads[idx] = {
    ...store.visitorLeads[idx],
    ...(status ? { status: String(status).trim().toUpperCase() } : {}),
    ...(notes !== undefined ? { notes: String(notes).trim() } : {})
  };
  return store.visitorLeads[idx];
}

export async function deleteVisitorLead(id) {
  if (isConnected()) {
    const res = await query('DELETE FROM visitor_leads WHERE id = $1 RETURNING *', [id]);
    return res.rows.length > 0 ? mapVisitorLeadRow(res.rows[0]) : null;
  }
  store.visitorLeads = store.visitorLeads || [];
  const idx = store.visitorLeads.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  const [removed] = store.visitorLeads.splice(idx, 1);
  return removed;
}
