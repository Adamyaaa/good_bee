/**
 * Normalize Indian mobile/WhatsApp numbers to a canonical 10-digit value and +91 display string.
 */
export function normalizeIndianPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (!/^\d{10}$/.test(digits) || /^(\d)\1{9}$/.test(digits)) {
    return null;
  }
  return {
    normalizedPhone: digits,
    displayPhone: `+91 ${digits}`
  };
}
