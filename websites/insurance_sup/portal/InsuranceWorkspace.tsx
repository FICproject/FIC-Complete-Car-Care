import React, { useEffect, useMemo, useState } from 'react';
import {
  clampStr,
  getTodayISO,
  sanitizeAddons,
  sanitizePhone,
  type DailyAdminReport,
  type InsuranceLead,
  type NavTabId,
  type SupervisorProfile,
} from './types/insurance';
import {
  buildIssuedPolicyRecords,
  buildLeadFromServiceCrossLead,
  buildNewClaimRecord,
  buildNewLeadRecord,
  createSampleOperationsStore,
  createSessionFromLogin,
  loadPortalStore,
  loadSavedSession,
  makeId,
  sanitizeProfileUpdates,
  savePortalStore,
  saveSession,
  type PortalDataStore,
} from './services/insuranceStore';
import { NewLeadModal } from './modals/NewLeadModal';
import { NewClaimModal } from './modals/NewClaimModal';
import { LeadsOtpQueueView } from './views/LeadsOtpQueueView';
import { PolicyVaultView } from './views/PolicyVaultView';
import { ClaimAssistanceView } from './views/ClaimAssistanceView';
import { ReferralsView } from './views/ReferralsView';
import { ServiceLeadsView } from './views/ServiceLeadsView';
import { AdvisorToolView } from './views/AdvisorToolView';
import { DailyReportsView } from './views/DailyReportsView';
import { ProfileView } from './views/ProfileView';

