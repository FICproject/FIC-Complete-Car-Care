import React, { useEffect, useState } from 'react';
import {
  X,
  PhoneCall,
  Copy,
  Check,
  FileCheck2,
  ClipboardCheck,
  AlertTriangle,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  ADDON_OPTIONS,
  formatDateShort,
  formatINR,
  getOneYearFromTodayISO,
  INSPECTION_STATUSES,
  LEAD_STAGE_META,
  PARTNER_APPS,
  PLAN_TYPES,
  type InspectionStatus,
  type InsuranceLead,
  type LeadStage,
  type PartnerApp,
  type PlanType,
  type ReferralRewardLedger,
  type SharedVia,
} from '../../types/insurance';
import type { IssuePolicyInput } from '../../services/firestoreService';

interface LeadWorkspaceDrawerProps {
  lead: InsuranceLead | null;
  initialSubTab?: 'lookup' | 'otp' | 'issue';
  linkedReferral?: ReferralRewardLedger;
  onClose: () => void;
  onUpdateLead: (
    leadId: string,
    updates: Partial<InsuranceLead>,
    linkedReferralId?: string
  ) => Promise<void>;
  onLogOtpCall: (
    lead: InsuranceLead,
    params: {
      nextStage: LeadStage;
      lastOtpNote: string;
      partnerApp: PartnerApp;
      idvAmount: number;
      planType: PlanType;
      addons: string[];
      quotedPremium: number;
      notes: string;
    },
    linkedReferralId?: string
  ) => Promise<void>;
  onIssuePolicy: (
    lead: InsuranceLead,
    input: IssuePolicyInput,
    linkedReferral?: ReferralRewardLedger
  ) => Promise<void>;
  onDeleteLead: (leadId: string) => Promise<void>;
}

const ORDERED_STAGES: LeadStage[] = [
  'new_details',
  'filling_in_app',
  'call_for_otp',
  'quote_shared',
  'policy_issued',
];

