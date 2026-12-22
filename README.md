# UP FSDA Pharmacy Compliance Multi-Tenant SaaS

> **Circular Reference:** FSDA/OC/2026-27/3208  
> **Hosting Cost:** ₹0/month (Cloudflare Free Tier)  
> **Built by:** Websyntics Solution (`websyntics@gmail.com`)

---

## 🎯 Overview

Har licensed pharmacy (retail + hospital) ke liye **public compliance website** aur **QR code** mandatory hai. Yeh platform:

- Ek codebase se hazaron pharmacies ko manage karta hai
- Har pharmacy ko unique subdomain (`sharma.yourdomain.com`) ya custom domain (`rx.hospital.com`) deta hai
- ₹0/month hosting cost par unlimited bandwidth provide karta hai
- Drug Inspector ya customer QR scan karke real-time stock status verify kar sakta hai

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                    Cloudflare Edge Network                         │
├──────────────────────────────────────────────────────────────────┤
│                                                                    │
│  ┌─────────────┐    ┌──────────────┐    ┌─────────────────────┐ │
│  │ Next.js App │    │   D1 SQLite  │    │    R2 Bucket        │ │
│  │   (Pages)   │◄──►│  (Database)  │    │   (Images)          │ │
│  └──────┬──────┘    └──────────────┘    └─────────────────────┘ │
│         │                                                         │
│  ┌──────┴──────────────────────────────────────────────────┐    │
│  │              Edge Middleware (Routing)                     │    │
│  │  yourdomain.com     → Landing + Admin Panels              │    │
│  │  *.yourdomain.com   → Tenant Public Page (Subdomain)      │    │
│  │  rx.hospital.com    → Tenant Public Page (Custom Domain)  │    │
│  └──────────────────────────────────────────────────────────┘    │
│                                                                    │
│  ┌──────────────────────┐    ┌──────────────────────────────┐   │
│  │   KV Edge Cache      │    │  Cloudflare for SaaS         │   │
│  │   (Subdomain→ID)     │    │  (100 Free Custom Domains)   │   │
│  └──────────────────────┘    └──────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

---

## 📋 Tech Stack

| Layer | Technology | Free Tier |
|-------|-----------|-----------|
| Frontend + Backend | Next.js 15 (App Router) + Cloudflare Pages | Unlimited bandwidth |
| Database | Cloudflare D1 (SQLite) | 5 GB, 5M reads/day, 100k writes/day |
| Image Storage | Cloudflare R2 | 10 GB, ₹0 egress |
| DNS | Cloudflare DNS | Wildcard SSL + unlimited subdomains |
| Custom Domains | Cloudflare for SaaS | 100 free custom hostnames |
| Excel Parsing | SheetJS (Client-side) | Zero server cost |
| QR + PDF | qrcode.react + jsPDF (Client-side) | Zero server cost |
| Edge Cache | Cloudflare KV | 100k reads/day free |

---

## ✅ UP FSDA Compliance Coverage

Yeh platform **UP FSDA Circular FSDA/OC/2026-27/3208** ke saare 7 compliance requirements cover karta hai:

| # | Compliance Requirement | Implementation |
|---|----------------------|----------------|
| **1** | **Public Website (No Login)** | `/tenant/[subdomain]` aur `/tenant-domain/[host]` routes — koi login ya OTP nahi, seedha public access |
| **2** | **Drug Licence & Premises Details** | Form 20/21/20B/21B type, issue date, expiry date, proprietor, licensed premises address, premises type — sab public page par display |
| **3** | **UPPC Registered Pharmacist** | Full name, qualification (B.Pharm/D.Pharm/M.Pharm/Pharm.D), UPPC registration number, Pharmacy Council, duty timings (start/end), duty days, photograph |
| **4** | **Weekly Medicine Stock (7 Days)** | `last_stock_updated_at` timestamp publicly visible, admin dashboard par 7-day warning banner, 1-click "Confirm No Change" button, auto-timestamp refresh |
| **5** | **Billing Counter QR & URL** | QR Poster PDF Generator (A4/A5 size) — pharmacy name, license no, form type, pharmacist details, QR code + URL — counter par lagane ke liye printable |
| **6** | **Hospital Pricing Disclosure** | Hospital pharmacies ke liye: Brand Name, Generic Name, Generic Salt/Molecule, Manufacturer, MRP, PTR (Price to Retailer), PTC (Price to Consumer) — saare columns publicly visible |
| **7** | **Inspection Penalty Warning** | Public page footer par penalty warning: "Non-compliance may result in 7-day show-cause notice and licence suspension" + circular reference FSDA/OC/2026-27/3208 |