export function InsuranceWorkspace({ externalTab = 'dashboard', user }: { externalTab?: NavTabId; user?: any }) {
  const defaultProfile: SupervisorProfile = {
    uid: user?._id || 'sup-meera',
    displayName: user?.name || 'Meera Deshmukh',
    email: user?.email || 'insurancesup@ficcccp.in',
    role: 'Insurance Supervisor',
    zone: user?.assignedZone || 'Bengaluru Metro',
    shift: 'Day Shift (9:30 AM – 6:30 PM)',
    personalReferralCode: 'FIC-SUP-MEERA',
    phone: user?.phone || '9000000004',
  };
  const [profile, setProfile] = useState<SupervisorProfile | null>(() => loadSavedSession() || defaultProfile);
  const [store, setStore] = useState<PortalDataStore>(() => {
    const saved = loadSavedSession() || defaultProfile;
    return loadPortalStore(saved.uid, saved.displayName);
  });

  // Navigation & UI Preferences
  const [activeTab, setActiveTab] = useState<NavTabId>(externalTab);
  useEffect(() => {
    if (externalTab) setActiveTab(externalTab);
  }, [externalTab]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newClaimOpen, setNewClaimOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fic_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [compact, setCompact] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fic_density') === 'compact';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('fic_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('fic_density', compact ? 'compact' : 'comfortable');
    } catch {
      // ignore storage errors
    }
  }, [compact]);

  const updateStore = (updater: (prev: PortalDataStore) => PortalDataStore) => {
    setStore((prev) => {
      const next = updater(prev);
      savePortalStore(next);
      return next;
    });
  };

  const handleLogin = ({
    identifier,
    remember,
  }: {
    identifier: string;
    password: string;
    remember: boolean;
  }) => {
    const session = createSessionFromLogin(identifier);
    setProfile(session);
    if (remember) {
      saveSession(session);
    }
    const loaded = loadPortalStore(session.uid, session.displayName);
    setStore(loaded);
    setActiveTab('dashboard');
    showToast(`Signed in as ${session.displayName}.`);
  };

  const handleSignOut = () => {
    saveSession(null);
    setProfile(null);
    setMobileNavOpen(false);
  };

  const sidebarCounts = useMemo(
    () => ({
      otpUrgent: store.leads.filter((l) => l.stage === 'call_for_otp').length,
      activeLeads: store.leads.filter((l) => l.stage !== 'policy_issued').length,
      policies: store.policies.length,
      openClaims: store.claims.filter((c) => c.stage !== 'settled').length,
      pendingReferrals: store.referrals.filter((r) => r.payoutStatus !== 'disbursed').length,
      openServiceLeads: store.serviceLeads.filter(
        (s) => s.status === 'open' || s.status === 'contacted'
      ).length,
    }),
    [store]
  );

  const handleResetSampleData = async () => {
    if (!profile) return;
    const seeded = createSampleOperationsStore(profile.uid, profile.displayName);
    setStore(seeded);
    savePortalStore(seeded);
    showToast('Loaded realistic FIC CCCP sample operations data.');
  };

  if (!profile) {
    return null;
  }

  return (
    <div className="space-y-4">
      {activeTab === 'dashboard' && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Quick Access</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setNewLeadOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white text-xs font-semibold transition"
            >
              + New Lead
            </button>
            <button
              type="button"
              onClick={() => setNewClaimOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-[#0b2545] hover:bg-[#163a6b] text-white text-xs font-semibold transition"
            >
              + New Claim
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('advisor')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
            >
              Advisor &amp; IDV Tool
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('policies')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
            >
              Issued Policy Vault
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
            >
              Daily Report
            </button>
          </div>
        </div>
      )}

      <main className="w-full">
          {activeTab === 'dashboard' && (
            <LeadsOtpQueueView
              leads={store.leads}
              referrals={store.referrals}
              loading={false}
              compact={compact}
              onToggleCompact={() => setCompact((prev) => !prev)}
              onOpenNewLead={() => setNewLeadOpen(true)}
              onSeedSampleData={handleResetSampleData}
              seeding={false}
              onUpdateLead={async (leadId, updates, linkedRefId) => {
                const now = new Date().toISOString();
                updateStore((prev) => ({
                  ...prev,
                  leads: prev.leads.map((l) => {
                    if (l.id !== leadId) return l;
                    const sanitized: Partial<InsuranceLead> = { ...updates };
                    if (sanitized.customerName !== undefined)
                      sanitized.customerName = clampStr(sanitized.customerName, 100);
                    if (sanitized.customerPhone !== undefined)
                      sanitized.customerPhone = sanitizePhone(sanitized.customerPhone);
                    if (sanitized.addons !== undefined)
                      sanitized.addons = sanitizeAddons(sanitized.addons);
                    if (sanitized.notes !== undefined)
                      sanitized.notes = clampStr(sanitized.notes, 1000);
                    return { ...l, ...sanitized, updatedAt: now };
                  }),
                  referrals:
                    linkedRefId && updates.stage && updates.stage !== 'policy_issued'
                      ? prev.referrals.map((r) =>
                          r.id === linkedRefId
                            ? { ...r, leadStage: updates.stage!, updatedAt: now }
                            : r
                        )
                      : prev.referrals,
                }));
                showToast('Lead details updated.');
              }}
              onLogOtpCall={async (lead, params, linkedRefId) => {
                const now = new Date().toISOString();
                updateStore((prev) => ({
                  ...prev,
                  leads: prev.leads.map((l) =>
                    l.id === lead.id
                      ? {
                          ...l,
                          stage: params.nextStage,
                          otpCallCount: Math.min(100, (l.otpCallCount || 0) + 1),
                          lastOtpNote: clampStr(params.lastOtpNote, 400),
                          partnerApp: params.partnerApp,
                          idvAmount: Math.max(0, Number(params.idvAmount) || 0),
                          planType: params.planType,
                          addons: sanitizeAddons(params.addons),
                          quotedPremium: Math.max(0, Number(params.quotedPremium) || 0),
                          notes: clampStr(params.notes, 1000),
                          updatedAt: now,
                        }
                      : l
                  ),
                  referrals: linkedRefId
                    ? prev.referrals.map((r) =>
                        r.id === linkedRefId
                          ? { ...r, leadStage: params.nextStage, updatedAt: now }
                          : r
                      )
                    : prev.referrals,
                }));
                showToast('Live OTP call logged.');
              }}
              onIssuePolicy={async (lead, input, linkedRef) => {
                const { updatedLead, policy, creditedDate } = buildIssuedPolicyRecords(
                  profile.uid,
                  lead,
                  input
                );
                const now = new Date().toISOString();
                updateStore((prev) => ({
                  ...prev,
                  leads: prev.leads.map((l) => (l.id === lead.id ? updatedLead : l)),
                  policies: [policy, ...prev.policies],
                  referrals:
                    linkedRef && linkedRef.payoutStatus !== 'disbursed'
                      ? prev.referrals.map((r) =>
                          r.id === linkedRef.id
                            ? {
                                ...r,
                                leadStage: 'policy_issued',
                                payoutStatus: 'credited',
                                creditedDate,
                                updatedAt: now,
                              }
                            : r
                        )
                      : prev.referrals,
                }));
                showToast('Policy archived in Issued Policy Vault.');
              }}
              onDeleteLead={async (leadId) => {
                updateStore((prev) => ({
                  ...prev,
                  leads: prev.leads.filter((l) => l.id !== leadId),
                }));
                showToast('Lead removed from queue.');
              }}
            />
          )}

          {activeTab === ('renewals' as any) && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-base text-slate-900">Renewal Reminders &amp; Expiry Queue ({store.leads.filter((l) => l.policyType === 'Renewal' || l.policyType === 'Expired').length})</h2>
                  <p className="text-xs text-slate-500">Upcoming policy expiries and lapsed vehicles requiring immediate supervisor follow-up.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNewLeadOpen(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#D97706] hover:bg-amber-600 text-white text-xs font-semibold"
                >
                  + Add Renewal Lead
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="p-3 w-12">S.No</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Vehicle &amp; Reg No.</th>
                      <th className="p-3">Policy &amp; Expiry</th>
                      <th className="p-3">Stage</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {store.leads
                      .filter((l) => l.policyType === 'Renewal' || l.policyType === 'Expired')
                      .map((l, idx) => (
                        <tr key={l.id} className="hover:bg-slate-50">
                          <td className="p-3 font-semibold text-slate-400">{idx + 1}</td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900">{l.customerName}</div>
                            <div className="text-slate-500">{l.customerMobile}</div>
                          </td>
                          <td className="p-3">
                            <span className="font-mono font-bold text-[#0F294A]">{l.regNumber}</span>
                            <div className="text-slate-500">{l.carMake} {l.carModel}</div>
                          </td>
                          <td className="p-3">
                            <span className={`font-semibold ${l.policyType === 'Expired' ? 'text-red-600' : 'text-amber-700'}`}>{l.policyType}</span>
                            <div className="text-slate-500">Exp: {l.previousExpiryDate || 'N/A'} • NCB: {l.ncbPercent}%</div>
                          </td>
                          <td className="p-3 capitalize font-semibold text-slate-700">{l.stage.replace(/_/g, ' ')}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => setActiveTab('dashboard')}
                              className="px-3 py-1 rounded-lg bg-[#0F294A] text-white font-semibold"
                            >
                              Open in Queue
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === ('partners' as any) && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div>
                <h2 className="font-bold text-base text-slate-900">Partner Insurer Matrix</h2>
                <p className="text-xs text-slate-500">External partner mobile apps used by FIC Insurance Supervisors for live quotes, OTPs, and policy issuance.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { name: 'ACKO', sla: 'Instant Digital', commission: '12% - 15%', cashless: '240+ FIC Garages', specialty: 'Zero-Dep & Express Renewals' },
                  { name: 'ICICI Lombard', sla: '15-20 mins', commission: '14% - 16%', cashless: '400+ Garages', specialty: 'Comprehensive & RTI Cover' },
                  { name: 'HDFC ERGO', sla: '20-30 mins', commission: '13% - 15%', cashless: '380+ Garages', specialty: 'Engine Protect & NCB Retention' },
                  { name: 'Bajaj Allianz', sla: '15-25 mins', commission: '12% - 14%', cashless: '350+ Garages', specialty: '24x7 RSA & Cashless Claims' },
                ].map((p, idx) => (
                  <div key={p.name} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">#{idx + 1}</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">Active Partner</span>
                    </div>
                    <div className="font-bold text-base text-[#0F294A]">{p.name}</div>
                    <div className="text-xs text-slate-600 space-y-1">
                      <div><strong>Issuance SLA:</strong> {p.sla}</div>
                      <div><strong>Commission:</strong> {p.commission}</div>
                      <div><strong>Network:</strong> {p.cashless}</div>
                      <div><strong>Best For:</strong> {p.specialty}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'policies' && (
            <PolicyVaultView
              policies={store.policies}
              loading={false}
              compact={compact}
              onUpdateShareMeta={async (policyId, updates) => {
                const now = new Date().toISOString();
                updateStore((prev) => ({
                  ...prev,
                  policies: prev.policies.map((p) =>
                    p.id === policyId
                      ? {
                          ...p,
                          sharedVia: updates.sharedVia,
                          pdfFileName: clampStr(updates.pdfFileName, 160),
                          updatedAt: now,
                        }
                      : p
                  ),
                }));
                showToast('Policy delivery status updated.');
              }}
            />
          )}

          {activeTab === 'claims' && (
            <ClaimAssistanceView
              claims={store.claims}
              loading={false}
              onOpenNewClaim={() => setNewClaimOpen(true)}
              onUpdateChecklist={async (claimId, docs) => {
                const now = new Date().toISOString();
                updateStore((prev) => ({
                  ...prev,
                  claims: prev.claims.map((c) =>
                    c.id === claimId ? { ...c, ...docs, updatedAt: now } : c
                  ),
                }));
                showToast('Claim document checklist updated.');
              }}
              onUpdateProgress={async (claimId, updates) => {
                const now = new Date().toISOString();
                updateStore((prev) => ({
                  ...prev,
                  claims: prev.claims.map((c) =>
                    c.id === claimId
                      ? {
                          ...c,
                          stage: updates.stage,
                          claimType: updates.claimType,
                          partnerGarage: clampStr(updates.partnerGarage, 120),
                          estimatedAmount: Math.max(0, Number(updates.estimatedAmount) || 0),
                          surveyorNote: clampStr(updates.surveyorNote, 500),
                          updatedAt: now,
                        }
                      : c
                  ),
                }));
                showToast('Claim progress saved.');
              }}
            />
          )}

          {activeTab === 'referrals' && (
            <ReferralsView
              referrals={store.referrals}
              loading={false}
              compact={compact}
              onMarkDisbursed={async (refId) => {
                const now = new Date().toISOString();
                updateStore((prev) => ({
                  ...prev,
                  referrals: prev.referrals.map((r) =>
                    r.id === refId ? { ...r, payoutStatus: 'disbursed', updatedAt: now } : r
                  ),
                }));
                showToast('Referral reward marked as disbursed.');
              }}
            />
          )}

          {activeTab === 'service-leads' && (
            <ServiceLeadsView
              serviceLeads={store.serviceLeads}
              loading={false}
              compact={compact}
              onConvertToLead={async (serviceLead) => {
                const newLead = buildLeadFromServiceCrossLead(profile.uid, serviceLead);
                const now = new Date().toISOString();
                updateStore((prev) => ({
                  ...prev,
                  leads: [newLead, ...prev.leads],
                  serviceLeads: prev.serviceLeads.map((s) =>
                    s.id === serviceLead.id
                      ? {
                          ...s,
                          status: 'converted',
                          convertedToLeadId: newLead.id,
                          updatedAt: now,
                        }
                      : s
                  ),
                }));
                showToast(`${serviceLead.regNumber} pulled into Leads & OTP Queue.`);
                setActiveTab('dashboard');
              }}
              onUpdateStatus={async (id, status) => {
                const now = new Date().toISOString();
                updateStore((prev) => ({
                  ...prev,
                  serviceLeads: prev.serviceLeads.map((s) =>
                    s.id === id ? { ...s, status, updatedAt: now } : s
                  ),
                }));
                showToast('Service cross-lead status updated.');
              }}
            />
          )}

          {activeTab === 'advisor' && <AdvisorToolView />}

          {activeTab === 'reports' && (
            <DailyReportsView
              leads={store.leads}
              policies={store.policies}
              claims={store.claims}
              referrals={store.referrals}
              serviceLeads={store.serviceLeads}
              reports={store.reports}
              supervisorName={profile.displayName}
              defaultHubZone={profile.hubName || 'Bengaluru Metro'}
              loading={false}
              onSubmitDailyReport={async (payload) => {
                const now = new Date().toISOString();
                const gross = Math.max(0, Math.round(payload.totalFicEarnings));
                const refCred = Math.max(0, Math.round(payload.referralRewardsCredited));
                const report: DailyAdminReport = {
                  id: makeId('rep'),
                  ownerId: profile.uid,
                  reportDate: clampStr(payload.reportDate || getTodayISO(), 20),
                  reportPeriod: payload.reportPeriod || 'daily',
                  shiftSlot: clampStr(payload.shiftSlot || 'Full Day (09:30–18:30)', 60),
                  hubZone: clampStr(payload.hubZone || profile.hubName || 'Bengaluru Metro', 100),
                  deskHealth: payload.deskHealth || 'on_track',
                  supervisorName: clampStr(payload.supervisorName, 100),
                  leadsHandled: Math.max(0, Math.round(payload.leadsHandled)),
                  otpCallsCompleted: Math.max(0, Math.round(payload.otpCallsCompleted)),
                  quotesShared: Math.max(0, Math.round(payload.quotesShared)),
                  policiesIssued: Math.max(0, Math.round(payload.policiesIssued)),
                  claimsAssisted: Math.max(0, Math.round(payload.claimsAssisted || 0)),
                  cashlessClaims: Math.max(0, Math.round(payload.cashlessClaims || 0)),
                  reimbursementClaims: Math.max(0, Math.round(payload.reimbursementClaims || 0)),
                  serviceCrossLeadsContacted: Math.max(
                    0,
                    Math.round(payload.serviceCrossLeadsContacted || 0)
                  ),
                  lapsedInspectionsPending: Math.max(
                    0,
                    Math.round(payload.lapsedInspectionsPending || 0)
                  ),
                  renewalsExpiring7Days: Math.max(
                    0,
                    Math.round(payload.renewalsExpiring7Days || 0)
                  ),
                  totalPremium: Math.max(0, Math.round(payload.totalPremium)),
                  totalFicEarnings: gross,
                  referralRewardsCredited: refCred,
                  netFicEarnings: gross - refCred,
                  topPartnerInsurer: clampStr(payload.topPartnerInsurer || '', 60),
                  bottleneckTags: Array.isArray(payload.bottleneckTags)
                    ? payload.bottleneckTags.slice(0, 10)
                    : [],
                  highlights: clampStr(payload.highlights || '', 600),
                  adminActionRequired: clampStr(payload.adminActionRequired || '', 600),
                  urgentAdminReview: Boolean(payload.urgentAdminReview),
                  nextDayPlan: clampStr(payload.nextDayPlan || '', 500),
                  remarks: clampStr(payload.remarks, 800),
                  submittedStatus: 'submitted',
                  createdAt: now,
                  updatedAt: now,
                };
                updateStore((prev) => ({
                  ...prev,
                  reports: [report, ...prev.reports],
                }));
                showToast('Daily summary submitted to Main Admin.');
              }}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              profile={profile}
              darkMode={darkMode}
              compact={compact}
              onToggleDarkMode={() => setDarkMode((prev) => !prev)}
              onToggleCompact={() => setCompact((prev) => !prev)}
              onSaveProfile={async (updates) => {
                const updated = sanitizeProfileUpdates(profile, updates);
                setProfile(updated);
                saveSession(updated);
                showToast('Supervisor profile saved.');
              }}
              onSeedSampleData={handleResetSampleData}
              seeding={false}
              hasAnyRecords={store.leads.length > 0 || store.policies.length > 0}
            />
          )}
        </main>

      {/* Modals */}
      <NewLeadModal
        open={newLeadOpen}
        onClose={() => setNewLeadOpen(false)}
        onSubmit={async (input) => {
          const { lead, referral } = buildNewLeadRecord(profile.uid, input);
          updateStore((prev) => ({
            ...prev,
            leads: [lead, ...prev.leads],
            referrals: referral ? [referral, ...prev.referrals] : prev.referrals,
          }));
          showToast('New lead added to queue.');
          setActiveTab('dashboard');
        }}
      />

      <NewClaimModal
        open={newClaimOpen}
        policies={store.policies}
        onClose={() => setNewClaimOpen(false)}
        onSubmit={async (input) => {
          const claim = buildNewClaimRecord(profile.uid, input);
          updateStore((prev) => ({
            ...prev,
            claims: [claim, ...prev.claims],
          }));
          showToast('Accident claim logged.');
          setActiveTab('claims');
        }}
      />

      {/* Clean Floating Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default InsuranceWorkspace;
