import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  FileText,
  ShieldAlert,
  Clock,
  Share2,
  X,
} from 'lucide-react';
import { api } from '@cccp/shared-ui';
import { DashboardLayout } from '@cccp/shared-ui';
import { StatusBadge } from '@cccp/shared-ui';

const NAV = [
  { label: 'CRM Pipeline', path: '/insurance-sup/dashboard', icon: LayoutDashboard },
  { label: 'Policy Enquiries', path: '/insurance-sup/enquiries', icon: FileText },
  { label: 'Claim Assistance', path: '/insurance-sup/claims', icon: ShieldAlert },
  { label: 'Renewals Due', path: '/insurance-sup/renewals', icon: Clock },
];

const STAGES = ['new', 'contacted', 'details_collected', 'quote_sent', 'policy_issued'];

export function InsuranceSupPortal() {
  const [leads, setLeads] = useState([]);
  const [activeLead, setActiveLead] = useState(null);
  const [msg, setMsg] = useState('');

  const loadLeads = async () => {
    try {
      const res = await api.get('/insurance/leads');
      setLeads(res.data || []);
    } catch (err) {
      setMsg(err.message);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  const handleUpdateLead = async (e) => {
    e.preventDefault();
    await api.put(`/insurance/leads/${activeLead._id}`, activeLead);
    setMsg(`Lead ${activeLead.leadCode} updated to ${activeLead.status}.`);
    setActiveLead(null);
    loadLeads();
  };

  return (
    <DashboardLayout navItems={NAV} title="Insurance Supervisor CRM (Partner-Mediated)">
      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}

      {/* 5-Stage Pipeline */}
      <div className="grid md:grid-cols-5 gap-3">
        {STAGES.map((stage) => {
          const stageLeads = leads.filter((l) => l.status === stage);
          return (
            <div key={stage} className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm min-h-[320px]">
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200">
                <StatusBadge status={stage} />
                <span className="text-xs font-bold text-slate-500">{stageLeads.length}</span>
              </div>
              <div className="space-y-2.5">
                {stageLeads.map((lead) => (
                  <button
                    key={lead._id}
                    onClick={() => setActiveLead(lead)}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-[#0F294A] bg-slate-50 hover:bg-white transition space-y-1.5"
                  >
                    <div className="font-bold text-xs text-[#0F294A]">{lead.leadCode} • {lead.vehicleRegNo}</div>
                    <div className="text-xs text-slate-700 font-medium">{lead.customerName}</div>
                    {lead.referredBy && (
                      <div className="text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                        <Share2 size={11} strokeWidth={1.75} />
                        <span>Ref: {lead.referredBy.name} ({lead.referrerRole})</span>
                      </div>
                    )}
                    {lead.lockedRewardAmount > 0 && (
                      <div className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 inline-block font-semibold">
                        Tech Reward: ₹{lead.lockedRewardAmount}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Slide-Over Underwriting Drawer */}
      {activeLead && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <div className="text-xs font-bold text-[#D97706]">{activeLead.leadCode}</div>
                <h2 className="text-lg font-bold text-slate-900">{activeLead.vehicleRegNo} — {activeLead.customerName}</h2>
              </div>
              <button onClick={() => setActiveLead(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X size={20} strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleUpdateLead} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pipeline Stage</label>
                <select
                  value={activeLead.status}
                  onChange={(e) => setActiveLead({ ...activeLead, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Insurer Partner</label>
                  <input
                    value={activeLead.policyDetails?.insurerPartner || ''}
                    onChange={(e) => setActiveLead({ ...activeLead, policyDetails: { ...activeLead.policyDetails, insurerPartner: e.target.value } })}
                    placeholder="e.g. ICICI Lombard"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Quoted Premium (INR)</label>
                  <input
                    type="number"
                    value={activeLead.policyDetails?.quotedPremium || 0}
                    onChange={(e) => setActiveLead({ ...activeLead, policyDetails: { ...activeLead.policyDetails, quotedPremium: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Issued Policy Number (Required for Policy Issued)</label>
                <input
                  value={activeLead.policyDetails?.policyNumber || ''}
                  onChange={(e) => setActiveLead({ ...activeLead, policyDetails: { ...activeLead.policyDetails, policyNumber: e.target.value } })}
                  placeholder="POL-2026-XXXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0F294A] text-white text-sm font-semibold">
                Save Underwriting & Stage
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
