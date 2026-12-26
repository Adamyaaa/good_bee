import crypto from 'crypto';

const LEGACY_DEV_JWT_SECRET = 'goodbee_secret_luxury_token_key_2026';
const DEFAULT_PROD_ORIGINS = [
  'https://goodbee.online',
  'https://www.goodbee.online',
  'https://good-bee.vercel.app',
  'https://goodbee.in',
  'https://www.goodbee.in'
];

let ephemeralDevSecret = null;

export function isProduction() {
  return String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production';
}

export function isDemoSeedEnabled() {
  if (!isProduction()) return true;
  return String(process.env.ALLOW_DEMO_SEED || '').trim().toLowerCase() === 'true';
}

/**
 * Returns the active JWT signing secret.
 * In production, a strong non-default JWT_SECRET env var (>= 32 chars) is mandatory.
 */
export function getJwtSecret() {
  const configured = String(process.env.JWT_SECRET || '').trim();
  if (configured) {
    if (isProduction()) {
      if (configured === LEGACY_DEV_JWT_SECRET) {
        throw new Error('FATAL: JWT_SECRET cannot use the legacy development default in production.');
      }
      if (configured.length < 32) {
        throw new Error('FATAL: JWT_SECRET must be at least 32 characters long in production.');
      }
    }
    return configured;
  }

  if (isProduction()) {
    throw new Error('FATAL: JWT_SECRET environment variable is required when NODE_ENV=production.');
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

/**
 * Returns a domain-separated HMAC secret for guest order checkout tokens.
 */
export function getCheckoutTokenSecret() {
  const explicit = String(process.env.CHECKOUT_TOKEN_SECRET || '').trim();
  if (explicit) {
    if (isProduction() && (explicit === LEGACY_DEV_JWT_SECRET || explicit.length < 32)) {
      throw new Error('FATAL: CHECKOUT_TOKEN_SECRET must be strong (>= 32 chars) in production.');
    }
    return explicit;
  }
  return crypto
    .createHmac('sha256', getJwtSecret())
    .update('goodbee-checkout-token-v1')
    .digest('hex');
}

/**
 * Parses CORS_ORIGIN strictly in production (disallowing wildcard '*' by default).
 */
export function getAllowedCorsOrigins() {
  const raw = String(process.env.CORS_ORIGIN || '').trim();
  if (!isProduction()) {
    if (!raw || raw === '*') return '*';
    return raw.split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
  }

  if (!raw || raw === '*') {
    if (String(process.env.ALLOW_WILDCARD_CORS || '').trim().toLowerCase() === 'true') {
      return '*';
    }
    console.warn(
      '[Security] CORS_ORIGIN is unset or "*" in production; restricting to safe default storefront origins.'
    );
    return DEFAULT_PROD_ORIGINS;
  }

  const origins = raw.split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
  return origins.length > 0 ? origins : DEFAULT_PROD_ORIGINS;
}

/**
 * Validates required production environment configuration before accepting traffic.
 */
export function validateProductionConfig() {
  if (!isProduction()) return;

  getJwtSecret();
  getCheckoutTokenSecret();

  const dbUrl = String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
  if (!dbUrl) {
    throw new Error(
      'FATAL: DATABASE_URL (or POSTGRES_URL) is required in production. In-memory storage fallback is disabled when NODE_ENV=production.'
    );
  }
}
