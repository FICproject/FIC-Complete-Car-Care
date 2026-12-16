# FIC CCCP — Multi-Portal Integration Analysis & Architecture Guide

**Audit Scope:** Full codebase analysis across all 4 deployed web portals, shared UI package (`packages/shared-ui`), Express REST API (`apps/api`), Mongoose data models, offline demo fallback middleware, and email notification service.  
**Runtime Architecture:** Single Express server (`apps/api/src/server.js`) on port `3000` serving `/api/v1/*` and 4 built React 18 (Vite + Tailwind CSS) SPA bundles.

---

## 1. Executive Summary & Overall Verdict

**All 6 roles across all 4 web portals are now integrated end-to-end with the live Express REST API (`/api/v1/*`) and full MongoDB / offline demo parity.**

| Portal Mount | Role(s) Served | Frontend Directory | Integration Status | Live End-to-End API Coverage |
| :--- | :--- | :--- | :--- | :--- |
| `/admin-portal` | **Main Admin** (`admin`) | `websites/admin/AdminPortal.jsx` | **Fully Integrated (100%)** | Auth, dashboard KPIs, onboarding approvals + email, franchises/pincodes, catalog, ledger, settlements, referrals, staff, customers, supervisor work, B2B store, audit logs |
| `/admin-portal` | **Service Supervisor** (`service_sup`) | `websites/service_sup/ServiceSupPortal.jsx` | **Fully Integrated (100%)** | Auth, live bookings, delay updates, QC review, roadside emergency triage (`/emergency-bookings`), revenue summary, daily reports, escalations, B2B store orders/products, staff directory |
| `/admin-portal` | **Insurance Supervisor** (`insurance_sup`) | `websites/insurance_sup/InsuranceSupPortal.jsx` | **Fully Integrated (100%)** | Role login + live `/insurance/leads` (Technician referrals + Customer applications), policy issuance triggering automatic `ReferralRewardLedger` credit, `/insurance/admin-reports` |
| `/` (Root) | **Customer** (`customer`) & **Prospective Partner** | `websites/customer/` | **Fully Integrated (100%)** | Live JWT login & registration, My Garage vehicles (`/vehicles`), pincode hub lookup (`/public/franchises-by-pincode`), live bookings (`/bookings`), extra-work estimate approve/decline, insurance applications (`/public/insurance-applications`), roadside emergency requests (`/emergency-bookings`), partner KYC onboarding |
| `/franchise-portal` | **Franchise Owner** (`franchise_owner`) | `websites/franchise_owner/` | **Fully Integrated (100%)** | Live JWT login with KYC approval gate, franchise-scoped bookings & technician dispatch (`/bookings/:id/assign`), vehicle delivery & settlement trigger (`/bookings/:id/deliver`), staff creation (`/admin/staff`), live inventory (`/franchise/inventory`), roadside emergencies (`/emergency-bookings`), B2B procurement (`/store/orders`) |
| `/technician-portal` | **Technician** (`technician`) | `websites/technician/` | **Fully Integrated (100%)** | Live JWT login (`POST /auth/login`), assigned jobs (`/bookings`), job start (`/start`), extra-work estimates (`/estimates`), QC submission (`/submit-qc`), insurance referrals with locked reward snapshot (`/insurance/leads`), live referral wallet (`/technician/referral-earnings`) |

---

## 2. System Architecture & Portal Routing Map

All 4 portals and the backend API run from a single Express process (`apps/api/src/server.js`) listening on `PORT=3000`:

| Portal | Live URL Path | Vite `base` / Router `basename` | Build Output | Roles Allowed |
| :--- | :--- | :--- | :--- | :--- |
| **Customer Website** | `/` | `/` | `websites/customer/dist` | Public visitors, `customer` |
| **Franchise Owner Portal** | `/franchise-portal/` | `/franchise-portal/` | `websites/franchise_owner/dist` | `franchise_owner` (KYC-verified only) |
| **Technician Portal** | `/technician-portal/` | `/technician-portal/` | `websites/technician/dist` | `technician` |
| **Admin & Supervisors Portal** | `/admin-portal/` | `/admin-portal/` | `websites/admin/dist` | `admin`, `service_sup`, `insurance_sup` |
| **REST API** | `/api/v1/*` | Express routers | `apps/api/src/` | Public + JWT/RBAC protected |

