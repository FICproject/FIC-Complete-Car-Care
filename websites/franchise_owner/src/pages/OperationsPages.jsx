import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Search, CheckCircle2, XCircle, Wrench, Car, Users, Package, Eye, X, Phone, Mail, Ban, UserX, RotateCcw, AlertTriangle } from 'lucide-react';
import { useFranchise } from '../store/franchiseStore';
import TechnicianRegistrationModal from '../components/TechnicianRegistrationModal';

export function TechnicianManagementPage() {
  const { data, updateTechnicianStatus } = useFranchise();
  const [showRegister, setShowRegister] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [govModal, setGovModal] = useState(null); // { tech, action: 'suspend' | 'reactivate' | 'dismiss' }
  const [detailTech, setDetailTech] = useState(null);
  const [govReason, setGovReason] = useState('');
  const [govError, setGovError] = useState('');
  const [govSubmitting, setGovSubmitting] = useState(false);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 5000);
  };

  const openGovernance = (tech, action) => {
    setGovModal({ tech, action });
    setGovReason('');
    setGovError('');
  };

  const confirmGovernance = async (e) => {
    e.preventDefault();
    if (!govModal) return;
    const trimmed = govReason.trim();
    if ((govModal.action === 'suspend' || govModal.action === 'dismiss') && trimmed.length < 5) {
      setGovError('Please enter a brief reason (at least 5 characters) for the workshop audit log.');
      return;
    }
    setGovSubmitting(true);
    setGovError('');
    try {
      await updateTechnicianStatus(govModal.tech.id, govModal.action, trimmed);
      const verb =
        govModal.action === 'suspend'
          ? 'suspended'
          : govModal.action === 'dismiss'
            ? 'permanently dismissed'
            : 'reactivated';
      showFeedback('success', `Technician ${govModal.tech.name} has been ${verb}.`);
      setGovModal(null);
      setGovReason('');
    } catch (err) {
      setGovError(err.message || 'Unable to update technician status.');
    } finally {
      setGovSubmitting(false);
    }
  };

  const filteredTechs = (data.technicians || []).filter((t) => {
    const st = t.accountStatus || (t.status === 'Active' ? 'active' : 'suspended');
    if (statusFilter !== 'all' && st !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(t.name || '').toLowerCase().includes(q) ||
      String(t.code || '').toLowerCase().includes(q) ||
      String(t.mobile || '').toLowerCase().includes(q) ||
      String(t.specialization || '').toLowerCase().includes(q)
    );
  });

  const activeCount = (data.technicians || []).filter((t) => (t.accountStatus || 'active') === 'active').length;
  const suspendedCount = (data.technicians || []).filter((t) => t.accountStatus === 'suspended').length;
  const dismissedCount = (data.technicians || []).filter((t) => t.accountStatus === 'dismissed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Technician Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Register workshop technicians, track availability, or suspend and dismiss accounts assigned to your franchise.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRegister(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium w-fit cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} /> Register New Technician
        </button>
      </div>

      {feedback.text && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showRegister && (
        <TechnicianRegistrationModal
          onClose={() => setShowRegister(false)}
          onSuccess={(techName) => {
            showFeedback('success', `Technician ${techName} registered and linked to ${data.profile.franchiseId}.`);
          }}
        />
      )}

      {detailTech &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
              <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-lg font-bold text-[#0F172A]">{detailTech.name}</h3>
                  <span className="font-mono text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md">
                    {detailTech.code || String(detailTech.id).slice(-6).toUpperCase()}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold ${
                      String(detailTech.status || 'Active').toLowerCase() === 'active'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : String(detailTech.status || '').toLowerCase() === 'dismissed'
                        ? 'bg-rose-50 border-rose-200 text-rose-700'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    {detailTech.status || 'Active'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTech(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 text-xs">
                <div>
                  <h4 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Personal &amp; Address Details</h4>
                  <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <div><span className="text-slate-500">Full Name:</span> <strong className="text-[#0F172A]">{detailTech.name || '—'}</strong></div>
                    <div><span className="text-slate-500">Date of Birth:</span> <strong className="text-[#0F172A]">{detailTech.dob || '—'}</strong></div>
                    <div><span className="text-slate-500">Mobile:</span> <strong className="text-[#0F172A]">{detailTech.mobile || '—'}</strong></div>
                    <div><span className="text-slate-500">Alt Mobile:</span> <strong className="text-[#0F172A]">{detailTech.altMobile || '—'}</strong></div>
                    <div className="sm:col-span-2"><span className="text-slate-500">Email:</span> <strong className="text-[#0F172A]">{detailTech.email || '—'}</strong></div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-500">Address:</span>{' '}
                      <strong className="text-[#0F172A]">
                        {[detailTech.address, detailTech.city, detailTech.district, detailTech.state, detailTech.pincode].filter(Boolean).join(', ') || '—'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Professional &amp; Shift Details</h4>
                  <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <div><span className="text-slate-500">Specialization:</span> <strong className="text-[#0F172A]">{detailTech.specialization || '—'}</strong></div>
                    <div><span className="text-slate-500">Experience:</span> <strong className="text-[#0F172A]">{detailTech.experience || '0 yrs'}</strong></div>
                    <div><span className="text-slate-500">Rating:</span> <strong className="text-[#0F172A]">{detailTech.rating ?? '4.8'}</strong></div>
                    <div><span className="text-slate-500">Shift Timing:</span> <strong className="text-[#0F172A]">{detailTech.workShift || 'General (9 AM - 6 PM)'}</strong></div>
                    <div><span className="text-slate-500">Availability:</span> <strong className="text-[#0F172A]">{detailTech.availability || 'Available'}</strong></div>
                    <div><span className="text-slate-500">Assigned Jobs:</span> <strong className="text-[#0F172A]">{detailTech.assignedJobs ?? 0}</strong></div>
                  </div>
                </div>

                {(Array.isArray(detailTech.skills) && detailTech.skills.length > 0) && (
                  <div>
                    <h4 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Skills &amp; Certifications</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {detailTech.skills.map((sk) => (
                        <span key={sk} className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#2563EB] font-medium">{sk}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="font-bold text-slate-400 uppercase tracking-wider mb-2">Emergency Contact &amp; Account Info</h4>
                  <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <div><span className="text-slate-500">Emergency Contact:</span> <strong className="text-[#0F172A]">{detailTech.emergencyName || '—'}</strong></div>
                    <div><span className="text-slate-500">Relationship:</span> <strong className="text-[#0F172A]">{detailTech.emergencyRelation || '—'}</strong></div>
                    <div><span className="text-slate-500">Emergency Phone:</span> <strong className="text-[#0F172A]">{detailTech.emergencyPhone || '—'}</strong></div>
                    <div><span className="text-slate-500">Login Email:</span> <strong className="text-[#0F172A]">{detailTech.email || '—'}</strong></div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDetailTech(null)}
                  className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${(data.technicians || []).length})` },
            { id: 'active', label: `Active (${activeCount})` },
            { id: 'suspended', label: `Suspended (${suspendedCount})` },
            { id: 'dismissed', label: `Dismissed (${dismissedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search technician name, code, phone..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {filteredTechs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" strokeWidth={1.75} />
          <p className="text-sm font-medium text-slate-700">No technicians match this filter.</p>
          <p className="text-xs text-slate-500 mt-1">Register a new technician or adjust the status filter above.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filteredTechs.map((t, idx) => {
            const st = t.accountStatus || (t.status === 'Active' ? 'active' : 'suspended');
            const badgeCls =
              st === 'dismissed'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : st === 'suspended'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200';
            return (
              <div
                key={t.id}
                className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                  st === 'dismissed'
                    ? 'border-rose-200/80 bg-rose-50/20'
                    : st === 'suspended'
                      ? 'border-amber-200/90'
                      : 'border-slate-200'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-extrabold text-black text-sm">{idx + 1}.</span>
                        <h3 className="font-semibold text-[#0F172A] truncate">{t.name}</h3>
                        <span className="font-mono text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          {t.code || String(t.id).slice(-6).toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {t.specialization} • {t.experience} • Rating {t.rating}
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 ${badgeCls}`}>
                      {t.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      {t.mobile}
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                      {t.email}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span>Shift: {t.workShift || 'Day'}</span>
                    <span>•</span>
                    <span>Assigned Jobs: {t.assignedJobs ?? 0}</span>
                    <span>•</span>
                    <span className={st === 'active' ? 'text-indigo-600 font-semibold' : 'text-slate-500 font-medium'}>
                      {t.availability}
                    </span>
                  </div>

                  {st !== 'active' && t.statusReason && (
                    <div
                      className={`mt-2 px-3 py-2 rounded-xl border text-xs ${
                        st === 'dismissed'
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      <span className="font-semibold capitalize">{st} reason:</span> {t.statusReason}
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailTech(t)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#2563EB] transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#2563EB]" strokeWidth={1.75} />
                    View Details
                  </button>
                  {st === 'dismissed' ? (
                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-rose-600">
                        Permanently dismissed — portal login and job assignment disabled
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Remove ${t.name} permanently?`)) return;
                          const token = sessionStorage.getItem('cccp_franchise_session_v2') || '';
                          await fetch(`/api/v1/admin/technicians/${t.id}`, {
                            method: 'DELETE',
                            headers: token ? { Authorization: `Bearer ${token}` } : {},
                          }).catch(() => {});
                          window.location.reload();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer shrink-0"
                      >
                        <UserX className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Remove</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {st === 'active' ? (
                        <button
                          type="button"
                          onClick={() => openGovernance(t, 'suspend')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Suspend</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openGovernance(t, 'reactivate')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Reactivate</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openGovernance(t, 'dismiss')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer"
                      >
                        <UserX className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Dismiss</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Technician Suspend / Reactivate / Dismiss Confirmation Modal */}
      {govModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !govSubmitting && setGovModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    govModal.action === 'dismiss'
                      ? 'bg-rose-100 text-rose-700'
                      : govModal.action === 'suspend'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {govModal.action === 'dismiss' ? (
                    <UserX className="w-4 h-4" strokeWidth={1.75} />
                  ) : govModal.action === 'suspend' ? (
                    <Ban className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    {govModal.action === 'dismiss'
                      ? 'Dismiss Technician Permanently'
                      : govModal.action === 'suspend'
                        ? 'Suspend Technician Account'
                        : 'Reactivate Technician Account'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {govModal.tech.name} ({govModal.tech.code || govModal.tech.mobile})
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={govSubmitting}
                onClick={() => setGovModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={confirmGovernance} className="p-6 space-y-4">
              <div
                className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                  govModal.action === 'dismiss'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : govModal.action === 'suspend'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  {govModal.action === 'dismiss'
                    ? 'Dismissing permanently revokes this technician’s login and blocks future job assignments. This action is recorded in the platform audit log.'
                    : govModal.action === 'suspend'
                      ? 'Suspending immediately blocks this technician from signing into the Technician Portal and prevents new job assignments until reactivated.'
                      : 'Reactivating restores this technician’s portal sign-in and makes them eligible for workshop job assignments again.'}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {govModal.action === 'reactivate' ? 'Note (optional)' : 'Reason for action *'}
                </label>
                <textarea
                  rows={3}
                  value={govReason}
                  onChange={(e) => setGovReason(e.target.value)}
                  placeholder={
                    govModal.action === 'dismiss'
                      ? 'e.g., Employment terminated / repeated QC non-compliance'
                      : govModal.action === 'suspend'
                        ? 'e.g., Temporarily suspended pending safety review'
                        : 'e.g., Issue resolved, resuming workshop duty'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {govError && <p className="text-xs text-rose-600 font-medium mt-1.5">{govError}</p>}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={govSubmitting}
                  onClick={() => setGovModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={govSubmitting}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60 ${
                    govModal.action === 'dismiss'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : govModal.action === 'suspend'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {govSubmitting
                    ? 'Updating...'
                    : govModal.action === 'dismiss'
                      ? 'Confirm Dismiss'
                      : govModal.action === 'suspend'
                        ? 'Confirm Suspend'
                        : 'Confirm Reactivate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function ScheduleManagementPage() {
  const { data } = useFranchise();
  const [view, setView] = useState('Daily');
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[#0F172A]">Schedule Management</h1>
        <div className="flex gap-2">
          {['Daily', 'Weekly', 'Monthly'].map((v) => (
            <button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 rounded-xl text-xs font-medium ${view === v ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200'}`}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <p className="text-xs font-medium uppercase text-slate-400">{view} Appointment Slots</p>
        {data.bookings.map((b) => (
          <div key={b.id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-xs">
            <span className="font-medium text-[#0F172A]">{b.date} • {b.time} — {b.customerName} ({b.regNumber})</span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-medium">{b.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VehicleManagementPage() {
  const { data } = useFranchise();
  const [q, setQ] = useState('');
  const list = data.bookings.filter((b) => !q || b.regNumber.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Vehicle Management</h1>
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by Registration Number..." className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm" />
      </div>
      {list.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[360px] flex flex-col items-center justify-center text-center p-8">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
            <Car className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A]">No Vehicles Found</h2>
          <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
            {q
              ? `No vehicles matched "${q}". Try a different registration number.`
              : 'There are currently no vehicle records available for this franchise. New vehicles will appear here once customers book a service.'}
          </p>
        </div>
      ) : (
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1.5">
            <Car className="w-5 h-5 text-indigo-600" />
            <p className="font-mono text-xs font-medium text-[#0F172A]">{b.regNumber}</p>
            <h3 className="font-medium text-sm">{b.vehicleBrand} {b.vehicleModel} ({b.fuelType})</h3>
            <p className="text-xs text-slate-500">Owner: {b.customerName} • Last: {b.serviceCategory}</p>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}

export function InventoryPage() {
  const { data, addPart, updatePart, updatePartsRequest, updateExternalPurchase } = useFranchise();
  const [partName, setPartName] = useState('');
  const [qty, setQty] = useState(10);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!partName.trim()) return;
    addPart({ name: partName.trim(), partNo: `PRT-${Date.now().toString().slice(-4)}`, brand: 'OEM', category: 'General', qty: Number(qty), minQty: 5, price: 950, supplier: 'Metro Spares' });
    setPartName('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Spare Parts & Inventory</h1>
      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <input value={partName} onChange={(e) => setPartName(e.target.value)} placeholder="Part Name *" className="flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        <input type="number" value={qty} onChange={(e) => setQty(e.target.value)} className="w-28 px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium">+ Add Part</button>
      </form>

      <div className="grid sm:grid-cols-2 gap-4">
        {data.inventory.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex justify-between items-center">
            <div>
              <p className="font-medium text-sm text-[#0F172A]">{p.name}</p>
              <p className="text-xs text-slate-500">{p.partNo} • ₹{p.price} • Stock: <span className={p.qty <= p.minQty ? 'text-red-600 font-medium' : ''}>{p.qty}</span></p>
            </div>
            <button onClick={() => updatePart(p.id, { qty: p.qty + 5 })} className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-medium">+5 Stock</button>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-medium text-sm text-[#0F172A]">Technician Parts Requests</h2>
        {data.partsRequests.map((r) => (
          <div key={r.id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-xs">
            <span><strong>{r.id}</strong> • {r.partName} (x{r.qty}) by {r.technician} — <strong>{r.status}</strong></span>
            {r.status === 'Pending' && (
              <div className="flex gap-2">
                <button onClick={() => updatePartsRequest(r.id, 'Approved')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-medium">Approve</button>
                <button onClick={() => updatePartsRequest(r.id, 'Rejected')} className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-medium">Reject</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-medium text-sm text-[#0F172A]">Technician External Purchases</h2>
        {data.externalPurchases.map((e) => (
          <div key={e.id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center text-xs">
            <span><strong>{e.id}</strong> • {e.partName} (₹{e.amount}) at {e.shop} — <strong>{e.status}</strong></span>
            {e.status !== 'Reimbursed' && (
              <button onClick={() => updateExternalPurchase(e.id, 'Reimbursed')} className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-medium">Approve Reimbursement</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ServiceReportsPage() {
  const { data, updateJob } = useFranchise();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Service Reports</h1>
      <div className="space-y-3">
        {data.jobs.map((j) => (
          <div key={j.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex justify-between items-center">
            <div>
              <p className="font-medium text-sm text-[#0F172A]">{j.id} • {j.vehicle}</p>
              <p className="text-xs text-slate-500">Report Status: <strong>{j.reportStatus}</strong></p>
            </div>
            {j.reportStatus === 'Submitted' && (
              <div className="flex gap-2">
                <button onClick={() => updateJob(j.id, { reportStatus: 'Approved', status: 'Closed' })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button onClick={() => updateJob(j.id, { reportStatus: 'Corrections Requested' })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-medium">
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CustomerManagementPage() {
  const { data } = useFranchise();
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#0F172A]">Customer Management</h1>
      {data.bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[360px] flex flex-col items-center justify-center text-center p-8">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
            <Users className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A]">No Customers Found</h2>
          <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
            There are currently no customer records available for this franchise. New customers will appear here once they book a service or get added.
          </p>
        </div>
      ) : (
      <div className="grid sm:grid-cols-2 gap-4">
        {data.bookings.map((b) => {
          const visits = data.bookings.filter((x) => x.customerName === b.customerName).length;
          return (
            <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-[#0F172A]">{b.customerName}</h3>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        {visits} {visits === 1 ? 'Visit' : 'Visits'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(b)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A]"
                >
                  <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                  View
                </button>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                  {b.mobile}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                  {b.email}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-[#1E293B]">
                  <Car className="w-3.5 h-3.5 text-[#2563EB]" strokeWidth={1.75} />
                  {b.vehicleBrand} {b.vehicleModel} • {b.regNumber}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">{selectedCustomer.customerName}</h3>
                <p className="text-xs text-slate-500">{selectedCustomer.mobile} • {selectedCustomer.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-[#0F172A] uppercase tracking-wider text-[11px]">
                Registered Vehicles
              </p>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-[#0F172A]">
                  {selectedCustomer.vehicleBrand} {selectedCustomer.vehicleModel}
                </span>
                <span className="font-mono text-slate-600">{selectedCustomer.regNumber}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-[#0F172A] uppercase tracking-wider text-[11px]">
                Service & Booking History
              </p>
              <div className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#0F172A]">{selectedCustomer.serviceName || 'General Service'}</p>
                  <p className="text-slate-500">{selectedCustomer.date} • {selectedCustomer.id}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-semibold text-[#0F172A]">
                  {selectedCustomer.status}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