### Extra Features (Bonus)
- ✅ **Hindi + English Toggle** — Chhote towns ke shopkeepers aur customers ke liye
- ✅ **PWA-friendly** — Edge cache + HTTP headers se 1 second mein load
- ✅ **₹0/7-day Confirm Button** — Agar stock change nahi hua toh bhi timestamp legal proof ke liye refresh
- ✅ **Inspection Mode / Print View** — Public page se 1-click PDF download (Drug Inspector file ke liye)
- ✅ **Virtualized Pagination** — 5,000-10,000 dawaiyan bhi smoothly handle
- ✅ **"Powered by Websyntics"** — Free marketing har public page ke footer mein

---

## 🚀 Direct Deployment Guide

### Prerequisites

1. **Cloudflare Account** (Free): [dash.cloudflare.com](https://dash.cloudflare.com)
2. **Node.js 18+** installed locally
3. **Wrangler CLI** (Cloudflare's tool)
4. **Domain** already on Cloudflare DNS

### Step 1: Clone & Install

```bash
git clone <your-repo-url>
cd up-fsda-pharmacy
npm install
```

### Step 2: Cloudflare Setup

#### A. Create D1 Database

```bash
# Login to Cloudflare
npx wrangler login

# Create D1 database
npx wrangler d1 create up-fsda-db
```

> ⚠️ Copy the `database_id` from the output and paste it in `wrangler.toml`

#### B. Create R2 Bucket

```bash
npx wrangler r2 bucket create up-fsda-images
```

#### C. Create KV Namespace

```bash
npx wrangler kv namespace create EDGE_CACHE
```

> ⚠️ Copy the `id` from output and paste it in `wrangler.toml`

#### D. Update wrangler.toml

```toml
[[d1_databases]]
binding = "DB"
database_name = "up-fsda-db"
database_id = "YOUR_COPIED_ID_HERE"

[[r2_buckets]]
binding = "BUCKET"
bucket_name = "up-fsda-images"

[[kv_namespaces]]
binding = "EDGE_CACHE"
id = "YOUR_KV_ID_HERE"

[vars]
APP_DOMAIN = "yourdomain.com"
JWT_SECRET = "your-super-secret-key-at-least-32-chars-long"
```

### Step 3: Run Database Migrations

```bash
# Apply schema to D1
npx wrangler d1 execute up-fsda-db --file=schema.sql
```

### Step 4: Create Super Admin Account

Run this SQL directly in D1:

```bash
npx wrangler d1 execute up-fsda-db --command "INSERT INTO users (email, phone, password_hash, role) VALUES ('admin@websyntics.com', '9999999999', 'SHA256_HASH_HERE', 'superadmin');"
```

> 💡 Password hash = SHA256 of `YourPassword` + `_fsda_salt_2026`. Generate it:
> ```bash
> echo -n "YourPassword_fsda_salt_2026" | shasum -a 256
> ```

### Step 5: Cloudflare DNS Setup

1. **Add your domain to Cloudflare** (if not already)
2. **Wildcard DNS Record:**
   - Type: `CNAME`
   - Name: `*`
   - Target: `<your-project>.pages.dev`
   - Proxy: ✅ On
3. **Apex domain:**
   - Type: `CNAME`
   - Name: `@`
   - Target: `<your-project>.pages.dev`
   - Proxy: ✅ On

### Step 6: Cloudflare Pages Deployment

#### Option A: Git Integration (Recommended)

1. Push code to GitHub/GitLab
2. Go to **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect Git**
3. Select your repository
4. Build settings:
   - **Framework preset:** Next.js
   - **Build command:** `npx @cloudflare/next-on-pages@1`
   - **Build output:** `.vercel/output/static`
   - **Root directory:** `/` (or subfolder)
5. Add environment variables in Pages settings:
   - `APP_DOMAIN` = `yourdomain.com`
   - `JWT_SECRET` = your secret key

#### Option B: CLI Deploy

```bash
# Build for Cloudflare
npm run pages:build

# Deploy
npm run deploy
```

### Step 7: Enable Cloudflare for SaaS (Custom Domains)

1. Go to **Cloudflare Dashboard → SSL/TLS → Custom Hostnames**
2. Enable "Custom Hostnames" for your domain
3. Select "Free" SSL certificate option
4. Ab aap custom domains add kar sakte ho (up to 100 free)

---

## 📱 Features Breakdown

### A. Public Compliance Page (Bina Login)

- ✅ Pharmacy name, address, Drug Licence details
- ✅ Pharmacist verification card with photo
- ✅ Last Updated timestamp badge
- ✅ Searchable live stock table (50 items per page)
- ✅ Hospital mode: Shows PTR/PTC columns
- ✅ Download Compliance Summary PDF
- ✅ Hindi/English toggle
- ✅ PWA-friendly (fast on slow networks)
- ✅ "Powered by Websyntics" footer (free marketing)

### B. Pharmacy Admin Panel (`/admin`)

- ✅ Email/Mobile login (JWT auth)
- ✅ Dashboard with stats + 7-day warning banner
- ✅ Profile manager (with auto WebP compression)
- ✅ Stock management (add/edit/toggle/delete)
- ✅ Excel Import (Marg/Vyapar/Busy):
  - Column auto-mapping
  - Save preset for 1-click re-import
  - Preview first 5 rows
  - Full Replace vs Merge/Update toggle
  - Sample Excel download
- ✅ Quick Stock Toggle (In Stock / Out of Stock)
- ✅ QR Poster PDF Generator (A4/A5)
- ✅ 1-Click "No Change" confirm button (refreshes timestamp)
- ✅ Hindi/English bilingual UI

### C. Super Admin Panel (`/superadmin`)

- ✅ Onboard new pharmacies
- ✅ Auto-generate subdomain
- ✅ Create owner login credentials
- ✅ Toggle Active/Paused status
- ✅ Custom Domain Setup:
  - CNAME instructions for client
  - Cloudflare for SaaS integration guide
  - Domain status tracking
- ✅ Subscription management
- ✅ Search & pagination

---

## 🔒 Security Features

- ✅ JWT-based authentication (7-day expiry)
- ✅ Rate limiting on login (5 attempts/minute)
- ✅ Rate limiting on bulk imports (10/minute)
- ✅ Edge WAF (Cloudflare free)
- ✅ Client-side image compression (prevents large uploads)
- ✅ SQL injection protection (parameterized queries)
- ✅ CORS protection
- ✅ Path traversal prevention on R2

---

## 📁 Project Structure

```
up-fsda-pharmacy/
├── app/
│   ├── admin/                    # Pharmacy Admin Panel
│   │   ├── login/page.tsx        # Login page
│   │   ├── page.tsx              # Dashboard
│   │   ├── profile/page.tsx      # Profile management
│   │   ├── stock/page.tsx        # Stock CRUD
│   │   ├── excel-import/page.tsx # Excel import with column mapper
│   │   └── qr-poster/page.tsx    # QR PDF generator
│   ├── superadmin/               # Super Admin Panel
│   │   ├── login/page.tsx        # Super admin login
│   │   ├── page.tsx              # Dashboard
│   │   ├── pharmacies/page.tsx   # Pharmacy CRUD + onboarding
│   │   └── custom-domain/page.tsx # Custom domain setup
│   ├── tenant/[subdomain]/       # Subdomain public page
│   ├── tenant-domain/[host]/     # Custom domain public page
│   ├── api/                      # API Routes
│   │   ├── auth/login/route.ts   # Login + verify
│   │   ├── auth/register/route.ts # Register
│   │   ├── pharmacy/route.ts     # Pharmacy CRUD (auth)
│   │   ├── pharmacy/public/route.ts # Public pharmacy lookup
│   │   ├── stock/route.ts        # Stock CRUD
│   │   ├── stock/bulk/route.ts   # Bulk import
│   │   ├── stock/confirm/route.ts # 1-click confirm
│   │   ├── upload/route.ts       # Image upload to R2
│   │   ├── superadmin/pharmacies/route.ts
│   │   └── superadmin/custom-domain/route.ts
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Landing page
│   └── globals.css               # Global styles
├── components/ui/                # Shared components
│   └── PharmacyPublicPage.tsx    # Public compliance page
├── lib/                          # Utilities
│   ├── auth.ts                   # JWT + password hashing
│   ├── db.ts                     # D1 + R2 + KV bindings
│   ├── i18n.ts                   # Hindi/English translations
│   └── utils.ts                  # Helpers, rate limiting, cache
├── types/index.ts                # TypeScript interfaces
├── middleware.ts                  # Subdomain/custom domain routing
├── schema.sql                    # Database schema
├── wrangler.toml                 # Cloudflare config
├── next.config.js                # Next.js config
├── tailwind.config.ts            # Tailwind CSS config
└── package.json                  # Dependencies
```

---

## 🛠️ Development

```bash
# Install dependencies
npm install

# Run locally (without Cloudflare bindings)
npm run dev

# Run locally on Windows / preview the Next.js app
npm run preview

# Cloudflare Pages build/preview (use Linux or WSL on Windows)
npm run preview:cloudflare
```

The local Next.js preview does not provide Cloudflare D1/KV bindings, so database-backed login will not work there. Use the Cloudflare Pages preview with local bindings to test login.

For local D1 development:
```bash
# Run migrations locally
npx wrangler d1 execute up-fsda-db --local --file=schema.sql
```

---

## 💰 Cost Breakdown (Always ₹0)

| Service | Free Limit | Expected Usage (1000 pharmacies) |
|---------|-----------|----------------------------------|
| Cloudflare Pages | Unlimited bandwidth | ✅ Covered |
| D1 Database | 5 GB, 5M reads/day | ~100 MB, 50k reads/day |
| R2 Storage | 10 GB, ₹0 egress | ~2 GB (photos) |
| KV Cache | 100k reads/day | ~20k reads/day |
| Custom Domains | 100 free | ~50 hospitals |
| **Total** | **₹0** | **₹0** |

---

## 📊 Scaling Estimates

| Pharmacies | D1 Storage | R2 Storage | KV Reads | Status |
|------------|-----------|-----------|----------|--------|
| 100 | ~10 MB | ~200 MB | ~2k/day | ✅ Free |
| 1,000 | ~100 MB | ~2 GB | ~20k/day | ✅ Free |
| 5,000 | ~500 MB | ~5 GB | ~50k/day | ✅ Free |
| 10,000 | ~1 GB | ~8 GB | ~80k/day | ✅ Free |

---

## 🔧 Troubleshooting

### Issue: Subdomain not resolving
- Check wildcard CNAME record in Cloudflare DNS
- Verify `APP_DOMAIN` env var matches your domain

### Issue: D1 database errors
- Run `npx wrangler d1 execute up-fsda-db --file=schema.sql` again
- Check `database_id` in wrangler.toml matches

### Issue: Images not loading
- Verify R2 bucket name in wrangler.toml
- Check bucket is not empty

### Issue: Custom domain not working
- Verify CNAME record points to `cname.yourdomain.com`
- Check Cloudflare for SaaS custom hostname is added
- SSL provisioning takes 5-15 minutes

---

## 📝 Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `APP_DOMAIN` | Main application domain | `yourdomain.com` |
| `JWT_SECRET` | Secret key for JWT signing | 32+ character random string |
| `NEXT_PUBLIC_APP_DOMAIN` | Client-side domain (optional) | `yourdomain.com` |

---

## 📄 License

Proprietary — Websyntics Solution  
For UP FSDA Compliance Circular FSDA/OC/2026-27/3208

---

## 👥 Support

- **Email:** websyntics@gmail.com
- **Developer:** Websyntics Solution
- **Deployment:** Cloudflare Pages + D1 + R2

---

*Built with ❤️ for UP's pharmacies — ₹0 hosting cost, unlimited scale.*
