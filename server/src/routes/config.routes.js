import { Router } from 'express';
import { getPlatformConfig, savePlatformConfig, getSiteContent, upsertVisitorLead } from '../db/repo.js';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { WhatsAppService } from '../services/whatsappService.js';
import {
  isS3Configured,
  getStorageProvider,
  getStorageProviderLabel,
  getPublicBaseUrl,
  resolvePublicAssetUrl
} from '../services/s3Service.js';
import { getRazorpayPublicStatus } from '../services/razorpayService.js';
import { ShippingService, getShippingAdminStatus } from '../services/shippingService.js';
import { normalizeIndianPhone } from '../utils/phone.js';
import {
  BRANDING_ASSETS,
  CIRCULAR_CONCERN_FILTERS,
  STORE_POLICIES,
  evaluatePincode
} from '../config/storefrontMeta.js';

const router = Router();

function resolveBrandingAssets(assets) {
  return Object.fromEntries(
    Object.entries(assets).map(([k, v]) => [k, resolvePublicAssetUrl(v)])
  );
}

function resolveConcernFilters(filters) {
  return filters.map((item) => ({
    ...item,
    image: resolvePublicAssetUrl(item.image)
  }));
}

// GET /api/v1/config/public - Public settings + storefront CMS + app branding/filters
router.get('/public', async (req, res, next) => {
  try {
    const [config, siteContent] = await Promise.all([getPlatformConfig(), getSiteContent()]);
    const phone = siteContent.whatsappNumber || config.whatsapp.phoneNumber || '+91-9963075000';
    const greeting = siteContent.whatsappGreeting || config.whatsapp.welcomeMessage;

    res.json({
      whatsapp: {
        phoneNumber: phone,
        conciergeUrl: WhatsAppService.createConciergeUrl('', phone, greeting),
        enabled: config.whatsapp.enableConcierge !== false
      },
      payment: {
        currency: config.payment.currency || 'INR',
        allowDynamicQr: config.payment.allowDynamicQr !== false,
        allowRazorpay: config.payment.allowRazorpay !== false,
        upiVpa: siteContent.upiVpa || config.payment.upiVpa,
        payeeName: siteContent.payeeName || config.payment.payeeName,
        razorpay: getRazorpayPublicStatus()
      },
      customerCare: {
        whatsappNumber: phone,
        conciergeUrl: WhatsAppService.createConciergeUrl('', phone, greeting),
        supportEmail: siteContent.supportEmail || 'care@goodbee.in',
        websiteUrl: siteContent.websiteUrl || 'https://goodbee.online',
        operatingHours: siteContent.operatingHours || 'Mon – Sat: 9:30 AM – 7:00 PM IST',
        storeAddress: siteContent.storeAddress || 'Good Bee Skincare Studio, Bengaluru, Karnataka, India'
      },
      branding: resolveBrandingAssets(BRANDING_ASSETS),
      concernFilters: resolveConcernFilters(CIRCULAR_CONCERN_FILTERS),
      policies: STORE_POLICIES,
      media: {
        provider: getStorageProvider(),
        providerLabel: getStorageProviderLabel(),
        configured: isS3Configured(),
        publicBaseUrl: getPublicBaseUrl() || null
      },
      site: siteContent
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/config/storefront-meta - Exact website logos, circular photo filters, customer care & policies for mobile/web sync
router.get('/storefront-meta', async (req, res, next) => {
  try {
    const siteContent = await getSiteContent().catch(() => ({}));
    const phone = siteContent.whatsappNumber || '+91-9963075000';
    const greeting = siteContent.whatsappGreeting || 'Hello Good Bee Concierge, I would like guidance on natural skincare formulations.';
    res.json({
      branding: resolveBrandingAssets(BRANDING_ASSETS),
      concernFilters: resolveConcernFilters(CIRCULAR_CONCERN_FILTERS),
      policies: STORE_POLICIES,
      media: {
        provider: getStorageProvider(),
        providerLabel: getStorageProviderLabel(),
        configured: isS3Configured(),
        publicBaseUrl: getPublicBaseUrl() || null
      },
      customerCare: {
        whatsappNumber: phone,
        conciergeUrl: WhatsAppService.createConciergeUrl('', phone, greeting),
        supportEmail: siteContent.supportEmail || 'care@goodbee.in',
        websiteUrl: siteContent.websiteUrl || 'https://goodbee.online',
        operatingHours: siteContent.operatingHours || 'Mon – Sat: 9:30 AM – 7:00 PM IST',
        storeAddress: siteContent.storeAddress || 'Good Bee Skincare Studio, Bengaluru, Karnataka, India'
      }
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/config/visitor-phone - Capture storefront visitor mobile/WhatsApp number
router.post('/visitor-phone', optionalAuth, async (req, res, next) => {
  try {
    const { phone, source = 'STARTUP_PROMPT', voucherCode = '' } = req.body || {};
    const parsed = normalizeIndianPhone(phone);
    if (!parsed) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    const cleanSource = String(source || 'STARTUP_PROMPT').trim().toUpperCase().slice(0, 64) || 'STARTUP_PROMPT';
    const cleanVoucher = String(voucherCode || '').trim().toUpperCase().slice(0, 64);

    const lead = await upsertVisitorLead({
      phone: parsed.displayPhone,
      normalizedPhone: parsed.normalizedPhone,
      source: cleanSource,
      userId: req.user?.id || null,
      userName: req.user?.name || null,
      voucherCode: cleanVoucher
    });

    res.status(201).json({
      ok: true,
      phone: parsed.displayPhone,
      normalizedPhone: parsed.normalizedPhone,
      lead
    });
  } catch (err) {
    next(err);
  }
});

const pincodeCache = new Map();
const PINCODE_CACHE_TTL_MS = 10 * 60 * 1000;

// GET /api/v1/config/pincode/:pincode - Pincode delivery ETA, COD & climate recommendation
// Uses live courier serviceability silently behind the scenes when configured; falls back to static zones.
router.get('/pincode/:pincode', async (req, res) => {
  const result = evaluatePincode(req.params.pincode);
  if (!result.valid) {
    return res.status(400).json(result);
  }

  const cached = pincodeCache.get(result.pincode);
  if (cached && Date.now() < cached.expiresAt) {
    return res.json(cached.payload);
  }

  let merged = result;
  try {
    const live = await ShippingService.checkServiceability({ deliveryPincode: result.pincode, cod: true });
    if (live) {
      merged = {
        ...result,
        serviceable: live.serviceable,
        codAvailable: live.codAvailable,
        city: live.city || result.city,
        state: live.state || result.state,
        etaDaysMin: live.etaDaysMin ?? result.etaDaysMin,
        etaDaysMax: live.etaDaysMax ?? result.etaDaysMax,
        etaLabel: live.serviceable ? (live.etaLabel || result.etaLabel) : 'Currently unserviceable'
      };
    }
  } catch {
    // Silent fallback to baseline estimates so storefront checkout is never disrupted
  }

  pincodeCache.set(result.pincode, { payload: merged, expiresAt: Date.now() + PINCODE_CACHE_TTL_MS });
  res.json(merged);
});

// GET /api/v1/config/admin - Admin view of all settings
router.get('/admin', requireAuth, requireRole([ROLES.ADMIN]), async (req, res, next) => {
  try {
    const config = await getPlatformConfig();
    res.json({ config, razorpay: getRazorpayPublicStatus(), shipping: getShippingAdminStatus() });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/config/admin - Admin update payment and WhatsApp settings
router.put('/admin', requireAuth, requireRole([ROLES.ADMIN]), async (req, res, next) => {
  try {
    const { payment, whatsapp, rules } = req.body;
    const config = await savePlatformConfig({ payment, whatsapp, rules });
    res.json({
      message: 'Configuration updated successfully.',
      config
    });
  } catch (err) {
    next(err);
  }
});

export default router;