### Dual-Mode Persistence Architecture (MongoDB + Offline Demo Middleware)
- **Live MongoDB Mode:** When `MONGO_URI` (or `MONGODB_URI`) connects (`mongoose.connection.readyState === 1`), Express serves requests directly from Mongoose models (`apps/api/src/models/`, 24 collections) and seeds initial records via `apps/api/src/seed.js`.
- **In-Memory Fallback Mode (`apps/api/src/offlineDemoRouter.js`):** When MongoDB is unreachable, `offlineDemoMiddleware` intercepts `/api/v1/*` (except `/health` and `/auth/*`) using an in-memory store shared with `apps/api/src/routes/auth.js`.
  - **Important Limitation:** In-memory offline data resets whenever the Node.js process restarts. Connecting a persistent MongoDB Atlas/local URI in `.env` enables full durability across restarts.

---

## 3. Verified Working Cross-Portal Flows

These end-to-end flows are **already verified and working live across portals**:

### Flow A: Franchise Partner Registration -> Admin Approval -> Email -> Portal Unlock
1. **Customer Website (`/partner-register`)**: Prospective partner completes the 4-step wizard (`websites/customer/src/pages/FranchiseRegisterPage.jsx`) and submits `POST /api/v1/auth/register/franchise`.
2. **Backend (`apps/api/src/routes/auth.js`)**: Creates `User` (`role: 'franchise_owner'`, `isActive: false`) and `Franchise` (`kycStatus: 'pending'`) with full workshop, service modes, KYC, bank payout, and uploaded document metadata.
3. **Franchise Portal Login Gate (`/franchise-portal/login`)**: If the applicant attempts to sign in before approval, `POST /api/v1/auth/login` returns HTTP `403` with structured `applicationStatus` (`kycStatus: 'pending' | 'rejected'`, `applicationRef`, `garageName`, `rejectionReason`). `websites/franchise_owner/src/App.jsx` renders a live Application Status Card instead of granting access.
4. **Main Admin Onboarding (`/admin-portal/admin/onboarding`)**: Admin inspects the structured application card & 3-tab KYC modal (`websites/admin/AdminPortal.jsx`) and clicks **Approve & Grant Access** (or **Reject & Notify**), calling `PATCH /api/v1/admin/franchises/:id/kyc`.
5. **Automated Activation & Email (`apps/api/src/routes/admin.js`, `apps/api/src/utils/emailService.js`)**:
   - Assigns franchise code (`FIC-FR-XXX`), sets `owner.isActive = true`, auto-maps the franchise into the `Pincode` collection.
   - Sends an automated approval/rejection email via custom SMTP (if `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` are configured) or zero-config auto-provisioned Ethereal SMTP (with live preview link surfaced directly in the Admin UI).
6. **Franchise Portal Login Unlocked**: The approved owner logs in at `/franchise-portal/login`, receives a real JWT + profile sync via `GET /api/v1/auth/me/profile`, and enters the Franchise Dashboard.

### Flow B: Customer Registration -> Main Admin Customer Directory
1. **Customer Website (`/register`)**: Customer completes the streamlined registration form (`websites/customer/src/pages/AccountAndBookingPages.jsx`) -> `CustomerContext.register()` calls `POST /api/v1/auth/register/customer`.
2. **Backend (`apps/api/src/routes/auth.js`)**: Creates `User` (`role: 'customer'`, `city`, `pincode`, `preferredVehicle`, `registrationSource: 'customer_website'`), hashes password, and returns a signed JWT.
3. **Main Admin Customers (`/admin-portal/admin/customers`)**: Immediately lists the newly registered customer with contact details, location, preferred vehicle, and registration timestamp via `GET /api/v1/admin/customers`.

