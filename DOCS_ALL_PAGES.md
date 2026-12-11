# FIC CCCP — Complete Page-by-Page Documentation (All Users & Portals)

**Project:** Forge India Connect Pvt. Ltd. — FIC Complete Car Care Project (FIC CCCP)  
**Architecture:** `pnpm` Monorepo (`apps/api` on `:5000`, `apps/public-app` on `:5173`, `apps/ops-app` on `:5176`)

---

## 1. Public & Shared Pages

### 1.1 Public Landing Page (`/`) — `apps/public-app` (`:5173`)
- **File:** `users/customer/LandingPage.jsx`
- **Purpose:** Public entry point for car owners, insurance leads, and prospective garage partners.
- **Sections & Features:**
  - **Header:** FIC CCCP logo, navigation links (`Services`, `Car Insurance`, `Partner With Us`), `Sign In`, and `Book Car Care` CTA.
  - **Hero & Pincode Garage Finder:** Search verified garages by 6-digit pincode (`GET /api/v1/public/franchises-by-pincode`).
  - **Popular Car Care Packages:** 4-column database-driven service grid (`GET /api/v1/public/catalog`).
  - **Car Insurance & Referral Spotlight:** Quick insurance quote form (`POST /api/v1/public/insurance-quote`) and Referral Hub link.
  - **Franchise Recruitment Banner:** Zero-upfront-fee partner banner linking to `/franchise/register`.

### 1.2 Unified Login & Customer Sign-Up (`/login`, `/register`) — Both Apps (`:5173` & `:5176`)
- **File:** `packages/shared-ui/src/pages/AuthPages.jsx`
- **Purpose:** Role-gated authentication for each port (`public-app` allows `customer`, `franchise_owner`, `technician`; `ops-app` allows `admin`, `service_sup`, `insurance_sup`).
- **Features:**
  - **Sign In Tab:** Phone/Email + Password (`POST /api/v1/auth/login`), password visibility toggle, and 1-click **Quick Demo Access** buttons.
  - **Customer Sign Up Tab:** Name, 10-digit Mobile, Email, Password, and optional Referral Code (`POST /api/v1/auth/register/customer`).

### 1.3 Universal My Profile (`/profile`) — Both Apps (`:5173` & `:5176`)
- **File:** `packages/shared-ui/src/pages/UserProfile.jsx`
- **Purpose:** Shared profile and account settings for all 6 roles.
- **Features:**
  - Edit Name (`PUT /api/v1/auth/me/profile`), view Mobile/Email/Role.
  - **Technician Extension:** Payout UPI ID and On-Duty availability toggle.
  - **Personal Referral Code:** Copyable referral link (`/register?ref=CODE`).
  - **Assigned Franchise Summary:** Displays garage name, code, and approved pincodes when applicable.

---

## 2. Main Admin Portal (`:5176/admin/*`)
- **File:** `users/admin/AdminPortal.jsx`
- **Header Quick Action:** `+ Create Staff` modal (`POST /api/v1/admin/staff`).

| Tab | Route | Key Features & APIs |
| :--- | :--- | :--- |
| **Dashboard** | `/admin/dashboard` | 4 KPI cards (`GET /api/v1/admin/dashboard-stats`) + 4-tab Action-Required Inbox (`Escalations`, `Franchise KYC & MOU`, `Settlements & Orders`, `Tech Referral Payouts`) with right-side details drawer. |
| **Onboarding Approvals** | `/admin/onboarding` | Dedicated queue for newly registered franchises (`kycStatus: 'pending'`). Actions: `Inspect Docs`, `Approve & Grant Access` (unlocks Franchise Portal), `Reject`, plus Processed Applications log. |
| **Franchises & Pincodes** | `/admin/franchises` | All franchise applications & approved garages + State → District → City → Pincode management (`GET/POST /api/v1/admin/pincodes`). |
| **Service Catalog** | `/admin/catalog` | Searchable database-driven service catalog table + `+ Add Service` modal (`POST /api/v1/admin/catalog`). |
| **Royalty & Settlements** | `/admin/settlements` | Completed bookings with gross amount, FIC royalty deducted, net payable, and `Release Payout` (`PATCH /api/v1/admin/settlements/:id`). |
| **Referral Rewards** | `/admin/referrals` | Configure technician referral reward rate (`PUT /api/v1/admin/settings/referral-config`) + Payout Ledger with `Pay Reward` (`PATCH /api/v1/admin/referral-payouts/:id/pay`). |
| **Staff & Technicians** | `/admin/staff` | Directory of all `service_sup`, `insurance_sup`, and `technician` accounts + `+ Add Staff / Tech` modal. |
| **Customers** | `/admin/customers` | Searchable table of all registered customers (`GET /api/v1/admin/customers`) with phone, email, referral code, status, and join date. |
| **Supervisor Work** | `/admin/supervisor-work` | Aggregated view (`GET /api/v1/admin/supervisor-work`) of Service Supervisor QC reviews/escalations and Insurance Supervisor handled leads/issued policies. |
| **Procurement Store** | `/admin/store` | Franchise procurement orders (`GET /api/v1/store/orders`) with `Verify & Dispatch` and `Mark Delivered` actions (`PATCH /api/v1/store/orders/:id`). |
| **Audit Logs** | `/admin/audit-logs` | Immutable platform activity log (`GET /api/v1/admin/audit-logs`). |

---

