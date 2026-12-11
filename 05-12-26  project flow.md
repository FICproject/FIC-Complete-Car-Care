# FIC CCCP — Operations Suite (`apps/ops-app`) Complete UI, Workflows & Tabs Guide

**App:** `@cccp/ops-app` (`http://localhost:5176`)  
**Backend API:** `@cccp/api` (`http://localhost:5000/api/v1`)  
**Roles Covered:** `admin` (Main Admin), `service_sup` (Service Supervisor), `insurance_sup` (Insurance Supervisor)

---

## 1. Shared Operations Shell & Design System

- **Palette:** Primary Navy `#0F294A`, Accent Amber `#D97706`, Surface Canvas `#F8FAFC`, White Cards `#FFFFFF`.
- **Iconography:** `lucide-react` (`strokeWidth={1.75}`) exclusively. Zero Unicode emojis, zero lightning bolt icons, zero AI-sparkle icons.
- **Top Header Bar (`DashboardLayout.jsx`):**
  - **Left:** FIC CCCP logo + `Complete Care. Always.` tagline.
  - **Right:** `Quick Search...` modal (`Ctrl+K`), `Notifications` bell dropdown, and `User Profile` dropdown (showing user name + role badge below it, linking to `My Profile`, `Support & Help`, and `Sign Out`).
- **Left Sidebar (`DashboardLayout.jsx`):**
  - **Sticky/Fixed** while scrolling (`lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)]`).
  - **Collapsible:** `PanelLeftClose` / `PanelLeftOpen` toggle collapses to `w-16` (icons only) or expands to `w-60` with smooth transition.
  - **Pinned Sign Out:** Single `Sign Out` button pinned at the bottom (`shrink-0`) even when the nav list scrolls.
- **Universal `My Profile` (`/profile` — `UserProfile.jsx`):**
  - Sidebar hidden (`hideSidebar={true}`) with a `Back` button (`navigate(-1)`) and `Back to Dashboard` button.
  - Edit Full Name & Email, upload Profile Photo (Base64 preview + save), Change Password (`PUT /api/v1/auth/me/password`), and copy Personal Referral Code.

---

## 2. Main Admin Portal (`/admin/*`)

**File:** `users/admin/AdminPortal.jsx`  
**Header Action:** `+ Create Staff` modal (`POST /api/v1/admin/staff`).

### 2.1 Sidebar Tabs (11 Total)
| Tab | Route | Purpose |
| :--- | :--- | :--- |
| **Dashboard** | `/admin/dashboard` | Clickable KPI cards (`LIVE`/`TODAY`/`MTD` + deltas), Revenue/Royalty/Due split, Operations Pipeline strip, and 4-tab Action-Required Inbox. |
| **Onboarding Approvals** | `/admin/onboarding` | Pending franchise applications (`kycStatus: 'pending'`) with `Inspect Docs`, `Approve & Grant Access`, and `Reject`. |
| **Franchises & Pincodes** | `/admin/franchises` | All franchises + State → District → City → Pincode management (`GET/POST /api/v1/admin/pincodes`). |
| **Service Catalog** | `/admin/catalog` | Searchable database-driven service catalog + `+ Add Service` modal. |
| **Royalty & Settlements** | `/admin/settlements` | Completed bookings with gross, royalty, net payable, and `Release Payout` (`PATCH /api/v1/admin/settlements/:id`). |
| **Referral Rewards** | `/admin/referrals` | Configure technician referral reward rate (`PUT /api/v1/admin/settings/referral-config`) + Payout Ledger (`Pay Reward`). |
| **Staff & Technicians** | `/admin/staff` | Directory of supervisors & technicians + `+ Add Staff / Tech` modal. |
| **Customers** | `/admin/customers` | Searchable table of all registered customers (`GET /api/v1/admin/customers`). |
| **Supervisor Work** | `/admin/supervisor-work` | Aggregated Service Supervisor QC reviews/escalations + Insurance Supervisor handled leads/issued policies. |
| **Procurement Store** | `/admin/store` | Franchise B2B orders (`Verify & Dispatch`, `Mark Delivered`). |
| **Audit Logs** | `/admin/audit-logs` | Immutable platform activity log (`GET /api/v1/admin/audit-logs`). |

### 2.2 Admin Dashboard Workflow
1. **Scan KPIs & Pipeline Strip:** Click any KPI card or pipeline pill (`Open Escalations`, `Pending KYC / MOU`, `Ready Settlements`, `Pending Tech Rewards`) to jump directly to the queue.
2. **Filter & Sort Inbox:** Use `Filter inbox...` search and `Newest First` / `Oldest First` / `By Severity` sort.
3. **Act Inline or via Drawer:** Use `Quick Resolve` / `Approve` inline, or click `Review & Resolve` / `Inspect & Sanction` to open the right-side details drawer.

