# AWS S3 Media & Document Storage Setup Guide (Legacy — Replaced by Cloudflare R2)

> [!NOTE]
> Good Bee object storage has been migrated to **Cloudflare R2** for zero-egress economics. Follow [CLOUDFLARE_R2_SETUP.md](./CLOUDFLARE_R2_SETUP.md) for active setup and migration instructions. (Legacy `AWS_*` env vars remain backward-compatible if `STORAGE_PROVIDER=s3`.)

Good Bee originally used **AWS S3** with direct browser-to-S3 presigned uploads (`PutObjectCommand`) and split public/private prefixes:
- `public/*` — Product images, galleries, brand logos, hero banners, Reels MP4 videos, and Producer field/facility media (publicly readable over HTTPS / CloudFront).
- `private/*` — Producer Certificates of Analysis (COA PDFs), GC-MS lab scans, and sensitive order documents (locked down; opened only via short-lived 5-minute presigned `GetObjectCommand` URLs from `/api/v1/storage/presign-download`).

---

## 1. Create the S3 Bucket
1. Open **AWS Console -> S3 -> Create bucket**.
2. **Bucket name:** e.g. `goodbee-media-prod` (globally unique).
3. **AWS Region:** `ap-south-1` (Asia Pacific - Mumbai, lowest latency for Indian shoppers).
4. **Object Ownership:** `ACLs disabled (recommended)`.
5. **Block Public Access settings:**
   - Uncheck **"Block public access to buckets and objects granted through new public bucket or access point policies"** and **"Block public and cross-account access to buckets and objects through any public bucket or access point policies"** (leave the ACL-related checkboxes enabled).
   - Confirm the warning. (Public access is strictly restricted to `public/*` by the Bucket Policy below; `private/*` remains completely private.)

---

## 2. Set the Bucket Policy (Public Read ONLY for `public/*`)
Go to **Bucket -> Permissions -> Bucket policy -> Edit** and paste (replace `goodbee-media-prod` with your bucket name):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowPublicReadCatalogAndBrandMediaOnly",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::goodbee-media-prod/public/*"
    }
  ]
}
```

---

## 3. Configure S3 CORS (Required for Direct Browser Uploads)
Go to **Bucket -> Permissions -> Cross-origin resource sharing (CORS) -> Edit** and paste (replace with your actual Vercel/Netlify/custom domains):

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedOrigins": [
      "http://localhost:3000",
      "http://localhost:5173",
      "https://good-bee.vercel.app",
      "https://goodbee.in",
      "https://www.goodbee.in"
    ],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

---

## 4. Create a Least-Privilege IAM User for the Backend API
1. Open **AWS Console -> IAM -> Users -> Create user** (e.g. `goodbee-api-s3`).
2. Attach an inline policy (replace `goodbee-media-prod`):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "GoodBeeBucketAccess",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::goodbee-media-prod",
        "arn:aws:s3:::goodbee-media-prod/*"
      ]
    }
  ]
}
```

3. Go to **Security credentials -> Create access key -> Application running outside AWS** and copy the Access Key ID and Secret Access Key.

---

## 5. Configure Environment Variables
Add these to `server/.env` (and Render / production dashboard):

```env
AWS_REGION=ap-southeast-2
AWS_S3_BUCKET=goodbee-media-prod
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
# Optional if using CloudFront CDN:
# AWS_S3_PUBLIC_BASE_URL=https://cdn.goodbee.in
```

Optionally set in `client/.env` (and Vercel/Netlify) for instant zero-wait S3 URL resolution on first paint:

```env
VITE_MEDIA_BASE_URL=https://goodbee-media-prod.s3.ap-southeast-2.amazonaws.com
```

---

## 6. Migrate All Existing Local Media (`~26 MB`) to S3
Preview what will be uploaded:
```bash
cd server
npm run migrate:s3 -- --dry-run
```

Upload all files in `client/public/assets/` and `client/public/product_media/` to S3 and rewrite PostgreSQL product URLs:
```bash
cd server
npm run migrate:s3 -- --skip-existing --rewrite-db
```

Verify in the browser:
- Open `GET /api/health` -> `"storage": "AWS S3 (Configured)"`
- Open **Media Manager -> AWS S3 Vault & Reels** to upload new product photos, brand banners, and Reels MP4 videos directly to S3.
- Open **Producer Portal -> Submit Botanical Batch** to upload farm photos, facility videos, and private COA/GC-MS lab PDFs.
