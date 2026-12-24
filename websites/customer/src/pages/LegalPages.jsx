import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  Lock,
  Database,
  EyeOff,
  UserCheck,
  Mail,
  Phone,
  MapPin,
  Scale,
  CreditCard,
  Wrench,
  Car,
  AlertCircle,
  CheckCircle2,
  Building2,
} from 'lucide-react';

const EFFECTIVE_DATE = 'December 24, 2026';

const PRIVACY_SECTIONS = [
  {
    id: 'overview',
    title: '1. Overview & Scope',
    icon: ShieldCheck,
    content: [
      'Forge India Connect Pvt. Ltd. ("FIC", "we", "our", or "us") operates CCCP – Complete Car Care Project across our customer website, partner portals, and mobile applications. This Privacy Policy explains how we collect, use, protect, and store your personal and vehicle information when you use our automotive servicing, roadside assistance, insurance inquiry, or franchise partner services.',
      'This policy is aligned with India’s Digital Personal Data Protection (DPDP) Act and our corporate Privacy & Trust norms published by Forge India Connect Pvt. Ltd.',
    ],
  },
  {
    id: 'collection',
    title: '2. Information We Collect',
    icon: Database,
    bullets: [
      'Account & Contact Details: Full name, mobile number, email address, city, state, PIN code, and encrypted login credentials.',
      'Vehicle & Service Data: Vehicle make, model, variant, registration number, fuel type, odometer reading, service history, digital estimates, invoices, and warranty records.',
      'Booking, Location & Roadside Data: Pickup/drop address, landmark, and optional GPS coordinates used strictly to locate nearby certified service centers or dispatch roadside assistance.',
      'Inspection Media & Quality Records: Before-and-after vehicle photos, damage notes, and digital checklists captured during servicing for customer transparency and quality review.',
      'Insurance Inquiry Details: Policy preferences, renewal dates, vehicle value estimates, and submitted lead documents required for insurance facilitation.',
      'Partner & Technician Onboarding Data: Business details, GST/tax identifiers, center address, service bay capacity, and verification documents submitted by franchise owners or technicians.',
      'Transaction & Technical Data: Payment reference IDs (processed securely via PCI-compliant gateways — we do not store full card numbers or UPI PINs), browser/device type, and session logs for security.',
    ],
  },
  {
    id: 'usage',
    title: '3. How We Use Your Information',
    icon: CheckCircle2,
    bullets: [
      'Schedule, dispatch, and track your car services across our 9-stage live service workflow.',
      'Share digital repair estimates, obtain customer approvals before additional work, and generate GST-compliant invoices.',
      'Coordinate emergency roadside assistance (breakdown, towing, battery, flat tyre, fuel delivery, or lockout support).',
      'Process motor insurance quotes, renewal reminders, and policy issuance through authorized partners.',
      'Verify franchise service centers and technicians, maintain quality control, and deliver customer support.',
      'Send essential booking alerts, OTPs, safety notices, and service status notifications via SMS, email, or in-app alerts.',
    ],
  },
  {
    id: 'security',
    title: '4. Data Protection & Security Standards',
    icon: Lock,
    content: [
      'We implement enterprise-grade safeguards aligned with Forge India Connect Pvt. Ltd. security standards:',
    ],
    bullets: [
      'Encryption: Sensitive data, account credentials, and uploaded records are protected using AES-256 encryption at rest and TLS encryption in transit.',
      'Zero-Trust Role-Based Access (RBAC): Access is strictly scoped by role — customers see only their own records, franchise owners and technicians are scoped strictly to their assigned service hub, and supervisors/admins access only operational data required for their duties.',
      'Auditability & Integrity: Service approvals, booking assignments, and policy updates are logged to prevent unauthorized changes.',
    ],
  },
  {
    id: 'sharing',
    title: '5. No Sale of Personal Data',
    icon: EyeOff,
    content: [
      'We do not sell, rent, or trade your personal information or vehicle records to third-party advertisers or data brokers.',
      'Information is shared only on a strict need-to-know basis with: (a) the certified CCCP service center and assigned technician fulfilling your booking; (b) authorized payment gateways to complete transactions; (c) verified insurance partners when you explicitly request an insurance quote or policy; and (d) legal or regulatory authorities when required by Indian law.',
    ],
  },
  {
    id: 'rights',
    title: '6. Your Rights & Data Retention',
    icon: UserCheck,
    content: [
      'You retain ownership of your personal information. You may request access to, correction of, or deletion of your account and personal data at any time through your account settings or by contacting our Data Protection Officer.',
      'We retain service invoices, warranty records, and transaction logs only as long as necessary to honor service warranties, comply with Indian tax and statutory obligations, or resolve active disputes. Upon verified deletion requests, non-statutory personal data is removed or anonymized.',
    ],
  },
  {
    id: 'cookies',
    title: '7. Cookies & Session Storage',
    icon: AlertCircle,
    content: [
      'We use essential cookies and browser storage to maintain secure login sessions, remember your theme preference, preserve in-progress booking selections, and protect against unauthorized access. Disabling essential storage may affect your ability to sign in or book services.',
    ],
  },
  {
    id: 'updates',
    title: '8. Policy Updates & Grievance Redressal',
    icon: FileText,
    content: [
      'We may update this Privacy Policy periodically to reflect platform improvements or regulatory updates. Changes will be posted on this page with an updated effective date. Continued use of CCCP after updates constitutes acknowledgment of the revised policy.',
      'If you have privacy concerns, data access requests, or complaints, please reach our Data Protection Officer using the official contact details below.',
    ],
  },
];

