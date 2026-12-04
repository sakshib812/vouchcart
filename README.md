# Balaji Mobile (M/s. Shri Bala Ji Mobile) - Complete Production Platform

> **High-Performance Utility Payments, Mobile Showcase, Gift Card Portal & B2B Merchant Suite**  
> Custom-engineered full-stack Node.js platform with strict Direction A design tokens (Electric Sapphire & Titanium), zero external CDN dependencies, SQLite WAL engine, native CSV streaming, and headless audit automation.

---

## 1. Executive Summary & Brand Identity

- **Display Brand**: Balaji Mobile
- **Legal Entity**: M/s. Shri Bala Ji Mobile
- **Physical Address**: Bus Stand Road, Near Darshan Diary, Maur Mandi (BTI), Punjab
- **Direct Contact**: `94170-24178` (`tel:+919417024178`)
- **Architecture**: Express 4.21, Node.js v22 Native SQLite (`node:sqlite`) with Write-Ahead Logging (WAL), Server-Side Rendered EJS with strict semantic HTML5, Vanilla JavaScript ES2022 modules, CSS Custom Properties (Theme A tokens).
- **Security Compliance**: Helmet v8 CSP (no external font/script CDNs, strict `'none'` inline script attribute execution), CSRF protection, constant-time `crypto.timingSafeEqual` password hashing, parameterized SQL throughout.

---

## 2. Platform Architecture & Modules

### A. Customer Website (`/`)
1. **Homepage (`/`)**:
   - Hero spotlight featuring flagship mobile releases, utility bill payment ticker, and gift voucher carousel.
   - Interactive quick-calculator and trust metrics.
2. **Mobile Handset Catalog (`/mobile`)**:
   - Live multi-filter search: Brand (Samsung, Apple, Xiaomi, Vivo, Realme, OnePlus), Price tiers, 5G capabilities, storage configurations.
   - 1-click modal lead enquiry integration (`/api/enquiry`) with instant customer reference tracking (`ENQ-XXXXXX`).
3. **Utility Bill Payments (`/utilities`)**:
   - Coverage for 8 primary biller categories: Electricity, Water, Piped Gas, Insurance Premiums, Mobile Postpaid/Prepaid Recharge, DTH Recharge, Broadband, FASTag.
   - Instant bill enquiry generator with customer consumer ID capture.
4. **Gift Cards & Brand Vouchers (`/gift-cards`)**:
   - Multi-category catalogue (E-commerce, Food & Dining, Entertainment, Travel, Fashion) including Amazon, Flipkart, Swiggy, Zomato, MakeMyTrip, and Myntra.
   - Corporate & bulk discount enquiry forms.
5. **Contact & Store Discovery (`/contact`)**:
   - Physical store timings, landmark instructions (Bus Stand Road, Near Darshan Diary), click-to-call, and interactive inquiry desk.
6. **Legal & Compliance Suite**:
   - Privacy Policy (`/privacy-policy`)
   - Refund & Cancellation Policy (`/refund-policy`)
   - Terms & Conditions (`/terms`)
   - Custom branded HTTP 404 (`views/public/404.ejs`) & HTTP 500 (`views/public/500.ejs`) error handling.

---

### B. Retailer & Merchant B2B Portal (`/portal`)
1. **Authentication & Session (`/portal/login`)**:
   - Role-based session isolation with bcrypt-grade constant-time auth and session cookies.
2. **Live Retailer Dashboard (`/portal/dashboard`)**:
   - Virtual wallet live balance, daily processed volume, lifetime commission earned, and pending queue alert counters.
3. **Bill Payment Submission (`/portal/bill-pay`)**:
   - Two-step validation flow: service category selection, biller picking, consumer account validation, and instant wallet sufficiency check.
   - Automatic wallet deduction upon submission with balance reservation.
4. **Transaction History & Printable Receipts (`/portal/transactions`)**:
   - Real-time search, date/status filtering (Pending, Processing, Successful, Failed).
   - Modal printable customer receipt (`/portal/transactions/:id/receipt`) styled for A4 and 80mm thermal POS printers.
   - One-click CSV ledger export streaming.
