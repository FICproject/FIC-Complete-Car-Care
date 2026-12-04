# FIC CCCP Engineering Rules
- **Stack:** MongoDB (Mongoose), Express.js, React 18 (Vite + Tailwind CSS), Node.js, Cloudinary.
- **Roles (6):** `['admin', 'franchise_owner', 'service_sup', 'insurance_sup', 'technician', 'customer']`
- **Iconography Mandate:** Use `lucide-react` (`strokeWidth={1.75}`) exclusively. NEVER render Unicode emojis, lightning bolt icons (`Zap`, `Bolt`), or AI-sparkle/wand icons (`Sparkles`, `Wand2`) anywhere in JSX, labels, or seed data.
- **Security:** Every protected route must run `verifyJWT` + `authorizeRoles(...)`. Franchise Owners and Technicians are strictly scoped to `req.user.franchiseId`.
- **Booking Lock:** Never overwrite `ServiceBookings.franchiseId` without explicit customer re-selection.
- **Technician Referral Rewards:** Never hardcode referral reward amounts; read from `PlatformSettings.techReferralConfig`, snapshot onto `InsuranceLeads.lockedRewardAmount` at creation, and credit `ReferralRewardLedger` automatically when `status` transitions to `'policy_issued'`.
- **No Hardcoding:** All service categories, pincodes, pricing, referral rewards, and royalty percentages must come from MongoDB collections.
- **Response Contract:** Always return `{ success: boolean, message: string, data: any }`.
