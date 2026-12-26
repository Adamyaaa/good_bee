# Cloudflare R2 Media & Document Storage Setup Guide (Good Bee)

Good Bee uses **Cloudflare R2** (S3-compatible API with **zero egress fees**) using direct browser-to-R2 presigned uploads (`PutObjectCommand`) and strict **public/private bucket isolation**:
- **Public Bucket (`goodbee-media-prod`)** — Holds `public/*` (product photos, galleries, brand logos, hero banners, Reels MP4 videos, Producer field/facility media). Served globally through a Cloudflare Custom Domain (with CDN caching & zero bandwidth charges).
- **Private Vault Bucket (`goodbee-vault-private`)** — Holds `private/*` (Producer Certificates of Analysis / COA PDFs, GC-MS lab scans, and sensitive order documents). Kept **100% private** (no Custom Domain, no `r2.dev`); files are opened only via short-lived 5-minute presigned `GetObjectCommand` URLs from `/api/v1/storage/presign-download`.

> [!IMPORTANT]
> **Why two buckets in R2?** Unlike AWS S3 prefix-scoped bucket policies (`arn:aws:s3:::bucket/public/*`), enabling a Custom Domain or `r2.dev` on a Cloudflare R2 bucket exposes **every object in that bucket**. Keeping `private/*` in `goodbee-vault-private` (with public access permanently disabled) guarantees COA PDFs and internal order documents are never publicly accessible.

---

## R2 Free Tier & Pricing (Economic Advantage)
- **Free Tier (monthly):** 10 GB-month Standard storage, 1,000,000 Class A operations (writes/lists), 10,000,000 Class B operations (reads), and **$0 egress forever**.
- **Above Free Tier (Standard storage):** \$0.0185 / GB-month (for new pay-as-you-go subscriptions starting Jan 1, 2027), \$4.50 / million Class A ops, \$0.36 / million Class B ops, **\$0 egress**.
- Good Bee's initial catalog media (~26 MB) fits comfortably inside the free tier.

---

## 1. Create the Two R2 Buckets
1. Open **Cloudflare Dashboard -> R2 Object Storage -> Overview**. (Note your **Account ID** shown on the right sidebar.)
2. Click **Create bucket** -> create **`goodbee-media-prod`** (Location Hint: **Asia-Pacific (APAC)** for lowest latency in India; Default storage class: **Standard**).
3. Click **Create bucket** again -> create **`goodbee-vault-private`** (Location Hint: **APAC**). Keep all public access disabled on this bucket.

---

## 2. Enable Public Delivery on `goodbee-media-prod` ONLY
Choose **one** of these on **`goodbee-media-prod`** (leave **`goodbee-vault-private`** completely private):
- **Production (Recommended — Custom Domain):**
  1. Open **`goodbee-media-prod` -> Settings -> Public access -> Custom Domains -> Connect Domain**.
  2. Enter your subdomain on a Cloudflare-managed zone (e.g., `media.goodbee.in` or `cdn.goodbee.in`) and confirm.
  3. Cloudflare enables CDN caching, HTTP/2, and WAF automatically with zero egress fees.
- **Development / Testing (`r2.dev`):**
  1. Open **`goodbee-media-prod` -> Settings -> Public Development URL -> Enable** and type `allow`.
  2. Copy the `https://pub-xxxxxxxxxxxx.r2.dev` URL (rate-limited; switch to a Custom Domain before public launch).

---

## 3. Configure R2 CORS (Required for Direct Browser Uploads)
On **both** `goodbee-media-prod` and `goodbee-vault-private`, open **Settings -> CORS Policy -> Add CORS policy** and paste (adjust origins for your live domains):

```json
[
  {
    "AllowedOrigins": [
      "http://localhost:3000",
      "http://localhost:5173",
      "https://goodbee.online",
      "https://www.goodbee.online",
      "https://good-bee.vercel.app",
      "https://goodbee.in",
      "https://www.goodbee.in"
    ],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type", "Cache-Control"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

---

## 4. Create a Bucket-Scoped R2 API Token
1. In **Cloudflare Dashboard -> R2 Object Storage -> Manage R2 API Tokens -> Create API token**.
2. **Permissions:** **Object Read & Write**.
3. **Specify bucket(s):** Apply to specific buckets only -> select **`goodbee-media-prod`** and **`goodbee-vault-private`**.
4. Click **Create API Token** and copy:
   - **Access Key ID** -> `R2_ACCESS_KEY_ID`
   - **Secret Access Key** -> `R2_SECRET_ACCESS_KEY`

---

## 5. Configure Environment Variables
Add these to `server/.env` (and Render dashboard environment variables — remove old `AWS_*` keys once switched):

```env
STORAGE_PROVIDER=r2
R2_ACCOUNT_ID=your_cloudflare_account_id
R2_BUCKET=goodbee-media-prod
R2_PRIVATE_BUCKET=goodbee-vault-private
R2_ACCESS_KEY_ID=your_r2_access_key_id
R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
R2_PUBLIC_BASE_URL=https://media.goodbee.in
```

Optionally set in `client/.env` (and Vercel/Netlify) for instant zero-wait URL resolution on first paint (if omitted, the storefront learns it from `/api/v1/config/public`):

```env
VITE_MEDIA_BASE_URL=https://media.goodbee.in
```

---

## 6. Migrate Existing Media & Database URLs to R2

### Option A: Upload from Local Repo (`client/public/assets/` & `client/public/product_media/`)
Preview first:
```bash
cd server
npm run migrate:r2 -- --dry-run
```
Upload files to R2 and rewrite PostgreSQL product/site/asset URLs:
```bash
cd server
npm run migrate:r2 -- --skip-existing --rewrite-db --rewrite-from-s3
```

### Option B: Already Uploaded to AWS S3 (`goodbee-media-prod`)?
1. Copy existing objects directly from AWS S3 to R2 at zero egress overhead using **Cloudflare Dashboard -> R2 Data Migration (Super Slurper)** (`public/*` -> `goodbee-media-prod`, `private/*` -> `goodbee-vault-private`).
2. Rewrite any `*.amazonaws.com` URLs stored in PostgreSQL to your new `R2_PUBLIC_BASE_URL`:
```bash
cd server
npm run migrate:r2 -- --rewrite-db-only --rewrite-from-s3
```

---

## 7. Verify
- `GET /api/health` -> `"storage": "Cloudflare R2 (Configured)"`
- `GET /api/v1/storage/status` -> `"provider": "CLOUDFLARE_R2"`, `"privateBucketSeparated": true`
- Open **Media Manager -> Cloudflare R2 Vault & Reels** to upload product images, banners, and Reels MP4 videos.
- Open **Producer Portal** to upload farm media (public bucket) and COA/GC-MS PDFs (private bucket, unlocked only via signed URLs).
