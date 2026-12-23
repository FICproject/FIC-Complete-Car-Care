# FIC CCCP — Unified Notification Flow & Implementation Specification

**Project:** Forge India Connect Pvt. Ltd. — Complete Car Care Project (FIC CCCP)  
**Document Purpose:** Complete, AI-ready architectural and functional specification for implementing unified real-time, in-app, background mobile push (FCM), and web notifications across all **6 user roles**, **4 websites**, and **5 Android mobile apps**.  
**Last Analyzed Against Codebase:** Current monorepo (`apps/api`, `packages/shared-core`, `websites/*`, `apps/*`).

---

## 1. System Inventory & Role Matrix

| Role Key | Display Label | Web Portal | Mobile App (`applicationId`) | Primary Notification Scope |
| :--- | :--- | :--- | :--- | :--- |
| `customer` | Customer | `websites/customer` | `apps/customer-mobile` (`com.cccpcustomer`) | Own bookings, vehicles, estimates, payments, SOS, insurance leads, memberships, support, security |
| `technician` | Technician | `websites/technician` | `apps/technician-mobile` (`com.cccptech`) | Assigned jobs, SOS dispatch, QC feedback, estimates, job/referral payouts, availability, account status |
| `franchise_owner` | Franchise Owner | `websites/franchise_owner` | `apps/franchise-mobile` (`com.cccpfranchise`) | Scoped to `franchiseId`: bookings, technician job events, SOS, services approval, store orders, inventory, settlements, KYC |
| `service_sup` | Service Supervisor | `websites/admin` (`/service-sup/*`) | `apps/service-sup-app` (`com.cccp.servicesup`) | All-India service ops: bookings, QC queue, SOS dispatch, service approvals, store orders, membership approvals, escalations, daily reports |
| `insurance_sup` | Insurance Supervisor | `websites/admin` (`/insurance-sup/*`) | `apps/insurance-sup-app` (`com.cccp.insurancesup`) | Insurance leads, customer payments, policy upload/issuance, claims, renewal alerts, referral config, daily reports |
| `admin` | Main Admin | `websites/admin` (`/admin/*`) | `apps/admin-ops-app` (Vite/Web shell) | Platform-wide governance: KYC approvals, escalations, daily reports, settlements, ledger dispatches, store orders, referral payouts, audit alerts |

> **Hard Constraint (from `AGENTS.md`):**
> - Every protected route uses `verifyJWT` + `authorizeRoles(...)`.
> - Franchise Owners and Technicians are strictly scoped to `req.user.franchiseId` (and own `userId` where applicable).
> - Never render Unicode emojis or forbidden icons (`Zap`, `Bolt`, `Sparkles`, `Wand2`) in notification titles, bodies, seed data, or UI components. Use `lucide-react` / `lucide-react-native` (`strokeWidth={1.75}`) exclusively.
> - API response contract: `{ success: boolean, message: string, data: any }`.
> - Keep `metro.config.js` standalone in React Native apps; put shared JS constants in `packages/shared-core` and run `npm run sync:shared`.

---

## 2. Critical Bugs & Gaps Found in Current Codebase (Fix First)

Before adding new notifications, fix these verified bugs discovered during repository analysis:

| # | Severity | Location | Exact Issue | Required Fix |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Critical (Data Leak)** | `apps/api/src/routes/notifications.js` (line 56–59, 429–432) & `SupportAndAudit.js` (line 41–45) | `GET /api/v1/notifications` queries `{ $or: [{ userId }, { targetRole: { $in: roleFilter } }] }` **without checking `userId: null`** on the `targetRole` branch. Additionally, `targetRole` defaults to `'all'` in the schema. Result: user-specific notifications (bookings, store orders, payouts, SOS dispatches) leak to other users of the same role or **all users on the platform**. | 1. Change query filter in `GET /` and `PATCH /read-all` to `{ $or: [{ userId: authUid }, { userId: null, targetRole: { $in: roleFilter } }] }`.<br>2. Change `Notification.targetRole` default from `'all'` to `null` (or enforce `targetRole` explicitly inside a centralized `notify()` service).<br>3. Never set a role broadcast `targetRole` when sending to a single `userId` unless `GET /` enforces `{ userId: null, targetRole: ... }`. |
| 2 | **Critical (Silent Drop)** | `apps/api/src/routes/admin.js` (lines 98, 182, 501) & `apps/api/src/routes/services.js` (lines 229, 491, 534) | These calls pass `message:` instead of required `body:` (and `link:` instead of `actionPath:`, `type:` instead of `category:`). Mongoose rejects them on `body is required`, and `.catch(() => {})` hides the failure completely. | Replace all direct `Notification.create(...)` calls with the centralized `notify()` service using canonical fields: `title`, `body`, `category`, `subCategory`, `priority`, `actionPath`, `mobileScreen`, `metadata`. |
| 3 | **High (Wrong Category)** | `apps/api/src/routes/bookings.js` (lines 500, 764, 832, 1009, 1356, 1743), `emergency.js` (line 224), `store.js` (lines 172, 266) | Calls pass `type:` which is stripped by Mongoose strict mode. Every record falls back to `category: 'notice'`, breaking category filters and user notification preferences. | Map every notification to one of the 6 canonical categories (`alert`, `approval`, `service`, `insurance`, `payout`, `notice`) + optional `subCategory`. |
| 4 | **High (Missing Push)** | `admin.js`, `services.js:229`, `insurance.js`, `memberships.js`, `franchise.js`, `auth.js`, `emergency.js`, `bookings.js` | `insurance.js`, `memberships.js`, `franchise.js`, and `auth.js` have **zero** `Notification.create` or `dispatchPushToTargets` calls. `admin.js` creates notices with no FCM push. `emergency.js` only notifies on technician assignment. | Route all state transitions through `notify()` which persists to MongoDB, emits WebSocket `notification:created`, AND sends FCM push (respecting preferences). |
| 5 | **High (Supervisor Push Stub)** | `apps/insurance-sup-app/src/utils/pushNotifications.ts` & `apps/service-sup-app/src/utils/pushNotifications.ts` | Both apps read `globalThis.__FIC_FCM_MESSAGING__` instead of directly wiring `@react-native-firebase/messaging` + `@notifee/react-native` background handlers like the other 3 RN apps. | Wire real FCM + Notifee background/headless handlers with `com.cccp.insurancesup` and `com.cccp.servicesup` (using their respective Firebase `google-services.json`). |
| 6 | **Medium (Missing Web Push)** | `websites/*` | Websites update only while a browser tab is open via WebSocket `/ws`. No browser `Notification` API / Service Worker Web Push exists for closed/background tabs. | Add optional Web Push (VAPID / FCM Web) + Service Worker registration + in-app toast banner while tab is active. |
| 7 | **Medium (No Deep-Link Unification)** | `apps/api/src/utils/pushService.js` & mobile `App.js` handlers | Push payloads send `actionPath` (web path) but do not send `screen` / `entityId` / `entityType` for mobile navigation. `customer-mobile/App.js` expects `data.screen`. | Always include `actionPath`, `mobileScreen`, `entityType`, `entityId`, and `eventKey` in FCM `data` and persisted `Notification` documents. |
| 8 | **Medium (Preference Lock Safety)** | `apps/api/src/utils/pushService.js` (line 201) | Users can currently mute `alert` (which includes Emergency SOS & Security alerts) with no critical bypass flag. | Introduce `isCritical: true` on Emergency SOS, Account Suspended/Dismissed, and Security/Password alerts so urgent safety & account notices always deliver (in-app + push). |
| 9 | **Low (Read/Dismiss on Broadcasts)** | `apps/api/src/routes/notifications.js` (line 459–462) | Fine for per-user docs, but ensure `PATCH /:id/read` verifies `targetRole` / `userId` and returns `unreadCount` so web & mobile bell badges sync instantly. | Emit `notification:read` / `notification:updated` on read/read-all/dismiss so multi-device badges stay in sync. |

---

## 3. Unified Notification Architecture

### 3.1 Delivery Channels

Every event flows through a single server-side dispatcher: **`notify()`** (`apps/api/src/services/notificationService.js`).

```
Domain Route / Cron Job
        │
        ▼
  notify(payload)  ──► 1. Idempotency check (optional dedupeKey + TTL window)
        │              2. Role / franchiseId / userId scoping check
        │              3. Persist Notification doc in MongoDB
        │              4. Emit WebSocket event via emitRealtimeEvent() (/ws)
        │                 - `notification:created` (updates bell badge + toast)
        │                 - Domain event (e.g., `booking:updated`, `insurance:updated`)
        │              5. Dispatch FCM HTTP v1 push (apps/api/src/utils/pushService.js)
        │                 - Respects User.notificationPreferences (unless isCritical)
        │                 - Removes stale/UNREGISTERED tokens automatically
        │              6. (Optional Phase 4) Web Push / Browser Notification (platform: 'web')
        │              7. (Optional Phase 6) Email / SMS fallback for OTP, Invoice, Policy PDF
```