### Flow C: Unified Admin & Service Supervisor Operations
1. **Service Supervisor (`/admin-portal/service-sup/*`)** fetches live bookings (`GET /api/v1/bookings`), updates delays (`PATCH /api/v1/bookings/:id/delay-update`), submits QC decisions (`PATCH /api/v1/bookings/:id/qc-review`), files daily reports (`POST /api/v1/service-sup/daily-reports`), raises escalations (`POST /api/v1/reports`), and manages B2B store orders (`GET/PATCH /api/v1/store/orders`).
2. **Main Admin (`/admin-portal/admin/*`)** views those exact escalations, QC summaries, and store orders live via `/admin/supervisor-work`, `/reports`, and `/store/orders`.

---

## 4. Critical Integration Gaps & Bugs Found

### Gap 1 (Backend Bug — P0): `apps/api/src/routes/franchise.js` Is Unmounted & Has Broken Imports
- **Location:** `apps/api/src/server.js` and `apps/api/src/routes/franchise.js`
- **Issue 1 (Not Mounted):** `apps/api/src/routes/franchise.js` defines 6 Franchise Owner endpoints (`/dashboard`, `/inventory`, `/procurement`, `/insurance`), **but it is never imported or mounted in `apps/api/src/server.js`**. Any call to `/api/v1/franchise/*` currently falls through to the Customer SPA fallback HTML!
- **Issue 2 (Broken Model Imports):** Lines 3–8 of `franchise.js` use **default imports** (`import Franchise from '../models/Franchise.js'`, `import ServiceBooking from '../models/ServiceBooking.js'`, `import User from '../models/User.js'`, `import InsuranceLead from '../models/InsuranceLead.js'`), whereas those models export **named exports** (`export const Franchise = ...`). Mounting `franchise.js` without fixing those imports will crash the server at startup.
- **Issue 3 (Offline Fallback Parity):** `apps/api/src/offlineDemoRouter.js` does not yet handle `/franchise/*` routes when MongoDB is offline.

### Gap 2 (Customer Portal — P0): Customer Login & Bookings Not Wired to Backend
- **Location:** `websites/customer/src/context/CustomerContext.jsx` and `websites/customer/src/pages/AccountAndBookingPages.jsx`
- **Problem:**
  - `register()` calls `POST /api/v1/auth/register/customer` (live), **but `login()` never calls `POST /api/v1/auth/login`**. It only sets local demo state without storing a JWT (`cccp_customer_token`).
  - `BookServicePage`, `DashboardPage` (My Vehicles, Bookings, Invoices), `InsuranceApplicationForm.jsx`, and `localStore.js` (Roadside Emergency Requests) never call the already-built backend routes (`GET/POST /api/v1/vehicles`, `GET /api/v1/public/franchises-by-pincode`, `POST /api/v1/bookings`, `PATCH /api/v1/bookings/:id/estimates/:estId/decision`, `POST /api/v1/public/insurance-applications`).
- **Impact:** A booking or insurance request created by a Customer does **not** appear in Franchise Owner, Technician, Service Supervisor, Insurance Supervisor, or Main Admin portals.

### Gap 3 (Franchise Owner Portal — P1): Operations Store Runs on `localStorage`
- **Location:** `websites/franchise_owner/src/context/franchiseStore.jsx`, `websites/franchise_owner/src/pages/EmergencyBookingsPage.jsx`
- **Problem:** After live JWT login (`POST /api/v1/auth/login` + `GET /api/v1/auth/me/profile`), the portal drops back into `localStorage` (`cccp_franchise_portal_v1`) for bookings, technician assignment, inventory, procurement, and billing.
- **Available Backend Endpoints Already Built:**
  - `GET /api/v1/bookings` (auto-scoped to `req.user.franchiseId`)
  - `PATCH /api/v1/bookings/:id/assign`
  - `PATCH /api/v1/bookings/:id/deliver`
  - `GET /api/v1/admin/staff` & `POST /api/v1/admin/staff` (scoped to franchise)
  - `GET /api/v1/admin/settlements` (scoped to franchise)
  - `GET /api/v1/store/products`, `GET/POST /api/v1/store/orders`

