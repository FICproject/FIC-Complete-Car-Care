import React from 'react';
import {
  PhoneCall,
  FileCheck2,
  ShieldAlert,
  Users,
  Wrench,
  Calculator,
  BarChart3,
  UserCircle,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { NavTabId, SupervisorProfile } from '../types/insurance';

interface SidebarProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  counts: {
    otpUrgent: number;
    activeLeads: number;
    policies: number;
    openClaims: number;
    pendingReferrals: number;
    openServiceLeads: number;
  };
  profile: SupervisorProfile | null;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
  urgent?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  counts,
  profile,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) => {
  const coreWorkflowItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'Leads & OTP Queue',
      icon: PhoneCall,
      count: counts.otpUrgent > 0 ? counts.otpUrgent : counts.activeLeads,
      urgent: counts.otpUrgent > 0,
    },
    {
      id: 'policies',
      label: 'Issued Policy Vault',
      icon: FileCheck2,
      count: counts.policies,
    },
    {
      id: 'claims',
      label: 'Claim Assistance',
      icon: ShieldAlert,
      count: counts.openClaims,
    },
  ];

  const partnerGrowthItems: NavItem[] = [
    {
      id: 'referrals',
      label: 'Workshop & Tech Referrals',
      icon: Users,
      count: counts.pendingReferrals,
    },
    {
      id: 'service-leads',
      label: 'Service-to-Insurance Leads',
      icon: Wrench,
      count: counts.openServiceLeads,
      urgent: counts.openServiceLeads > 0,
    },
  ];

  const deskToolsItems: NavItem[] = [
    {
      id: 'advisor',
      label: 'IDV & NCB Advisor',
      icon: Calculator,
    },
    {
      id: 'reports',
      label: 'Daily Summary & Report',
      icon: BarChart3,
    },
  ];

  const renderGroup = (title: string, items: NavItem[]) => (
    <div className="mb-6">
      <div className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        {title}
      </div>
      <div className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                isActive
                  ? 'bg-blue-700/10 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    item.urgent
                      ? 'text-amber-700 dark:text-amber-400 font-semibold'
                      : isActive
                      ? 'text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const sidebarContent = (
    <aside className="w-[264px] shrink-0 h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col">
      {/* Brand Lockup */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-700 flex items-center justify-center text-white shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate leading-tight">
              FIC CCCP
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
              Insurance Supervisor
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Supervisor Navigation">
        {renderGroup('Core Operations', coreWorkflowItems)}
        {renderGroup('Garage Network', partnerGrowthItems)}
        {renderGroup('Advisory & Admin', deskToolsItems)}
      </nav>

      {/* Account Footer (My Profile + Sign Out) */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectTab('profile');
            onCloseMobile();
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-blue-700/10 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
          }`}
        >
          <UserCircle className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" />
          <div className="min-w-0 text-left flex-1">
            <div className="text-xs font-medium truncate">
              {profile?.displayName || 'My Profile'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {profile?.employeeCode || 'insurance_sup'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">Sign Out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block h-screen sticky top-0 shrink-0">{sidebarContent}</div>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
