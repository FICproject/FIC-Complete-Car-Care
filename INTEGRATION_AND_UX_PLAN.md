# FIC CCCP — Full Integration Plan, Missing Workflows & UX Roadmap

## 1. Current Architecture Overview

| Layer | Apps / Portals | Backend / Data |
|-------|----------------|----------------|
| **Public & Field Web (`apps/public-app`)** | Customer (`websites/customer`), Franchise Owner (`websites/franchise_owner`), Technician (`websites/technician`) | Common API (`apps/api/src/server.js`) |
| **Operations Suite (`apps/ops-app`)** | Main Admin (`websites/admin`), Service Supervisor (`websites/service_sup`), Insurance Supervisor (`websites/insurance_sup`) | Common API (`apps/api/src/server.js`) |
| **Mobile Apps (React Native CLI)** | Service Supervisor (`apps/service-sup-app`), Insurance Supervisor (`apps/insurance-sup-app`) | Shared `.env` (`RN_API_URL`) → Common API |
| **Database** | MongoDB Atlas (`fic_cccp` database) | Mongoose models (`apps/api/src/models/`) |

---

## 2. End-to-End Integration Plan (All Websites + Mobile Apps)

### Phase 1: Single Source of Truth (MongoDB Atlas + Common API)
1. **Customer Portal (`websites/customer`)**:
   - Replace remaining static imports from `mockData.js` (`SERVICE_CENTERS`, `INSURANCE_CATALOG`, `INITIAL_BOOKINGS`) with live API calls (`/api/v1/public/catalog`, `/api/v1/bookings`, `/api/v1/insurance/catalog-plans`).
   - Persist new customer bookings, vehicle additions, and insurance quote requests directly to MongoDB.
2. **Franchise Owner & Technician (`websites/franchise_owner`, `websites/technician`)**:
   - Ensure `ServiceBookings.franchiseId` lock is strictly enforced on all booking updates.
   - Connect Technician `Refer Car Insurance` mobile/web action directly to `POST /api/v1/insurance/leads` with `PlatformSettings.techReferralConfig` reward snapshotting.
3. **Operations Suite (`websites/admin`, `websites/service_sup`, `websites/insurance_sup`)**:
   - Wire `InsuranceWorkspace.tsx` (currently using local state/store for some views) to live `/api/v1/insurance/leads`, `/api/v1/insurance/applications`, `/api/v1/bookings`, and `/api/v1/insurance/admin-reports`.
   - Wire `ServicesListingView.jsx` toggles (`Provided` / `Enable`, `Enable All Missing Basic`) to `PATCH /api/v1/franchises/:franchiseId/services/:serviceId`.
4. **React Native Mobile Apps (`apps/service-sup-app`, `apps/insurance-sup-app`)**:
   - Replace sample arrays with `fetch(RN_API_URL + ...)` using JWT auth from `/api/v1/auth/login`.

---

## 3. Recommended Workflows to Add

1. **Customer → Franchise → Technician → Service Sup → Admin Loop**:
   - Real-time **OTP-verified Job Start & Completion** (Customer receives OTP → Technician enters OTP → Service Sup reviews QC photos → Settlement automatically moves to `ready_for_payout` after `settlementHoldDays`).
2. **Service-to-Insurance Automated Trigger**:
   - When a vehicle enters a garage (`in_progress`) and `Vehicles.insuranceExpiry` is expired or within 30 days, automatically create a cross-lead in the Insurance Supervisor's **Service-to-Insurance Cross-Leads** tab.
3. **Procurement Store Low-Stock & Auto-Reorder**:
   - When `StoreProduct.stockQty <= 5`, surface an alert on both **Service Supervisor** and **Main Admin** dashboards with a 1-click restock action.
4. **Customer Live Service Tracker**:
   - Shareable tracking link (`/track/:bookingCode`) showing live stages: `Booked → Assigned → In Progress → QC Review → Ready for Delivery`.

---

## 4. UX Improvements for All Users

- **Unified Empty States & Skeleton Loaders:** Replace blank tables with friendly empty-state cards and skeleton loaders during API fetches.
- **Role-Based Quick Actions:** Keep 1-tap primary actions visible at the top (`+ New Booking` for Customer, `Approve QC` for Service Sup, `Call for OTP` for Insurance Sup).
- **Consistent Grid/List + Serial Numbers:** Maintain `Grid / List` toggles and `#` / `S.No` columns across all data-heavy views for fast scanning on desktop, tablet, and mobile.
- **Toast & Error Recovery:** Show clear, actionable toast messages (e.g., *"Session expired — please sign in again"*) instead of raw `status code 500` banners.