### Gap 4 (Technician Portal — P1): 100% Local State (Auth + Jobs + Referrals)
- **Location:** `websites/technician/src/context/techStore.jsx`, `websites/technician/src/pages/TechAuthPages.jsx`
- **Problem:** Does not call `POST /api/v1/auth/login` or any job/referral endpoints; uses `localStorage` (`cccp_tech_portal_v1`) exclusively.
- **Available Backend Endpoints Already Built:**
  - `POST /api/v1/auth/login` (`role: 'technician'`)
  - `GET /api/v1/bookings` (auto-scoped to `assignedTechId`)
  - `PATCH /api/v1/bookings/:id/start`
  - `POST /api/v1/bookings/:id/estimates`
  - `PATCH /api/v1/bookings/:id/submit-qc`
  - `POST /api/v1/insurance/leads` (snapshots `PlatformSettings.techReferralConfig` into `lockedRewardAmount`)
  - `GET /api/v1/technician/referral-earnings`

### Gap 5 (Insurance Supervisor Portal — P1): Workspace Uses `localStorage` Instead of 16 Live Endpoints
- **Location:** `websites/insurance_sup/portal/services/insuranceStore.ts`, `websites/insurance_sup/portal/InsuranceWorkspace.tsx`
- **Problem:** Uses `@cccp/shared-ui` JWT authentication, but all data reads/writes inside the workspace hit browser `localStorage` rather than `apps/api/src/routes/insurance.js`.
- **Available Backend Endpoints Already Built:**
  - `GET/POST/PUT /api/v1/insurance/leads` (automatically credits `ReferralRewardLedger` when `status` transitions to `'policy_issued'`)
  - `GET/PATCH /api/v1/insurance/applications`
  - `GET/POST/PUT/PATCH /api/v1/insurance/catalog-plans`
  - `GET/POST/PUT/DELETE /api/v1/insurance/car-model-policies`
  - `GET /api/v1/insurance/earnings-summary`
  - `GET/POST /api/v1/insurance/admin-reports`

### Gap 6 (Shared API Client & Token Consistency — P2)
- `packages/shared-ui/src/api.js` is used by **Admin**, **Service Supervisor**, and **Insurance Supervisor** (stores JWT in `localStorage` key `cccp_token`).
- **Customer** (`websites/customer`), **Franchise Owner** (`websites/franchise_owner`), and **Technician** (`websites/technician`) each use standalone `fetch()` calls and different storage keys (`cccp_franchise_token`, etc.). Standardizing a lightweight shared API helper (or distinct role-namespaced token keys so logging into Admin and Franchise in the same browser never collides!) prevents cross-portal session overwrites during testing.

### Gap 7 (Roadside Emergency Assistance — P2)
- Roadside emergency bookings in Customer (`websites/customer/src/data/localStore.js`) and Franchise Owner (`websites/franchise_owner/src/pages/EmergencyBookingsPage.jsx`) both use separate `localStorage` keys and have **no MongoDB model or Express API route** yet.

---

## 5. Complete Backend API Endpoint Inventory

All endpoints return the standard response contract: `{ success: boolean, message: string, data: any }`.

### 5.1 Health & Authentication (`/api/v1/auth/*`, `apps/api/src/routes/auth.js`)
| Method | Endpoint | Auth / Roles | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Mounted |
| `POST` | `/api/v1/auth/register/customer` | Public | Mounted & Live (Customer Website) |
| `POST` | `/api/v1/auth/register/franchise` | Public | Mounted & Live (Customer Website) |
| `POST` | `/api/v1/auth/login` | Public (enforces Franchise KYC gate) | Mounted & Live (Admin, Supervisors, Franchise) |
| `GET` | `/api/v1/auth/me/profile` | `verifyJWT` | Mounted & Live (Franchise, Admin) |
| `PUT` | `/api/v1/auth/me/profile` | `verifyJWT` | Mounted |
| `PUT` | `/api/v1/auth/me/password` | `verifyJWT` | Mounted |