const TERMS_SECTIONS = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    icon: Scale,
    content: [
      'By accessing or using the CCCP – Complete Car Care Project website, portals, or mobile applications operated by Forge India Connect Pvt. Ltd. ("FIC", "Company", "we", or "us"), you agree to be bound by these Terms & Conditions and our Privacy Policy.',
      'If you are registering on behalf of a franchise service center, workshop, or business entity, you represent that you are authorized to bind that entity to these Terms.',
    ],
  },
  {
    id: 'accounts',
    title: '2. Account Registration & Responsibilities',
    icon: UserCheck,
    bullets: [
      'You agree to provide accurate, complete, and up-to-date information during registration, vehicle addition, booking, or partner onboarding.',
      'You are responsible for maintaining the confidentiality of your login credentials, OTPs, and account activity.',
      'Sharing credentials across unauthorized users, submitting falsified documents, or misusing platform APIs/features may result in immediate account suspension or termination.',
    ],
  },
  {
    id: 'bookings',
    title: '3. Service Bookings, Estimates & Warranty',
    icon: Wrench,
    bullets: [
      'Booking Confirmation & Lock: Once a customer selects a certified CCCP service center and confirms a booking, that hub assignment remains locked unless the customer explicitly re-selects another center.',
      'Transparent Digital Estimates: Any additional repairs or spare parts discovered during inspection are shared as a digital estimate with technician remarks. No extra work is executed without customer approval.',
      'Parts & Warranty: Certified CCCP service hubs use genuine OEM/OES spare parts. Eligible periodic and repair services carry a 6-month service warranty subject to normal driving conditions and adherence to recommended maintenance intervals.',
      'Service Timelines: Estimated durations shown on the platform are indicative and may vary depending on parts availability, vehicle condition, or workshop load.',
    ],
  },
  {
    id: 'payments',
    title: '4. Payments, Cancellations & Refunds',
    icon: CreditCard,
    content: [
      'All online payments are processed securely through third-party payment gateways. Prices shown are subject to applicable GST and approved additional work itemized on the final invoice.',
    ],
    bullets: [
      'Non-Refundable Items: Membership or platform activation fees once activated, digital assets or reports once accessed, and on-site/roadside dispatch fees after a technician or tow partner has already been dispatched.',
      'Eligible Refunds: Pre-dispatch cancellations, verified internal service failure where CCCP or its partner cannot fulfill a confirmed booking, accidental duplicate transactions, or damaged supplied parts supported by unboxing/inspection proof.',
      'Refund Processing: Approved refunds are initiated back to the original payment method within 5–7 business days, subject to bank settlement timelines.',
    ],
  },
  {
    id: 'roadside',
    title: '5. Roadside Assistance & Emergency Support',
    icon: Car,
    content: [
      'Roadside services (breakdown support, battery jump-start, flat tyre help, fuel delivery, towing, and lockout assistance) depend on technician proximity, traffic, weather, and regional service coverage. Customers must ensure the vehicle is parked safely and provide accurate location details during dispatch.',
    ],
  },
  {
    id: 'insurance',
    title: '6. Motor Insurance Facilitation',
    icon: ShieldCheck,
    content: [
      'CCCP facilitates motor insurance inquiries, quote comparisons, and renewal assistance through authorized insurance partners. Forge India Connect Pvt. Ltd. is not an insurance underwriter; policy terms, coverage limits, exclusions, claims, and premiums are strictly governed by the issuing insurer’s final policy document.',
    ],
  },
  {
    id: 'partners',
    title: '7. Franchise Partners & Technicians',
    icon: Building2,
    bullets: [
      'All franchise owners and technicians must complete verification, maintain quality and safety standards, use approved parts, and keep live booking stages accurate.',
      'Any referral rewards or commission payouts are calculated strictly from platform-configured rates at the time a lead is recorded and are credited only after verified policy issuance or completed settlement.',
      'Partners may not bypass platform billing, misuse customer data, or misrepresent CCCP / Forge India Connect Pvt. Ltd. pricing.',
    ],
  },
  {
    id: 'ip',
    title: '8. Intellectual Property',
    icon: FileText,
    content: [
      'All software, interfaces, trademarks, logos, brand names ("CCCP", "Complete Car Care Project", "Forge India Connect"), graphics, text, and platform content are the exclusive property of Forge India Connect Pvt. Ltd. and are protected under applicable copyright and intellectual property laws. Unauthorized reproduction, scraping, or commercial reuse is strictly prohibited.',
    ],
  },
  {
    id: 'liability',
    title: '9. Limitation of Liability',
    icon: AlertCircle,
    content: [
      'To the maximum extent permitted by applicable Indian law, Forge India Connect Pvt. Ltd. shall not be liable for indirect, incidental, or consequential damages arising from delays beyond reasonable control, inaccurate user-supplied information, pre-existing vehicle defects, or third-party insurer/payment gateway outages. Our aggregate liability for any confirmed service booking shall not exceed the service fee actually paid for that booking.',
    ],
  },
  {
    id: 'jurisdiction',
    title: '10. Governing Law & Jurisdiction',
    icon: Scale,
    content: [
      'These Terms & Conditions are governed by the laws of India. Any dispute arising out of or relating to the platform, bookings, or partnerships shall first be addressed through good-faith support resolution and, if unresolved, shall be subject to the exclusive jurisdiction of the competent courts in Krishnagiri, Tamil Nadu, India.',
      'We reserve the right to revise these Terms periodically. Updated versions become effective once posted on this page.',
    ],
  },
];

