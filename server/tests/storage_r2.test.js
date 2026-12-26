import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';

import storageRoutes from '../src/routes/storage.routes.js';
import configRoutes from '../src/routes/config.routes.js';
import { signToken } from '../src/middleware/auth.js';
import { store } from '../src/db/store.js';
import {
  isS3Configured,
  getStorageProvider,
  getStorageProviderLabel,
  getPublicStorageSummary,
  getS3Client,
  createPresignedUpload,
  createPresignedDownload,
  extractS3Key,
  rewriteLegacyMediaUrl
} from '../src/services/s3Service.js';

const STORAGE_ENV_KEYS = [
  'STORAGE_PROVIDER',
  'R2_ACCOUNT_ID',
  'R2_JURISDICTION',
  'R2_REGION',
  'R2_BUCKET',
  'R2_PUBLIC_BUCKET',
  'R2_PRIVATE_BUCKET',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_ENDPOINT',
  'R2_FORCE_PATH_STYLE',
  'R2_PUBLIC_BASE_URL',
  'PUBLIC_API_BASE_URL',
  'RENDER_EXTERNAL_URL',
  'AWS_REGION',
  'AWS_S3_BUCKET',
  'AWS_S3_PRIVATE_BUCKET',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'AWS_S3_ENDPOINT',
  'AWS_S3_FORCE_PATH_STYLE',
  'AWS_S3_PUBLIC_BASE_URL'
];

function snapshotEnv() {
  return Object.fromEntries(STORAGE_ENV_KEYS.map((k) => [k, process.env[k]]));
}

function restoreEnv(saved) {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

function clearStorageEnv() {
  for (const k of STORAGE_ENV_KEYS) {
    delete process.env[k];
  }
}

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/storage', storageRoutes);
  app.use('/api/v1/config', configRoutes);
  app.use((err, req, res, next) => {
    res.status(err.statusCode || err.status || 500).json({ error: err.message });
  });
  return app;
}

