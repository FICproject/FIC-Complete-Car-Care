import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import {
  formatDateShort,
  formatINR,
  LEAD_STAGE_META,
  type ReferralPayoutStatus,
  type ReferralRewardLedger,
} from '../../types/insurance';

interface ReferralsViewProps {
  referrals: ReferralRewardLedger[];
  loading: boolean;
  compact: boolean;
  onMarkDisbursed: (referralId: string) => Promise<void>;
}

const PAYOUT_LABELS: Record<ReferralPayoutStatus, { label: string; textClass: string }> = {
  locked: { label: 'Locked (Awaiting Issuance)', textClass: 'text-amber-700 dark:text-amber-400' },
  credited: { label: 'Auto-Credited', textClass: 'text-blue-700 dark:text-blue-400' },
  disbursed: { label: 'Disbursed', textClass: 'text-emerald-700 dark:text-emerald-400' },
};

export const ReferralsView: React.FC<ReferralsViewProps> = ({
  referrals,
  loading,
  compact,
  onMarkDisbursed,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | ReferralPayoutStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return referrals.filter((r) => {
      if (statusFilter !== 'all' && r.payoutStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        r.technicianName.toLowerCase().includes(q) ||
        r.garageName.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.regNumber.toLowerCase().includes(q)
      );
    });
  }, [referrals, statusFilter, searchQuery]);

  const summary = useMemo(() => {
    const locked = referrals
      .filter((r) => r.payoutStatus === 'locked')
      .reduce((s, r) => s + r.rewardAmount, 0);
    const credited = referrals
      .filter((r) => r.payoutStatus === 'credited')
      .reduce((s, r) => s + r.rewardAmount, 0);
    const disbursed = referrals
      .filter((r) => r.payoutStatus === 'disbursed')
      .reduce((s, r) => s + r.rewardAmount, 0);
    return { locked, credited, disbursed, count: referrals.length };
  }, [referrals]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 animate-pulse h-56" />
    );
  }

  return (
    <div className="space-y-6">
      {/* Workflow-Colored KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70">
          <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
            Locked Pipeline Rewards
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-amber-700 dark:text-amber-300 mt-1.5">
            {formatINR(summary.locked)}
          </div>
          <div className="text-xs font-medium text-amber-900/75 dark:text-amber-200/80 mt-0.5">
            Auto-credits on Policy Issued
          </div>
        </div>
        <div className="p-5 rounded-xl bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70">
          <div className="text-xs font-bold text-blue-800 dark:text-blue-300">
            Credited (Ready for Payout)
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-blue-800 dark:text-blue-300 mt-1.5">
            {formatINR(summary.credited)}
          </div>
          <div className="text-xs font-medium text-blue-900/75 dark:text-blue-200/80 mt-0.5">
            Eligible for technician settlement
          </div>
        </div>
        <div className="p-5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70">
          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
            Disbursed to Technicians
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300 mt-1.5">
            {formatINR(summary.disbursed)}
          </div>
          <div className="text-xs font-medium text-emerald-900/75 dark:text-emerald-200/80 mt-0.5 tabular-nums">
            {summary.count} total referrals tracked
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg overflow-x-auto">
          {(['all', 'locked', 'credited', 'disbursed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {st === 'all' ? 'All Referrals' : st}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search technician, garage, reg no..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Referral Ledger Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-4 w-12">S.No</th>
                <th className="py-3 px-4">Technician & Workshop</th>
                <th className="py-3 px-4">Referred Customer & Vehicle</th>
                <th className="py-3 px-4">Lead Stage</th>
                <th className="py-3 px-4">Reward Ledger Status</th>
                <th className="py-3 px-4 text-right">Locked Reward</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-4 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No technician referrals recorded yet. Add a lead with source &quot;Technician
                    Referral&quot; to lock its reward rate.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const rowPad = compact ? 'py-2.5' : 'py-4';
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className={`${rowPad} px-4 align-top font-mono text-xs font-extrabold text-black tabular-nums`}>{idx + 1}.</td>
                      <td className={`${rowPad} px-4 align-top`}>
                        <div className="font-medium text-slate-900 dark:text-white">
                          {item.technicianName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.garageName} ·{' '}
                          <span className="font-mono">{item.technicianPhone}</span>
                        </div>
                      </td>
                      <td className={`${rowPad} px-4 align-top`}>
                        <div className="font-medium text-slate-900 dark:text-white">
                          {item.customerName}
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.regNumber}
                        </div>
                      </td>
                      <td className={`${rowPad} px-4 align-top`}>
                        <span
                          className={`text-xs font-medium ${
                            LEAD_STAGE_META[item.leadStage].textClass
                          }`}
                        >
                          {LEAD_STAGE_META[item.leadStage].label}
                        </span>
                      </td>
                      <td className={`${rowPad} px-4 align-top`}>
                        <div
                          className={`text-xs font-semibold ${
                            PAYOUT_LABELS[item.payoutStatus].textClass
                          }`}
                        >
                          {PAYOUT_LABELS[item.payoutStatus].label}
                        </div>
                        {item.creditedDate && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                            Credited {formatDateShort(item.creditedDate)}
                          </div>
                        )}
                      </td>
                      <td
                        className={`${rowPad} px-4 align-top text-right font-mono font-semibold text-slate-900 dark:text-white tabular-nums`}
                      >
                        {formatINR(item.rewardAmount)}
                      </td>
                      <td className={`${rowPad} px-4 align-top text-right`}>
                        {item.payoutStatus === 'credited' ? (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={async () => {
                              setBusyId(item.id);
                              try {
                                await onMarkDisbursed(item.id);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark Disbursed
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            {item.payoutStatus === 'disbursed' ? 'Settled' : 'Auto-credits on issue'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