function LegalLayout({ activeTab, badge, title, subtitle, sections, contactEmailLabel, contactEmail }) {
  return (
    <div className="bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 min-h-screen">
      {/* Header Banner */}
      <section className="bg-[#171717] text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
            Back to Home
          </Link>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F87171] mb-3">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                {badge}
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {title}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
              <p className="mt-4 text-xs text-slate-400">
                Effective Date: <span className="text-slate-200 font-medium">{EFFECTIVE_DATE}</span>
                {' · '}
                Entity: <span className="text-slate-200 font-medium">Forge India Connect Pvt. Ltd.</span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 bg-slate-900 border border-slate-800 p-1 rounded-xl">
              <Link
                to="/privacy"
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === 'privacy'
                    ? 'bg-[#E5091B] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === 'terms'
                    ? 'bg-[#E5091B] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Terms &amp; Conditions
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Content Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sticky Table of Contents */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                On this page
              </h2>
              <nav className="space-y-1.5">
                {sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="block text-xs text-slate-600 dark:text-slate-300 hover:text-[#E5091B] dark:hover:text-[#F87171] py-1 transition-colors"
                  >
                    {section.title}
                  </a>
                ))}
                <a
                  href="#legal-contact"
                  className="block text-xs text-slate-600 dark:text-slate-300 hover:text-[#E5091B] dark:hover:text-[#F87171] py-1 transition-colors"
                >
                  Official Contact Desk
                </a>
              </nav>
            </div>
          </aside>

          {/* Policy Cards */}
          <div className="lg:col-span-9 space-y-5">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <article
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7"
                >
                  <div className="flex items-start gap-3.5 mb-3.5">
                    <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-950/50 text-[#E5091B] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" strokeWidth={1.75} />
                    </div>
                    <h2 className="text-lg font-bold text-[#171717] dark:text-white pt-1">
                      {section.title}
                    </h2>
                  </div>

                  {section.content?.map((paragraph, idx) => (
                    <p
                      key={idx}
                      className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-3 last:mb-0"
                    >
                      {paragraph}
                    </p>
                  ))}

                  {section.bullets && (
                    <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {section.bullets.map((item, idx) => {
                        const colonIdx = item.indexOf(':');
                        return (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E5091B] shrink-0" />
                            <span>
                              {colonIdx > 0 && colonIdx < 42 ? (
                                <>
                                  <strong className="text-[#171717] dark:text-white font-semibold">
                                    {item.slice(0, colonIdx + 1)}
                                  </strong>
                                  {item.slice(colonIdx + 1)}
                                </>
                              ) : (
                                item
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </article>
              );
            })}

            {/* Official Contact Card */}
            <article
              id="legal-contact"
              className="scroll-mt-24 bg-[#171717] text-white rounded-2xl p-6 sm:p-7 border border-slate-800"
            >
              <h2 className="text-lg font-bold text-white mb-2">
                Official Contact &amp; Grievance Desk
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed mb-5">
                For questions regarding these policies, data access/deletion requests, or legal notices, contact Forge India Connect Pvt. Ltd.:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                  <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                    {contactEmailLabel}
                  </p>
                  <p className="flex items-center gap-2 text-slate-100">
                    <Mail className="w-4 h-4 text-[#E5091B] shrink-0" strokeWidth={1.75} />
                    <span>{contactEmail}</span>
                  </p>
                  <p className="flex items-center gap-2 text-slate-300 text-xs">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
                    <span>Support: support@cccpcarcare.com</span>
                  </p>
                  <p className="flex items-center gap-2 text-slate-300 text-xs">
                    <Phone className="w-3.5 h-3.5 text-[#E5091B] shrink-0" strokeWidth={1.75} />
                    <span>+91 63694 06416 · 1800-102-2227 (Toll Free)</span>
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                  <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                    Registered Offices
                  </p>
                  <p className="flex items-start gap-2 text-slate-200 text-xs leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-[#E5091B] shrink-0 mt-0.5" strokeWidth={1.75} />
                    <span>
                      Head Office: RK Towers, Rayakottai Rd, Opp. HP Petrol Bunk, Wahab Nagar, Krishnagiri, Tamil Nadu 635002
                    </span>
                  </p>
                  <p className="flex items-start gap-2 text-slate-300 text-xs leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" strokeWidth={1.75} />
                    <span>
                      Bengaluru Office: 128, 12th Main Road, Indiranagar, Bengaluru 560038
                    </span>
                  </p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalLayout
      activeTab="privacy"
      badge="Privacy & Trust Policy"
      title="Privacy Policy"
      subtitle="How Forge India Connect Pvt. Ltd. collects, safeguards, and handles your personal, vehicle, and service information on CCCP – Complete Car Care Project."
      sections={PRIVACY_SECTIONS}
      contactEmailLabel="Data Protection Officer (DPO)"
      contactEmail="privacy@forgeindiaconnect.com"
    />
  );
}

export function TermsAndConditionsPage() {
  return (
    <LegalLayout
      activeTab="terms"
      badge="Platform Agreement"
      title="Terms & Conditions"
      subtitle="The rules, service standards, refund norms, and legal responsibilities governing your use of CCCP – Complete Car Care Project."
      sections={TERMS_SECTIONS}
      contactEmailLabel="Corporate & Legal Inquiries"
      contactEmail="info@forgeindiaconnect.com"
    />
  );
}