async function startServer() {
  const server = http.createServer(buildApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

test('Cloudflare R2 Object Storage Migration Suite', async (t) => {
  const savedEnv = snapshotEnv();
  const savedAssetsLen = (store.mediaAssets || []).length;
  const savedUsersLen = (store.users || []).length;

  t.after(() => {
    restoreEnv(savedEnv);
    if (Array.isArray(store.mediaAssets)) {
      store.mediaAssets.length = savedAssetsLen;
    }
    if (Array.isArray(store.users)) {
      store.users.length = savedUsersLen;
    }
  });

  await t.test('1. R2 configuration overrides legacy AWS vars, validates endpoint, and supports jurisdiction', () => {
    clearStorageEnv();
    process.env.AWS_REGION = 'ap-southeast-2';
    process.env.AWS_S3_BUCKET = 'legacy-aws-bucket';
    process.env.AWS_ACCESS_KEY_ID = 'AKIA_LEGACY';
    process.env.AWS_SECRET_ACCESS_KEY = 'legacy-secret';

    process.env.STORAGE_PROVIDER = 'r2';
    process.env.R2_ACCOUNT_ID = '13bc7e83a530cbbc944b3cf33f1a2afa';
    process.env.R2_BUCKET = 'goodbee-media-prod';
    process.env.R2_PRIVATE_BUCKET = 'goodbee-vault-private';
    process.env.R2_ACCESS_KEY_ID = 'r2_access_key_123';
    process.env.R2_SECRET_ACCESS_KEY = 'r2_secret_key_456';
    process.env.R2_PUBLIC_BASE_URL = 'https://media.goodbee.in/';

    assert.equal(getStorageProvider(), 'CLOUDFLARE_R2');
    assert.equal(getStorageProviderLabel(), 'Cloudflare R2');
    assert.equal(isS3Configured(), true);

    const { config } = getS3Client();
    assert.equal(config.region, 'auto');
    assert.equal(config.endpoint, 'https://13bc7e83a530cbbc944b3cf33f1a2afa.r2.cloudflarestorage.com');
    assert.equal(config.bucket, 'goodbee-media-prod');
    assert.equal(config.privateBucket, 'goodbee-vault-private');
    assert.equal(config.publicBaseUrl, 'https://media.goodbee.in');

    process.env.R2_JURISDICTION = 'eu';
    const euCfg = getS3Client().config;
    assert.equal(euCfg.endpoint, 'https://13bc7e83a530cbbc944b3cf33f1a2afa.eu.r2.cloudflarestorage.com');

    delete process.env.R2_ACCOUNT_ID;
    delete process.env.R2_ENDPOINT;
    assert.equal(isS3Configured(), false, 'R2 must require R2_ACCOUNT_ID or R2_ENDPOINT');
  });

  await t.test('2. Presigned PUT/GET URLs omit AWS SDK v3 default CRC32 checksums and isolate public/private buckets', async () => {
    clearStorageEnv();
    process.env.STORAGE_PROVIDER = 'r2';
    process.env.R2_ACCOUNT_ID = 'acct0123456789abcdef0123456789ab';
    process.env.R2_BUCKET = 'goodbee-media-prod';
    process.env.R2_PRIVATE_BUCKET = 'goodbee-vault-private';
    process.env.R2_ACCESS_KEY_ID = 'r2_key_id';
    process.env.R2_SECRET_ACCESS_KEY = 'r2_secret_key';
    process.env.R2_PUBLIC_BASE_URL = 'https://media.goodbee.in';

    const pubUpload = await createPresignedUpload({
      scope: 'product-media',
      filename: 'Honey Cream.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 250000,
      userRole: 'MEDIA_MANAGER',
      userId: 'usr_media_1',
      entityId: 'gb_prod_test'
    });

    assert.equal(pubUpload.provider, 'CLOUDFLARE_R2');
    assert.equal(pubUpload.bucket, 'goodbee-media-prod');
    assert.equal(pubUpload.region, 'auto');
    assert.equal(pubUpload.isPrivate, false);
    assert.ok(pubUpload.publicUrl.startsWith('https://media.goodbee.in/public/product_media/'));

    const parsedPubUrl = new URL(pubUpload.uploadUrl);
    assert.ok(parsedPubUrl.hostname.endsWith('.r2.cloudflarestorage.com'));
    assert.match(parsedPubUrl.searchParams.get('X-Amz-Credential') || '', /\/auto\/s3\/aws4_request$/);
    assert.equal(parsedPubUrl.searchParams.has('x-amz-checksum-crc32'), false);
    assert.equal(parsedPubUrl.searchParams.has('x-amz-sdk-checksum-algorithm'), false);

    const privUpload = await createPresignedUpload({
      scope: 'producer-coa',
      filename: 'Lab Assay COA.pdf',
      contentType: 'application/pdf',
      sizeBytes: 420000,
      userRole: 'PRODUCER',
      userId: 'usr_prod_1',
      entityId: 'LOT-2026-001'
    });

    assert.equal(privUpload.bucket, 'goodbee-vault-private');
    assert.equal(privUpload.isPrivate, true);
    assert.equal(privUpload.publicUrl, null);
    assert.ok(privUpload.key.startsWith('private/producer/coa/'));
    assert.ok(privUpload.uploadUrl.includes('goodbee-vault-private'));

    const privDownload = await createPresignedDownload(privUpload.key, {
      downloadFilename: 'coa-report.pdf'
    });
    assert.ok(privDownload.downloadUrl.includes('goodbee-vault-private'));
    assert.ok(privDownload.downloadUrl.includes('r2.cloudflarestorage.com'));

    // Without R2_PUBLIC_BASE_URL, public uploads fall back to backend public proxy endpoint (never amazonaws.com)
    delete process.env.R2_PUBLIC_BASE_URL;
    process.env.RENDER_EXTERNAL_URL = 'https://goodbee-api.onrender.com';
    const fallbackUpload = await createPresignedUpload({
      scope: 'brand-assets',
      filename: 'bee-logo.png',
      contentType: 'image/png',
      sizeBytes: 12000,
      userRole: 'ADMIN',
      userId: 'usr_admin'
    });
    assert.equal(fallbackUpload.publicUrl.includes('amazonaws.com'), false);
    assert.ok(
      fallbackUpload.publicUrl.startsWith('https://goodbee-api.onrender.com/api/v1/storage/public?key=')
    );
  });

  await t.test('3. Key extraction and legacy S3-to-R2 URL rewriting handle all URL shapes', () => {
    clearStorageEnv();
    process.env.STORAGE_PROVIDER = 'r2';
    process.env.R2_ACCOUNT_ID = 'acct0123456789abcdef0123456789ab';
    process.env.R2_BUCKET = 'goodbee-media-prod';
    process.env.R2_PRIVATE_BUCKET = 'goodbee-vault-private';
    process.env.R2_PUBLIC_BASE_URL = 'https://media.goodbee.in';

    assert.equal(
      extractS3Key('https://media.goodbee.in/public/product_media/soap.jpg'),
      'public/product_media/soap.jpg'
    );
    assert.equal(
      extractS3Key('https://pub-1234567890.r2.dev/public/assets/logo.png'),
      'public/assets/logo.png'
    );
    assert.equal(
      extractS3Key(
        'https://acct0123456789abcdef0123456789ab.r2.cloudflarestorage.com/goodbee-vault-private/private/producer/coa/doc.pdf'
      ),
      'private/producer/coa/doc.pdf'
    );
    assert.equal(
      extractS3Key('/api/v1/storage/public?key=public%2Fproduct_media%2Ftest.jpg'),
      'public/product_media/test.jpg'
    );

    assert.equal(
      rewriteLegacyMediaUrl('/product_media/donkey-milk-soap.jpg'),
      'https://media.goodbee.in/public/product_media/donkey-milk-soap.jpg'
    );
    assert.equal(
      rewriteLegacyMediaUrl('https://goodbee-media-prod.s3.ap-southeast-2.amazonaws.com/public/assets/logo.png', {
        rewriteFromS3: true
      }),
      'https://media.goodbee.in/public/assets/logo.png'
    );
    assert.equal(
      rewriteLegacyMediaUrl('https://cdn.example.com/public/reels/intro.mp4', {
        replaceBase: 'https://cdn.example.com'
      }),
      'https://media.goodbee.in/public/reels/intro.mp4'
    );
  });

  await t.test('4. Storage & Config HTTP endpoints enforce RBAC and block private keys on /public proxy', async () => {
    clearStorageEnv();
    process.env.STORAGE_PROVIDER = 'r2';
    process.env.R2_ACCOUNT_ID = 'acct0123456789abcdef0123456789ab';
    process.env.R2_BUCKET = 'goodbee-media-prod';
    process.env.R2_PRIVATE_BUCKET = 'goodbee-vault-private';
    process.env.R2_ACCESS_KEY_ID = 'r2_key_id';
    process.env.R2_SECRET_ACCESS_KEY = 'r2_secret_key';
    process.env.R2_PUBLIC_BASE_URL = 'https://media.goodbee.in';

    const summary = getPublicStorageSummary();
    assert.equal(summary.provider, 'CLOUDFLARE_R2');
    assert.equal(summary.privateBucketSeparated, true);
    assert.equal(summary.publicUrlConfigured, true);

    const { server, baseUrl } = await startServer();
    try {
      let producerUser = store.users.find((u) => u.role === 'PRODUCER');
      if (!producerUser) {
        producerUser = { id: 'usr_prod_r2', name: 'Producer One', email: 'prod_r2@test.local', role: 'PRODUCER' };
        store.users.push(producerUser);
      }
      let otherProducer = store.users.find((u) => u.role === 'PRODUCER' && u.id !== producerUser.id);
      if (!otherProducer) {
        otherProducer = { id: 'usr_other_prod_r2', name: 'Other Producer', email: 'other_prod_r2@test.local', role: 'PRODUCER' };
        store.users.push(otherProducer);
      }
      let customerUser = store.users.find((u) => u.role === 'CUSTOMER');
      if (!customerUser) {
        customerUser = { id: 'usr_cust_r2', name: 'Customer', email: 'cust_r2@test.local', role: 'CUSTOMER' };
        store.users.push(customerUser);
      }
      const adminUser = store.users.find((u) => u.role === 'ADMIN');

      const otherProducerToken = signToken(otherProducer);
      const producerToken = signToken(producerUser);
      const customerToken = signToken(customerUser);
      const adminToken = signToken(adminUser);

      const statusRes = await fetch(`${baseUrl}/api/v1/storage/status`);
      assert.equal(statusRes.status, 200);
      const statusBody = await statusRes.json();
      assert.equal(statusBody.provider, 'CLOUDFLARE_R2');
      assert.equal(statusBody.providerLabel, 'Cloudflare R2');
      assert.equal(statusBody.configured, true);
      assert.equal(statusBody.privateBucketSeparated, true);

      const pubCfgRes = await fetch(`${baseUrl}/api/v1/config/public`);
      assert.equal(pubCfgRes.status, 200);
      const pubCfg = await pubCfgRes.json();
      assert.equal(pubCfg.media.provider, 'CLOUDFLARE_R2');
      assert.equal(pubCfg.media.providerLabel, 'Cloudflare R2');
      assert.equal(pubCfg.media.publicBaseUrl, 'https://media.goodbee.in');

      // Customer cannot presign upload
      const custPresign = await fetch(`${baseUrl}/api/v1/storage/presign-upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`
        },
        body: JSON.stringify({
          scope: 'product-media',
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
          sizeBytes: 1024
        })
      });
      assert.equal(custPresign.status, 403);

      // Producer presigns private COA upload -> confirmed -> RBAC enforced on presign-download
      const prodPresign = await fetch(`${baseUrl}/api/v1/storage/presign-upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${producerToken}`
        },
        body: JSON.stringify({
          scope: 'producer-coa',
          filename: 'batch-coa.pdf',
          contentType: 'application/pdf',
          sizeBytes: 50000
        })
      });
      assert.equal(prodPresign.status, 200);
      const signedUpload = await prodPresign.json();
      assert.equal(signedUpload.provider, 'CLOUDFLARE_R2');
      assert.equal(signedUpload.bucket, 'goodbee-vault-private');

      const confirmRes = await fetch(`${baseUrl}/api/v1/storage/confirm-upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${producerToken}`
        },
        body: JSON.stringify({
          key: signedUpload.key,
          scope: 'producer-coa',
          mimeType: 'application/pdf',
          sizeBytes: 50000,
          originalFilename: 'batch-coa.pdf'
        })
      });
      assert.equal(confirmRes.status, 201);

      const otherDownload = await fetch(
        `${baseUrl}/api/v1/storage/presign-download?key=${encodeURIComponent(signedUpload.key)}`,
        { headers: { Authorization: `Bearer ${otherProducerToken}` } }
      );
      assert.equal(otherDownload.status, 403);

      const adminDownload = await fetch(
        `${baseUrl}/api/v1/storage/presign-download?key=${encodeURIComponent(signedUpload.key)}`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      assert.equal(adminDownload.status, 200);
      const dlBody = await adminDownload.json();
      assert.ok(dlBody.downloadUrl.includes('goodbee-vault-private'));

      // Public proxy strictly blocks private/* keys and redirects public/* keys
      const privProxyRes = await fetch(
        `${baseUrl}/api/v1/storage/public?key=${encodeURIComponent(signedUpload.key)}`,
        { redirect: 'manual' }
      );
      assert.equal(privProxyRes.status, 403);

      const pubProxyRes = await fetch(
        `${baseUrl}/api/v1/storage/public?key=${encodeURIComponent('public/product_media/soap.jpg')}`,
        { redirect: 'manual' }
      );
      assert.equal(pubProxyRes.status, 302);
      const loc = pubProxyRes.headers.get('location') || '';
      assert.ok(loc.includes('goodbee-media-prod') && loc.includes('r2.cloudflarestorage.com'));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