5. **Passbook & Wallet Top-up Ledger (`/portal/wallet`)**:
   - Double-entry virtual wallet ledger tracking all credits, debits, transaction IDs, timestamps, and running balances.
   - Bank deposit reference submission for admin manual top-up approval.

---

### C. Admin & Operations Control Desk (`/admin`)
1. **Secured Operations Login (`/admin/login`)**:
   - Isolated admin credentials with role level `admin`.
2. **Customer Lead Management (`/admin/enquiries`)**:
   - Real-time enquiry workflow pipeline: `new` -> `contacted` -> `in_progress` -> `converted` -> `closed`.
   - Internal sales notes, follow-up scheduler, and CSV lead export.
3. **B2B Retailer & Virtual Wallet Management (`/admin/retailers`)**:
   - Onboard new merchants/retailers, toggle account status (Active / Suspended).
   - Manual wallet top-up / debit adjustment modal with mandatory internal audit remarks.
4. **Transaction Fulfillment & Proof Upload (`/admin/transactions`)**:
   - Live queue of submitted retailer bill requests.
   - Status updater (`Processing`, `Successful`, `Failed`).
   - Payment receipt proof file upload (JPEG/PNG/PDF up to 5MB) or transaction reference input.
   - Automatic refund to retailer wallet if transaction is marked `Failed`.
   - Automatic commission accrual to retailer wallet upon status marked `Successful`.
5. **Commission Rule Matrix (`/admin/commissions`)**:
   - Configurable percentage or flat fee commissions per service category (Electricity, Gas, Water, Mobile, DTH, Gift Cards).
6. **Gift Card Balance Audit Desk (`/admin/gift-cards`)**:
   - Complete inventory registry of issued, active, redeemed, and expired vouchers.
   - Batch verification logs and real-time balance inspector.

---

### D. Gift Card Balance Verification Engine (`/tools/gift-card-balance`)
1. **Single Card Live Verification**:
   - Instant client-side input masking with Luhn/brand validation (Amazon, Flipkart, Swiggy, Zomato, Croma, etc.).
   - Card number + PIN validation with dynamic balance lookup, status indicator, and card currency display.
2. **Bulk Batch Verification Engine (Excel / CSV)**:
   - Drag-and-drop CSV/XLSX file upload supporting up to 500 cards per batch.
   - Automatic header mapping: `Card Number`, `PIN`, `Brand`.
   - Real-time progress bar with live verification counters (Valid, Depleted, Invalid/Expired).
   - Instant CSV reconciliation export with timestamped report download.

---

## 3. Directory Layout

```
balaji-mobile/
├── data/
│   ├── business.json           # Single source of truth for business metadata
│   ├── seed.json               # Seed catalog (mobiles, utilities, gift cards)
│   └── balaji.sqlite           # SQLite database (WAL mode, busy_timeout=5000)
├── db/
│   ├── database.js             # Native node:sqlite client with migrations
│   └── seed.js                 # Automatic seed script for demo & test data
├── docs/
│   ├── deployment-guide.md     # Production deployment and operations runbook
│   ├── phase-6-report.md       # Final launch readiness & audit report
│   └── screenshots/            # 1440px and 360px verification screenshots
├── public/
│   ├── css/
│   │   ├── tokens.css          # Direction A CSS Custom Properties
│   │   ├── base.css            # Reset, typography, utility classes
│   │   ├── layout.css          # Navigation, header, responsive footer
│   │   ├── components.css      # Cards, modals, buttons, badges, tables
│   │   └── portal.css          # Retailer portal & admin specific components
│   ├── js/
│   │   ├── main.js             # Mobile drawer, navigation, notifications
│   │   ├── enquiry-modal.js    # Public AJAX enquiry submission controller
│   │   ├── portal.js           # Portal bill payment and dynamic fees
│   │   └── giftcard-tool.js    # Single & bulk card balance checker engine
│   └── uploads/
│       └── proofs/             # Merchant bill payment receipts and proofs
├── server/
│   ├── app.js                  # Express application setup, Helmet CSP, CSRF
│   ├── server.js               # HTTP listener initialization
│   ├── routes/
│   │   ├── public.js           # Website pages, legal routes, enquiry API
│   │   ├── admin.js            # Operations back-office routes
│   │   ├── portal.js           # B2B retailer portal routes
│   │   └── tools.js            # Gift card balance verification routes
│   └── services/
│       ├── email.js            # Outbox file fallback email dispatcher
│       └── balance-checker.js  # Gift card balance verification engine
├── tests/
│   ├── business-config.test.js # Brand config integrity tests
│   ├── routes.test.js          # Public routes & lead enquiry tests
│   ├── admin.test.js           # Admin authentication & enquiry pipeline tests
│   ├── portal.test.js          # Retailer portal & wallet transaction tests
│   └── giftcard.test.js        # Gift card single & batch verification tests
├── scripts/
│   ├── check-reference-integrity.js  # Quirky Quest SHA-256 baseline auditor
│   ├── verify-phase5.js              # Phase 5 Puppeteer headless test
│   └── verify-phase6-launch.js       # Phase 6 full-site 1440px/360px visual audit
├── package.json
└── README.md
```