### 3.2 Real-Time WebSocket Rooms (Existing Infrastructure)

From `apps/api/src/services/realtime.js`:
- `public` — anonymous & authenticated clients (catalog/plan/center updates)
- `user:<userId>` — exact individual user
- `customer:<userId>` — customer-specific alias
- `tech:<userId>` — technician-specific alias
- `role:<role>` — all users of a specific role (`admin`, `service_sup`, `insurance_sup`, `franchise_owner`, `technician`, `customer`)
- `franchise:<franchiseId>` — all members of one franchise hub

### 3.3 Priority Tiers & Android Notification Channels

| Priority | Android Channel ID | Importance | Sound & Vibration | Lockscreen Visibility | When to Use |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `urgent` | `fic_urgent_alerts` | `HIGH` (`PRIORITY_MAX`) | Default sound + strong vibrate | `PUBLIC` | Emergency SOS, SLA breach, Account suspended/dismissed, Rework required, Payment failed on active booking |
| `high` | `fic_urgent_alerts` | `HIGH` (`PRIORITY_HIGH`) | Default sound + vibrate | `PUBLIC` | New booking, Job assigned/reassigned, Estimate approval needed, Quote ready to pay, KYC pending, QC pending, Escalation |
| `normal` | `fic_operations` | `DEFAULT` / `HIGH` | Default sound | `PUBLIC` | Booking confirmed, Technician started, Payout credited, Policy uploaded, Service approved, Store order updates, Membership activated |
| `low` | `fic_general` *(new)* | `LOW` | Silent / badge only | `PRIVATE` | Reminders, Welcome notices, Availability alert confirmations, Daily summary digests, Promotional/membership renewal nudges |

> Keep existing channel IDs `fic_urgent_alerts` and `fic_operations` (already configured in `pushService.js` and the 3 RN apps) and add `fic_general` for quiet reminders/digests.

### 3.4 Preference Rules & Quiet Hours

- `User.notificationPreferences`:
  - `pushEnabled: boolean` (master switch, default `true`)
  - `categories: { alert, approval, service, insurance, payout, notice }` (all default `true`)
  - `quietHours?: { enabled: boolean, startHour: number, endHour: number, timezone: 'Asia/Kolkata' }` (Phase 5 optional; bypassed by `isCritical: true`)
- **Critical Bypass Rule:** Events flagged `isCritical: true` (Emergency SOS alerts, Account Suspended/Dismissed, Password Changed) bypass `categories.alert === false` and quiet hours for in-app persistence and urgent push.

---

## 4. Notification Category Taxonomy

To stay 100% backward-compatible with `SupportAndAudit.js` and `User.js`, keep the **6 top-level categories** and add an optional **`subCategory`** string for filtering, grouping, icons, and analytics.

| Category Key | Display Label | Suggested `lucide-react` Icon | Default Priority | Sub-Categories (`subCategory`) |
| :--- | :--- | :--- | :--- | :--- |
| `alert` | Urgent Alerts & Safety | `AlertTriangle` | `urgent` | `emergency_sos`, `sla_breach`, `escalation`, `delay`, `security`, `account_status`, `low_stock` |
| `approval` | Approvals & Actions | `ShieldCheck` | `high` | `kyc_review`, `service_approval`, `estimate_approval`, `qc_review`, `order_verification`, `membership_approval`, `report_review` |
| `service` | Bookings & Service Jobs | `Wrench` | `normal` | `booking_lifecycle`, `job_dispatch`, `job_progress`, `job_qc`, `delivery`, `reschedule`, `cancellation`, `membership_booking`, `vehicle_garage` |
| `insurance` | Insurance & Policies | `FileCheck2` | `normal` | `lead_created`, `lead_status`, `quote_ready`, `policy_payment`, `policy_issued`, `claim_update`, `renewal_reminder` |
| `payout` | Payments, Payouts & Rewards | `Wallet` | `normal` | `advance_payment`, `balance_payment`, `membership_payment`, `store_payment`, `tech_payout`, `referral_reward`, `franchise_settlement`, `ledger_dispatch` |
| `notice` | System & General Notices | `Bell` | `low` | `welcome`, `availability_alert`, `broadcast`, `daily_report`, `catalog_update`, `membership_plan`, `profile_update`, `support_ticket` |

### Category Visibility Matrix by Role

| Category | `customer` | `technician` | `franchise_owner` | `service_sup` | `insurance_sup` | `admin` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `alert` | SOS updates, delays, security | SOS dispatch, account status | SOS, low stock, account status | Active SOS, SLA, escalations | Escalations, SLA | Escalations, SOS critical, system |
| `approval` | Additional estimate approvals | — | Service approval results | KYC assist, service/QC/order/membership approvals | Lead follow-up, daily review | KYC, escalations, store orders, settlements, reports |
| `service` | Full booking & membership lifecycle | Assigned/accepted/cancelled jobs, QC feedback | Center bookings, tech progress, delivery | Cross-center ops monitoring | — | Oversight summaries |
| `insurance` | Lead status, quotes, payments, policy PDF, renewals | Referral lead status (policy issued) | Center insurance referrals (read-only) | — | All leads, quotes, payments, docs, claims | Policy/revenue oversight |
| `payout` | Payment receipts & refunds | Job payouts & referral rewards | Settlement credits, store order payments | Revenue/daily confirmation | Commission/daily summary | Ledger, payouts, royalty receipts |
| `notice` | Welcome, availability, support, broadcasts | Welcome, availability, broadcasts | Welcome, store catalog, broadcasts | Broadcasts, daily report ack | Broadcasts, daily report ack | Broadcasts, audit digests |

---

## 5. Data Schema, Centralized Helper & Shared Contract

### 5.1 Backward-Compatible `Notification` Schema (`apps/api/src/models/SupportAndAudit.js`)

```js
const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    targetRole: {
      type: String,
      enum: [
        'admin',
        'service_sup',
        'insurance_sup',
        'franchise_owner',
        'technician',
        'customer',
        'all_supervisors',
        'all',
        null,
      ],
      default: null, // CRITICAL FIX: was 'all' which leaked user-specific notifications
      index: true,
    },
    franchiseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Franchise', default: null, index: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    senderName: { type: String, default: 'FIC Operations' },
    senderRole: { type: String, default: 'system' },
    category: {
      type: String,
      enum: ['alert', 'approval', 'service', 'insurance', 'payout', 'notice'],
      default: 'notice',
      index: true,
    },
    subCategory: { type: String, default: '', trim: true },
    priority: { type: String, enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
    isCritical: { type: Boolean, default: false },
    eventKey: { type: String, default: '', trim: true },     // e.g. 'CUST_BK_ACCEPTED'
    dedupeKey: { type: String, default: '', index: true },   // e.g. 'booking:<id>:accepted'
    entityType: { type: String, default: '' },               // 'booking' | 'emergency' | 'insurance' | 'order' | 'membership' | 'franchise' | 'payout' | 'report' | 'user'
    entityId: { type: String, default: '' },
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, required: true, maxlength: 500 },
    actionPath: { type: String, default: '' },               // Web route e.g. '/bookings/CCCP-101'
    mobileScreen: { type: String, default: '' },             // RN screen e.g. 'Bookings'
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false },
    readBy: [{ type: String }],
    dismissedBy: [{ type: String }],
  },
  { timestamps: true }
);

// Recommended compound indexes
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ targetRole: 1, userId: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }); // 90-day TTL optional
```

### 5.2 Centralized `notify()` Service (`apps/api/src/services/notificationService.js`)

Single function called by every route and cron job:

```js
/**
 * @param {object} opts
 * @param {string|ObjectId|Array<string|ObjectId>} [opts.userIds] - Exact recipient user(s)
 * @param {string|Array<string>} [opts.roles]                     - Role broadcast(s) (creates userId: null docs)
 * @param {string|ObjectId} [opts.franchiseId]                    - Optional scoping metadata
 * @param {string} opts.eventKey                                  - Canonical key from shared-core
 * @param {string} opts.category                                  - 'alert'|'approval'|'service'|'insurance'|'payout'|'notice'
 * @param {string} [opts.subCategory]
 * @param {'low'|'normal'|'high'|'urgent'} [opts.priority='normal']
 * @param {boolean} [opts.isCritical=false]
 * @param {string} opts.title
 * @param {string} opts.body
 * @param {string} [opts.actionPath='']
 * @param {string} [opts.mobileScreen='']
 * @param {string} [opts.entityType='']
 * @param {string} [opts.entityId='']
 * @param {string} [opts.dedupeKey='']
 * @param {number} [opts.dedupeWindowMs=60000]
 * @param {object} [opts.metadata={}]
 * @param {object} [opts.sender]                                  - { id, name, role }
 * @param {boolean} [opts.sendPush=true]
 */
export async function notify(opts) { /* ... */ }
```