export const LeadWorkspaceDrawer: React.FC<LeadWorkspaceDrawerProps> = ({
  lead,
  initialSubTab = 'lookup',
  linkedReferral,
  onClose,
  onUpdateLead,
  onLogOtpCall,
  onIssuePolicy,
  onDeleteLead,
}) => {
  const [subTab, setSubTab] = useState<'lookup' | 'otp' | 'issue'>(initialSubTab);

  // Lookup & quote state
  const [partnerApp, setPartnerApp] = useState<PartnerApp>('');
  const [idvAmount, setIdvAmount] = useState<number>(0);
  const [planType, setPlanType] = useState<PlanType>('Zero-Dep');
  const [addons, setAddons] = useState<string[]>([]);
  const [quotedPremium, setQuotedPremium] = useState<number>(0);
  const [inspectionStatus, setInspectionStatus] = useState<InspectionStatus>('Not Required');
  const [notes, setNotes] = useState('');

  // OTP checklist state
  const [checkGreet, setCheckGreet] = useState(false);
  const [checkOtpInform, setCheckOtpInform] = useState(false);
  const [checkConfirmPlan, setCheckConfirmPlan] = useState(false);
  const [checkEnteredApp, setCheckEnteredApp] = useState(false);
  const [otpNote, setOtpNote] = useState('');

  // Policy issuance state
  const [policyNumber, setPolicyNumber] = useState('');
  const [ficEarnings, setFicEarnings] = useState<number>(0);
  const [nextExpiryDate, setNextExpiryDate] = useState(getOneYearFromTodayISO());
  const [pdfFileName, setPdfFileName] = useState('');
  const [sharedVia, setSharedVia] = useState<SharedVia>('WhatsApp');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!lead) return;
    setSubTab(initialSubTab);
    setPartnerApp(lead.partnerApp);
    setIdvAmount(lead.idvAmount);
    setPlanType(lead.planType);
    setAddons(lead.addons || []);
    setQuotedPremium(lead.quotedPremium);
    setInspectionStatus(lead.inspectionStatus);
    setNotes(lead.notes);
    setOtpNote(lead.lastOtpNote || '');
    setPolicyNumber(lead.policyNumber || '');
    setFicEarnings(
      lead.ficEarnings || (lead.quotedPremium > 0 ? Math.round(lead.quotedPremium * 0.12) : 0)
    );
    setNextExpiryDate(lead.nextExpiryDate || getOneYearFromTodayISO());
    setPdfFileName(
      `${lead.regNumber.replace(/\s+/g, '_')}_${(lead.partnerApp || 'Partner').replace(
        /\s+/g,
        '_'
      )}_Policy.pdf`
    );
    setCheckGreet(false);
    setCheckOtpInform(false);
    setCheckConfirmPlan(false);
    setCheckEnteredApp(false);
    setFeedback(null);
    setConfirmDelete(false);
  }, [lead, initialSubTab]);

  if (!lead) return null;

  const isIssued = lead.stage === 'policy_issued';

  const toggleAddon = (addon: string) => {
    if (isIssued) return;
    setAddons((prev) =>
      prev.includes(addon) ? prev.filter((item) => item !== addon) : [...prev, addon].slice(0, 8)
    );
  };

  const handleCopyPhone = () => {
    navigator.clipboard?.writeText(lead.customerPhone);
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 1800);
  };

  const handleCopyWhatsappQuote = () => {
    const summary = [
      `Hello ${lead.customerName}, greetings from FIC Complete Car Care.`,
      `Car Insurance Quote Summary for ${lead.regNumber} (${lead.carMake} ${lead.carModel}):`,
      `• Insurer: ${partnerApp || 'Partner App'}`,
      `• Plan: ${planType} (${lead.ncbPercent}% NCB)`,
      `• IDV: ${formatINR(idvAmount)}`,
      `• Add-Ons: ${addons.length > 0 ? addons.join(', ') : 'Standard Cover'}`,
      `• Estimated Premium: ${formatINR(quotedPremium)}`,
      `Reply here or call us anytime to complete payment & receive your Policy PDF instantly.`,
    ].join('\n');
    navigator.clipboard?.writeText(summary);
    setCopiedQuote(true);
    setTimeout(() => setCopiedQuote(false), 2000);
  };

  const handleSaveLookup = async (targetStage?: LeadStage) => {
    if (isIssued) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onUpdateLead(
        lead.id,
        {
          partnerApp,
          idvAmount,
          planType,
          addons,
          quotedPremium,
          inspectionStatus,
          notes,
          stage: targetStage ?? (lead.stage === 'new_details' ? 'filling_in_app' : lead.stage),
        },
        linkedReferral?.id
      );
      setFeedback(
        targetStage
          ? `Stage updated to ${LEAD_STAGE_META[targetStage]?.label || targetStage}.`
          : 'App lookup & quote details saved.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteOtpCall = async (nextStage: LeadStage) => {
    if (isIssued) return;
    setBusy(true);
    setFeedback(null);
    try {
      const checklistCompleted = [
        checkGreet,
        checkOtpInform,
        checkConfirmPlan,
        checkEnteredApp,
      ].filter(Boolean).length;
      const composedNote =
        otpNote.trim() ||
        `Live OTP verification call completed (${checklistCompleted}/4 checklist steps verified) on ${
          partnerApp || 'partner app'
        }.`;

      await onLogOtpCall(
        lead,
        {
          nextStage,
          lastOtpNote: composedNote,
          partnerApp,
          idvAmount,
          planType,
          addons,
          quotedPremium,
          notes,
        },
        linkedReferral?.id
      );
      setFeedback(
        nextStage === 'quote_shared'
          ? 'OTP call logged and lead advanced to Quote Shared.'
          : 'OTP call attempt logged.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isIssued) return;
    if (!partnerApp) {
      setFeedback('Select the issuing partner app / insurer first.');
      return;
    }
    if (policyNumber.trim().length < 3) {
      setFeedback('Enter the issued policy number.');
      return;
    }
    if (quotedPremium <= 0) {
      setFeedback('Enter the final customer premium amount.');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onIssuePolicy(
        lead,
        {
          insurerName: partnerApp,
          policyNumber: policyNumber.trim(),
          premiumAmount: quotedPremium,
          ficEarnings,
          idvAmount,
          planType,
          addons,
          nextExpiryDate,
          pdfFileName: pdfFileName.trim(),
          sharedVia,
          notes,
        },
        linkedReferral
      );
      setFeedback('Policy archived in Issued Policy Vault and referral ledger synced.');
    } finally {
      setBusy(false);
    }
  };

  const currentStepIdx = ORDERED_STAGES.indexOf(lead.stage);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-lead-title"
        className="relative z-10 w-full max-w-2xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col"
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-medium text-slate-700 dark:text-slate-200">
                  {lead.regNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span>{lead.source}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-medium ${LEAD_STAGE_META[lead.stage]?.textClass || 'text-slate-700'}`}>
                  {LEAD_STAGE_META[lead.stage]?.label || lead.stage || 'Unknown'}
                </span>
              </div>
              <h2
                id="drawer-lead-title"
                className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1 truncate"
              >
                {lead.customerName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {lead.carMake} {lead.carModel} {lead.carVariant} · {lead.fuelType} · {lead.regYear}{' '}
                · RTO {lead.rtoCode || 'N/A'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close workspace drawer"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 5-Stage Linear Stepper */}
          <div className="grid grid-cols-5 gap-1.5 mt-4">
            {ORDERED_STAGES.map((stageKey, idx) => {
              const reached = idx <= currentStepIdx;
              return (
                <div key={stageKey} className="space-y-1">
                  <div
                    className={`h-1 rounded-full ${
                      reached ? 'bg-blue-700 dark:bg-blue-500' : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                  <div
                    className={`text-[11px] truncate ${
                      idx === currentStepIdx
                        ? 'font-semibold text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {LEAD_STAGE_META[stageKey]?.shortLabel || stageKey}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sub-Navigation Segmented Bar */}
          <div className="flex items-center gap-1 p-1 mt-4 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('lookup')}
              className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'lookup'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              1. Verify & App Lookup
            </button>
            <button
              type="button"
              onClick={() => setSubTab('otp')}
              className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'otp'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              2. Live OTP Call ({lead.otpCallCount})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('issue')}
              className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'issue'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              3. Issue Policy
            </button>
          </div>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {feedback && (
            <div className="px-4 py-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-800 dark:text-blue-200 flex items-center justify-between gap-2">
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Persistent 5-Essential SOP Inputs Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Customer Mobile</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="font-mono text-xs font-medium text-slate-900 dark:text-white">
                  {lead.customerPhone}
                </span>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  aria-label="Copy phone number"
                  className="text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  {copiedPhone ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Policy Type</div>
              <div
                className={`text-xs font-medium mt-0.5 ${
                  lead.policyType === 'Expired'
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {lead.policyType}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Prev Expiry</div>
              <div className="font-mono text-xs text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {formatDateShort(lead.previousExpiryDate)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Claim & NCB</div>
              <div className="font-mono text-xs text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {lead.claimMadeLastYear ? 'Claimed · 0%' : `No Claim · ${lead.ncbPercent}%`}
              </div>
            </div>
          </div>

          {lead.referrerName && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 pb-4 border-b border-slate-200 dark:border-slate-800">
              <span>
                Referred by{' '}
                <strong className="font-medium text-slate-900 dark:text-white">
                  {lead.referrerName}
                </strong>{' '}
                ({lead.referrerGarage || 'FIC Partner Workshop'})
              </span>
              {lead.lockedRewardAmount > 0 && (
                <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                  Locked Reward: {formatINR(lead.lockedRewardAmount)}
                </span>
              )}
            </div>
          )}

          {/* TAB 1: VERIFY & EXTERNAL MOBILE APP LOOKUP */}
          {subTab === 'lookup' && (
            <div className="space-y-5">
              {lead.policyType === 'Expired' && (
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Lapsed Policy Inspection Protocol</span>
                  </div>
                  <p className="text-xs text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
                    Expired policies typically require 6-angle car photos and RC/chassis
                    verification in the partner app before quotes unlock.
                  </p>
                  <div>
                    <label className="block text-xs font-medium text-amber-900 dark:text-amber-200 mb-1">
                      Inspection Status
                    </label>
                    <select
                      disabled={isIssued}
                      value={inspectionStatus}
                      onChange={(e) => setInspectionStatus(e.target.value as InspectionStatus)}
                      className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 text-slate-900 dark:text-white"
                    >
                      {INSPECTION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    External Partner Mobile App
                  </label>
                  <select
                    disabled={isIssued}
                    value={partnerApp}
                    onChange={(e) => setPartnerApp(e.target.value as PartnerApp)}
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="">Select Partner App...</option>
                    {PARTNER_APPS.map((app) => (
                      <option key={app} value={app}>
                        {app}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Coverage Plan Type
                  </label>
                  <select
                    disabled={isIssued}
                    value={planType}
                    onChange={(e) => setPlanType(e.target.value as PlanType)}
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {PLAN_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Insured Declared Value — IDV (₹)
                  </label>
                  <input
                    type="number"
                    disabled={isIssued}
                    min={0}
                    max={50000000}
                    value={idvAmount}
                    onChange={(e) => setIdvAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Quoted Customer Premium (₹)
                  </label>
                  <input
                    type="number"
                    disabled={isIssued}
                    min={0}
                    max={2000000}
                    value={quotedPremium}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setQuotedPremium(val);
                      if (ficEarnings === 0 && val > 0) {
                        setFicEarnings(Math.round(val * 0.12));
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Recommended Add-On Covers
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ADDON_OPTIONS.map((addon) => {
                    const checked = addons.includes(addon);
                    return (
                      <label
                        key={addon}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 font-medium'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={isIssued}
                          checked={checked}
                          onChange={() => toggleAddon(addon)}
                          className="rounded border-slate-300 text-blue-700"
                        />
                        <span className="truncate">{addon}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Operational Notes & Customer Preferences
                </label>
                <textarea
                  rows={3}
                  disabled={isIssued}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {!isIssued && (
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveLookup('filling_in_app')}
                    className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Save as Filling in App
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      await handleSaveLookup('call_for_otp');
                      setSubTab('otp');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    Trigger Call for OTP
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyWhatsappQuote}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    {copiedQuote ? 'Copied WhatsApp Quote' : 'Copy WhatsApp Quote'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: LIVE OTP VERIFICATION CALL COORDINATOR */}
          {subTab === 'otp' && (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Call Customer Immediately for Partner App OTP
                  </div>
                  <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {lead.customerPhone}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Partner App: {partnerApp || 'Not selected'} · {planType} · IDV{' '}
                    {formatINR(idvAmount)}
                  </div>
                </div>
                <a
                  href={`tel:${lead.customerPhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors"
                >
                  <PhoneCall className="w-4 h-4" />
                  Dial Customer
                </a>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 mb-3">
                  <ClipboardCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <span>FIC Live OTP Call SOP Checklist</span>
                </div>
                <div className="space-y-2.5">
                  {[
                    {
                      checked: checkGreet,
                      onChange: setCheckGreet,
                      label:
                        '1. Greet the customer warmly on behalf of FIC Complete Car Care.',
                    },
                    {
                      checked: checkOtpInform,
                      onChange: setCheckOtpInform,
                      label: `2. Inform them clearly that an SMS OTP was just sent to ${lead.customerPhone} for ${
                        partnerApp || 'the partner insurer app'
                      } verification.`,
                    },
                    {
                      checked: checkConfirmPlan,
                      onChange: setCheckConfirmPlan,
                      label: `3. Briefly confirm the plan summary: ${planType}, IDV ${formatINR(
                        idvAmount
                      )}, NCB ${lead.ncbPercent}%, and selected add-ons.`,
                    },
                    {
                      checked: checkEnteredApp,
                      onChange: setCheckEnteredApp,
                      label:
                        '4. Enter the OTP shared by the customer into the mobile app to unlock the final quote/payment link.',
                    },
                  ].map((item, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        disabled={isIssued}
                        checked={item.checked}
                        onChange={(e) => item.onChange(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-blue-700"
                      />
                      <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {item.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  OTP Call Log & Outcome Note
                </label>
                <textarea
                  rows={3}
                  disabled={isIssued}
                  maxLength={400}
                  value={otpNote}
                  onChange={(e) => setOtpNote(e.target.value)}
                  placeholder="e.g. Customer shared 6-digit ACKO OTP on call; confirmed Zero-Dep + Engine Protect quote at ₹16,480 and sent payment link on WhatsApp."
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {!isIssued && (
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCompleteOtpCall('quote_shared')}
                    className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    Log OTP Verified & Share Quote
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCompleteOtpCall('call_for_otp')}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Log Attempt (Keep in Call for OTP)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ISSUE POLICY & CLOSE LOOP */}
          {subTab === 'issue' && (
            <form onSubmit={handleIssueSubmit} className="space-y-5">
              {isIssued ? (
                <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                    <FileCheck2 className="w-4 h-4" />
                    <span>Policy Issued & Archived in Vault</span>
                  </div>
                  <p className="text-xs text-emerald-800/80 dark:text-emerald-200/80">
                    Policy <span className="font-mono font-semibold">{lead.policyNumber}</span> via{' '}
                    {lead.partnerApp} · Premium {formatINR(lead.quotedPremium)} · FIC Earnings{' '}
                    {formatINR(lead.ficEarnings)} · Next Expiry{' '}
                    {formatDateShort(lead.nextExpiryDate)}.
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Once the customer completes payment on the partner mobile app, record the issued
                    policy details below. This archives the policy in the Issued Policy Vault
                    {linkedReferral
                      ? ` and automatically credits ${formatINR(
                          linkedReferral.rewardAmount
                        )} to ${linkedReferral.technicianName}'s referral ledger.`
                      : '.'}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Issuing Insurer / Partner App *
                      </label>
                      <select
                        required
                        value={partnerApp}
                        onChange={(e) => setPartnerApp(e.target.value as PartnerApp)}
                        className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      >
                        <option value="">Select Insurer...</option>
                        {PARTNER_APPS.map((app) => (
                          <option key={app} value={app}>
                            {app}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Issued Policy Number *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={64}
                        value={policyNumber}
                        onChange={(e) => setPolicyNumber(e.target.value.toUpperCase())}
                        placeholder="e.g. ACKO-MTR-2026-991240"
                        className="w-full px-3 py-2 rounded-lg text-sm font-mono uppercase bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Final Customer Premium (₹) *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={2000000}
                        value={quotedPremium}
                        onChange={(e) => setQuotedPremium(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        FIC Commission / Earnings (₹) *
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        max={500000}
                        value={ficEarnings}
                        onChange={(e) => setFicEarnings(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Next Policy Expiry Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={nextExpiryDate}
                        onChange={(e) => setNextExpiryDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Delivered to Customer Via
                      </label>
                      <select
                        value={sharedVia}
                        onChange={(e) => setSharedVia(e.target.value as SharedVia)}
                        className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      >
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Email">Email</option>
                        <option value="WhatsApp & Email">WhatsApp & Email</option>
                        <option value="Pending">Pending</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Uploaded Policy PDF Reference Name
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={pdfFileName}
                      onChange={(e) => setPdfFileName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    {busy
                      ? 'Archiving Policy & Updating Ledger...'
                      : 'Mark Policy Issued & Save to Vault'}
                  </button>
                </>
              )}
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50/70 dark:bg-slate-900">
          {!isIssued ? (
            confirmDelete ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-red-700 dark:text-red-400 font-medium">
                  Remove this lead?
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    await onDeleteLead(lead.id);
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded bg-red-700 text-white font-medium cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1 text-slate-600 dark:text-slate-400 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-red-700 dark:hover:text-red-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Lead
              </button>
            )
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Completed lead locked for audit integrity
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
