import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import {
  isS3Configured,
  getStorageProvider,
  getStorageProviderLabel,
  getPublicBaseUrl,
  uploadBufferToS3,
  objectExistsInS3,
  buildPublicUrl,
  rewriteLegacyMediaUrl
} from '../services/s3Service.js';
import { initPostgres, isConnected, query, getPool } from '../db/pg.js';
import { createMediaAsset } from '../db/repo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(serverRoot, '..');

dotenv.config({ path: path.join(serverRoot, '.env') });

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.pdf': 'application/pdf'
};

function walkFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_BY_EXT[ext] || 'application/octet-stream';
}

function parseArgs(argv) {
  const flags = new Set(argv);
  const replaceArg = argv.find((a) => a.startsWith('--replace-base='));
  return {
    dryRun: flags.has('--dry-run'),
    skipExisting: flags.has('--skip-existing'),
    rewriteDb: flags.has('--rewrite-db') || flags.has('--rewrite-db-only'),
    rewriteDbOnly: flags.has('--rewrite-db-only'),
    rewriteFromS3: flags.has('--rewrite-from-s3'),
    replaceBase: replaceArg ? replaceArg.slice('--replace-base='.length).trim() : '',
    includeRawMedia: flags.has('--include-raw-media')
  };
}

async function rewriteDatabaseMediaUrls(rewriteOpts = {}) {
  if (!isConnected()) {
    console.warn('⚠️  [DB Rewrite] DATABASE_URL not connected; skipping database rewrite.');
    return;
  }

  const rewrite = (val) => rewriteLegacyMediaUrl(val, rewriteOpts);

  const prodRes = await query('SELECT id, image, gallery, field_photos, field_videos, processing_unit_photos FROM products');
  let productsUpdated = 0;

  for (const row of prodRes.rows) {
    const parseArr = (val) => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch {
          return [];
        }
      }
      return [];
    };

    const nextImage = rewrite(row.image);
    const nextGallery = parseArr(row.gallery).map(rewrite);
    const nextFieldPhotos = parseArr(row.field_photos).map(rewrite);
    const nextFieldVideos = parseArr(row.field_videos).map(rewrite);
    const nextUnitPhotos = parseArr(row.processing_unit_photos).map(rewrite);

    await query(
      `UPDATE products SET
        image = $1,
        gallery = $2,
        field_photos = $3,
        field_videos = $4,
        processing_unit_photos = $5,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $6`,
      [
        nextImage,
        JSON.stringify(nextGallery),
        JSON.stringify(nextFieldPhotos),
        JSON.stringify(nextFieldVideos),
        JSON.stringify(nextUnitPhotos),
        row.id
      ]
    );
    productsUpdated += 1;
  }

  const subRes = await query('SELECT id, image, gallery, field_photos, field_videos, processing_unit_photos FROM supplier_submissions');
  let subsUpdated = 0;
  for (const row of subRes.rows) {
    const parseArr = (val) => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch {
          return [];
        }
      }
      return [];
    };

    await query(
      `UPDATE supplier_submissions SET
        image = $1,
        gallery = $2,
        field_photos = $3,
        field_videos = $4,
        processing_unit_photos = $5,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $6`,
      [
        rewrite(row.image),
        JSON.stringify(parseArr(row.gallery).map(rewrite)),
        JSON.stringify(parseArr(row.field_photos).map(rewrite)),
        JSON.stringify(parseArr(row.field_videos).map(rewrite)),
        JSON.stringify(parseArr(row.processing_unit_photos).map(rewrite)),
        row.id
      ]
    );
    subsUpdated += 1;
  }

  const walkJsonMedia = (val) => {
    if (typeof val === 'string') return rewrite(val);
    if (Array.isArray(val)) return val.map(walkJsonMedia);
    if (val && typeof val === 'object') {
      const next = {};
      for (const [k, v] of Object.entries(val)) {
        next[k] = walkJsonMedia(v);
      }
      return next;
    }
    return val;
  };

  const siteRes = await query('SELECT id, config_data FROM site_content');
  let siteUpdated = 0;
  for (const row of siteRes.rows) {
    const nextConfig = walkJsonMedia(row.config_data);
    await query(
      'UPDATE site_content SET config_data = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [JSON.stringify(nextConfig), row.id]
    );
    siteUpdated += 1;
  }

  const assetsRes = await query('SELECT id, s3_key, is_private FROM media_assets WHERE is_private = FALSE');
  let assetsUpdated = 0;
  for (const row of assetsRes.rows) {
    const nextPublicUrl = buildPublicUrl(row.s3_key);
    await query('UPDATE media_assets SET public_url = $1 WHERE id = $2', [nextPublicUrl, row.id]);
    assetsUpdated += 1;
  }

  console.log(
    `✅ [DB Rewrite] Updated ${productsUpdated} products, ${subsUpdated} supplier submissions, ${siteUpdated} site_content rows, and ${assetsUpdated} public media_assets rows.`
  );
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const sources = [
    {
      label: 'brand-assets',
      scope: 'brand-assets',
      dir: path.join(repoRoot, 'client', 'public', 'assets'),
      s3Prefix: 'public/assets'
    },
    {
      label: 'product-media',
      scope: 'product-media',
      dir: path.join(repoRoot, 'client', 'public', 'product_media'),
      s3Prefix: 'public/product_media'
    }
  ];

  if (opts.includeRawMedia) {
    sources.push({
      label: 'raw-product-media',
      scope: 'product-media',
      dir: path.join(repoRoot, 'product_media'),
      s3Prefix: 'public/raw_product_media'
    });
  }

  const queue = [];
  for (const src of sources) {
    const files = walkFiles(src.dir);
    for (const filePath of files) {
      const rel = path.relative(src.dir, filePath).split(path.sep).join('/');
      const key = `${src.s3Prefix}/${rel}`;
      const stat = fs.statSync(filePath);
      queue.push({
        filePath,
        filename: path.basename(filePath),
        key,
        scope: src.scope,
        mimeType: getMimeType(filePath),
        sizeBytes: stat.size
      });
    }
  }

  const totalMB = (queue.reduce((s, f) => s + f.sizeBytes, 0) / (1024 * 1024)).toFixed(2);
  console.log(`\n📦 Found ${queue.length} media files (${totalMB} MB) to migrate.`);

  const provider = getStorageProvider();
  const providerLabel = getStorageProviderLabel();

  if (opts.dryRun) {
    const previewBase =
      getPublicBaseUrl() ||
      (provider === 'CLOUDFLARE_R2'
        ? 'https://<R2_PUBLIC_BASE_URL>'
        : 'https://<AWS_S3_BUCKET>.s3.<AWS_REGION>.amazonaws.com');
    for (const item of queue) {
      console.log(`  [DRY RUN] ${item.scope.padEnd(14)} ${(item.sizeBytes / 1024).toFixed(1).padStart(7)} KB -> ${previewBase}/${item.key}`);
    }
    console.log(`\nDry run complete. Run without --dry-run once ${providerLabel} env vars are set.`);
    return;
  }

  if (opts.rewriteDbOnly) {
    if (!getPublicBaseUrl()) {
      console.error('\n❌ Set R2_PUBLIC_BASE_URL (or AWS_S3_PUBLIC_BASE_URL) in server/.env before running --rewrite-db-only.');
      process.exitCode = 1;
      return;
    }
    await initPostgres().catch(() => false);
    await rewriteDatabaseMediaUrls({
      rewriteFromS3: opts.rewriteFromS3,
      replaceBase: opts.replaceBase
    });
    const pool = getPool();
    if (pool) await pool.end().catch(() => {});
    return;
  }

  if (!isS3Configured()) {
    console.error(
      '\n❌ Object storage is not configured. Set R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY (or AWS S3 credentials) in server/.env first.'
    );
    process.exitCode = 1;
    return;
  }

  await initPostgres().catch(() => false);

  let uploaded = 0;
  let skipped = 0;
  let indexed = 0;

  for (let idx = 0; idx < queue.length; idx += 1) {
    const item = queue[idx];
    let s3Key = item.key;
    let publicUrl = buildPublicUrl(item.key);
    let wasSkipped = false;

    if (opts.skipExisting) {
      const exists = await objectExistsInS3(item.key);
      if (exists) {
        skipped += 1;
        wasSkipped = true;
        console.log(`  ↷ Skipped existing: ${item.key}`);
      }
    }

    if (!wasSkipped) {
      const buffer = fs.readFileSync(item.filePath);
      const result = await uploadBufferToS3({
        key: item.key,
        buffer,
        contentType: item.mimeType,
        isPrivate: false
      });
      s3Key = result.key;
      publicUrl = result.publicUrl || publicUrl;
      uploaded += 1;
      console.log(`  ✅ Uploaded (${uploaded}/${queue.length}): ${publicUrl}`);
    }

    if (isConnected()) {
      await createMediaAsset({
        id: `ast_mig_${Date.now()}_${idx}`,
        s3Key,
        publicUrl,
        scope: item.scope,
        mimeType: item.mimeType,
        sizeBytes: item.sizeBytes,
        isPrivate: false,
        originalFilename: item.filename,
        uploadedByUserId: null,
        uploadedByName: `${providerLabel} Migration Script`,
        uploadedByRole: 'ADMIN',
        entityType: 'MIGRATION',
        entityId: item.scope
      });
      indexed += 1;
    }
  }

  if (opts.rewriteDb) {
    await rewriteDatabaseMediaUrls({
      rewriteFromS3: opts.rewriteFromS3,
      replaceBase: opts.replaceBase
    });
  }

  const pool = getPool();
  if (pool) await pool.end().catch(() => {});

  console.log(`\n🎉 ${providerLabel} Migration Complete! Uploaded: ${uploaded}, Skipped: ${skipped}, DB Indexed: ${indexed}`);
  if (getPublicBaseUrl()) {
    console.log(`   Public Base URL: ${getPublicBaseUrl()}`);
    console.log(`   Set VITE_MEDIA_BASE_URL=${getPublicBaseUrl()} in client/.env & Vercel/Netlify.\n`);
  } else {
    console.log('   Note: R2_PUBLIC_BASE_URL is not set yet; set it once your Custom Domain or r2.dev URL is enabled.\n');
  }
}

main().catch((err) => {
  console.error('❌ Storage Migration Failed:', err);
  process.exit(1);
});
