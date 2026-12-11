import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database } from 'lucide-react';
import {
  PARTNER_APPS,
  type PartnerApp,
  type SupervisorProfile,
} from '../../types/insurance';

interface ProfileViewProps {
  profile: SupervisorProfile | null;
  darkMode: boolean;
  compact: boolean;
  onToggleDarkMode: () => void;
  onToggleCompact: () => void;
  onSaveProfile: (
    updates: Pick<
      SupervisorProfile,
      'displayName' | 'employeeCode' | 'hubName' | 'phone' | 'preferredPartners'
    >
  ) => Promise<void>;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
  hasAnyRecords: boolean;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  darkMode,
  compact,
  onToggleDarkMode,
  onToggleCompact,
  onSaveProfile,
  onSeedSampleData,
  seeding,
  hasAnyRecords,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [hubName, setHubName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredPartners, setPreferredPartners] = useState<Exclude<PartnerApp, ''>[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setEmployeeCode(profile.employeeCode);
    setHubName(profile.hubName);
    setPhone(profile.phone);
    setPreferredPartners(profile.preferredPartners || []);
  }, [profile]);

  const togglePartner = (partner: Exclude<PartnerApp, ''>) => {
    setPreferredPartners((prev) =>
      prev.includes(partner) ? prev.filter((p) => p !== partner) : [...prev, partner].slice(0, 6)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveProfile({
        displayName,
        employeeCode,
        hubName,
        phone,
        preferredPartners,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Profile & Hub Configuration */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Insurance Supervisor Profile
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Role: <span className="font-mono">insurance_sup</span> · Operations Suite (FIC CCCP)
          </p>
        </div>

        {savedNotice && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Supervisor profile updated successfully.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Employee Code
            </label>
            <input
              type="text"
              maxLength={32}
              value={employeeCode}
              onChange={(e) => setEmployeeCode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Assigned FIC Operations Hub
            </label>
            <input
              type="text"
              maxLength={100}
              value={hubName}
              onChange={(e) => setHubName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Direct Desk Phone
            </label>
            <input
              type="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
            Authorized Partner Mobile Apps Configured on Desk Device
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PARTNER_APPS.map((app) => {
              const active = preferredPartners.includes(app);
              return (
                <label
                  key={app}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 font-medium'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => togglePartner(app)}
                    className="rounded border-slate-300 text-blue-700"
                  />
                  <span className="truncate">{app}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            Signed in as {profile?.email}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Right Preferences & SOP Quick Reference */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Workspace Preferences
          </h3>
          <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-white">
                Color Theme
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {darkMode ? 'Dark slate workspace' : 'Light crisp workspace'}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Switch to {darkMode ? 'Light' : 'Dark'}
            </button>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-white">
                Table Row Density
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {compact ? 'High-density compact rows' : 'Comfortable spaced rows'}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleCompact}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Switch to {compact ? 'Comfortable' : 'Compact'}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            4-Step Operational SOP Quick Guide
          </h3>
          <ol className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed list-decimal list-inside">
            <li>
              <strong className="text-slate-900 dark:text-slate-200">Verify 5 Inputs:</strong>{' '}
              Customer phone, reg no., make/model/fuel, policy expiry, and last-year claim/NCB.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-200">External App Entry:</strong>{' '}
              Move to Filling in App and enter exact details in ACKO, ICICI Lombard, HDFC ERGO, or
              Bajaj Allianz.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-200">Live OTP Call:</strong> Switch
              to Call for OTP, dial immediately, confirm plan/IDV, and enter customer OTP.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-200">Vault & Close Loop:</strong>{' '}
              Record policy no., premium, FIC earnings, upload PDF ref, and submit Daily Report.
            </li>
          </ol>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSampleData}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-xs font-medium cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>
                {hasAnyRecords
                  ? 'Reset to FIC Sample Operations Data'
                  : 'Load FIC Sample Operations Data'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
