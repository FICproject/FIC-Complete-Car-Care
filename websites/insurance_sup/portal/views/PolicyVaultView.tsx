import React, { useMemo, useState } from 'react';
import { Search, FileText, Download, Check, Share2, X } from 'lucide-react';
import {
  formatDateShort,
  formatINR,
  getDaysUntil,
  PARTNER_APPS,
  type IssuedPolicy,
  type SharedVia,
} from '../../types/insurance';

interface PolicyVaultViewProps {
  policies: IssuedPolicy[];
  loading: boolean;
  compact: boolean;
  onUpdateShareMeta: (
    policyId: string,
    updates: { sharedVia: SharedVia; pdfFileName: string }
  ) => Promise<void>;
}

export const PolicyVaultView: React.FC<PolicyVaultViewProps> = ({
  policies,
  loading,
  compact,
  onUpdateShareMeta,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [insurerFilter, setInsurerFilter] = useState<string>('all');
  const [selectedPolicy, setSelectedPolicy] = useState<IssuedPolicy | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingShare, setSavingShare] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return policies.filter((p) => {
      if (insurerFilter !== 'all' && p.insurerName !== insurerFilter) return false;
      if (!q) return true;
      return (
        p.policyNumber.toLowerCase().includes(q) ||
        p.customerName.toLowerCase().includes(q) ||
        p.regNumber.toLowerCase().includes(q) ||
        p.vehicleSummary.toLowerCase().includes(q) ||
        p.insurerName.toLowerCase().includes(q)
      );
    });
  }, [policies, searchQuery, insurerFilter]);

  const totals = useMemo(() => {
    const totalPremium = policies.reduce((sum, p) => sum + p.premiumAmount, 0);
    const totalEarnings = policies.reduce((sum, p) => sum + p.ficEarnings, 0);
    const upcomingRenewals = policies.filter((p) => {
      const days = getDaysUntil(p.expiryDate);
      return days !== null && days <= 45;
    }).length;
    return { totalPremium, totalEarnings, upcomingRenewals };
  }, [policies]);

  const handleCopyShareMessage = (policy: IssuedPolicy) => {
    const msg = `Hello ${policy.customerName}, your FIC Complete Car Care motor insurance policy (${
      policy.policyNumber
    }) for ${policy.regNumber} (${policy.insurerName} - ${policy.planType}) is active until ${formatDateShort(
      policy.expiryDate
    )}. Document: ${policy.pdfFileName}`;
    navigator.clipboard?.writeText(msg);
    setCopiedId(policy.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDownloadCertificate = (policy: IssuedPolicy) => {
    const textContent = [
      'FORGE INDIA CONNECT PVT. LTD. — FIC COMPLETE CAR CARE PROJECT (FIC CCCP)',
      'ISSUED MOTOR INSURANCE POLICY VAULT RECORD',
      '========================================================================',
      `Policy Number     : ${policy.policyNumber}`,
      `Insurer / Partner : ${policy.insurerName}`,
      `Plan Type         : ${policy.planType}`,
      `Issue Date        : ${formatDateShort(policy.issueDate)}`,
      `Next Expiry Date  : ${formatDateShort(policy.expiryDate)}`,
      '------------------------------------------------------------------------',
      `Policyholder      : ${policy.customerName} (${policy.customerPhone})`,
      `Registration No.  : ${policy.regNumber}`,
      `Vehicle           : ${policy.vehicleSummary}`,
      `IDV               : ${formatINR(policy.idvAmount)}`,
      `NCB Protected     : ${policy.ncbPercent}%`,
      `Add-On Covers     : ${policy.addons.length ? policy.addons.join(', ') : 'Standard'}`,
      '------------------------------------------------------------------------',
      `Customer Premium  : ${formatINR(policy.premiumAmount)}`,
      `FIC Earnings      : ${formatINR(policy.ficEarnings)}`,
      `PDF File Ref      : ${policy.pdfFileName}`,
      `Shared Via        : ${policy.sharedVia}`,
      '========================================================================',
    ].join('\n');

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${policy.regNumber}_${policy.policyNumber}_VaultSummary.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 animate-pulse">
        <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-32 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Workflow-Colored KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70">
          <div className="text-xs font-bold text-blue-800 dark:text-blue-300">
            Vault Policies &amp; Premium
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
              {formatINR(totals.totalPremium)}
            </span>
            <span className="text-xs font-medium text-blue-900/75 dark:text-blue-200/80 tabular-nums">
              {policies.length} policies
            </span>
          </div>
        </div>
        <div className="p-5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70">
          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
            Total FIC Commission
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300">
              {formatINR(totals.totalEarnings)}
            </span>
            <span className="text-xs font-medium text-emerald-900/75 dark:text-emerald-200/80">recorded earnings</span>
          </div>
        </div>
        <div className="p-5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70">
          <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
            Next-Year Renewal Watch
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold tabular-nums text-amber-700 dark:text-amber-300">
              {totals.upcomingRenewals}
            </span>
            <span className="text-xs font-medium text-amber-900/75 dark:text-amber-200/80">expiring in 45 days</span>
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setInsurerFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
              insurerFilter === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            All Insurers
          </button>
          {PARTNER_APPS.map((ins) => (
            <button
              key={ins}
              type="button"
              onClick={() => setInsurerFilter(ins)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                insurerFilter === ins
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {ins}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search policy no., reg no., owner..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Vault Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-4 w-12">S.No</th>
                <th className="py-3 px-4">Policy & Insurer</th>
                <th className="py-3 px-4">Policyholder & Vehicle</th>
                <th className="py-3 px-4">Next Expiry Reminder</th>
                <th className="py-3 px-4 text-right">Premium / Earnings</th>
                <th className="py-3 px-4 text-right">Policy PDF & Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No issued policies archived yet. Issue a policy from the Leads & OTP Queue to
                    populate the vault.
                  </td>
                </tr>
              ) : (
                filtered.map((policy, idx) => {
                  const daysLeft = getDaysUntil(policy.expiryDate);
                  const rowPad = compact ? 'py-2.5' : 'py-4';
                  return (
                    <tr
                      key={policy.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className={`${rowPad} px-4 align-top font-mono text-xs font-extrabold text-black tabular-nums`}>{idx + 1}.</td>
                      <td className={`${rowPad} px-4 align-top`}>
                        <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                          {policy.policyNumber}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {policy.insurerName} · {policy.planType} · {policy.ncbPercent}% NCB
                        </div>
                      </td>
                      <td className={`${rowPad} px-4 align-top`}>
                        <div className="font-medium text-slate-900 dark:text-white">
                          {policy.customerName}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          <span className="font-mono">{policy.regNumber}</span> ·{' '}
                          {policy.vehicleSummary}
                        </div>
                      </td>
                      <td className={`${rowPad} px-4 align-top`}>
                        <div className="font-mono text-xs text-slate-900 dark:text-white tabular-nums">
                          {formatDateShort(policy.expiryDate)}
                        </div>
                        <div
                          className={`text-xs mt-0.5 tabular-nums ${
                            daysLeft !== null && daysLeft <= 30
                              ? 'text-amber-700 dark:text-amber-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {daysLeft !== null
                            ? daysLeft >= 0
                              ? `${daysLeft} days remaining`
                              : `Expired ${Math.abs(daysLeft)}d ago`
                            : 'Scheduled'}
                        </div>
                      </td>
                      <td className={`${rowPad} px-4 align-top text-right font-mono tabular-nums`}>
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">
                          {formatINR(policy.premiumAmount)}
                        </div>
                        <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                          +{formatINR(policy.ficEarnings)} FIC
                        </div>
                      </td>
                      <td className={`${rowPad} px-4 align-top text-right`}>
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyShareMessage(policy)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                          >
                            {copiedId === policy.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Share2 className="w-3.5 h-3.5" />
                                Share
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedPolicy(policy)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 cursor-pointer whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            View Record
                          </button>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          Delivered: {policy.sharedVia}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Policy Vault Certificate Preview Modal */}
      {selectedPolicy && (
        <div className="fixed inset-0 z-[100] !mt-0 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {selectedPolicy.policyNumber}
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                  Issued Policy Vault Certificate
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPolicy(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Policyholder</div>
                  <div className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {selectedPolicy.customerName}
                  </div>
                  <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {selectedPolicy.customerPhone}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Vehicle</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {selectedPolicy.regNumber}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedPolicy.vehicleSummary}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Insurer & Plan</div>
                  <div className="font-medium text-slate-900 dark:text-white mt-0.5">
                    {selectedPolicy.insurerName} · {selectedPolicy.planType}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    IDV {formatINR(selectedPolicy.idvAmount)} · {selectedPolicy.ncbPercent}% NCB
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Validity & Financials
                  </div>
                  <div className="font-mono text-xs text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {formatDateShort(selectedPolicy.issueDate)} →{' '}
                    {formatDateShort(selectedPolicy.expiryDate)}
                  </div>
                  <div className="font-mono text-xs text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                    Premium {formatINR(selectedPolicy.premiumAmount)} · FIC{' '}
                    {formatINR(selectedPolicy.ficEarnings)}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Uploaded Policy PDF Reference
                </div>
                <div className="font-mono text-xs text-slate-800 dark:text-slate-200">
                  {selectedPolicy.pdfFileName}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Delivery Status:
                  </span>
                  <select
                    disabled={savingShare}
                    value={selectedPolicy.sharedVia}
                    onChange={async (e) => {
                      const next = e.target.value as SharedVia;
                      setSavingShare(true);
                      await onUpdateShareMeta(selectedPolicy.id, {
                        sharedVia: next,
                        pdfFileName: selectedPolicy.pdfFileName,
                      });
                      setSelectedPolicy({ ...selectedPolicy, sharedVia: next });
                      setSavingShare(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Email">Email</option>
                    <option value="WhatsApp & Email">WhatsApp & Email</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadCertificate(selectedPolicy)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Vault Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
