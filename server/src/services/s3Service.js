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

function readEnvConfig() {
  const region = (process.env.AWS_REGION || 'ap-south-1').trim();
  const bucket = (process.env.AWS_S3_BUCKET || '').trim();
  const accessKeyId = (process.env.AWS_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.AWS_SECRET_ACCESS_KEY || '').trim();
  const endpoint = (process.env.AWS_S3_ENDPOINT || '').trim();
  const forcePathStyle = process.env.AWS_S3_FORCE_PATH_STYLE === 'true';
  const rawPublicBase = (process.env.AWS_S3_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
  const publicBaseUrl =
    rawPublicBase || (bucket ? `https://${bucket}.s3.${region}.amazonaws.com` : '');

  return {
    region,
    bucket,
    accessKeyId,
    secretAccessKey,
    endpoint,
    forcePathStyle,
    publicBaseUrl
  };
}

export function isS3Configured() {
  const cfg = readEnvConfig();
  return Boolean(cfg.bucket && cfg.region && cfg.accessKeyId && cfg.secretAccessKey);
}

export function getPublicBaseUrl() {
  return readEnvConfig().publicBaseUrl;
}

export function getS3Client() {
  const cfg = readEnvConfig();
  if (!cfg.bucket || !cfg.accessKeyId || !cfg.secretAccessKey) {
    throw new Error(
      'AWS S3 is not configured. Please set AWS_REGION, AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY.'
    );
  }

  const signature = `${cfg.region}|${cfg.bucket}|${cfg.accessKeyId}|${cfg.endpoint}|${cfg.forcePathStyle}`;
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
  const base = getPublicBaseUrl();
  return base ? `${base}/${cleanKey}` : `/${cleanKey}`;
}

export function extractS3Key(keyOrUrl = '') {
  const raw = String(keyOrUrl || '').trim();
  if (!raw) return '';
  if (!raw.startsWith('http://') && !raw.startsWith('https://')) {
    return raw.replace(/^\/+/, '');
  }
  try {
    const parsed = new URL(raw);
    return parsed.pathname.replace(/^\/+/, '');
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

  if (raw.startsWith('/product_media/') || raw.startsWith('/assets/') || raw.startsWith('/reels/')) {
    return `${base}/public${raw}`;
  }
  if (raw.startsWith('/public/')) {
    return `${base}${raw}`;
  }
  return raw;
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

  const cacheControl = check.rule.isPrivate
    ? 'private, max-age=0, no-store'
    : 'public, max-age=31536000, immutable';

  const command = new PutObjectCommand({
    Bucket: config.bucket,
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
    bucket: config.bucket,
    region: config.region,
    isPrivate: check.rule.isPrivate,
    publicUrl: check.rule.isPrivate ? null : buildPublicUrl(key),
    expiresIn,
    requiredHeaders: {
      'Content-Type': check.cleanType
    }
  };
}

export async function createPresignedDownload(keyOrUrl, { expiresIn = 300, downloadFilename = '' } = {}) {
  const key = extractS3Key(keyOrUrl);
  if (!key) {
    throw new Error('A valid S3 object key or URL is required.');
  }
  const { client, config } = getS3Client();
  const params = {
    Bucket: config.bucket,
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
  const resolvedCache =
    cacheControl ||
    (isPrivate ? 'private, max-age=0, no-store' : 'public, max-age=31536000, immutable');

  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: cleanKey,
      Body: buffer,
      ContentType: contentType || 'application/octet-stream',
      CacheControl: resolvedCache
    })
  );

  return {
    key: cleanKey,
    bucket: config.bucket,
    isPrivate,
    publicUrl: isPrivate ? null : buildPublicUrl(cleanKey)
  };
}

export async function objectExistsInS3(key) {
  const { client, config } = getS3Client();
  try {
    await client.send(
      new HeadObjectCommand({
        Bucket: config.bucket,
        Key: String(key || '').replace(/^\/+/, '')
      })
    );
    return true;
  } catch {
    return false;
  }
}

export async function deleteObjectFromS3(keyOrUrl) {
  const key = extractS3Key(keyOrUrl);
  if (!key) return false;
  const { client, config } = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: key
    })
  );
  return true;
}

export function getPublicStorageSummary() {
  const cfg = readEnvConfig();
  return {
    configured: isS3Configured(),
    region: cfg.region,
    bucket: cfg.bucket ? `${cfg.bucket.slice(0, 3)}***` : null,
    publicBaseUrl: cfg.publicBaseUrl || null,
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
