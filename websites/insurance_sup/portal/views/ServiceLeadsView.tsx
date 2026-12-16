import React, { useMemo, useState } from 'react';
import { ArrowUpRight, PhoneCall, Check } from 'lucide-react';
import { formatDateShort, type ServiceCrossLead } from '../../types/insurance';

interface ServiceLeadsViewProps {
  serviceLeads: ServiceCrossLead[];
  loading: boolean;
  compact: boolean;
  onConvertToLead: (serviceLead: ServiceCrossLead) => Promise<void>;
  onUpdateStatus: (id: string, status: ServiceCrossLead['status']) => Promise<void>;
}

export const ServiceLeadsView: React.FC<ServiceLeadsViewProps> = ({
  serviceLeads,
  loading,
  compact,
  onConvertToLead,
  onUpdateStatus,
}) => {
  const [filter, setFilter] = useState<'active' | 'expired' | 'expiring' | 'converted'>('active');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return serviceLeads
      .filter((s) => {
        if (filter === 'active') return s.status === 'open' || s.status === 'contacted';
        if (filter === 'expired') return s.daysToExpiry < 0 && s.status !== 'converted';
        if (filter === 'expiring')
          return s.daysToExpiry >= 0 && s.daysToExpiry <= 30 && s.status !== 'converted';
        return s.status === 'converted';
      })
      .sort((a, b) => a.daysToExpiry - b.daysToExpiry);
  }, [serviceLeads, filter]);

  const stats = useMemo(() => {
    const expired = serviceLeads.filter(
      (s) => s.daysToExpiry < 0 && s.status !== 'converted'
    ).length;
    const within30 = serviceLeads.filter(
      (s) => s.daysToExpiry >= 0 && s.daysToExpiry <= 30 && s.status !== 'converted'
    ).length;
    const converted = serviceLeads.filter((s) => s.status === 'converted').length;
    return { expired, within30, converted };
  }, [serviceLeads]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 animate-pulse h-56" />
    );
  }

  return (
    <div className="space-y-6">
      {/* Workflow-Colored KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70">
          <div className="text-xs font-bold text-rose-800 dark:text-rose-300">
            Expired Policies at Garage
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-rose-700 dark:text-rose-300 mt-1.5">
            {stats.expired}
          </div>
          <div className="text-xs font-medium text-rose-900/75 dark:text-rose-200/80 mt-0.5">
            Priority inspection &amp; renewal capture
          </div>
        </div>
        <div className="p-5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70">
          <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
            Expiring Within 30 Days
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-amber-700 dark:text-amber-300 mt-1.5">
            {stats.within30}
          </div>
          <div className="text-xs font-medium text-amber-900/75 dark:text-amber-200/80 mt-0.5">
            Eligible for NCB protection pitch
          </div>
        </div>
        <div className="p-5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70">
          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
            Pulled into OTP Queue
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-emerald-800 dark:text-emerald-300 mt-1.5">
            {stats.converted}
          </div>
          <div className="text-xs font-medium text-emerald-900/75 dark:text-emerald-200/80 mt-0.5">
            Active service-to-insurance conversions
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg w-fit max-w-full overflow-x-auto">
        {[
          { id: 'active' as const, label: 'Actionable Cars' },
          { id: 'expired' as const, label: 'Already Expired' },
          { id: 'expiring' as const, label: 'Expiring ≤ 30 Days' },
          { id: 'converted' as const, label: 'Pulled to Queue' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
              filter === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Cross-Leads Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-4 w-12">S.No</th>
                <th className="py-3 px-4">Service Booking & Garage</th>
                <th className="py-3 px-4">Customer & Vehicle</th>
                <th className="py-3 px-4">Insurance Expiry Risk</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Workflow Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No garage service cross-leads in this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const isExpired = item.daysToExpiry < 0;
                  const isLapsed90 = item.daysToExpiry < -90;
                  const rowPad = compact ? 'py-2.5' : 'py-4';

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className={`${rowPad} px-4 align-top font-mono text-xs font-extrabold text-black tabular-nums`}>{idx + 1}.</td>
                      <td className={`${rowPad} px-4 align-top`}>
                        <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                          {item.bookingRef}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {item.garageName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Advisor: {item.serviceAdvisor} · {formatDateShort(item.serviceDate)}
                        </div>
                      </td>

                      <td className={`${rowPad} px-4 align-top`}>
                        <div className="font-medium text-slate-900 dark:text-white">
                          {item.customerName}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                            {item.regNumber}
                          </span>{' '}
                          · {item.carMake} {item.carModel} ({item.fuelType}, {item.regYear})
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.customerPhone}
                        </div>
                      </td>

                      <td className={`${rowPad} px-4 align-top`}>
                        <div
                          className={`text-xs font-semibold tabular-nums ${
                            isExpired
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {isExpired
                            ? `Expired ${Math.abs(item.daysToExpiry)} days ago`
                            : `Expires in ${item.daysToExpiry} days`}
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {formatDateShort(item.policyExpiryDate)}
                        </div>
                        {isLapsed90 && (
                          <div className="text-[11px] text-red-700 dark:text-red-400 mt-0.5">
                            &gt;90d lapse: 6-angle inspection required
                          </div>
                        )}
                      </td>

                      <td className={`${rowPad} px-4 align-top`}>
                        <span className="text-xs font-medium capitalize text-slate-700 dark:text-slate-300">
                          {item.status}
                        </span>
                      </td>

                      <td className={`${rowPad} px-4 align-top text-right`}>
                        {item.status === 'converted' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            <Check className="w-3.5 h-3.5" />
                            In OTP Queue
                          </span>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-2">
                            {item.status === 'open' && (
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={async () => {
                                  setBusyId(item.id);
                                  try {
                                    await onUpdateStatus(item.id, 'contacted');
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                Contacted
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={async () => {
                                setBusyId(item.id);
                                try {
                                  await onConvertToLead(item);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                            >
                              Pull to Queue
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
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
