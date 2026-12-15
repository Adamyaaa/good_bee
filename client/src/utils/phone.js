/**
 * Extract 10-digit Indian mobile digits from raw input or autofilled +91 strings.
 */
export function extractPhoneDigits(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

/**
 * Validate a 10-digit Indian mobile/WhatsApp number (rejects trivial repeated digits).
 */
export function isValidMobileNumber(raw) {
  const digits = extractPhoneDigits(raw);
  return /^\d{10}$/.test(digits) && !/^(\d)\1{9}$/.test(digits);
}

/**
 * Format 10 digits for storefront display & Checkout pre-fill (+91 9876543210).
 */
export function formatIndianDisplayPhone(raw) {
  const digits = extractPhoneDigits(raw);
  if (digits.length !== 10) return String(raw || '').trim();
  return `+91 ${digits}`;
}

/**
 * Format phone digits for wa.me links (91XXXXXXXXXX).
 */
export function formatWhatsAppNumberDigits(raw) {
  const digits = extractPhoneDigits(raw);
  if (digits.length === 10) return `91${digits}`;
  return String(raw || '').replace(/\D/g, '');
}
