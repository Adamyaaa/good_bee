import { Router } from 'express';
import { getPlatformConfig, savePlatformConfig, getSiteContent } from '../db/repo.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import { WhatsAppService } from '../services/whatsappService.js';
import {
  BRANDING_ASSETS,
  CIRCULAR_CONCERN_FILTERS,
  STORE_POLICIES,
  evaluatePincode
} from '../config/storefrontMeta.js';

const router = Router();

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
        upiVpa: siteContent.upiVpa || config.payment.upiVpa,
        payeeName: siteContent.payeeName || config.payment.payeeName
      },
      customerCare: {
        whatsappNumber: phone,
        conciergeUrl: WhatsAppService.createConciergeUrl('', phone, greeting),
        supportEmail: siteContent.supportEmail || 'care@goodbee.in',
        operatingHours: siteContent.operatingHours || 'Mon – Sat: 9:30 AM – 7:00 PM IST',
        storeAddress: siteContent.storeAddress || 'Good Bee Skincare Studio, Bengaluru, Karnataka, India'
      },
      branding: BRANDING_ASSETS,
      concernFilters: CIRCULAR_CONCERN_FILTERS,
      policies: STORE_POLICIES,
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
      branding: BRANDING_ASSETS,
      concernFilters: CIRCULAR_CONCERN_FILTERS,
      policies: STORE_POLICIES,
      customerCare: {
        whatsappNumber: phone,
        conciergeUrl: WhatsAppService.createConciergeUrl('', phone, greeting),
        supportEmail: siteContent.supportEmail || 'care@goodbee.in',
        operatingHours: siteContent.operatingHours || 'Mon – Sat: 9:30 AM – 7:00 PM IST',
        storeAddress: siteContent.storeAddress || 'Good Bee Skincare Studio, Bengaluru, Karnataka, India'
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/config/pincode/:pincode - Pincode delivery ETA, COD & climate recommendation
router.get('/pincode/:pincode', (req, res) => {
  const result = evaluatePincode(req.params.pincode);
  if (!result.valid) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// GET /api/v1/config/admin - Admin view of all settings
router.get('/admin', requireAuth, requireRole([ROLES.ADMIN]), async (req, res, next) => {
  try {
    const config = await getPlatformConfig();
    res.json({ config });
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
