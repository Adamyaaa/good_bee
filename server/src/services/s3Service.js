import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';
import path from 'path';
import { ROLES } from '../config/constants.js';

const IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'];
const IMAGE_AND_SVG_TYPES = [...IMAGE_TYPES, 'image/svg+xml'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const DOC_TYPES = ['application/pdf', ...IMAGE_TYPES];

export const UPLOAD_SCOPES = {
  'product-media': {
    prefix: 'public/product_media',
    isPrivate: false,
    maxBytes: 10 * 1024 * 1024,
    allowedTypes: IMAGE_TYPES,
    allowedRoles: [ROLES.ADMIN, ROLES.MEDIA_MANAGER, ROLES.PRODUCER]
  },
  'brand-assets': {
    prefix: 'public/assets',
    isPrivate: false,
    maxBytes: 10 * 1024 * 1024,
    allowedTypes: IMAGE_AND_SVG_TYPES,
    allowedRoles: [ROLES.ADMIN, ROLES.MEDIA_MANAGER]
  },
  'cms-banner': {
    prefix: 'public/cms',
    isPrivate: false,
    maxBytes: 25 * 1024 * 1024,
    allowedTypes: [...IMAGE_TYPES, ...VIDEO_TYPES],
    allowedRoles: [ROLES.ADMIN, ROLES.MEDIA_MANAGER]
  },
  'reels-video': {
    prefix: 'public/reels',
    isPrivate: false,
    maxBytes: 100 * 1024 * 1024,
    allowedTypes: [...VIDEO_TYPES, ...IMAGE_TYPES],
    allowedRoles: [ROLES.ADMIN, ROLES.MEDIA_MANAGER]
  },
  'producer-field-media': {
    prefix: 'public/producer/fields',
    isPrivate: false,
    maxBytes: 100 * 1024 * 1024,
    allowedTypes: [...IMAGE_TYPES, ...VIDEO_TYPES],
    allowedRoles: [ROLES.ADMIN, ROLES.MEDIA_MANAGER, ROLES.PRODUCER]
  },
  'producer-facility-media': {
    prefix: 'public/producer/facilities',
    isPrivate: false,
    maxBytes: 100 * 1024 * 1024,
    allowedTypes: [...IMAGE_TYPES, ...VIDEO_TYPES],
    allowedRoles: [ROLES.ADMIN, ROLES.MEDIA_MANAGER, ROLES.PRODUCER]
  },
  'producer-coa': {
    prefix: 'private/producer/coa',
    isPrivate: true,
    maxBytes: 20 * 1024 * 1024,
    allowedTypes: DOC_TYPES,
    allowedRoles: [ROLES.ADMIN, ROLES.MEDIA_MANAGER, ROLES.PRODUCER]
  },
  'order-documents': {
    prefix: 'private/orders/docs',
    isPrivate: true,
    maxBytes: 15 * 1024 * 1024,
    allowedTypes: DOC_TYPES,
    allowedRoles: [ROLES.ADMIN]
  }
};

let cachedClient = null;
let cachedSignature = '';

function normalizeProvider(raw = '') {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return '';
  if (val === 'r2' || val === 'cloudflare_r2' || val === 'cloudflare-r2' || val === 'cloudflare') {
    return 'CLOUDFLARE_R2';
  }
  if (val === 's3' || val === 'aws' || val === 'aws_s3' || val === 'aws-s3') {
    return 'AWS_S3';
  }
  return '';
}

function buildR2Endpoint(accountId = '', jurisdiction = '') {
  const cleanAccount = String(accountId || '').trim();
  if (!cleanAccount) return '';
  const cleanJurisdiction = String(jurisdiction || '').trim().toLowerCase();
  if (cleanJurisdiction && cleanJurisdiction !== 'default') {
    return `https://${cleanAccount}.${cleanJurisdiction}.r2.cloudflarestorage.com`;
  }
  return `https://${cleanAccount}.r2.cloudflarestorage.com`;
}

function readEnvConfig() {
  const explicitProvider = normalizeProvider(process.env.STORAGE_PROVIDER);
  const r2AccountId = (process.env.R2_ACCOUNT_ID || '').trim();
  const r2Jurisdiction = (process.env.R2_JURISDICTION || '').trim().toLowerCase();
  const r2Bucket = (process.env.R2_BUCKET || process.env.R2_PUBLIC_BUCKET || '').trim();
  const r2PrivateBucket = (process.env.R2_PRIVATE_BUCKET || '').trim();
  const r2AccessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
  const r2SecretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
  const r2Endpoint = (process.env.R2_ENDPOINT || '').trim();
  const r2PublicBase = (process.env.R2_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');

  const awsEndpoint = (process.env.AWS_S3_ENDPOINT || '').trim();
  const hasR2Signals = Boolean(
    r2AccountId ||
      r2Bucket ||
      r2PrivateBucket ||
      r2AccessKeyId ||
      r2Endpoint ||
      r2PublicBase ||
      /r2\.cloudflarestorage\.com/i.test(awsEndpoint)
  );

  const provider = explicitProvider || (hasR2Signals ? 'CLOUDFLARE_R2' : 'AWS_S3');

  if (provider === 'CLOUDFLARE_R2') {
    const bucket = r2Bucket || (process.env.AWS_S3_BUCKET || '').trim();
    const privateBucket = r2PrivateBucket || bucket;
    const accessKeyId = r2AccessKeyId || (process.env.AWS_ACCESS_KEY_ID || '').trim();
    const secretAccessKey = r2SecretAccessKey || (process.env.AWS_SECRET_ACCESS_KEY || '').trim();
    const endpoint = r2Endpoint || awsEndpoint || buildR2Endpoint(r2AccountId, r2Jurisdiction);
    const region = (process.env.R2_REGION || 'auto').trim() || 'auto';
    const forcePathStyle =
      (process.env.R2_FORCE_PATH_STYLE || process.env.AWS_S3_FORCE_PATH_STYLE || '').trim() === 'true';
    const rawPublicBase = r2PublicBase || (process.env.AWS_S3_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');

    return {
      provider,
      providerLabel: 'Cloudflare R2',
      accountId: r2AccountId,
      jurisdiction: r2Jurisdiction || 'default',
      region,
      bucket,
      privateBucket,
      accessKeyId,
      secretAccessKey,
      endpoint,
      forcePathStyle,
      publicBaseUrl: rawPublicBase
    };
  }

  const region = (process.env.AWS_REGION || 'ap-south-1').trim();
  const bucket = (process.env.AWS_S3_BUCKET || '').trim();
  const privateBucket = (process.env.AWS_S3_PRIVATE_BUCKET || '').trim() || bucket;
  const accessKeyId = (process.env.AWS_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.AWS_SECRET_ACCESS_KEY || '').trim();
  const endpoint = awsEndpoint;
  const forcePathStyle = process.env.AWS_S3_FORCE_PATH_STYLE === 'true';
  const rawPublicBase = (process.env.AWS_S3_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
  const publicBaseUrl =
    rawPublicBase || (bucket ? `https://${bucket}.s3.${region}.amazonaws.com` : '');

  return {
    provider: 'AWS_S3',
    providerLabel: 'AWS S3',
    accountId: '',
    jurisdiction: '',
    region,
    bucket,
    privateBucket,
    accessKeyId,
    secretAccessKey,
    endpoint,
    forcePathStyle,
    publicBaseUrl
  };
}

export function getStorageProvider() {
  return readEnvConfig().provider;
}

export function getStorageProviderLabel() {
  return readEnvConfig().providerLabel;
}

export function isS3Configured() {
  const cfg = readEnvConfig();
  if (cfg.provider === 'CLOUDFLARE_R2') {
    return Boolean(cfg.bucket && cfg.endpoint && cfg.accessKeyId && cfg.secretAccessKey);
  }
  return Boolean(cfg.bucket && cfg.region && cfg.accessKeyId && cfg.secretAccessKey);
}

export const isStorageConfigured = isS3Configured;

export function getPublicBaseUrl() {
  return readEnvConfig().publicBaseUrl;
}

function resolveBucketForKey(key = '', isPrivateHint = null, cfg = readEnvConfig()) {
  const cleanKey = String(key || '').replace(/^\/+/, '');
  const isPrivate = isPrivateHint !== null ? Boolean(isPrivateHint) : cleanKey.startsWith('private/');
  if (isPrivate && cfg.privateBucket) {
    return cfg.privateBucket;
  }
  return cfg.bucket;
}

export function getS3Client() {
  const cfg = readEnvConfig();
  if (cfg.provider === 'CLOUDFLARE_R2') {
    if (!cfg.bucket || !cfg.endpoint || !cfg.accessKeyId || !cfg.secretAccessKey) {
      throw new Error(
        'Cloudflare R2 is not configured. Please set R2_ACCOUNT_ID (or R2_ENDPOINT), R2_BUCKET, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY.'
      );
    }
  } else if (!cfg.bucket || !cfg.accessKeyId || !cfg.secretAccessKey) {
    throw new Error(
      'Object storage is not configured. Please set R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY (or AWS S3 credentials).'
    );
  }

  const signature = `${cfg.provider}|${cfg.region}|${cfg.bucket}|${cfg.privateBucket}|${cfg.accessKeyId}|${cfg.endpoint}|${cfg.forcePathStyle}`;
  if (!cachedClient || cachedSignature !== signature) {
    const clientConfig = {
      region: cfg.region,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey
      },
      forcePathStyle: cfg.forcePathStyle
    };
    if (cfg.endpoint) {
      clientConfig.endpoint = cfg.endpoint;
    }
    // R2 and S3-compatible providers reject default SDK v3.729+ empty CRC32 checksum headers on presigned PUTs
    if (cfg.provider === 'CLOUDFLARE_R2' || cfg.endpoint) {
      clientConfig.requestChecksumCalculation = 'WHEN_REQUIRED';
      clientConfig.responseChecksumValidation = 'WHEN_REQUIRED';
    }
    cachedClient = new S3Client(clientConfig);
    cachedSignature = signature;
  }

  return { client: cachedClient, config: cfg };
}

export function sanitizeFilename(rawName = 'file') {
  const ext = path.extname(String(rawName || '')).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const base = path
    .basename(String(rawName || 'file'), path.extname(String(rawName || '')))
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 64);
  return `${base || 'asset'}${ext}`;
}

export function buildPublicUrl(key) {
  const cleanKey = String(key || '').replace(/^\/+/, '');
  if (!cleanKey) return '';
  const cfg = readEnvConfig();
  if (cfg.publicBaseUrl) {
    return `${cfg.publicBaseUrl}/${cleanKey}`;
  }
  if (cfg.provider === 'CLOUDFLARE_R2' && cleanKey.startsWith('public/')) {
    const apiBase = (process.env.PUBLIC_API_BASE_URL || process.env.RENDER_EXTERNAL_URL || '')
      .trim()
      .replace(/\/+$/, '');
    return `${apiBase}/api/v1/storage/public?key=${encodeURIComponent(cleanKey)}`;
  }
  return `/${cleanKey}`;
}

export function extractS3Key(keyOrUrl = '') {
  const raw = String(keyOrUrl || '').trim();
  if (!raw) return '';
  if (!raw.startsWith('http://') && !raw.startsWith('https://')) {
    if (raw.includes('/api/v1/storage/public')) {
      try {
        const parsedRel = new URL(raw, 'http://localhost');
        const qKey = parsedRel.searchParams.get('key');
        if (qKey) return qKey.replace(/^\/+/, '');
      } catch {}
    }
    return raw.replace(/^\/+/, '');
  }
  try {
    const parsed = new URL(raw);
    if (parsed.pathname.endsWith('/api/v1/storage/public')) {
      const qKey = parsed.searchParams.get('key');
      if (qKey) return qKey.replace(/^\/+/, '');
    }
    let cleanPath = parsed.pathname.replace(/^\/+/, '');
    const cfg = readEnvConfig();
    const isApiEndpoint = /\.(r2\.cloudflarestorage\.com|amazonaws\.com)$/i.test(parsed.hostname);
    if (isApiEndpoint) {
      for (const candidateBucket of [cfg.bucket, cfg.privateBucket].filter(Boolean)) {
        if (cleanPath.startsWith(`${candidateBucket}/`)) {
          cleanPath = cleanPath.slice(candidateBucket.length + 1);
          break;
        }
      }
    }
    return cleanPath;
  } catch {
    return raw;
  }
}

export function resolvePublicAssetUrl(localOrRemote = '') {
  const raw = String(localOrRemote || '').trim();
  if (!raw) return '';
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;

  const base = getPublicBaseUrl();
  if (!base) return raw;

  if (
    raw.startsWith('/product_media/') ||
    raw.startsWith('/assets/') ||
    raw.startsWith('/reels/') ||
    raw.startsWith('/cms/')
  ) {
    return `${base}/public${raw}`;
  }
  if (raw.startsWith('/public/')) {
    return `${base}${raw}`;
  }
  return raw;
}

export function rewriteLegacyMediaUrl(
  localOrRemote = '',
  { rewriteFromS3 = false, replaceBase = '', targetBase = '' } = {}
) {
  const raw = String(localOrRemote || '').trim();
  if (!raw) return '';

  const cleanTarget = String(targetBase || getPublicBaseUrl() || '').trim().replace(/\/+$/, '');
  const cleanReplace = String(replaceBase || '').trim().replace(/\/+$/, '');

  if (cleanReplace && cleanTarget && raw.startsWith(`${cleanReplace}/`)) {
    return `${cleanTarget}${raw.slice(cleanReplace.length)}`;
  }

  if (rewriteFromS3 && cleanTarget) {
    const s3Match = raw.match(/^https?:\/\/[^/]+\.s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com(\/.*)$/i);
    if (s3Match) {
      return `${cleanTarget}${s3Match[1]}`;
    }
  }

  return resolvePublicAssetUrl(raw);
}

export function validateUploadSpec({ scope, contentType, sizeBytes, userRole }) {
  const rule = UPLOAD_SCOPES[scope];
  if (!rule) {
    return { ok: false, status: 400, error: `Unsupported upload scope: ${scope}` };
  }
  if (userRole && !rule.allowedRoles.includes(userRole)) {
    return {
      ok: false,
      status: 403,
      error: `Role ${userRole} is not allowed to upload to scope "${scope}".`
    };
  }
  const cleanType = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (!cleanType || !rule.allowedTypes.includes(cleanType)) {
    return {
      ok: false,
      status: 400,
      error: `File type "${cleanType || 'unknown'}" is not allowed for ${scope}. Allowed: ${rule.allowedTypes.join(', ')}`
    };
  }
  const numericSize = Number(sizeBytes || 0);
  if (numericSize > rule.maxBytes) {
    const maxMb = Math.round(rule.maxBytes / (1024 * 1024));
    return {
      ok: false,
      status: 400,
      error: `File exceeds the ${maxMb} MB limit for ${scope}.`
    };
  }
  return { ok: true, rule, cleanType };
}

export async function createPresignedUpload({
  scope,
  filename,
  contentType,
  sizeBytes,
  userRole,
  userId = 'system',
  entityId = ''
}) {
  const check = validateUploadSpec({ scope, contentType, sizeBytes, userRole });
  if (!check.ok) {
    const err = new Error(check.error);
    err.status = check.status;
    throw err;
  }

  const { client, config } = getS3Client();
  const safeName = sanitizeFilename(filename);
  const ym = new Date().toISOString().slice(0, 7); // YYYY-MM
  const randomId = crypto.randomBytes(4).toString('hex');
  const ownerSeg = entityId
    ? String(entityId).replace(/[^a-zA-Z0-9_-]/g, '')
    : String(userId).replace(/[^a-zA-Z0-9_-]/g, '');
  const key = `${check.rule.prefix}/${ym}/${ownerSeg}-${Date.now()}-${randomId}-${safeName}`;

  const targetBucket = resolveBucketForKey(key, check.rule.isPrivate, config);
  const cacheControl = check.rule.isPrivate
    ? 'private, max-age=0, no-store'
    : 'public, max-age=31536000, immutable';

  const command = new PutObjectCommand({
    Bucket: targetBucket,
    Key: key,
    ContentType: check.cleanType,
    CacheControl: cacheControl
  });

  const expiresIn = 600;
  const uploadUrl = await getSignedUrl(client, command, { expiresIn });

  return {
    uploadUrl,
    method: 'PUT',
    key,
    provider: config.provider,
    bucket: targetBucket,
    region: config.region,
    isPrivate: check.rule.isPrivate,
    publicUrl: check.rule.isPrivate ? null : buildPublicUrl(key),
    expiresIn,
    requiredHeaders: {
      'Content-Type': check.cleanType
    }
  };
}

export async function createPresignedDownload(
  keyOrUrl,
  { expiresIn = 300, downloadFilename = '', isPrivate = null } = {}
) {
  const key = extractS3Key(keyOrUrl);
  if (!key) {
    throw new Error('A valid object key or URL is required.');
  }
  const { client, config } = getS3Client();
  const targetBucket = resolveBucketForKey(key, isPrivate, config);
  const params = {
    Bucket: targetBucket,
    Key: key
  };
  if (downloadFilename) {
    params.ResponseContentDisposition = `inline; filename="${sanitizeFilename(downloadFilename)}"`;
  }
  const command = new GetObjectCommand(params);
  const downloadUrl = await getSignedUrl(client, command, { expiresIn });
  return { key, downloadUrl, expiresIn };
}

export async function uploadBufferToS3({ key, buffer, contentType, isPrivate = false, cacheControl }) {
  const { client, config } = getS3Client();
  const cleanKey = String(key || '').replace(/^\/+/, '');
  const targetBucket = resolveBucketForKey(cleanKey, isPrivate, config);
  const resolvedCache =
    cacheControl ||
    (isPrivate ? 'private, max-age=0, no-store' : 'public, max-age=31536000, immutable');

  await client.send(
    new PutObjectCommand({
      Bucket: targetBucket,
      Key: cleanKey,
      Body: buffer,
      ContentType: contentType || 'application/octet-stream',
      CacheControl: resolvedCache
    })
  );

  return {
    key: cleanKey,
    bucket: targetBucket,
    isPrivate,
    publicUrl: isPrivate ? null : buildPublicUrl(cleanKey)
  };
}

export async function objectExistsInS3(key, { isPrivate = null } = {}) {
  const { client, config } = getS3Client();
  const cleanKey = String(key || '').replace(/^\/+/, '');
  const targetBucket = resolveBucketForKey(cleanKey, isPrivate, config);
  try {
    await client.send(
      new HeadObjectCommand({
        Bucket: targetBucket,
        Key: cleanKey
      })
    );
    return true;
  } catch {
    return false;
  }
}

export async function deleteObjectFromS3(keyOrUrl, { isPrivate = null } = {}) {
  const key = extractS3Key(keyOrUrl);
  if (!key) return false;
  const { client, config } = getS3Client();
  const targetBucket = resolveBucketForKey(key, isPrivate, config);
  await client.send(
    new DeleteObjectCommand({
      Bucket: targetBucket,
      Key: key
    })
  );
  return true;
}

export function getPublicStorageSummary() {
  const cfg = readEnvConfig();
  return {
    configured: isS3Configured(),
    provider: cfg.provider,
    providerLabel: cfg.providerLabel,
    region: cfg.region,
    bucket: cfg.bucket ? `${cfg.bucket.slice(0, 3)}***` : null,
    privateBucketSeparated: Boolean(cfg.privateBucket && cfg.privateBucket !== cfg.bucket),
    publicBaseUrl: cfg.publicBaseUrl || null,
    publicUrlConfigured: Boolean(cfg.publicBaseUrl),
    scopes: Object.fromEntries(
      Object.entries(UPLOAD_SCOPES).map(([k, v]) => [
        k,
        {
          isPrivate: v.isPrivate,
          maxBytes: v.maxBytes,
          allowedTypes: v.allowedTypes
        }
      ])
    )
  };
}