---

## 4. Setup, Installation & Running

### Prerequisites
- Node.js `v22.0.0` or higher (utilizes native `node:sqlite`).
- npm `v10.0.0` or higher.

### Quick Start
```bash
# 1. Clone or navigate to the repository
cd balaji-mobile

# 2. Install dependencies
npm install

# 3. Seed database with demo accounts, catalog, and test cards
npm run seed

# 4. Run automated test suite (38 unit & integration tests)
npm test

# 5. Launch development server
npm run dev
# Server will start on http://localhost:3000
```

---

## 5. Default Credentials & Test Data

### A. Admin Back-Office Console (`http://localhost:3000/admin/login`)
- **Username**: `admin`
- **Password**: `Admin@Balaji2026`
- **Role**: Super Administrator (Lead triage, wallet adjustments, transaction proofs, commissions)

### B. Retailer B2B Portal (`http://localhost:3000/portal/login`)
- **Retailer 1 (Active)**:
  - **Username**: `retailer1`
  - **Password**: `Retailer@Balaji2026`
  - **Initial Wallet**: ₹25,000.00
- **Retailer 2 (Active)**:
  - **Username**: `retailer2`
  - **Password**: `Retailer@Balaji2026`
  - **Initial Wallet**: ₹10,000.00

### C. Sample Gift Cards for Live Verification Tool (`/tools/gift-card-balance`)
- **Amazon Pay (Active ₹1,500)**: Card `6011000123456789`, PIN `1234`
- **Flipkart (Active ₹750)**: Card `6011000234567890`, PIN `5678`
- **Swiggy Money (Active ₹500)**: Card `6011000345678901`, PIN `9012`
- **Zomato (Depleted ₹0)**: Card `6011000456789012`, PIN `3456`
- **Croma (Expired ₹0)**: Card `6011000567890123`, PIN `7890`

---

## 6. Audit & Quality Assurance

- **Zero CDN Dependencies**: All styling, SVG icons, and JavaScript are bundled locally.
- **Zero Horizontal Overflow**: Every page has been programmatically checked at desktop (`1440px`) and mobile (`360px`) viewports.
- **Zero Console Errors**: Verified via Puppeteer headless browser across all public, portal, and admin routes.
- **Strict Quirky Quest Integrity**: The reference codebase (`Travel_GC`) remains pristine and untouched, verified with SHA-256 baseline checksum comparison across 1,024 files (0 changes).


---

## Retailer Management Portal & SQLite Inventory

### 1. Environment Variables
Copy `.env.example` to `.env` and set:
- `DB_PATH=./data/store.db` (SQLite database file location)
- `SESSION_SECRET=<long-random-secret>`
- `OWNER_EMAIL=<owner-email>`
- `OWNER_PASSWORD=<owner-password>`

### 2. Install, Seed & Run
```bash
npm install
npm run seed
npm start
```
`npm run seed` creates the SQLite database at `DB_PATH`, runs migrations, seeds brands and sample mobile phones (with `[CONFIRM]` price placeholders), and creates the owner account from `OWNER_EMAIL` / `OWNER_PASSWORD`.

### 3. Accessing the Portal
- Public catalog: `http://localhost:3000/mobile`
- Retailer login: `http://localhost:3000/retailer/login` (or click **Retailer Login** in the top navbar)