**Behavioral Rules for `notify()`:**
1. If `dedupeKey` is provided and a matching doc exists within `dedupeWindowMs`, skip creation & push (prevents double-taps/retries from spamming users).
2. If `userIds` is passed, create **one doc per unique userId with `targetRole: null`** (never leak across roles/users).
3. If `roles` is passed, create **one doc per role with `userId: null, targetRole: role`**.
4. Always emit `notification:created` to the matching WebSocket rooms (`user:<id>` or `role:<role>`).
5. Always dispatch FCM push via `dispatchPushToUsers` / `dispatchPushToTargets` unless `sendPush === false`. Pass `data: { notificationId, eventKey, category, subCategory, priority, channelId, actionPath, screen: mobileScreen, entityType, entityId }`.
6. Never block the HTTP response on FCM network calls — run push dispatch in a safe fire-and-forget `.catch(() => {})` wrapper after DB persistence.
7. Never throw from `notify()` on notification errors (log internally so business transactions always succeed).

### 5.3 Shared Core Contract (`packages/shared-core/notifications.js`)

Create a new pure-JS module in `packages/shared-core/notifications.js`, export it from `packages/shared-core/index.js`, and run `npm run sync:shared` to distribute it to all 5 React Native apps:
- `NOTIFICATION_CATEGORIES` (6 keys + label + icon name + default priority + Android channel ID)
- `NOTIFICATION_PRIORITY_CHANNELS` (`urgent` / `high` → `fic_urgent_alerts`, `normal` → `fic_operations`, `low` → `fic_general`)
- `ROLE_NOTIFICATION_ROUTES` (maps `eventKey` / `subCategory` / `entityType` → web `actionPath` and mobile `screen` per role)
- `DEFAULT_NOTIFICATION_PREFERENCES`

### 5.4 REST API Endpoints (`apps/api/src/routes/notifications.js`)

| Method & Path | Access | Purpose / Notes |
| :--- | :--- | :--- |
| `GET /api/v1/notifications` | All 6 roles | Returns persisted user + role notices (**fixing `userId: null` filter!**) + live queue alerts + `unreadCount` + `preferences` + `registeredDevices`. Supports `?category=`, `?unreadOnly=true`, `?limit=40`, `?before=<cursor>`. |
| `GET /api/v1/notifications/unread-count` *(new)* | All 6 roles | Lightweight endpoint for bell badge sync on web/mobile focus without fetching full list. |
| `POST /api/v1/notifications` | `admin`, `service_sup`, `insurance_sup` | Manual broadcast/notice between Admin, Supervisors, or All. |
| `PATCH /api/v1/notifications/:id/read` | All 6 roles | Marks read (validating ownership/`targetRole`), emits `notification:updated` to `user:<id>` for multi-device badge sync. |
| `PATCH /api/v1/notifications/read-all` | All 6 roles | Marks all matching user + `{ userId: null, targetRole }` docs read. |
| `DELETE /api/v1/notifications/:id` | All 6 roles | Adds `userId` to `dismissedBy`. |
| `GET /api/v1/notifications/preferences` | All 6 roles | Loads `pushEnabled`, category toggles, and (optional) quiet hours. |
| `PUT /api/v1/notifications/preferences` | All 6 roles | Saves preferences. |
| `POST /api/v1/notifications/device-token` | All 6 roles | Registers/refreshes FCM token (`android` / `ios` / `web`) + `appId`. De-duplicates token across accounts. |
| `DELETE /api/v1/notifications/device-token` | All 6 roles | Removes token on logout. |
| `POST /api/v1/notifications/test-push` | All 6 roles | Sends test notification to current user's registered devices. |

---

## 6. Complete Role-by-Role Notification Catalog

Legend for **Status** column:
- `Exists` — DB + Push already implemented (needs `notify()` refactor / category fix)
- `Partial` — DB only or WS only or wrong field (`message:`/`type:`) — must fix
- `New` — Missing completely — must add

---

### 6.1 Customer (`customer`)
**Web:** `websites/customer` | **Mobile:** `apps/customer-mobile` (`com.cccpcustomer`)