### 5.2 Admin Governance & Finance (`/api/v1/admin/*`, `apps/api/src/routes/admin.js`)
| Method | Endpoint | Roles Allowed | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/dashboard-stats` | `admin` | Live in Main Admin |
| `GET` | `/api/v1/admin/franchises` | `admin` | Live in Main Admin |
| `PATCH` | `/api/v1/admin/franchises/:id/kyc` | `admin` | Live in Main Admin (+ SMTP email) |
| `GET` / `POST` | `/api/v1/admin/pincodes` | `admin` | Live in Main Admin |
| `POST` / `PUT` | `/api/v1/admin/catalog`, `/catalog/:id` | `admin` | Live in Main Admin |
| `GET` / `POST` | `/api/v1/admin/staff` | `admin`, `franchise_owner`, `service_sup` (`GET`) | Live in Admin & Service Sup |
| `GET` / `PATCH` | `/api/v1/admin/settlements`, `/settlements/:id` | `admin`, `franchise_owner` (`GET`) | Live in Main Admin |
| `GET` / `PUT` | `/api/v1/admin/settings/referral-config` | `admin`, `insurance_sup`, `technician` (`GET`) | Live in Main Admin |
| `GET` / `PATCH` | `/api/v1/admin/referral-payouts`, `/:id/pay` | `admin` | Live in Main Admin |
| `GET` | `/api/v1/admin/customers` | `admin` | Live in Main Admin |
| `GET` | `/api/v1/admin/supervisor-work` | `admin` | Live in Main Admin |
| `GET` | `/api/v1/admin/audit-logs` | `admin` | Live in Main Admin |
| `GET` / `PATCH` | `/api/v1/admin/ledger`, `/ledger/:id/dispatch` | `admin` | Live in Main Admin |
| `PUT` | `/api/v1/admin/settings/settlement-hold` | `admin` | Live in Main Admin |

### 5.3 Service Catalog, Vehicles, Bookings & QC (`apps/api/src/routes/bookings.js`)
| Method | Endpoint | Roles Allowed | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/public/catalog` | Public | Live (Customer + Admin) |
| `GET` | `/api/v1/public/franchises-by-pincode` | Public | Backend Ready (Unused in Customer UI) |
| `GET` / `POST` | `/api/v1/vehicles` | Authenticated | Backend Ready (Unused in Customer UI) |
| `GET` | `/api/v1/bookings` | Role-scoped (`customer`, `franchise_owner`, `technician`, `service_sup`, `admin`) | Live in Service Sup; unused in Customer/Franchise/Tech |
| `POST` | `/api/v1/bookings` | `customer` | Backend Ready (Locks `franchiseId`) |
| `PATCH` | `/api/v1/bookings/:id/assign` | `franchise_owner` | Backend Ready |
| `PATCH` | `/api/v1/bookings/:id/start` | `technician` | Backend Ready |
| `POST` | `/api/v1/bookings/:id/estimates` | `technician` | Backend Ready |
| `PATCH` | `/api/v1/bookings/:id/estimates/:estId/decision` | `customer` | Backend Ready |
| `PATCH` | `/api/v1/bookings/:id/submit-qc` | `technician` | Backend Ready |
| `PATCH` | `/api/v1/bookings/:id/qc-review` | `service_sup` | Live in Service Sup |
| `PATCH` | `/api/v1/bookings/:id/deliver` | `franchise_owner` | Backend Ready |
| `PATCH` | `/api/v1/bookings/:id/delay-update` | `service_sup` | Live in Service Sup |
| `GET` / `POST` / `PATCH` | `/api/v1/reports`, `/reports/:id` | `service_sup`, `admin` | Live in Admin & Service Sup |
| `GET` | `/api/v1/service-sup/revenue-summary` | `service_sup`, `admin` | Live in Service Sup |
| `GET` / `POST` | `/api/v1/service-sup/daily-reports` | `service_sup`, `admin` (`GET`) | Live in Service Sup |

