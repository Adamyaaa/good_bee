import { ROLES } from '../config/constants.js';

export const PARTNER_APPLICATION_ROLES = [
  ROLES.DEALER,
  ROLES.PRODUCER,
  ROLES.PROMOTER,
  ROLES.MEDIA_MANAGER,
  ROLES.DELIVERY_PARTNER
];

export const ELEVATABLE_ROLES = [ROLES.CUSTOMER, ...PARTNER_APPLICATION_ROLES];

export function deriveMarginFromTier(tier, fallback = 18) {
  const clean = String(tier || '').toLowerCase();
  if (clean.includes('platinum')) return 25;
  if (clean.includes('gold')) return 22;
  if (clean.includes('silver')) return 18;
  return Number(fallback) || 18;
}

function randomDigits(len = 4) {
  const min = Math.pow(10, len - 1);
  const max = Math.pow(10, len) - 1;
  return String(Math.floor(min + Math.random() * (max - min + 1)));
}

/**
 * Builds a complete user patch when promoting or reassigning a user's role,
 * ensuring isolated codes (dealerCode, referralCode, partnerCode, labCertId) and margins exist.
 */
export function buildRoleElevationPatch(existingUser, targetRole, overrides = {}, config = {}) {
  const patch = { role: targetRole };

  if (overrides.companyName !== undefined && String(overrides.companyName).trim()) {
    patch.companyName = String(overrides.companyName).trim();
  }
  if (overrides.gstNumber !== undefined && String(overrides.gstNumber).trim()) {
    patch.gstNumber = String(overrides.gstNumber).trim().toUpperCase();
  }
  if (overrides.city !== undefined && String(overrides.city).trim()) {
    patch.city = String(overrides.city).trim();
  }
  if (overrides.state !== undefined && String(overrides.state).trim()) {
    patch.state = String(overrides.state).trim();
  }
  if (overrides.phone !== undefined && String(overrides.phone).trim()) {
    patch.phone = String(overrides.phone).trim();
  }

  if (targetRole === ROLES.DEALER) {
    const chosenTier = String(overrides.tier || existingUser?.tier || 'Gold Tier Partner').trim();
    patch.tier = chosenTier;

    const explicitMargin = overrides.commissionMarginPct;
    if (explicitMargin !== undefined && explicitMargin !== '' && !Number.isNaN(Number(explicitMargin))) {
      patch.commissionMarginPct = Math.min(Math.max(Number(explicitMargin), 5), 45);
    } else if (existingUser?.commissionMarginPct && Number(existingUser.commissionMarginPct) > 0) {
      patch.commissionMarginPct = Number(existingUser.commissionMarginPct);
    } else {
      const defaultPct = config.rules?.dealerCommissionPct || 18;
      patch.commissionMarginPct = deriveMarginFromTier(chosenTier, defaultPct);
    }

    const cityCode = (patch.city || existingUser?.city || 'IND')
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'IND';
    patch.dealerCode =
      (overrides.dealerCode && String(overrides.dealerCode).trim().toUpperCase()) ||
      existingUser?.dealerCode ||
      `DLR-${cityCode}-${randomDigits(4)}`;

    if (!patch.companyName && !existingUser?.companyName) {
      patch.companyName = existingUser?.name || 'Good Bee Wholesale Partner';
    }
    patch.creditLimit = existingUser?.creditLimit || 250000;
  } else if (targetRole === ROLES.PRODUCER) {
    patch.labCertId =
      (overrides.labCertId && String(overrides.labCertId).trim().toUpperCase()) ||
      existingUser?.labCertId ||
      `LAB-GB-${randomDigits(4)}`;
    if (!patch.companyName && !existingUser?.companyName) {
      patch.companyName = existingUser?.name || 'Botanical Partner Lab';
    }
  } else if (targetRole === ROLES.PROMOTER) {
    const namePrefix = (existingUser?.name || 'BEE')
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 5)
      .toUpperCase() || 'BEE';
    patch.referralCode =
      (overrides.referralCode && String(overrides.referralCode).trim().toUpperCase()) ||
      existingUser?.referralCode ||
      `${namePrefix}${randomDigits(2)}`;
  } else if (targetRole === ROLES.DELIVERY_PARTNER) {
    patch.partnerCode =
      (overrides.partnerCode && String(overrides.partnerCode).trim().toUpperCase()) ||
      existingUser?.partnerCode ||
      `DEL-${new Date().getFullYear()}-${randomDigits(3)}`;
    patch.vehicleType =
      (overrides.vehicleType && String(overrides.vehicleType).trim()) ||
      existingUser?.vehicleType ||
      'Two-Wheeler EV';
    if (overrides.vehicleNumber !== undefined && String(overrides.vehicleNumber).trim()) {
      patch.vehicleNumber = String(overrides.vehicleNumber).trim().toUpperCase();
    }
    patch.deliveryZone =
      (overrides.deliveryZone && String(overrides.deliveryZone).trim()) ||
      existingUser?.deliveryZone ||
      patch.city ||
      existingUser?.city ||
      'Regional Dispatch Hub';
    patch.dutyStatus = existingUser?.dutyStatus || 'ON_DUTY';
  } else if (targetRole === ROLES.MEDIA_MANAGER) {
    patch.title = existingUser?.title || 'Media & Storefront Operations';
  } else if (targetRole === ROLES.CUSTOMER) {
    patch.title = 'Customer Account';
  }

  return patch;
}
