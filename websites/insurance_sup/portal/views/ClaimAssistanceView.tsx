import React, { useMemo, useState } from 'react';
import { Check, Share2, ShieldAlert, Plus } from 'lucide-react';
import {
  CLAIM_STAGE_META,
  formatDateShort,
  formatINR,
  type ClaimStage,
  type ClaimType,
  type InsuranceClaim,
} from '../../types/insurance';

interface ClaimAssistanceViewProps {
  claims: InsuranceClaim[];
  loading: boolean;
  onOpenNewClaim: () => void;
  onUpdateChecklist: (
    claimId: string,
    docs: {
      docPolicyCopy: boolean;
      docRc: boolean;
      docDrivingLicence: boolean;
      docDamagePhotos: boolean;
      docRepairEstimate: boolean;
      stage: ClaimStage;
    }
  ) => Promise<void>;
  onUpdateProgress: (
    claimId: string,
    updates: {
      stage: ClaimStage;
      claimType: ClaimType;
      partnerGarage: string;
      estimatedAmount: number;
      surveyorNote: string;
    }
  ) => Promise<void>;
}

const CLAIM_STAGES: ClaimStage[] = [
  'intimated',
  'docs_pending',
  'survey_scheduled',
  'approved',
  'settled',
];

export const ClaimAssistanceView: React.FC<ClaimAssistanceViewProps> = ({
  claims,
  loading,
  onOpenNewClaim,
  onUpdateChecklist,
  onUpdateProgress,
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | ClaimType>('all');
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const filtered = useMemo(
    () => claims.filter((c) => typeFilter === 'all' || c.claimType === typeFilter),
    [claims, typeFilter]
  );

  const selectedClaim = useMemo(() => {
    if (selectedClaimId) {
      return filtered.find((c) => c.id === selectedClaimId) ?? filtered[0] ?? null;
    }
    return filtered[0] ?? null;
  }, [filtered, selectedClaimId]);

  const metrics = useMemo(() => {
    const active = claims.filter((c) => c.stage !== 'settled').length;
    const cashless = claims.filter((c) => c.claimType === 'Cashless').length;
    const settled = claims.filter((c) => c.stage === 'settled').length;
    const totalEst = claims.reduce((sum, c) => sum + c.estimatedAmount, 0);
    return { active, cashless, settled, totalEst };
  }, [claims]);

  const handleToggleDoc = async (
    claim: InsuranceClaim,
    field: 'docPolicyCopy' | 'docRc' | 'docDrivingLicence' | 'docDamagePhotos' | 'docRepairEstimate'
  ) => {
    if (claim.stage === 'settled') return;
    setBusyId(claim.id);
    const nextDocs = {
      docPolicyCopy: claim.docPolicyCopy,
      docRc: claim.docRc,
      docDrivingLicence: claim.docDrivingLicence,
      docDamagePhotos: claim.docDamagePhotos,
      docRepairEstimate: claim.docRepairEstimate,
      [field]: !claim[field],
    };
    const allComplete =
      nextDocs.docPolicyCopy &&
      nextDocs.docRc &&
      nextDocs.docDrivingLicence &&
      nextDocs.docDamagePhotos &&
      nextDocs.docRepairEstimate;
    const nextStage: ClaimStage =
      allComplete && claim.stage === 'docs_pending' ? 'survey_scheduled' : claim.stage;

    try {
      await onUpdateChecklist(claim.id, { ...nextDocs, stage: nextStage });
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyDocChecklist = (claim: InsuranceClaim) => {
    const missing: string[] = [];
    if (!claim.docPolicyCopy) missing.push('• Policy Copy');
    if (!claim.docRc) missing.push('• Vehicle RC');
    if (!claim.docDrivingLicence) missing.push('• Driving Licence');
    if (!claim.docDamagePhotos) missing.push('• Clear Damage Photos');
    if (!claim.docRepairEstimate) missing.push('• Garage Repair Estimate');

    const msg = [
      `Hello ${claim.customerName}, FIC Complete Car Care Claim Support (${claim.claimRef} for ${claim.regNumber}):`,
      missing.length > 0
        ? `Please share these pending documents for your ${claim.claimType} claim:\n${missing.join('\n')}`
        : `All 5 claim documents are verified! Your ${claim.claimType} claim is moving forward with ${claim.insurerName}.`,
      `Assigned Garage: ${claim.partnerGarage || 'FIC Partner Network'}`,
    ].join('\n');
    navigator.clipboard?.writeText(msg);
    setCopiedId(claim.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 animate-pulse h-64" />
    );
  }

  return (
    <div className="space-y-6">
      {/* Workflow-Colored KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70">
          <div className="text-xs font-bold text-rose-800 dark:text-rose-300">
            Active Claim Cases
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-rose-700 dark:text-rose-300 mt-1.5">
            {metrics.active}
          </div>
        </div>
        <div className="p-5 rounded-xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70">
          <div className="text-xs font-bold text-sky-800 dark:text-sky-300">
            Cashless Garage Repairs
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-sky-800 dark:text-sky-300 mt-1.5">
            {metrics.cashless}
          </div>
        </div>
        <div className="p-5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70">
          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
            Settled Claims
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300 mt-1.5">
            {metrics.settled}
          </div>
        </div>
        <div className="p-5 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70">
          <div className="text-xs font-bold text-indigo-800 dark:text-indigo-300">
            Total Estimated Value
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white mt-1.5">
            {formatINR(metrics.totalEst)}
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg">
          {(['all', 'Cashless', 'Reimbursement'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                typeFilter === t
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t === 'all' ? 'All Claims' : t}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenNewClaim}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Accident Claim
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <ShieldAlert className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            No claims logged in this category
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            Track cashless FIC garage repairs or reimbursement document checklists as soon as a
            customer reports an incident.
          </p>
          <button
            type="button"
            onClick={onOpenNewClaim}
            className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium cursor-pointer"
          >
            Log First Claim
          </button>
        </div>
      ) : (
        /* Split Master-Detail Claim Coordination Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Case List */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
            {filtered.map((claim, idx) => {
              const docCount = [
                claim.docPolicyCopy,
                claim.docRc,
                claim.docDrivingLicence,
                claim.docDamagePhotos,
                claim.docRepairEstimate,
              ].filter(Boolean).length;
              const isSelected = selectedClaim?.id === claim.id;

              return (
                <button
                  key={claim.id}
                  type="button"
                  onClick={() => setSelectedClaimId(claim.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-black tabular-nums">{idx + 1}.</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {claim.claimRef}
                      </span>
                    </span>
                    <span className={`font-medium ${CLAIM_STAGE_META[claim.stage].textClass}`}>
                      {CLAIM_STAGE_META[claim.stage].label}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white mt-1">
                    {claim.customerName} · <span className="font-mono text-xs">{claim.regNumber}</span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {claim.claimType} · {claim.partnerGarage}
                  </div>
                  <div className="flex items-center justify-between text-xs mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      Docs {docCount}/5 · {formatDateShort(claim.incidentDate)}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatINR(claim.estimatedAmount)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detailed Claim Coordination Panel */}
          {selectedClaim && (
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {selectedClaim.claimRef}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedClaim.insurerName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedClaim.claimType}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1">
                    {selectedClaim.customerName} ({selectedClaim.regNumber})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {selectedClaim.vehicleSummary} · Policy{' '}
                    <span className="font-mono">{selectedClaim.policyNumber}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyDocChecklist(selectedClaim)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  {copiedId === selectedClaim.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied Checklist
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      Copy WhatsApp Checklist
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Incident Date</div>
                  <div className="font-mono font-medium text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {formatDateShort(selectedClaim.incidentDate)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">FIC Partner Garage</div>
                  <div className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {selectedClaim.partnerGarage}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Estimated Repair</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {formatINR(selectedClaim.estimatedAmount)}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Incident & Damage Summary
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {selectedClaim.incidentSummary}
                </p>
              </div>

              {/* 5-Document SOP Checklist */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-3">
                  Required 5-Document Claim Checklist
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: 'docPolicyCopy' as const, label: 'Policy Copy' },
                    { key: 'docRc' as const, label: 'Registration Certificate (RC)' },
                    { key: 'docDrivingLicence' as const, label: 'Driving Licence (DL)' },
                    { key: 'docDamagePhotos' as const, label: 'Accident Damage Photos' },
                    { key: 'docRepairEstimate' as const, label: 'Garage Repair Estimate' },
                  ].map((docItem) => {
                    const checked = selectedClaim[docItem.key];
                    return (
                      <label
                        key={docItem.key}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                          selectedClaim.stage === 'settled'
                            ? 'opacity-70 cursor-default'
                            : 'cursor-pointer'
                        } ${
                          checked
                            ? 'border-emerald-600/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200 font-medium'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={busyId === selectedClaim.id || selectedClaim.stage === 'settled'}
                          checked={checked}
                          onChange={() => handleToggleDoc(selectedClaim, docItem.key)}
                          className="rounded border-slate-300 text-emerald-700"
                        />
                        <span>{docItem.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Claim Stage & Surveyor Coordination */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2.5">
                    Claim Stage Progression
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {CLAIM_STAGES.map((st) => {
                      const active = selectedClaim.stage === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={
                            busyId === selectedClaim.id ||
                            selectedClaim.stage === 'settled' ||
                            active
                          }
                          onClick={async () => {
                            setBusyId(selectedClaim.id);
                            try {
                              await onUpdateProgress(selectedClaim.id, {
                                stage: st,
                                claimType: selectedClaim.claimType,
                                partnerGarage: selectedClaim.partnerGarage,
                                estimatedAmount: selectedClaim.estimatedAmount,
                                surveyorNote:
                                  noteDrafts[selectedClaim.id] ?? selectedClaim.surveyorNote,
                              });
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            active
                              ? 'bg-blue-700 text-white'
                              : selectedClaim.stage === 'settled'
                              ? 'border border-slate-200 dark:border-slate-800 text-slate-400 cursor-default'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                          }`}
                        >
                          {CLAIM_STAGE_META[st].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Surveyor & Garage Coordination Note
                  </label>
                  <textarea
                    rows={2}
                    disabled={selectedClaim.stage === 'settled'}
                    maxLength={500}
                    value={noteDrafts[selectedClaim.id] ?? selectedClaim.surveyorNote}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [selectedClaim.id]: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
                  />
                  {selectedClaim.stage !== 'settled' && (
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        disabled={busyId === selectedClaim.id}
                        onClick={async () => {
                          setBusyId(selectedClaim.id);
                          try {
                            await onUpdateProgress(selectedClaim.id, {
                              stage: selectedClaim.stage,
                              claimType: selectedClaim.claimType,
                              partnerGarage: selectedClaim.partnerGarage,
                              estimatedAmount: selectedClaim.estimatedAmount,
                              surveyorNote:
                                noteDrafts[selectedClaim.id] ?? selectedClaim.surveyorNote,
                            });
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 cursor-pointer"
                      >
                        Save Note
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