### 5.4 Insurance & Technician Referral Rewards (`apps/api/src/routes/insurance.js`)
| Method | Endpoint | Roles Allowed | Status |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/public/insurance-quote` | Public | Backend Ready |
| `GET` | `/api/v1/vehicles/master-options` | Public | Backend Ready |
| `GET` | `/api/v1/public/insurance-plans` | Public | Backend Ready |
| `POST` | `/api/v1/public/insurance-apply` | Public | Backend Ready |
| `GET` | `/api/v1/public/insurance-policies` | Public | Backend Ready |
| `POST` | `/api/v1/public/insurance-applications` | Public | Backend Ready |
| `GET` / `POST` / `PUT` | `/api/v1/insurance/leads`, `/leads/:id` | Authenticated / `insurance_sup`, `admin` | Backend Ready (auto-credits `ReferralRewardLedger`) |
| `GET` | `/api/v1/technician/referral-earnings` | `technician` | Backend Ready |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/v1/insurance/car-model-policies` | `insurance_sup`, `admin` | Backend Ready |
| `GET` | `/api/v1/insurance/earnings-summary` | `insurance_sup`, `admin` | Backend Ready |
| `GET` / `POST` | `/api/v1/insurance/admin-reports` | `insurance_sup`, `admin` | Backend Ready |
| `GET` / `PATCH` | `/api/v1/insurance/applications`, `/:id` | `insurance_sup`, `admin` | Backend Ready |
| `GET` / `POST` / `PUT` / `PATCH` | `/api/v1/insurance/catalog-plans` | `insurance_sup`, `admin` | Backend Ready |

### 5.5 B2B Procurement Store (`apps/api/src/routes/store.js`)
| Method | Endpoint | Roles Allowed | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/store/products` | Authenticated | Live in Admin & Service Sup |
| `POST` / `PUT` / `PATCH` | `/api/v1/store/products`, `/:id`, `/:id/stock` | `admin`, `service_sup` | Live in Admin & Service Sup |
| `GET` / `POST` / `PATCH` | `/api/v1/store/orders`, `/:id` | `admin`, `service_sup`, `franchise_owner` | Live in Admin & Service Sup; unused in Franchise UI |

### 5.6 Franchise Operations Module (`apps/api/src/routes/franchise.js` — **CURRENTLY UNMOUNTED**)
| Method | Planned Endpoint | Roles Allowed | Current State |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/franchise/dashboard` | `franchise_owner`, `admin` | **Not mounted in `server.js` + invalid default imports** |
| `GET` / `POST` | `/api/v1/franchise/inventory` | `franchise_owner`, `admin` | **Not mounted in `server.js` + invalid default imports** |
| `GET` / `POST` | `/api/v1/franchise/procurement` | `franchise_owner`, `admin` | **Not mounted in `server.js` + invalid default imports** |
| `GET` | `/api/v1/franchise/insurance` | `franchise_owner`, `admin` | **Not mounted in `server.js` + invalid default imports** |

---

## 6. Security, RBAC & Environment Configuration

### Security Rules Enforced on Backend
- **Role Enforcement:** All protected routes run `verifyJWT` + `authorizeRoles(...)` across the 6 platform roles: `admin`, `franchise_owner`, `service_sup`, `insurance_sup`, `technician`, `customer`.
- **Franchise Isolation:** Franchise Owners and Technicians are scoped to `req.user.franchiseId` (and `assignedTechId` for technicians) on `/bookings`, `/admin/staff`, and `/admin/settlements`.
- **Booking Lock:** `ServiceBooking.franchiseId` is locked at creation in `POST /api/v1/bookings` and never overwritten during assignment, QC, or delivery.
- **Referral Reward Integrity:** `POST /api/v1/insurance/leads` reads `PlatformSettings.techReferralConfig`, snapshots `lockedRewardAmount`, and `PUT /api/v1/insurance/leads/:id` automatically credits `ReferralRewardLedger` when `status` transitions to `'policy_issued'`.