---

## 3. Service Supervisor Portal (`/service-sup/*`)

**File:** `users/service_sup/ServiceSupPortal.jsx`  
**Header Action:** `Submit Daily Report to Admin` modal (`POST /api/v1/service-sup/daily-reports`).

### 3.1 Sidebar Tabs (8 Total)
| Tab | Route | Purpose |
| :--- | :--- | :--- |
| **Dashboard** | `/service-sup/dashboard` | 4 KPI cards (Completed vs. Pending, Service Revenue, Delayed & Queries, Awaiting QC & Rework), Today's Snapshot strip, and Priority Delay Queue. |
| **Bookings & Delays** | `/service-sup/bookings` | Filterable bookings table (`Doorstep` vs `Shop Visit` mode filter), `Extra Estimates & Approvals` sub-tab, and slide-over Delay Reason & Customer Query drawer (`PATCH /api/v1/bookings/:id/delay-update`). |
| **Customer Queries** | `/service-sup/queries` | Dedicated queue for customer delay queries with `Respond & Resolve` drawer. |
| **Franchise SLA** | `/service-sup/franchises` | Garage-level comparison of Completed, Pending, Delayed/Overdue counts, and Completed Revenue. |
| **Service Revenue** | `/service-sup/revenue` | 4 revenue KPIs (Completed, Pending Pipeline, FIC Royalty Share, Net Franchise Payable) + Booking-Level Revenue Ledger (`GET /api/v1/service-sup/revenue-summary`). |
| **QC Photo Queue** | `/service-sup/qc` | Side-by-side `Before Photo` vs `After Photo` inspector, 5-point checklist, mandatory remarks on reject, `Reject & Request Rework` / `Approve Quality` (`PATCH /api/v1/bookings/:id/qc-review`). |
| **Technician Scorecard** | `/service-sup/scorecard` | Per-technician Completed, Delayed, and Rework counts + `Escalate Tech to Admin`. |
| **Daily Reports & Escalations** | `/service-sup/reports` | 3 sub-tabs: `Daily Work & Revenue Reports`, `Formal Escalations Log` (`GET/POST /api/v1/reports`), and `Shift Handover Notes`. |

---

## 4. Insurance Supervisor Portal (`/insurance-sup/*`)

**File:** `users/insurance_sup/InsuranceSupPortal.jsx`  
**Header Action:** `+ New Lead Entry` modal (`POST /api/v1/insurance/leads`).

### 4.1 Sidebar Tabs (9 Total)
| Tab | Route | Purpose |
| :--- | :--- | :--- |
| **CRM Pipeline** | `/insurance-sup/dashboard` | 4 KPI cards, Kanban/Table view toggle, search, 5-stage pipeline (`New Lead` → `Contacted` → `Details Collected` → `Quote Sent` → `Policy Issued`), and slide-over Underwriting & Policy Issuance drawer. |
| **Policy Enquiries** | `/insurance-sup/enquiries` | Filterable enquiries (`New Car`, `Renewal`, `Expired`) with 1-click `Copy for ACKO` button. |
| **Policy Applications** | `/insurance-sup/applications` | Customer applications submitted from Landing Page policy cards (`GET/PATCH /api/v1/insurance/applications`) + slide-over Application Details drawer. |
| **Claim Assistance** | `/insurance-sup/claims` | `Cashless` / `Reimbursement` claim tracker + `+ New Claim Request` modal. |
| **Renewals Due** | `/insurance-sup/renewals` | Renewal & expired policy follow-up queue. |
| **Policies (Car Model)** | `/insurance-sup/policies` | Car-model reference policy catalog (`GET/POST/PUT /api/v1/insurance/car-model-policies`) with **Centralized Visual Picker Modal** (Brand logos via Simple Icons CDN → Car Type → Car Model with car image → Fuel Type → Quoted Amount & `Publish on Public Landing Page` toggle). |
| **Referral Rewards** | `/insurance-sup/referrals` | Configure referral reward pricing (`Fixed` vs `Tiered`) + audit referred leads & locked rewards. |
| **Insurance Earnings** | `/insurance-sup/earnings` | 4 financial KPIs (`Total Premium Facilitated`, `Gross Insurance Earnings`, `Referral Incentives Committed`, `Net Insurance Revenue`) + Issued Policy Earnings Ledger (`GET /api/v1/insurance/earnings-summary`). |
| **Reports to Admin** | `/insurance-sup/reports` | Daily/Monthly Work & Earnings Report builder + Submitted Reports Archive (`GET/POST /api/v1/insurance/admin-reports`). |