| Event Key | Trigger Action / Route | Category / Sub-Category | Priority | Title & Body Template | Web `actionPath` | Mobile `screen` | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `CUST_WELCOME` | `POST /auth/register/customer` | `notice` / `welcome` | `low` | **Welcome to FIC CCCP**<br>Hi `{name}, your account is ready. Add your car to book services faster. | `/vehicles` | `MyVehicle` | `New` |
| `CUST_PASSWORD_CHANGED` | `PUT /auth/me/password` | `alert` / `security` *(critical)* | `high` | **Password Updated**<br>Your account password was just changed. Contact support if this was not you. | `/settings` | `Settings` | `New` |
| `CUST_ACCOUNT_STATUS` | `PATCH /admin/users/:id/status` | `alert` / `account_status` *(critical)* | `urgent` | **Account {Suspended/Reactivated/Dismissed}**<br>{reason or portal restored message} | `/profile` | `Profile` | `Partial` (`message:` bug) |
| `CUST_BK_BOOKED_PAID` | `POST /bookings/:id/verify-advance-payment` | `payout` / `advance_payment` | `normal` | **Advance Payment Received ({bookingCode})**<br>We received ₹{advancePaid}. Waiting for {garageName} to confirm your slot. | `/bookings` | `Bookings` | `New` |
| `CUST_BK_CONFIRMED` | `PATCH /bookings/:id/franchise-accept` | `service` / `booking_lifecycle` | `normal` | **Booking Confirmed ({bookingCode})**<br>{garageName} accepted your {serviceName} booking for {scheduledDate} ({timeSlot}). | `/bookings` | `Bookings` | `Exists` (fix `type:`→`category:`) |
| `CUST_BK_REJECTED` | `PATCH /bookings/:id/reject` | `alert` / `cancellation` | `high` | **Booking Declined ({bookingCode})**<br>{garageName} declined your booking. Reason: {reason}. Contact support for rebooking or refund. | `/bookings` | `Bookings` | `Exists` (fix `type:`→`category:`) |
| `CUST_BK_ASSIGNED` | `PATCH /bookings/:id/assign` | `service` / `job_dispatch` | `normal` | **Technician Assigned ({bookingCode})**<br>{techName} has been assigned to your {vehicleModel} service. | `/track` | `LiveTracking` | `New` |
| `CUST_BK_TECH_ACCEPTED` | `PATCH /bookings/:id/accept` | `service` / `job_progress` | `normal` | **Technician On Board ({bookingCode})**<br>{techName} accepted your service booking and will begin as scheduled. | `/track` | `LiveTracking` | `Exists` (fix `targetRole` leak) |
| `CUST_BK_STARTED` | `PATCH /bookings/:id/start` | `service` / `job_progress` | `normal` | **Service Started ({bookingCode})**<br>Work has begun on your {vehicleModel} at {garageName}. | `/track` | `LiveTracking` | `New` |
| `CUST_BK_ESTIMATE_NEW` | `POST /bookings/:id/estimates` | `approval` / `estimate_approval` | `high` | **Approval Needed ({bookingCode})**<br>Technician recommended additional work worth ₹{totalAmount}. Review and approve to proceed. | `/track` | `LiveTracking` | `New` |
| `CUST_BK_DELAY` | `PATCH /bookings/:id/delay-update` | `alert` / `delay` | `high` | **Service Schedule Updated ({bookingCode})**<br>Delay reason: {delayReason}. Revised ETA: {revisedEta}. | `/track` | `LiveTracking` | `New` |
| `CUST_BK_QC_PENDING` | `PATCH /bookings/:id/submit-qc` / `complete` | `service` / `job_qc` | `normal` | **Final Quality Check ({bookingCode})**<br>Service work is complete and undergoing Supervisor photo inspection. | `/track` | `LiveTracking` | `New` |
| `CUST_BK_READY` | `PATCH /bookings/:id/qc-review` (approved) | `service` / `job_qc` | `high` | **Vehicle Ready ({bookingCode})**<br>Quality check passed! Your {vehicleModel} is ready for delivery or pickup. | `/track` | `LiveTracking` | `New` |
| `CUST_BK_BALANCE_PAID` | `POST /bookings/:id/pay-remaining` | `payout` / `balance_payment` | `normal` | **Payment Completed ({bookingCode})**<br>Balance payment of ₹{amount} received. Thank you for choosing FIC CCCP. | `/invoices` | `PaymentHistory` | `New` |
| `CUST_BK_DELIVERED` | `PATCH /bookings/:id/deliver` | `service` / `delivery` | `normal` | **Service Completed & Delivered ({bookingCode})**<br>Your {vehicleModel} has been delivered. Rate your experience! | `/bookings` | `Bookings` | `New` |
| `CUST_BK_RESCHEDULED` | `PATCH /bookings/:id/reschedule` | `service` / `reschedule` | `normal` | **Booking Rescheduled ({bookingCode})**<br>Your appointment moved to {scheduledDate} ({timeSlot}). | `/bookings` | `Bookings` | `New` |
| `CUST_BK_CANCELLED` | `PATCH /bookings/:id/cancel` | `service` / `cancellation` | `normal` | **Booking Cancelled ({bookingCode})**<br>Your booking has been cancelled as requested. | `/bookings` | `Bookings` | `New` |
| `CUST_SOS_CREATED` | `POST /emergency-bookings` | `alert` / `emergency_sos` *(critical)* | `urgent` | **Roadside Help Requested ({ticketCode})**<br>We received your {issueType} request. Dispatching nearest verified garage. | `/emergency` | `EmergencyAssistance` | `New` |
| `CUST_SOS_DISPATCHED` | `PATCH /emergency-bookings/:id/assign` | `alert` / `emergency_sos` *(critical)* | `urgent` | **Technician Dispatched ({ticketCode})**<br>{techName} ({techPhone}) is assigned to help with {issueType}. | `/emergency` | `EmergencyAssistance` | `New` |
| `CUST_SOS_ACCEPTED` | `PATCH /emergency-bookings/:id/accept` | `alert` / `emergency_sos` *(critical)* | `urgent` | **Help On The Way ({ticketCode})**<br>{techName} accepted your roadside request and is heading to your location. | `/emergency` | `EmergencyAssistance` | `New` |
| `CUST_SOS_RESOLVED` | `PATCH /emergency-bookings/:id/resolve` | `alert` / `emergency_sos` | `high` | **Roadside Issue Resolved ({ticketCode})**<br>Your {issueType} request has been marked resolved. Drive safe! | `/emergency` | `EmergencyAssistance` | `New` |
| `CUST_INS_SUBMITTED` | `POST /insurance/leads` | `insurance` / `lead_created` | `normal` | **Insurance Request Received ({leadCode})**<br>Our Insurance Desk received your request for {vehicleRegNo}. | `/insurance` | `Insurance` | `New` |
| `CUST_INS_STATUS` | `PUT /insurance/leads/:id` (review/OTP) | `insurance` / `lead_status` | `normal` | **Insurance Update ({vehicleRegNo})**<br>Status updated to: {statusLabel}. | `/insurance` | `InsuranceDetails` | `New` |
| `CUST_INS_QUOTED` | `PUT /insurance/leads/:id` (`quoted`/`quote_sent`) | `insurance` / `quote_ready` | `high` | **Insurance Quote Ready ({vehicleRegNo})**<br>Premium quoted at ₹{quotedPremium}. Review and pay to issue your policy. | `/insurance` | `InsuranceDetails` | `New` |
| `CUST_INS_PAID` | `POST /insurance/leads/:id/pay` | `payout` / `policy_payment` | `normal` | **Insurance Payment Confirmed ({vehicleRegNo})**<br>₹{paidAmount} paid via {paymentMethod}. Policy upload is in progress. | `/insurance` | `InsuranceDetails` | `New` |
| `CUST_INS_ISSUED` | `POST /insurance/leads/:id/document` / `policy_issued` | `insurance` / `policy_issued` | `high` | **Policy Uploaded & Ready ({vehicleRegNo})**<br>Policy #{policyNumber} is ready to download from your Insurance section. | `/insurance` | `InsuranceDetails` | `New` |
| `CUST_INS_REJECTED` | `PUT /insurance/leads/:id` (`rejected`) | `insurance` / `lead_status` | `normal` | **Insurance Request Closed ({vehicleRegNo})**<br>{notes or "Contact the Insurance Desk for more details."} | `/insurance` | `Insurance` | `New` |
| `CUST_MEM_PURCHASED` | `POST /memberships/purchase` | `payout` / `membership_payment` | `normal` | **Membership Activated ({planName})**<br>Your plan is active until {endDate}. Enjoy your included wash credits! | `/offers` | `OffersRewards` | `New` |
| `CUST_MEM_BOOKING_DONE` | `POST /membership-bookings/:id/approve` | `service` / `membership_booking` | `normal` | **Membership Service Completed**<br>{creditCategory} credit redeemed successfully. {remaining} credits left. | `/bookings` | `Bookings` | `New` |
| `CUST_MEM_STATUS` | `PATCH /admin/memberships/:id/status` | `notice` / `membership_plan` | `high` | **Membership {status}**<br>Your {planName} membership status is now {status}. {reason} | `/offers` | `OffersRewards` | `New` |
| `CUST_AVAIL_REGISTERED` | `POST /services/notify-availability` | `notice` / `availability_alert` | `low` | **Availability Alert Saved**<br>We will notify you when {serviceName} becomes available in {pincode}. | `/services` | `Services` | `Partial` (`message:` bug) |
| `CUST_AVAIL_LIVE` | `PATCH /services/admin/:id/approve` (matched pincode) | `notice` / `availability_alert` | `normal` | **Service Now Available Nearby**<br>{serviceName} is now live in pincode {pincode}. Book now! | `/services` | `Services` | `New` |
| `CUST_BROADCAST` | `POST /notifications` (`all`) | `notice` / `broadcast` | `normal` | `{title}`<br>`{body}` | `{actionPath}` | `Notifications` | `Exists` |

---

### 6.2 Technician (`technician`)
**Web:** `websites/technician` | **Mobile:** `apps/technician-mobile` (`com.cccptech`)

| Event Key | Trigger Action / Route | Category / Sub-Category | Priority | Title & Body Template | Web `actionPath` | Mobile `screen` | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TECH_WELCOME` | `POST /admin/staff` (role=`technician`) | `notice` / `welcome` | `normal` | **Welcome to FIC CCCP**<br>Your technician account at {garageName} is ready. Log in to view assigned jobs. | `/dashboard` | `Home` | `New` |
| `TECH_JOB_ASSIGNED` | `PATCH /bookings/:id/assign` | `service` / `job_dispatch` | `high` | **New Job Assigned ({bookingCode})**<br>{serviceName} for {vehicleModel} on {scheduledDate} ({timeSlot}). Tap to accept. | `/jobs` | `Jobs` | `New` |
| `TECH_JOB_REASSIGNED_IN` | `PATCH /bookings/:id/assign` (reassignment) | `service` / `job_dispatch` | `high` | **Job Reassigned to You ({bookingCode})**<br>{serviceName} for {vehicleModel}. Check schedule & accept. | `/jobs` | `Jobs` | `New` |
| `TECH_JOB_REASSIGNED_OUT` | `PATCH /bookings/:id/assign` (previous tech) | `service` / `job_dispatch` | `normal` | **Job Unassigned ({bookingCode})**<br>This job has been reassigned to another technician. | `/jobs` | `Jobs` | `New` |
| `TECH_JOB_CANCELLED` | `PATCH /bookings/:id/cancel` | `service` / `cancellation` | `high` | **Job Cancelled ({bookingCode})**<br>Booking {bookingCode} was cancelled by the customer. | `/jobs` | `Jobs` | `Exists` (fix `targetRole` leak) |
| `TECH_JOB_RESCHEDULED` | `PATCH /bookings/:id/reschedule` | `service` / `reschedule` | `high` | **Job Rescheduled ({bookingCode})**<br>New slot: {scheduledDate} ({timeSlot}). | `/schedule` | `Schedule` | `New` |
| `TECH_SOS_ASSIGNED` | `PATCH /emergency-bookings/:id/assign` | `alert` / `emergency_sos` *(critical)* | `urgent` | **Emergency Dispatch ({ticketCode})**<br>{issueType} for {vehicleModel} at {locationText}. Respond immediately. | `/emergency` | `EmergencyBookings` | `Exists` (fix `targetRole` leak) |
| `TECH_EST_DECISION` | `PATCH /bookings/:id/estimates/:estId/decision` | `approval` / `estimate_approval` | `high` | **Estimate {Approved/Rejected} ({bookingCode})**<br>Customer {decision} extra work worth ₹{totalAmount}. | `/jobs` | `JobDetails` | `New` |
| `TECH_QC_APPROVED` | `PATCH /bookings/:id/qc-review` (approved) | `service` / `job_qc` | `normal` | **QC Approved ({bookingCode})**<br>Supervisor approved your completion photos. Great work! | `/jobs` | `Jobs` | `New` |
| `TECH_QC_REWORK` | `PATCH /bookings/:id/qc-review` (rework) | `alert` / `job_qc` | `urgent` | **Rework Required ({bookingCode})**<br>Supervisor requested rework: {remarks}. Re-upload photos after fixing. | `/jobs` | `JobDetails` | `New` |
| `TECH_MEM_JOB_ASSIGNED` | `POST /membership-bookings/:id/assign-technician` | `service` / `membership_booking` | `high` | **Membership Job Assigned**<br>{creditCategory} service assigned. Complete and submit photos. | `/jobs` | `Jobs` | `New` |
| `TECH_MEM_JOB_APPROVED` | `POST /membership-bookings/:id/approve` | `service` / `membership_booking` | `normal` | **Membership Job Approved**<br>Supervisor approved your completed membership service. | `/jobs` | `Jobs` | `New` |
| `TECH_PAYOUT_CREDITED` | `PATCH /bookings/:id/payout-status` (`paid`/`approved`) | `payout` / `tech_payout` | `normal` | **Payout {Approved/Credited} ({bookingCode})**<br>₹{techPayoutAmount} has been {status} for job {bookingCode}. | `/earnings` | `Earnings` | `Exists` (fix `targetRole` leak) |
| `TECH_REFERRAL_ISSUED` | `PUT /insurance/leads/:id` / document upload (`policy_issued`) | `payout` / `referral_reward` | `high` | **Referral Reward Earned**<br>Policy issued for {vehicleRegNo}! ₹{lockedRewardAmount} added to your referral ledger. | `/earnings` | `Earnings` | `New` |
| `TECH_REFERRAL_PAID` | `PATCH /admin/referral-payouts/:id/pay` | `payout` / `referral_reward` | `normal` | **Referral Reward Paid**<br>₹{amount} has been transferred for your insurance referral. | `/earnings` | `Earnings` | `New` |
| `TECH_ACCOUNT_STATUS` | `PATCH /admin/users/:id/status` | `alert` / `account_status` *(critical)* | `urgent` | **Account {Suspended/Reactivated/Dismissed}**<br>{reason or portal access restored.} | `/profile` | `Profile` | `Partial` (`message:` bug) |
| `TECH_PASSWORD_CHANGED` | `PUT /auth/me/password` | `alert` / `security` *(critical)* | `high` | **Password Updated**<br>Your password was just changed. Contact your manager if unexpected. | `/settings` | `Settings` | `New` |
| `TECH_BROADCAST` | `POST /notifications` (`all`) | `notice` / `broadcast` | `normal` | `{title}`<br>`{body}` | `{actionPath}` | `Notifications` | `Exists` |