## 3. Service Supervisor Portal (`:5176/service-sup/*`)
- **File:** `users/service_sup/ServiceSupPortal.jsx`

| Tab | Route | Key Features & APIs |
| :--- | :--- | :--- |
| **Dashboard** | `/service-sup/dashboard` | 4 KPI cards (`Active Services`, `Awaiting QC Audit`, `Overdue Services`, `Rework Jobs`) + Priority SLA Alerts list with `Report Admin`. |
| **SLA Board** | `/service-sup/sla` | Filterable by `All Services`, `Overdue`, `Due Soon`, `On Track`. Table with Booking ID, Customer & Vehicle, Garage, Mode, Technician, Status, and `Report Admin` modal (`POST /api/v1/reports`). |
| **QC Photo Queue** | `/service-sup/qc` | Filterable by `Waiting for Review`, `Rework Required`, `Approved`, `All`. Side-by-side `Before Photo` vs `After Photo`, 5-point quality checklist, mandatory remarks on reject, `Reject & Request Rework`, and `Approve Quality` (`PATCH /api/v1/bookings/:id/qc-review`). |
| **Technician Scorecard** | `/service-sup/scorecard` | Per-technician completed jobs, rework count, and `Escalate Tech to Admin` action. |
| **Escalations Log** | `/service-sup/escalations` | History of all issues reported to Main Admin with status and Admin directives (`GET /api/v1/reports`). |

---

## 4. Insurance Supervisor Portal (`:5176/insurance-sup/*`)
- **File:** `users/insurance_sup/InsuranceSupPortal.jsx`
- **Header Quick Action:** `+ New Lead Entry` modal (`POST /api/v1/insurance/leads`).

| Tab | Route | Key Features & APIs |
| :--- | :--- | :--- |
| **CRM Pipeline** | `/insurance-sup/dashboard` | 4 KPI cards, search bar, **Kanban / Table** view toggle, 5-stage pipeline (`New Lead`, `Contacted`, `Details Collected`, `Quote Sent`, `Policy Issued`), and right-side Underwriting & Policy Issuance drawer (`PUT /api/v1/insurance/leads/:id`). Marking `Policy Issued` auto-credits Technician `ReferralRewardLedger`. |
| **Policy Enquiries** | `/insurance-sup/enquiries` | Filterable by `All Enquiries`, `New Car`, `Renewal`, `Expired`. |
| **Claim Assistance** | `/insurance-sup/claims` | Dedicated tracker for accident & claim assistance requests (`Cashless` / `Reimbursement`). |
| **Renewals Due** | `/insurance-sup/renewals` | Follow-up queue for `Renewal` and `Expired` policies with NCB % and previous insurer details. |

---

## 5. Franchise Owner Portal (`:5173/franchise/*`)
- **Files:** `users/franchise_owner/FranchiseRegister.jsx`, `users/franchise_owner/FranchisePortal.jsx`
- **Onboarding Wizard (`/franchise/register`):** 3-step registration (Owner & Identity → Garage & Modes → KYC, Bank & MOU) (`POST /api/v1/auth/register/franchise`).
- **KYC Holding Screen (`/franchise/kyc-status`):** Shown until Admin approves onboarding in `/admin/onboarding`.
- **Franchise Dashboard (`/franchise/dashboard`):**
  - 4 KPI cards (`Total Bookings`, `Work Bays`, `On-Duty Techs`, `Net Payable`).
  - **Split-Screen Assignment Board:** Incoming customer-selected bookings (`Assign Tech` via `PATCH /api/v1/bookings/:id/assign`) & Live Workshop Tracker (`Handover` via `PATCH /api/v1/bookings/:id/deliver`).
  - **Recruit Local Technician:** Form to add technicians scoped to `franchiseId` (`POST /api/v1/admin/staff`).
  - **Centralized Procurement Store:** Order B2B supplies (`POST /api/v1/store/orders`).

---

## 6. Technician Mobile-First Portal (`:5173/technician/*`)
- **File:** `users/technician/TechnicianPortal.jsx`
- **Features:**
  - **KPI Summary:** Assigned, Active, and Referral Earned (`₹`).
  - **Active Job Cards:** `START JOB — CAPTURE BEFORE PHOTO` (`PATCH /api/v1/bookings/:id/start`), `SUBMIT QC — CAPTURE AFTER PHOTO` (`PATCH /api/v1/bookings/:id/submit-qc`), and Rework Notes display.
  - **Refer Car for Insurance:** Shows live Admin-configured reward rate (`GET /api/v1/admin/settings/referral-config`) and submits referrals (`POST /api/v1/insurance/leads`).
  - **My Referral Earnings:** Tracks `ReferralRewardLedger` payouts (`GET /api/v1/technician/referral-earnings`).

---

## 7. Customer & Referrer Portal (`:5173/customer/*`)
- **File:** `users/customer/CustomerPortal.jsx`
- **Features:**
  - **Live Service Tracker:** Real-time booking status + **Extra Work Estimate Approval** (`Approve` / `Reject` via `PATCH /api/v1/bookings/:id/estimates/:estId/decision`).
  - **3-Step Customer-Selected Booking Wizard:** Select Vehicle → Select Service + Mode (`Shop Visit` / `Doorstep`) + 6-Digit Pincode → Choose Preferred Verified Franchise → Confirm Booking (`POST /api/v1/bookings`).
  - **My Garage:** View saved vehicles and add new vehicles (`GET/POST /api/v1/vehicles`).
