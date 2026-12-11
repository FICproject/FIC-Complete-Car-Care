# FIC CCCP — Service Supervisor Portal Documentation

**Source File:** `users/service_sup/ServiceSupPortal.jsx`  
**Role:** `service_sup`  
**Layout:** `DashboardLayout` (`@cccp/shared-ui`) with persistent sidebar, top bar, quick search, and notification/profile menu.

---

## 1. Sidebar Navigation (9 Tabs)

| # | Tab Label | Route | Primary Purpose |
|---|-----------|-------|-----------------|
| 1 | **Dashboard** | `/service-sup/dashboard` | Live operations overview: KPIs, SLA alerts, QC queue count, and quick handover notes |
| 2 | **Bookings & Delays** | `/service-sup/bookings` | Track all service bookings, filter by status/mode, flag delay reasons, and manage SLA |
| 3 | **Customer Queries** | `/service-sup/queries` | Review customer/extra-estimate queries and follow up on pending approvals |
| 4 | **Franchise SLA** | `/service-sup/franchises` | Monitor franchise-wise turnaround SLA compliance, overdue jobs, and escalations |
| 5 | **Service Revenue** | `/service-sup/revenue` | Track completed revenue, pending revenue, company royalty, and net franchise payable |
| 6 | **QC Photo Queue** | `/service-sup/qc` | Inspect technician-uploaded before/after photos and approve or request QC rework |
| 7 | **Technician Scorecard** | `/service-sup/scorecard` | View technician completion metrics and escalate workmanship/SLA issues to Main Admin |
| 8 | **Procurement Store** | `/service-sup/store` | Manage B2B equipment/chemical catalog, stock levels, and verify/dispatch franchise orders |
| 9 | **Daily Reports & Escalations** | `/service-sup/reports` | Submit daily/monthly summary reports to Main Admin and track escalation history |

---

## 2. Core Workflows

### A. Bookings, Delays & SLA Management (`/service-sup/bookings`)
1. Fetches all bookings and estimates via `GET /bookings`.
2. Filters by booking status (`all`, `pending`, `in_progress`, `qc_pending`, `completed`, `overdue`) and service mode (`all`, `garage`, `doorstep`), plus search by booking code, customer, or vehicle.
3. For delayed jobs, the supervisor selects a standardized `DELAY_REASONS` code:
   - `awaiting_estimate` — Awaiting Customer Extra-Estimate Approval
   - `parts_delay` — Parts / Consumables Delay
   - `bay_congestion` — Workshop Bay Congestion
   - `doorstep_transit` — Doorstep Transit / Traffic Delay
   - `qc_rework` — QC Rework In Progress
   - `tech_unavailable` — Technician Unavailability
   - `other` — Other (Specify)

### B. QC Photo Queue (`/service-sup/qc`)
1. Filters bookings in `qc_pending` (or reviewed) state.
2. Supervisor inspects technician before/after service photos and remarks.
3. Approves QC to mark the job ready for completion/delivery, or sends it back for rework.

### C. Technician Scorecard & Escalations (`/service-sup/scorecard`)
1. Lists all technicians (`role === 'technician'`) from `GET /admin/staff`.
2. Supervisor can click **Escalate Tech to Admin** to open the escalation modal and submit a formal report (`POST /reports`) to Main Admin.

### D. Procurement Store (`/service-sup/store`)
1. **KPI Cards:** Active Products, Low Stock Alerts (`stockQty <= 5`), Pending Order Verifications, Procurement Revenue.
2. **Product Catalog & Stock:**
   - Category pills (`Pressure Washers & Vacuums`, `Polishing & Detailing Machines`, `Diagnostics & Air Tools`, `Hand Toolkits & Lifts`, `Car Care Chemicals & PPF`).
   - Search by product name, SKU, brand, or category.
   - **Grid / List** view toggle with `#` / `S.No` serial numbers.
   - **Add / Edit Product** modal (`POST /store/products`, `PUT /store/products/:id`) and **View Details** modal.
3. **Franchise Procurement Orders:**
   - Lists franchise B2B orders (`GET /store/orders`) with UTR reference and payment status.
   - **Verify & Dispatch** action (`PATCH /store/orders/:id`) marks payment `verified` and fulfillment `dispatched`.

### E. Daily Reports & Escalations (`/service-sup/reports`)
1. **Daily Report Form:** Submits end-of-day operational metrics and handover notes to Main Admin (`POST /service-sup/daily-reports`).
2. **Escalation History:** Tracks all submitted reports (`GET /reports` and `GET /service-sup/daily-reports`).

---

## 3. API Endpoints Used

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/bookings` | Load service bookings and extra estimates |
| `GET` | `/reports` | Load escalation reports |
| `POST` | `/reports` | Submit franchise or technician escalation to Admin |
| `GET` | `/service-sup/daily-reports` | Load submitted daily reports |
| `GET` | `/service-sup/revenue-summary` | Load completed/pending revenue & royalty summary |
| `GET` | `/admin/staff` | Load technician list for scorecard |
| `GET` | `/store/products` | Load procurement store catalog |
| `POST` / `PUT` | `/store/products` | Create or update procurement product (`admin`, `service_sup`) |
| `GET` | `/store/orders` | Load franchise procurement orders (`admin`, `service_sup`, `franchise_owner`) |
| `PATCH` | `/store/orders/:id` | Verify payment & dispatch order (`admin`, `service_sup`) |

---

## 4. UI & Engineering Standards
- **Icons:** `lucide-react` (`strokeWidth={1.75}`) exclusively.
- **Theme:** FIC Navy (`#0F294A` / `#0b2545`) primary, Amber (`#D97706`) accent, Slate (`#f8fafc` / `#ffffff`) surfaces.
- **Response Contract:** All API responses follow `{ success: boolean, message: string, data: any }`.
