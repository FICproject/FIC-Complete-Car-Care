import React from 'react';
import { Menu, Plus, Sun, Moon } from 'lucide-react';
import type { NavTabId } from '../types/insurance';

interface TopBarProps {
  activeTab: NavTabId;
  onOpenMobileNav: () => void;
  onOpenNewLead: () => void;
  onOpenNewClaim: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const TAB_TITLES: Record<NavTabId, string> = {
  dashboard: 'Leads & OTP Queue',
  policies: 'Issued Policy Vault',
  claims: 'Claim Assistance',
  referrals: 'Workshop & Tech Referrals',
  'service-leads': 'Service-to-Insurance Leads',
  advisor: 'IDV & NCB Advisor',
  reports: 'Daily Summary & Admin Report',
  profile: 'My Profile & Hub Settings',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onOpenMobileNav,
  onOpenNewLead,
  onOpenNewClaim,
  darkMode,
  onToggleDarkMode,
}) => {
  return (
    <header className="h-16 sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left Zone: Contextual Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
            FIC Operations
          </span>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-600" aria-hidden="true">
            /
          </span>
          <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
            {TAB_TITLES[activeTab]}
          </span>
        </nav>
      </div>

      {/* Right Zone: Theme Toggle + Single Primary Action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {activeTab === 'claims' ? (
          <button
            type="button"
            onClick={onOpenNewClaim}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Log Claim</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenNewLead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>New Lead</span>
          </button>
        )}
      </div>
    </header>
  );
};
