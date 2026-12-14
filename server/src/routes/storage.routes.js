import { Router } from 'express';
import {
  listMediaAssets,
  findMediaAssetByIdOrKey,
  createMediaAsset,
  deleteMediaAsset
} from '../db/repo.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';
import {
  UPLOAD_SCOPES,
  isS3Configured,
  getPublicStorageSummary,
  createPresignedUpload,
  createPresignedDownload,
  deleteObjectFromS3,
  extractS3Key,
  buildPublicUrl
} from '../services/s3Service.js';

const router = Router();

// GET /api/v1/storage/status - Safe public capabilities & public S3 base URL
router.get('/status', (req, res) => {
  res.json(getPublicStorageSummary());
});

// POST /api/v1/storage/presign-upload - Issue presigned PUT URL for direct browser-to-S3 upload
router.post('/presign-upload', requireAuth, async (req, res, next) => {
  try {
    if (!isS3Configured()) {
      return res.status(503).json({
        error:
          'AWS S3 storage is not configured on the server yet. Set AWS_REGION, AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY in server/.env.'
      });
    }

    const { scope = 'product-media', filename, contentType, sizeBytes = 0, entityId = '' } = req.body || {};
    if (!filename || !contentType) {
      return res.status(400).json({ error: 'filename and contentType are required.' });
    }

    const signed = await createPresignedUpload({
      scope,
      filename,
      contentType,
      sizeBytes,
      userRole: req.user.role,
      userId: req.user.id,
      entityId
    });

    res.json(signed);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
});

// POST /api/v1/storage/confirm-upload - Record uploaded S3 object in media_assets registry
router.post('/confirm-upload', requireAuth, async (req, res, next) => {
  try {
    const {
      key,
      scope = 'product-media',
      mimeType = 'application/octet-stream',
      sizeBytes = 0,
      originalFilename = '',
      entityType = null,
      entityId = null
    } = req.body || {};

    const cleanKey = extractS3Key(key);
    if (!cleanKey) {
      return res.status(400).json({ error: 'S3 key is required.' });
    }

    const scopeRule = UPLOAD_SCOPES[scope];
    if (!scopeRule) {
      return res.status(400).json({ error: `Unsupported scope: ${scope}` });
    }
    if (!scopeRule.allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: `Role ${req.user.role} cannot register uploads for ${scope}.` });
    }
    if (!cleanKey.startsWith(`${scopeRule.prefix}/`)) {
      return res.status(400).json({ error: 'S3 key does not match the authorized folder prefix for this scope.' });
    }

    const asset = await createMediaAsset({
      id: `ast_${Date.now()}_${Math.floor(100 + Math.random() * 899)}`,
      s3Key: cleanKey,
      publicUrl: scopeRule.isPrivate ? null : buildPublicUrl(cleanKey),
      scope,
      mimeType,
      sizeBytes: Number(sizeBytes || 0),
      isPrivate: scopeRule.isPrivate,
      originalFilename: originalFilename || cleanKey.split('/').pop(),
      uploadedByUserId: req.user.id,
      uploadedByName: req.user.companyName || req.user.name,
      uploadedByRole: req.user.role,
      entityType,
      entityId,
      createdAt: new Date().toISOString()
    });

    res.status(201).json({
      message: 'Asset registered in Good Bee S3 media library.',
      asset
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/storage/assets - List S3 uploaded assets for Admin / Media Manager / Producer
router.get(
  '/assets',
  requireAuth,
  requireRole([ROLES.ADMIN, ROLES.MEDIA_MANAGER, ROLES.PRODUCER]),
  async (req, res, next) => {
    try {
      const scope = req.query.scope ? String(req.query.scope) : null;
      const limit = Number(req.query.limit || 150);
      const isPrivileged = req.user.role === ROLES.ADMIN || req.user.role === ROLES.MEDIA_MANAGER;

      const assets = await listMediaAssets({
        scope,
        userId: isPrivileged ? null : req.user.id,
        includePrivate: true,
        limit
      });

      res.json({ count: assets.length, assets });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/storage/presign-download?key=... - Short-lived signed URL for private COA / order docs
router.get('/presign-download', requireAuth, async (req, res, next) => {
  try {
    if (!isS3Configured()) {
      return res.status(503).json({ error: 'AWS S3 storage is not configured on the server.' });
    }

    const rawKey = String(req.query.key || '').trim();
    const key = extractS3Key(rawKey);
    if (!key) {
      return res.status(400).json({ error: 'Query parameter "key" is required.' });
    }

    const isPrivileged = req.user.role === ROLES.ADMIN || req.user.role === ROLES.MEDIA_MANAGER;
    if (!isPrivileged) {
      const asset = await findMediaAssetByIdOrKey(key);
      const isOwner = asset && asset.uploadedByUserId === req.user.id;
      const isKeyScopedToUser = key.includes(`/${req.user.id}-`);
      if (!isOwner && !isKeyScopedToUser) {
        return res.status(403).json({ error: 'Forbidden: You are not authorized to access this private document.' });
      }
    }

    const downloadFilename = req.query.filename ? String(req.query.filename) : '';
    const signed = await createPresignedDownload(key, {
      expiresIn: 300,
      downloadFilename
    });

    res.json(signed);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/storage/assets/:id - Delete an uploaded S3 asset (Admin / Media Manager)
router.delete(
  '/assets/:id',
  requireAuth,
  requireRole([ROLES.ADMIN, ROLES.MEDIA_MANAGER]),
  async (req, res, next) => {
    try {
      const existing = await findMediaAssetByIdOrKey(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Media asset record not found.' });
      }
      if (isS3Configured() && existing.s3Key) {
        await deleteObjectFromS3(existing.s3Key).catch((err) => {
          console.warn('[S3 Delete Warning]:', err.message);
        });
      }
      await deleteMediaAsset(existing.id);
      res.json({ message: 'Asset removed from S3 library.', deletedId: existing.id });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