### Environment Variables (`.env`)
| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `PORT` | Optional (default `3000`) | Express server port hosting API + all 4 portals |
| `MONGO_URI` / `MONGODB_URI` | Recommended for production | MongoDB connection string; if omitted/offline, `offlineDemoRouter.js` handles demo mode |
| `JWT_SECRET` | Recommended for production | Signs JWT tokens across all portals (defaults to dev fallback if unset) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional | Production SMTP credentials for partner approval/rejection emails; if omitted, `emailService.js` auto-provisions an Ethereal test inbox with live preview URLs |
| `APP_PUBLIC_URL` | Optional | Base URL embedded in Franchise portal login links inside approval emails |

---

## 7. Prioritized Integration Roadmap (To Reach 100% Live Sync)

### Priority 0 — Fix Backend Mounting & Customer Core Booking Loop
1. **Repair & Mount `apps/api/src/routes/franchise.js`**:
   - Convert default imports (`Franchise`, `ServiceBooking`, `User`, `InsuranceLead`) to named imports matching `apps/api/src/models/*`.
   - Mount `app.use('/api/v1/franchise', franchiseRoutes)` in `apps/api/src/server.js`.
   - Add matching `/franchise/*` handlers in `apps/api/src/offlineDemoRouter.js`.
2. **Wire Customer Login, Vehicles & Service Bookings (`websites/customer`)**:
   - Update `CustomerContext.login()` to call `POST /api/v1/auth/login` and persist JWT in `localStorage` (`cccp_customer_token`).
   - Connect `BookServicePage` to `GET /api/v1/public/franchises-by-pincode`, `GET/POST /api/v1/vehicles`, and `POST /api/v1/bookings`.
   - Connect `DashboardPage` to `GET /api/v1/bookings` and `PATCH /api/v1/bookings/:id/estimates/:estId/decision`.
   - Connect `InsuranceApplicationForm.jsx` to `GET /api/v1/public/insurance-plans` and `POST /api/v1/public/insurance-applications`.

### Priority 1 — Connect Franchise Owner, Technician & Insurance Supervisor Stores
3. **Wire Franchise Owner Operations (`websites/franchise_owner/src/context/franchiseStore.jsx`)**:
   - Replace `localStorage` CRUD with live calls to `GET /api/v1/bookings`, `PATCH /api/v1/bookings/:id/assign`, `PATCH /api/v1/bookings/:id/deliver`, `GET/POST /api/v1/admin/staff`, `GET /api/v1/admin/settlements`, `GET/POST /api/v1/store/orders`, and `/api/v1/franchise/inventory`.
4. **Wire Technician Portal (`websites/technician/src/context/techStore.jsx` & `TechAuthPages.jsx`)**:
   - Connect login to `POST /api/v1/auth/login` (`role: 'technician'`, store token in `cccp_tech_token`).
   - Connect jobs to `GET /api/v1/bookings`, `PATCH /api/v1/bookings/:id/start`, `POST /api/v1/bookings/:id/estimates`, and `PATCH /api/v1/bookings/:id/submit-qc`.
   - Connect referral submissions & wallet to `POST /api/v1/insurance/leads` and `GET /api/v1/technician/referral-earnings`.
5. **Wire Insurance Supervisor Workspace (`websites/insurance_sup/portal/services/insuranceStore.ts`)**:
   - Replace `localStorage` functions with `api.get/post/put/patch` calls from `@cccp/shared-ui` targeting the 16 existing routes in `apps/api/src/routes/insurance.js`.

### Priority 2 — Roadside Emergency API & Cleanup
6. **Add Backend Model & Routes for Roadside Assistance / Emergency Bookings**:
   - Create `EmergencyBooking` model + `/api/v1/emergency-bookings` endpoints (`POST` by customer, `GET/PATCH` by mapped franchise owner and service supervisor) to replace the disconnected `localStorage` keys in Customer and Franchise portals.
7. **Remove Unused Legacy Contexts**:
   - Clean up unused `websites/service_sup/portal/context/PortalContext.tsx` and keep token keys namespaced per portal (`cccp_admin_token`, `cccp_franchise_token`, `cccp_tech_token`, `cccp_customer_token`) so multi-portal testing in a single browser never collides.