---

### 6.3 Franchise Owner (`franchise_owner`)
**Web:** `websites/franchise_owner` | **Mobile:** `apps/franchise-mobile` (`com.cccpfranchise`)

| Event Key | Trigger Action / Route | Category / Sub-Category | Priority | Title & Body Template | Web `actionPath` | Mobile `screen` | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FR_APP_SUBMITTED` | `POST /auth/register/franchise` | `notice` / `welcome` | `normal` | **Application Received ({franchiseCode})**<br>We received your garage application for {garageName}. Our team is reviewing your KYC. | `/dashboard` | `Home` | `New` |
| `FR_KYC_DECISION` | `PATCH /admin/franchises/:id/kyc` | `approval` / `kyc_review` | `high` | **Franchise Application {Approved/Rejected}**<br>{garageName} ({franchiseCode}) status updated. {rejectionReason} | `/dashboard` | `Home` | `Partial` (`message:` bug) |
| `FR_ACCESS_STATUS` | `PATCH /admin/franchises/:id/status` | `alert` / `account_status` *(critical)* | `urgent` | **Franchise Access {Suspended/Restored/Dismissed}**<br>{garageName}: {reason} | `/dashboard` | `Home` | `Partial` (`message:` bug) |
| `FR_BK_NEW` | `POST /bookings/:id/verify-advance-payment` | `service` / `booking_lifecycle` | `high` | **New Confirmed Booking ({bookingCode})**<br>{serviceName} for {scheduledDate} ({timeSlot}). Advance ₹{advancePaid} verified. Accept & assign a technician. | `/bookings` | `Bookings` | `Exists` (fix `type:`→`category:` & leak) |
| `FR_BK_TECH_ACCEPTED` | `PATCH /bookings/:id/accept` | `service` / `job_progress` | `normal` | **Technician Accepted ({bookingCode})**<br>{techName} accepted booking {bookingCode}. | `/bookings` | `Bookings` | `New` |
| `FR_BK_TECH_STARTED` | `PATCH /bookings/:id/start` | `service` / `job_progress` | `normal` | **Work Started ({bookingCode})**<br>{techName} started working on {vehicleModel}. | `/bookings` | `Bookings` | `New` |
| `FR_BK_EST_DECISION` | `PATCH /bookings/:id/estimates/:estId/decision` | `approval` / `estimate_approval` | `high` | **Estimate {Approved/Rejected} ({bookingCode})**<br>Customer {decision} extra work worth ₹{totalAmount}. | `/bookings` | `Bookings` | `New` |
| `FR_BK_QC_RESULT` | `PATCH /bookings/:id/qc-review` | `service` / `job_qc` | `high` | **QC {Approved/Rework Needed} ({bookingCode})**<br>{approved: "Ready to deliver to customer." / rework: remarks} | `/bookings` | `Bookings` | `New` |
| `FR_BK_BALANCE_PAID` | `POST /bookings/:id/pay-remaining` | `payout` / `balance_payment` | `normal` | **Customer Paid Balance ({bookingCode})**<br>Remaining ₹{amount} paid online. Ready for delivery handover. | `/payments` | `Revenue` | `New` |
| `FR_BK_CANCELLED` | `PATCH /bookings/:id/cancel` | `service` / `cancellation` | `high` | **Booking Cancelled ({bookingCode})**<br>Customer cancelled booking {bookingCode} scheduled for {scheduledDate}. | `/bookings` | `Bookings` | `New` |
| `FR_BK_RESCHEDULED` | `PATCH /bookings/:id/reschedule` | `service` / `reschedule` | `normal` | **Booking Rescheduled ({bookingCode})**<br>Moved to {scheduledDate} ({timeSlot}). | `/bookings` | `Bookings` | `New` |
| `FR_SOS_NEW` | `POST /emergency-bookings` (nearby pincode) | `alert` / `emergency_sos` *(critical)* | `urgent` | **Nearby Emergency SOS ({ticketCode})**<br>{issueType} reported in {pincode}. Check dispatch readiness. | `/emergency` | `EmergencyBookings` | `New` |
| `FR_SOS_ASSIGNED` | `PATCH /emergency-bookings/:id/assign` (center) | `alert` / `emergency_sos` *(critical)* | `urgent` | **SOS Assigned to Your Center ({ticketCode})**<br>{issueType} at {locationText}. Technician: {techName}. | `/emergency` | `EmergencyBookings` | `New` |
| `FR_SVC_APPROVED` | `PATCH /services/admin/:id/approve` | `approval` / `service_approval` | `normal` | **Service Approved**<br>{serviceName} is now live for customers. | `/services` | `ServiceManagement` | `Partial` (`message:` bug) |
| `FR_SVC_REJECTED` | `PATCH /services/admin/:id/reject` | `approval` / `service_approval` | `high` | **Service Rejected**<br>{serviceName} was rejected: {rejectionReason} | `/services` | `ServiceManagement` | `Partial` (`message:` bug) |
| `FR_MEM_BOOKING_NEW` | `POST /membership-bookings` | `service` / `membership_booking` | `high` | **New Membership Booking**<br>Customer requested {creditCategory} wash using active membership. | `/bookings` | `Bookings` | `New` |
| `FR_MEM_APPROVED` | `POST /membership-bookings/:id/approve` | `service` / `membership_booking` | `normal` | **Membership Job Verified**<br>Supervisor approved completion for {bookingId}. | `/bookings` | `Bookings` | `New` |
| `FR_ORDER_STATUS` | `PATCH /store/orders/:id` | `payout` / `store_payment` | `normal` | **Store Order {orderCode} {status}**<br>Your parts store order status is now {status}. | `/parts-store` | `Inventory` | `Exists` (fix `targetRole` leak & `type:`) |
| `FR_LOW_STOCK` | `PATCH /franchise/inventory/:id` / Cron | `alert` / `low_stock` | `high` | **Low Inventory Alert**<br>{itemName} has only {qty} left (min threshold: {reorderLevel}). | `/inventory` | `CenterInventory` | `New` |
| `FR_SETTLEMENT_UPDATE` | `PATCH /admin/settlements/:id` | `payout` / `franchise_settlement` | `normal` | **Settlement {status}**<br>₹{amount} settlement update for {garageName}. | `/payments` | `Revenue` | `New` |
| `FR_LEDGER_DISPATCH` | `PATCH /admin/ledger/:id/dispatch` | `payout` / `ledger_dispatch` | `high` | **Payout Dispatched**<br>₹{franchiseAmount} released to your bank account (Ref: {ref}). | `/payments` | `Revenue` | `New` |
| `FR_DELAY_FLAGGED` | `PATCH /bookings/:id/delay-update` | `alert` / `delay` | `high` | **Supervisor Flagged Delay ({bookingCode})**<br>{delayReason}. Please expedite service. | `/bookings` | `Bookings` | `New` |
| `FR_BROADCAST` | `POST /notifications` (`all`) | `notice` / `broadcast` | `normal` | `{title}`<br>`{body}` | `{actionPath}` | `Notifications` | `Exists` |

---

### 6.4 Service Supervisor (`service_sup`)
**Web:** `websites/admin` (`/service-sup/*`) | **Mobile:** `apps/service-sup-app` (`com.cccp.servicesup`)

| Event Key | Trigger Action / Route | Category / Sub-Category | Priority | Title & Body Template | Web `actionPath` | Mobile Screen / Tab | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `SS_SOS_CREATED` | `POST /emergency-bookings` | `alert` / `emergency_sos` *(critical)* | `urgent` | **New Roadside SOS ({ticketCode})**<br>{issueType} — {vehicleModel} at {locationText} ({pincode}). Assign garage/tech now. | `/service-sup/emergencies` | `Emergencies` | `New` |
| `SS_SOS_RESOLVED` | `PATCH /emergency-bookings/:id/resolve` | `alert` / `emergency_sos` | `normal` | **SOS Resolved ({ticketCode})**<br>{techName} resolved {issueType}. | `/service-sup/emergencies` | `Emergencies` | `New` |
| `SS_QC_SUBMITTED` | `PATCH /bookings/:id/submit-qc` / `complete` | `approval` / `qc_review` | `high` | **Job Waiting Photo Check ({bookingCode})**<br>{garageName} submitted completion photos for QC review. | `/service-sup/qc` | `QC` | `New` |
| `SS_BK_CREATED` | `POST /bookings/:id/verify-advance-payment` | `service` / `booking_lifecycle` | `normal` | **New Booking ({bookingCode})**<br>{serviceName} booked at {garageName} (₹{advancePaid} advance paid). | `/service-sup/bookings` | `Bookings` | `New` |
| `SS_BK_CANCELLED` | `PATCH /bookings/:id/cancel` | `service` / `cancellation` | `normal` | **Booking Cancelled ({bookingCode})**<br>Customer cancelled booking at {garageName}. | `/service-sup/bookings` | `Bookings` | `New` |
| `SS_SVC_SUBMITTED` | `POST /services/franchise` / price-edited `PATCH` | `approval` / `service_approval` | `high` | **Service Approval Pending**<br>{garageName} submitted "{serviceName}" (₹{price}) for review. | `/service-sup/services` | `Services` | `New` |
| `SS_ORDER_NEW` | `POST /store/orders` | `approval` / `order_verification` | `high` | **New Store Order ({orderCode})**<br>Franchise order worth ₹{totalAmount} awaiting verification (Ref: {ref}). | `/service-sup/store` | `Orders` | `Partial` (Push only, no DB doc for `service_sup`) |
| `SS_MEM_SUBMITTED` | `POST /membership-bookings/:id/submit-completion` | `approval` / `membership_approval` | `high` | **Membership Service Waiting Approval**<br>{garageName} submitted completion proof for approval. | `/service-sup/memberships` | `Memberships` | `New` |
| `SS_FR_KYC_NEW` | `POST /auth/register/franchise` | `approval` / `kyc_review` | `high` | **New Garage Application ({garageName})**<br>New franchise KYC submitted in {city} ({pincode}). | `/service-sup/franchises` | `Franchises` | `New` |
| `SS_REPORT_REVIEWED` | `PATCH /reports/:id` (by Admin) | `notice` / `daily_report` | `normal` | **Escalation/Report Updated**<br>Main Admin updated report status to {status}. {adminRemarks} | `/service-sup/reports` | `Reports` | `New` |
| `SS_SLA_WARNING` | Scheduled Job (every 15 min) | `alert` / `sla_breach` | `urgent` | **SLA Risk ({bookingCode})**<br>Booking at {garageName} is within 30 mins of SLA deadline without QC completion. | `/service-sup/bookings` | `Bookings` | `New` |
| `SS_NOTICE_RECEIVED` | `POST /notifications` (`service_sup` / `all_supervisors` / `all`) | `notice` / `broadcast` | `normal` | `{title}`<br>`{body}` | `{actionPath}` | `Notifications` | `Exists` |

---

### 6.5 Insurance Supervisor (`insurance_sup`)
**Web:** `websites/admin` (`/insurance-sup/*`) | **Mobile:** `apps/insurance-sup-app` (`com.cccp.insurancesup`)

| Event Key | Trigger Action / Route | Category / Sub-Category | Priority | Title & Body Template | Web `actionPath` | Mobile Screen / Tab | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `IS_LEAD_NEW` | `POST /insurance/leads` | `insurance` / `lead_created` | `high` | **New Insurance Lead ({vehicleRegNo})**<br>{customerName} ({customerPhone}) requested {planType} ({policyType}). | `/insurance-sup/leads` | `Leads` | `New` |
| `IS_LEAD_TECH_REFERRAL` | `POST /insurance/leads` (with `referredBy`) | `insurance` / `lead_created` | `high` | **Technician Referral Lead ({vehicleRegNo})**<br>Referred by {techName}. Locked reward: ₹{lockedRewardAmount}. | `/insurance-sup/leads` | `Leads` | `New` |
| `IS_PUBLIC_APP_NEW` | `POST /public/insurance-apply` / `/public/insurance-applications` | `insurance` / `lead_created` | `high` | **New Website Insurance Application**<br>{applicantName} applied for {carModel} ({regNo}). | `/insurance-sup/leads` | `Leads` | `New` |
| `IS_CUSTOMER_PAID` | `POST /insurance/leads/:id/pay` | `payout` / `policy_payment` | `urgent` | **Customer Paid — Upload Policy ({vehicleRegNo})**<br>₹{paidAmount} received via {paymentMethod}. Issue & upload PDF immediately. | `/insurance-sup/leads` | `Leads` | `New` |
| `IS_REFERRAL_CONFIG_CHG` | `PUT /admin/settings/referral-config` (by Admin) | `notice` / `catalog_update` | `normal` | **Referral Reward Config Updated**<br>New technician referral reward rate is active. | `/insurance-sup/dashboard` | `Dashboard` | `New` |
| `IS_EXPIRING_REMINDER` | Scheduled Daily Job (9:00 AM IST) | `insurance` / `renewal_reminder` | `normal` | **Renewals Due Soon ({count} Policies)**<br>{count} policies expire within 30 days. Follow up for renewals. | `/insurance-sup/leads` | `Leads` | `New` |
| `IS_NOTICE_RECEIVED` | `POST /notifications` (`insurance_sup` / `all_supervisors` / `all`) | `notice` / `broadcast` | `normal` | `{title}`<br>`{body}` | `{actionPath}` | `Notifications` | `Exists` |

---

### 6.6 Main Admin (`admin`)
**Web:** `websites/admin` (`/admin/*`) | **Mobile/Ops Shell:** `apps/admin-ops-app`

| Event Key | Trigger Action / Route | Category / Sub-Category | Priority | Title & Body Template | Web `actionPath` | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `ADM_FR_KYC_NEW` | `POST /auth/register/franchise` | `approval` / `kyc_review` | `high` | **New Franchise KYC ({garageName})**<br>Owner {ownerName} submitted documents for {city} ({pincode}). | `/admin/onboarding` | `New` |
| `ADM_ORDER_NEW` | `POST /store/orders` | `approval` / `order_verification` | `high` | **New Store Order ({orderCode})**<br>Franchise procurement worth ₹{totalAmount} awaiting verification (Ref: {ref}). | `/admin/store` | `Partial` (`type:` bug + no push) |
| `ADM_SVC_ESCALATION` | `POST /reports` (by Service Supervisor) | `alert` / `escalation` | `urgent` | **Supervisor Escalation ({title})**<br>{serviceSupName} escalated an issue requiring Admin action. | `/admin/dashboard` | `New` |
| `ADM_SVC_DAILY_REPORT` | `POST /service-sup/daily-reports` | `notice` / `daily_report` | `normal` | **Service Daily Report Submitted**<br>{serviceSupName} submitted daily report for {reportDate}. | `/admin/reports` | `New` |
| `ADM_INS_DAILY_REPORT` | `POST /insurance/admin-reports` / `/insuranceDailyReports` | `notice` / `daily_report` | `normal` | **Insurance Daily Report Submitted**<br>{insuranceSupName} submitted report for {reportDate} ({policiesIssued} issued). | `/admin/reports` | `New` |
| `ADM_SOS_CRITICAL` | `POST /emergency-bookings` | `alert` / `emergency_sos` *(critical)* | `urgent` | **Active Emergency SOS ({ticketCode})**<br>{issueType} reported at {locationText} ({pincode}). | `/admin/emergencies` | `New` |
| `ADM_POLICY_ISSUED` | `POST /insurance/leads/:id/document` / `policy_issued` | `payout` / `referral_reward` | `normal` | **Policy Issued ({vehicleRegNo})**<br>Premium ₹{quotedPremium}. Referral payout queued if applicable (₹{lockedRewardAmount}). | `/admin/insurance` | `New` |
| `ADM_PAYMENT_HIGH` | Large booking / store / insurance payment | `payout` / `ledger_dispatch` | `normal` | **Payment Received (₹{amount})**<br>{sourceType} payment verified (Ref: {txnId}). Ready in ledger. | `/admin/ledger` | `New` |
| `ADM_REFERRAL_DUE` | Auto-created `ReferralRewardLedger` on `policy_issued` | `payout` / `referral_reward` | `normal` | **Referral Payout Pending Approval**<br>₹{amount} owed to {techName} for {vehicleRegNo}. | `/admin/referrals` | `New` |
| `ADM_NOTICE_RECEIVED` | `POST /notifications` (`admin` / `all`) | `notice` / `broadcast` | `normal` | `{title}`<br>`{body}` | `{actionPath}` | `Exists` |

---

## 7. Automated / Scheduled Reminder Flows (Cron / Worker)

Implement a lightweight scheduler (`apps/api/src/services/notificationScheduler.js`) started from `server.js` (or Render Cron Job hitting a secret-protected internal endpoint). Always use `dedupeKey` with date suffix (e.g., `reminder:booking:<id>:24h`) so restarts never send duplicate reminders.

| Schedule (IST) | Event Key | Recipient | Condition | Title & Body | Category / Priority |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Every 15 min | `CUST_REM_BK_2H` | `customer` | Confirmed booking starts in 2h ± 15m | **Upcoming Service in 2 Hours**<br>{serviceName} at {garageName} ({timeSlot}). | `service` / `normal` |
| Daily 08:30 | `CUST_REM_BK_TOMORROW` | `customer`, `franchise_owner`, `technician` | Confirmed booking scheduled tomorrow | **Service Reminder Tomorrow**<br>{bookingCode} — {vehicleModel} at {timeSlot}. | `service` / `low` |
| Daily 09:00 | `CUST_REM_INS_EXPIRY` | `customer` | `nextExpiryDate` in 30d, 7d, or 1d | **Insurance Expiring in {days} Days**<br>Renew {vehicleRegNo} early to keep your NCB intact. | `insurance` / `high` (7d/1d) or `normal` (30d) |
| Daily 09:00 | `IS_EXPIRING_REMINDER` | `insurance_sup` | Count of policies expiring in ≤30d > 0 | **Renewals Due Soon ({count} Policies)**<br>Follow up with customers expiring in the next 30 days. | `insurance` / `normal` |
| Daily 10:00 | `CUST_REM_MEM_EXPIRY` | `customer` | Active membership expiring in 7d or 1d | **Membership Expiring Soon**<br>Your {planName} expires on {endDate}. Use remaining {credits} credits! | `notice` / `low` |
| Every 15 min | `SS_SLA_WARNING` | `service_sup`, `franchise_owner` | Active booking within 30m of `slaDeadline` (or breached) | **SLA Deadline Risk ({bookingCode})**<br>{garageName} needs immediate attention to avoid delay. | `alert` / `urgent` |
| Daily 10:30 | `FR_REM_INVENTORY` | `franchise_owner` | Inventory items with `stock <= reorderLevel` | **Low Stock Summary ({count} Items)**<br>Restock {count} parts from the CCCP Parts Store. | `alert` / `high` |
| Daily 18:00 | `SS_REM_PENDING_QC` | `service_sup` | `qc_pending` count > 0 | **Pending QC Check ({count} Jobs)**<br>Complete photo reviews before end of day. | `approval` / `high` |
| Daily 18:30 | `ADM_REM_PENDING_KYC` | `admin` | `kycStatus: 'pending'` count > 0 | **Pending KYC Approvals ({count})**<br>Review waiting garage onboarding documents. | `approval` / `high` |
| Daily 20:00 | `SUP_REM_DAILY_REPORT` | `service_sup`, `insurance_sup` | Today's daily report not yet submitted | **Daily Report Reminder**<br>Please submit today's operational report to Main Admin. | `notice` / `normal` |

---

## 8. Website & Mobile Implementation Blueprint

### 8.1 Backend Flow (`apps/api`)
1. Update `SupportAndAudit.js` with `targetRole: default null`, `subCategory`, `isCritical`, `eventKey`, `dedupeKey`, `entityType`, `entityId`, `mobileScreen`, `metadata`, `franchiseId`, and compound indexes.
2. Create `apps/api/src/services/notificationService.js` exporting `notify()` and `markNotificationsReadByQuery()`.
3. Fix `apps/api/src/routes/notifications.js`:
   - Enforce `{ $or: [{ userId: authUid }, { userId: null, targetRole: { $in: roleFilter } }] }` on `GET /` and `PATCH /read-all`.
   - Add `GET /unread-count`.
   - Emit `notification:updated` on `PATCH /:id/read`, `PATCH /read-all`, and `DELETE /:id`.
4. Replace direct `Notification.create(...)` calls in `admin.js`, `services.js`, `bookings.js`, `emergency.js`, and `store.js` with `notify(...)` (fixes all `message:`/`type:`/`targetRole` bugs).
5. Add `notify(...)` calls to `insurance.js`, `memberships.js`, `franchise.js`, `auth.js`, and `insuranceDailyReports.js`. *(Note: confirm before modifying `admin.js` / `insuranceDailyReports.js` if restricted.)*
6. Update `apps/api/src/utils/pushService.js`:
   - Support `isCritical` preference bypass.
   - Add `fic_general` channel routing for `low` priority.
   - Include `screen`, `actionPath`, `eventKey`, `subCategory`, `entityType`, `entityId` inside FCM `data`.
   - Support `web` push token delivery (optional VAPID / FCM Web SDK).
7. Add `apps/api/src/services/notificationScheduler.js` (started after MongoDB connects in `server.js`, gated by `ENABLE_NOTIFICATION_SCHEDULER=true` so multi-instance hosts run only one scheduler).

### 8.2 Shared Core (`packages/shared-core`)
Create `packages/shared-core/notifications.js`:
- Export `NOTIFICATION_CATEGORIES`, `NOTIFICATION_PRIORITY_CHANNELS`, `DEFAULT_NOTIFICATION_PREFERENCES`, and `resolveNotificationTarget(notification, role)`.
- Re-export from `packages/shared-core/index.js`.
- Run `npm run sync:shared` to mirror into all 5 mobile apps' `src/shared/` directories.

### 8.3 Websites (`websites/customer`, `websites/franchise_owner`, `websites/technician`, `websites/admin`)
1. **In-App Bell & Unread Badge:** Subscribe to `notification:created` and `notification:updated` via existing WebSocket client (`realtime.js` / `PortalRealtimeClient`). Fetch `/api/v1/notifications/unread-count` on window focus/online resync.
2. **In-App Toast Popup:** On incoming `notification:created`, show a crisp, non-blocking toast with the category's `lucide-react` icon (`strokeWidth={1.75}`), title, short body, and a click action navigating to `actionPath`. Urgent alerts stay visible longer (8s) with a red/amber border.
3. **Notification Center Page / Drawer:** Filter tabs (`All`, `Unread`, plus role-relevant categories from `NOTIFICATION_CATEGORIES`), `Mark all read`, per-item `Mark read` & `Dismiss`, and preference toggles (`PUT /api/v1/notifications/preferences`).
4. **Browser / Background Web Push (Phase 4):**
   - Add `public/firebase-messaging-sw.js` (or standard Push Service Worker) to each website.
   - Request `Notification.requestPermission()` ONLY after a user clicks "Enable Desktop Alerts" (never on page load).
   - Register token via `POST /api/v1/notifications/device-token` with `platform: 'web'`.
   - Show native OS notification when tab is unfocused/closed; focus tab and route to `actionPath` on click.

### 8.4 Mobile Apps (All 5 React Native Android Apps)
1. **Headless Background Handler (`index.js`):** Every app MUST register `messaging().setBackgroundMessageHandler(...)` in `index.js` (outside React components) so killed/backgrounded notifications display via Notifee on the exact Android channel (`fic_urgent_alerts`, `fic_operations`, `fic_general`).
2. **Upgrade Supervisor Apps:** Replace the stub `globalThis.__FIC_FCM_MESSAGING__` hook in `apps/insurance-sup-app/src/utils/pushNotifications.ts` and `apps/service-sup-app/src/utils/pushNotifications.ts` with direct `@react-native-firebase/messaging` + `@notifee/react-native` matching `customer-mobile`, `franchise-mobile`, and `technician-mobile` (verify respective `google-services.json` files).
3. **Deep-Link Tap Routing:** On `onNotificationOpenedApp` and `getInitialNotification`, call `resolveNotificationTarget(data, role)` from `./src/shared` and navigate to the exact screen (passing `entityId` if needed):
   - **Customer (`com.cccpcustomer`):** `Bookings`, `LiveTracking`, `EmergencyAssistance`, `Insurance`, `InsuranceDetails`, `PaymentHistory`, `OffersRewards`, `MyVehicle`, `Services`, `Settings`, `Profile`, `Notifications`
   - **Technician (`com.cccptech`):** `Jobs`, `JobDetails`, `EmergencyBookings`, `Schedule`, `Earnings`, `Profile`, `Settings`, `Notifications`
   - **Franchise (`com.cccpfranchise`):** `Bookings`, `EmergencyBookings`, `ServiceManagement`, `Inventory`, `CenterInventory`, `Revenue`, `Home`, `Notifications`
   - **Service Sup (`com.cccp.servicesup`):** `Emergencies`, `QC`, `Bookings`, `Services`, `Orders`, `Memberships`, `Franchises`, `Reports`, `Notifications`
   - **Insurance Sup (`com.cccp.insurancesup`):** `Leads`, `Dashboard`, `Reports`, `Notifications`
4. **Badge & Foreground Sync:** On `AppState === 'active'`, call `/api/v1/notifications/unread-count` (and refresh active screen if needed).
5. **Logout Cleanup:** Always call `DELETE /api/v1/notifications/device-token` before clearing JWT so the next user on the same phone never receives the previous user's alerts.
6. **Preferences Screen:** Wire category toggles and `Test Push Notification` button (`POST /api/v1/notifications/test-push`) across all 5 apps.

---

## 9. End-to-End Key Workflow Sequences

### 9.1 Service Booking Lifecycle
```
Customer pays 25% advance
  ├─► Customer: CUST_BK_BOOKED_PAID (payout/normal)
  ├─► Franchise Owner: FR_BK_NEW (service/high)
  └─► Service Sup: SS_BK_CREATED (service/normal)
Franchise accepts booking
  └─► Customer: CUST_BK_CONFIRMED (service/normal)
Franchise assigns Technician
  ├─► Technician: TECH_JOB_ASSIGNED (service/high)
  └─► Customer: CUST_BK_ASSIGNED (service/normal)
Technician accepts & starts job
  ├─► Customer: CUST_BK_TECH_ACCEPTED, CUST_BK_STARTED (service/normal)
  └─► Franchise Owner: FR_BK_TECH_ACCEPTED, FR_BK_TECH_STARTED (service/normal)
(Optional) Technician adds extra repair estimate
  └─► Customer: CUST_BK_ESTIMATE_NEW (approval/high)
Customer approves/rejects estimate
  ├─► Technician: TECH_EST_DECISION (approval/high)
  └─► Franchise Owner: FR_BK_EST_DECISION (approval/high)
Technician submits completion photos for QC
  ├─► Service Sup: SS_QC_SUBMITTED (approval/high)
  └─► Customer: CUST_BK_QC_PENDING (service/normal)
Service Sup approves (or flags rework)
  ├─► If Approved: Customer CUST_BK_READY, Franchise FR_BK_QC_RESULT, Tech TECH_QC_APPROVED
  └─► If Rework:   Tech TECH_QC_REWORK (urgent), Franchise FR_BK_QC_RESULT (high)
Customer pays remaining 75% balance
  ├─► Customer: CUST_BK_BALANCE_PAID (payout/normal)
  └─► Franchise Owner: FR_BK_BALANCE_PAID (payout/normal)
Franchise delivers vehicle & marks tech payout paid
  ├─► Customer: CUST_BK_DELIVERED (service/normal)
  └─► Technician: TECH_PAYOUT_CREDITED (payout/normal)
```

### 9.2 Insurance Lead + Technician Referral Reward
```
Customer or Technician submits lead
  ├─► Customer: CUST_INS_SUBMITTED (insurance/normal)
  └─► Insurance Sup: IS_LEAD_NEW or IS_LEAD_TECH_REFERRAL (insurance/high)
      (snapshots PlatformSettings.techReferralConfig -> lockedRewardAmount)
Insurance Sup shares quote
  └─► Customer: CUST_INS_QUOTED (insurance/high)
Customer pays premium
  ├─► Customer: CUST_INS_PAID (payout/normal)
  └─► Insurance Sup: IS_CUSTOMER_PAID (payout/urgent)
Insurance Sup uploads Policy PDF (`policy_issued`)
  ├─► Customer: CUST_INS_ISSUED (insurance/high, Download PDF)
  ├─► Admin: ADM_POLICY_ISSUED + ADM_REFERRAL_DUE (payout/normal)
  └─► Technician (if referredBy): TECH_REFERRAL_ISSUED (payout/high)
Admin marks referral payout paid
  └─► Technician: TECH_REFERRAL_PAID (payout/normal)
```

### 9.3 Emergency Roadside SOS
```
Customer creates SOS request
  ├─► Customer: CUST_SOS_CREATED (alert/urgent, critical)
  ├─► Service Sup: SS_SOS_CREATED (alert/urgent, critical)
  ├─► Admin: ADM_SOS_CRITICAL (alert/urgent, critical)
  └─► Nearby Franchise(s) by pincode: FR_SOS_NEW (alert/urgent, critical)
Service Sup / Franchise dispatches Technician
  ├─► Technician: TECH_SOS_ASSIGNED (alert/urgent, critical)
  ├─► Franchise Owner: FR_SOS_ASSIGNED (alert/urgent, critical)
  └─► Customer: CUST_SOS_DISPATCHED (alert/urgent, critical)
Technician accepts -> Customer: CUST_SOS_ACCEPTED (alert/urgent, critical)
Technician resolves -> Customer: CUST_SOS_RESOLVED + Service Sup: SS_SOS_RESOLVED
```

---

## 10. Phased AI Implementation Roadmap & Verification Checklist

Execute these phases in order when implementing with AI:

- **Phase 1 — Fix Security & Silent Bugs + Centralize `notify()` (Backend Foundation)**
  - Update `apps/api/src/models/SupportAndAudit.js`.
  - Create `apps/api/src/services/notificationService.js`.
  - Fix `GET /api/v1/notifications` & `PATCH /read-all` (`userId: null` scoping bug) and add `GET /unread-count` in `apps/api/src/routes/notifications.js`.
  - Update `apps/api/src/utils/pushService.js` (`isCritical`, `fic_general`, deep-link payload fields).
  - Add `packages/shared-core/notifications.js`, export from `packages/shared-core/index.js`, run `npm run sync:shared`.

- **Phase 2 — Replace Broken Calls & Wire Missing Core Workflows (Backend Routes)**
  - Migrate `bookings.js`, `emergency.js`, `services.js`, `store.js`, `admin.js`.
  - Add missing `notify()` calls to `insurance.js`, `memberships.js`, `franchise.js`, `auth.js`, `insuranceDailyReports.js`.

- **Phase 3 — Unify Mobile Push & Deep-Linking (All 5 RN Apps)**
  - Verify `messaging().setBackgroundMessageHandler` in every app's `index.js`.
  - Upgrade `apps/insurance-sup-app` and `apps/service-sup-app` from stub bridge to real FCM + Notifee (with their `google-services.json`).
  - Wire `resolveNotificationTarget()` deep-link routing & foreground badge refresh + logout token removal across all 5 apps.

- **Phase 4 — Web Notification Center, Toasts & Optional Web Push (All 4 Websites)**
  - Subscribe to `notification:created` & `notification:updated` across all 4 websites.
  - Add toast banner + category filters + preferences panel (`PUT /api/v1/notifications/preferences`).
  - Add opt-in Web Push Service Worker (`platform: 'web'`) for closed/background browser tabs.

- **Phase 5 — Automated Reminder Scheduler**
  - Create `apps/api/src/services/notificationScheduler.js` covering Section 7 schedules with `dedupeKey`.
  - Gate startup with `ENABLE_NOTIFICATION_SCHEDULER=true`.

- **Phase 6 — End-to-End Verification Checklist**
  - [ ] Security test: Customer A cannot see Customer B's booking/insurance notifications; Franchise A cannot see Franchise B's store order/booking notifications.
  - [ ] Category test: Every saved notification stores a valid `category` (`alert`/`approval`/`service`/`insurance`/`payout`/`notice`) and never silently fails on `body`.
  - [ ] Preferences test: Muting `service` blocks non-critical service pushes, while `isCritical: true` (SOS, Account Suspended, Password Changed) still delivers.
  - [ ] Background/Killed test: Killing any Android app and triggering `POST /api/v1/notifications/test-push` (or real workflow) displays notification on `fic_urgent_alerts` / `fic_operations` and tapping opens the target screen.
  - [ ] Web test: Triggering an action from mobile updates the matching web portal's bell badge & toast instantly via `/ws`.
  - [ ] Deduplication test: Retrying a route with the same `dedupeKey` creates only 1 notification and 1 push.
  - [ ] Sync & Build check: `npm run sync:shared:check`, `npm run build`, and bundle checks pass for all 4 websites and 5 mobile apps.
