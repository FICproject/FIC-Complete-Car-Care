import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  type DailyAdminReport,
  type InsuranceClaim,
  type InsuranceLead,
  type IssuedPolicy,
  type NavTabId,
  type ReferralRewardLedger,
  type ServiceCrossLead,
  type SupervisorProfile,
} from './types/insurance';
import {
  convertServiceLeadToQueue,
  createClaim,
  createLead,
  deleteLead,
  ensureSupervisorProfile,
  issuePolicyFromLead,
  logOtpVerificationCall,
  markReferralDisbursed,
  seedSampleOperationsData,
  submitDailyAdminReport,
  updateClaimChecklist,
  updateClaimProgress,
  updateLeadDetails,
  updatePolicyShareMeta,
  updateServiceLeadStatus,
  updateSupervisorProfile,
} from './services/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { NewLeadModal } from './components/modals/NewLeadModal';
import { NewClaimModal } from './components/modals/NewClaimModal';
import { LeadsOtpQueueView } from './components/views/LeadsOtpQueueView';
import { PolicyVaultView } from './components/views/PolicyVaultView';
import { ClaimAssistanceView } from './components/views/ClaimAssistanceView';
import { ReferralsView } from './components/views/ReferralsView';
import { ServiceLeadsView } from './components/views/ServiceLeadsView';
import { AdvisorToolView } from './components/views/AdvisorToolView';
import { DailyReportsView } from './components/views/DailyReportsView';
import { ProfileView } from './components/views/ProfileView';

function PortalWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<SupervisorProfile | null>(null);

  // Navigation & UI Preferences
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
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

  // Live Firestore Collections
  const [leads, setLeads] = useState<InsuranceLead[]>([]);
  const [policies, setPolicies] = useState<IssuedPolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [referrals, setReferrals] = useState<ReferralRewardLedger[]>([]);
  const [serviceLeads, setServiceLeads] = useState<ServiceCrossLead[]>([]);
  const [reports, setReports] = useState<DailyAdminReport[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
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

  // Auth Readiness Gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const loaded = await ensureSupervisorProfile(nextUser);
          setProfile(loaded);
        } catch (err) {
          console.error('Failed to ensure supervisor profile:', err);
        }
      } else {
        setProfile(null);
        setLeads([]);
        setPolicies([]);
        setClaims([]);
        setReferrals([]);
        setServiceLeads([]);
        setReports([]);
      }
    });
    return unsub;
  }, []);

  // Scoped, bounded Firestore listeners gated on authReady && uid
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);
    let pendingInitial = 6;
    const markLoaded = () => {
      pendingInitial = Math.max(0, pendingInitial - 1);
      if (pendingInitial === 0) setDataLoading(false);
    };

    const unsubLeads = onSnapshot(
      query(collection(db, 'leads'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setLeads(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InsuranceLead, 'id'>) }))
        );
        markLoaded();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'leads')
    );

    const unsubPolicies = onSnapshot(
      query(collection(db, 'policies'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<IssuedPolicy, 'id'>),
        }));
        items.sort((a, b) => (b.issueDate || '').localeCompare(a.issueDate || ''));
        setPolicies(items);
        markLoaded();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'policies')
    );

    const unsubClaims = onSnapshot(
      query(collection(db, 'claims'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<InsuranceClaim, 'id'>),
        }));
        items.sort((a, b) => (b.incidentDate || '').localeCompare(a.incidentDate || ''));
        setClaims(items);
        markLoaded();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'claims')
    );

    const unsubReferrals = onSnapshot(
      query(collection(db, 'referrals'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setReferrals(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReferralRewardLedger, 'id'>) }))
        );
        markLoaded();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'referrals')
    );

    const unsubService = onSnapshot(
      query(collection(db, 'serviceLeads'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setServiceLeads(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceCrossLead, 'id'>) }))
        );
        markLoaded();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'serviceLeads')
    );

    const unsubReports = onSnapshot(
      query(collection(db, 'dailyReports'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DailyAdminReport, 'id'>),
        }));
        items.sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''));
        setReports(items);
        markLoaded();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dailyReports')
    );

    return () => {
      unsubLeads();
      unsubPolicies();
      unsubClaims();
      unsubReferrals();
      unsubService();
      unsubReports();
    };
  }, [authReady, uid]);

  const sidebarCounts = useMemo(
    () => ({
      otpUrgent: leads.filter((l) => l.stage === 'call_for_otp').length,
      activeLeads: leads.filter((l) => l.stage !== 'policy_issued').length,
      policies: policies.length,
      openClaims: claims.filter((c) => c.stage !== 'settled').length,
      pendingReferrals: referrals.filter((r) => r.payoutStatus !== 'disbursed').length,
      openServiceLeads: serviceLeads.filter(
        (s) => s.status === 'open' || s.status === 'contacted'
      ).length,
    }),
    [leads, policies, claims, referrals, serviceLeads]
  );

  const handleSeedSample = async () => {
    if (!uid || seeding) return;
    setSeeding(true);
    try {
      await seedSampleOperationsData(uid, profile?.displayName || user?.displayName || 'Supervisor');
      showToast('Loaded realistic FIC CCCP sample operations data.');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-sm text-slate-500 dark:text-slate-400">
          Initializing FIC Operations Portal...
        </div>
      </div>
    );
  }

  if (!user || !uid) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Persistent Role-Based Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        counts={sidebarCounts}
        profile={profile}
        onSignOut={() => signOut(auth)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeTab={activeTab}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenNewLead={() => setNewLeadOpen(true)}
          onOpenNewClaim={() => setNewClaimOpen(true)}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <LeadsOtpQueueView
              leads={leads}
              referrals={referrals}
              loading={dataLoading}
              compact={compact}
              onToggleCompact={() => setCompact((prev) => !prev)}
              onOpenNewLead={() => setNewLeadOpen(true)}
              onSeedSampleData={handleSeedSample}
              seeding={seeding}
              onUpdateLead={async (leadId, updates, linkedRefId) => {
                await updateLeadDetails(leadId, updates, linkedRefId);
                showToast('Lead details updated.');
              }}
              onLogOtpCall={async (lead, params, linkedRefId) => {
                await logOtpVerificationCall(lead, params, linkedRefId);
                showToast('Live OTP call logged.');
              }}
              onIssuePolicy={async (lead, input, linkedRef) => {
                await issuePolicyFromLead(uid, lead, input, linkedRef);
                showToast('Policy archived in Issued Policy Vault.');
              }}
              onDeleteLead={async (leadId) => {
                await deleteLead(leadId);
                showToast('Lead removed from queue.');
              }}
            />
          )}

          {activeTab === 'policies' && (
            <PolicyVaultView
              policies={policies}
              loading={dataLoading}
              compact={compact}
              onUpdateShareMeta={async (policyId, updates) => {
                await updatePolicyShareMeta(policyId, updates);
                showToast('Policy delivery status updated.');
              }}
            />
          )}

          {activeTab === 'claims' && (
            <ClaimAssistanceView
              claims={claims}
              loading={dataLoading}
              onOpenNewClaim={() => setNewClaimOpen(true)}
              onUpdateChecklist={async (claimId, docs) => {
                await updateClaimChecklist(claimId, docs);
                showToast('Claim document checklist updated.');
              }}
              onUpdateProgress={async (claimId, updates) => {
                await updateClaimProgress(claimId, updates);
                showToast('Claim progress saved.');
              }}
            />
          )}

          {activeTab === 'referrals' && (
            <ReferralsView
              referrals={referrals}
              loading={dataLoading}
              compact={compact}
              onMarkDisbursed={async (refId) => {
                await markReferralDisbursed(refId);
                showToast('Referral reward marked as disbursed.');
              }}
            />
          )}

          {activeTab === 'service-leads' && (
            <ServiceLeadsView
              serviceLeads={serviceLeads}
              loading={dataLoading}
              compact={compact}
              onConvertToLead={async (serviceLead) => {
                await convertServiceLeadToQueue(uid, serviceLead);
                showToast(`${serviceLead.regNumber} pulled into Leads & OTP Queue.`);
                setActiveTab('dashboard');
              }}
              onUpdateStatus={async (id, status) => {
                await updateServiceLeadStatus(id, status);
                showToast('Service cross-lead status updated.');
              }}
            />
          )}

          {activeTab === 'advisor' && <AdvisorToolView />}

          {activeTab === 'reports' && (
            <DailyReportsView
              leads={leads}
              policies={policies}
              referrals={referrals}
              reports={reports}
              supervisorName={profile?.displayName || user.displayName || 'Insurance Supervisor'}
              loading={dataLoading}
              onSubmitDailyReport={async (payload) => {
                await submitDailyAdminReport(uid, payload);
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
                await updateSupervisorProfile(uid, updates);
                setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
                showToast('Supervisor profile saved.');
              }}
              onSeedSampleData={handleSeedSample}
              seeding={seeding}
              hasAnyRecords={leads.length > 0 || policies.length > 0}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <NewLeadModal
        open={newLeadOpen}
        onClose={() => setNewLeadOpen(false)}
        onSubmit={async (input) => {
          await createLead(uid, input);
          showToast('New lead added to queue.');
          setActiveTab('dashboard');
        }}
      />

      <NewClaimModal
        open={newClaimOpen}
        policies={policies}
        onClose={() => setNewClaimOpen(false)}
        onSubmit={async (input) => {
          await createClaim(uid, input);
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

export default function App() {
  return (
    <ErrorBoundary>
      <PortalWorkspace />
    </ErrorBoundary>
  );
}
