# RentMadeEazy 🏠

> **Digital Rental Property Marketplace for Nigeria**

RentMadeEazy is a modern PropTech platform connecting property seekers with verified landlords, property managers, and licensed estate agents across Nigeria. Designed to solve rental fraud, pricing opacity, and informal agency chaos through mandatory verification, transparent cost breakdowns, and in-platform communication.

---

## 📁 Project Structure

```
rentmadeeazy/
├── docs/
│   └── BRD.md              # Complete Business Requirements Document (v1.0)
├── README.md               # Project overview and guide
```

---

## 🎯 Key Modules & Features

1. **User Authentication & RBAC**: Role-based access for Seekers, Landlords, Estate Agents, Property Managers, and internal Admins (Moderator, Support, Finance, Super Admin).
2. **Property Search & Discovery**: Real-time filtering by State/LGA, pricing, amenities, and verified-first algorithms.
3. **Property Verification Engine**: Multi-tier document validation (CAC, Title, Authority Letter) + physical/virtual inspection SLAs.
4. **Transparent Fee Breakdown**: Clear itemization of Rent, Caution Fee, Service Charge, Legal Fee, and Agency Fee.
5. **Direct & Masked Communication**: In-app chat with number privacy, inspection appointment scheduler, WhatsApp integration.
6. **Monetization & Gateways**: Tiered agent subscriptions, featured listing boosts, integrated with Paystack & Flutterwave.
7. **Reviews & Fraud Safeguards**: Verified-renter reviews, automated duplicate listing detection (GPS + price matching), 1-click fraud reports.

---

## 🚀 Production Deployment & Scripts

### 1. Build and Run in Production
```bash
# Build the optimized production bundle (includes sitemap, robots, PWA manifest, and security headers)
npm run build

# Start the production server
npm run start
```

### 2. Testing & Quality Assurance
```bash
# Run TypeScript compilation check
npx tsc --noEmit

# Run ESLint quality audit
npm run lint

# Run Playwright End-to-End Multi-Persona & Mobile Test Suite
npm run test:e2e

# Run Playwright interactive UI test runner
npm run test:e2e:ui
```

### 3. Environment Variables
Copy `.env.example` to `.env.local` or configure in your deployment dashboard:
- `NEXT_PUBLIC_APP_URL`: Production domain (e.g. `https://rentmadeeazy.ng`)
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL (optional, falls back to store)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key
- `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`: Paystack public key for subscriptions and verification

---

## 📑 Documentation

* [docs/BRD.md](docs/BRD.md) — Complete Business Requirements Document (v1.0)
* [docs/AGILE_BACKLOG.md](docs/AGILE_BACKLOG.md) — 12-Week Agile Sprint Roadmap & Traceability Matrix (52 User Stories)
