import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  XCircle,
  Phone,
  MapPin,
  ArrowLeft,
  RefreshCw,
  Wrench,
  FilePlus2,
  ShieldCheck,
  ClipboardCheck,
  IndianRupee,
} from 'lucide-react';
import { useTech } from '../store/techStore';

export function TechRequestsPage() {
  const { state, acceptRequest, rejectRequest, refreshLiveData, loadingLive } = useTech();
  const [tab, setTab] = useState('All');
  const [rejectId, setRejectId] = useState(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState('');

  const tabs = ['All', 'Assigned', 'Accepted', 'In Progress', 'Pending Verification', 'Completed'];
  const filtered = state.requests.filter((r) => tab === 'All' || r.status === tab);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Assigned Service Requests</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live workshop assignments from your Franchise Owner. Start service to move a job into active bay execution.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refreshLiveData()}
          disabled={loadingLive}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0B1F3A] w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${tab === t ? 'bg-[#0B1F3A] text-white' : 'bg-white border text-slate-600'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No service requests in this category.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#0B1F3A]">{r.id}</span>
                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                    {r.status}
                  </span>
                </div>
                <span className="text-xs font-bold text-[#0B1F3A] tabular-nums">
                  Est. ₹{Number(r.estimatedCharges || 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <h2 className="font-bold text-sm text-[#0B1F3A]">{r.vehicle} — {r.category}</h2>
                  <p className="text-slate-600">{r.problem}</p>
                  <p className="text-slate-500">
                    {r.customerName} ({r.customerPhone}) • {r.appointment}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  {(r.rawStatus === 'assigned' || r.rawStatus === 'dispatched') && (
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={async () => {
                        setBusyId(r.id);
                        try {
                          await acceptRequest(r.backendId || r.id);
                        } finally {
                          setBusyId('');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#109B76] text-white text-xs font-semibold disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {busyId === r.id ? 'Accepting...' : 'Accept Job'}
                    </button>
                  )}
                  <Link
                    to={`/jobs/${r.id}`}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold"
                  >
                    <Wrench className="w-3.5 h-3.5" strokeWidth={1.75} /> Open Job
                  </Link>
                  <a
                    href={`tel:${r.customerPhone}`}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    <Phone className="w-3.5 h-3.5" strokeWidth={1.75} /> Call
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {rejectId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="font-bold text-[#0B1F3A]">Reject Request {rejectId}</h3>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter rejection reason (required)..."
              className="w-full p-3 rounded-xl border text-sm"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRejectId(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
              <button
                onClick={() => {
                  if (!reason.trim()) return;
                  rejectRequest(rejectId, reason);
                  setRejectId(null);
                  setReason('');
                }}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function TechJobsPage() {
  const { state, refreshLiveData, loadingLive } = useTech();
  const [tab, setTab] = useState('All');
  const [search, setSearch] = useState('');
  const tabs = ['All', 'Assigned', 'In Progress', 'Pending Verification', 'QC Approved', 'Completed'];

  const filtered = state.jobs.filter((j) => {
    const matchesTab = tab === 'All' || j.status === tab;
    const matchesSearch =
      j.id.toLowerCase().includes(search.toLowerCase()) ||
      j.customerName.toLowerCase().includes(search.toLowerCase()) ||
      j.vehicle.toLowerCase().includes(search.toLowerCase());
    return matchesTab && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1F3A]">My Active Jobs</h1>
          <p className="text-xs text-slate-500 mt-0.5">Open any job to start work, raise customer extra-work estimates, submit QC, or refer insurance.</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search job ID, customer, vehicle..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            />
          </div>
          <button
            type="button"
            onClick={() => refreshLiveData()}
            disabled={loadingLive}
            className="p-2.5 rounded-xl border border-slate-200 bg-white text-[#0B1F3A]"
            title="Refresh Jobs"
          >
            <RefreshCw className={`w-4 h-4 ${loadingLive ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${tab === t ? 'bg-[#0B1F3A] text-white' : 'bg-white border text-slate-600'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b text-xs text-slate-500 uppercase">
            <tr>
              <th className="p-4 w-14">S.No</th>
              <th className="p-4">Booking ID</th>
              <th className="p-4">Vehicle & Service</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Appointment</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-xs text-slate-500">No jobs found for this filter.</td>
              </tr>
            ) : (
              filtered.map((j, idx) => (
                <tr key={j.id} className="hover:bg-slate-50">
                  <td className="p-4 font-mono text-xs font-extrabold text-black tabular-nums">{idx + 1}.</td>
                  <td className="p-4 font-mono text-xs font-bold text-[#0B1F3A]">{j.id}</td>
                  <td className="p-4">
                    <p className="font-semibold text-[#0B1F3A]">{j.vehicle}</p>
                    <p className="text-xs text-slate-500">{j.category}</p>
                  </td>
                  <td className="p-4 text-xs">
                    <p className="font-semibold text-[#0B1F3A]">{j.customerName}</p>
                    <p className="text-slate-500">{j.customerPhone}</p>
                  </td>
                  <td className="p-4 text-xs text-slate-600">{j.appointment}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-semibold">{j.status}</span>
                  </td>
                  <td className="p-4 text-right">
                    <Link to={`/jobs/${j.id}`} className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold">
                      Manage Job
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TechJobDetailsPage() {
  const { id } = useParams();
  const { state, acceptJob, startJob, submitEstimate, submitQc, submitInsuranceReferral, generateReport } = useTech();
  const job = state.jobs.find((j) => j.id === id || j.backendId === id) || null;

  const [qcNotes, setQcNotes] = useState(job?.qcNotes || '');
  const [checklist, setChecklist] = useState([
    { label: 'Engine oil, coolant & brake fluid verified', done: true },
    { label: 'Brakes, tyres & torque safety check passed', done: true },
    { label: 'Road test & interior cleanliness completed', done: true },
  ]);
  const [estDesc, setEstDesc] = useState('');
  const [estAmount, setEstAmount] = useState('');
  const [estReason, setEstReason] = useState('');
  const [refPolicyType, setRefPolicyType] = useState('comprehensive');
  const [showReferral, setShowReferral] = useState(false);
  const referralRef = React.useRef(null);
  React.useEffect(() => {
    if (showReferral && referralRef.current) {
      referralRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [showReferral]);
  const [refNotes, setRefNotes] = useState('');

  const [busyAction, setBusyAction] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    if (job) setQcNotes(job.qcNotes || '');
  }, [job?.id]);

  if (!job) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Job not found. <Link to="/jobs" className="text-[#109B76] font-semibold underline">Return to My Jobs</Link>
      </div>
    );
  }

  const showMsg = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback({ type: '', message: '' }), 5000);
  };

  const handleAccept = async () => {
    setBusyAction('accept');
    try {
      await acceptJob(job.backendId || job.id);
      showMsg('success', 'Job accepted! Customer and Franchise Owner now see status Accepted.');
    } catch (err) {
      showMsg('error', err?.message || 'Unable to accept job.');
    } finally {
      setBusyAction('');
    }
  };

  const handleStart = async () => {
    setBusyAction('start');
    try {
      await startJob(job.backendId || job.id);
      showMsg('success', 'Service started! Customer and Franchise Owner now see status In Progress.');
    } catch (err) {
      showMsg('error', err?.message || 'Unable to start service.');
    } finally {
      setBusyAction('');
    }
  };

  const mapsUrl =
    job.latitude !== null && job.latitude !== undefined && job.longitude !== null && job.longitude !== undefined
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${job.latitude},${job.longitude}`)}`
      : job.address
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(job.address)}`
      : '';

  const handleAddEstimate = async (e) => {
    e.preventDefault();
    if (!estDesc.trim() || Number(estAmount) <= 0) return;
    setBusyAction('estimate');
    try {
      await submitEstimate(job.backendId || job.id, {
        description: estDesc.trim(),
        amount: Number(estAmount),
        reason: estReason.trim() || 'Observed during bay inspection',
      });
      setEstDesc('');
      setEstAmount('');
      setEstReason('');
      showMsg('success', 'Extra-work estimate submitted to Customer for live approval.');
    } catch (err) {
      showMsg('error', err?.message || 'Unable to submit estimate.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSubmitQc = async (e) => {
    e.preventDefault();
    setBusyAction('qc');
    try {
      await submitQc(job.backendId || job.id, {
        qcNotes: qcNotes.trim() || 'All checklist items verified and ready for Service Supervisor inspection.',
        checklist: checklist.map((c) => `${c.done ? '[OK]' : '[PENDING]'} ${c.label}`),
      });
      generateReport({ ...job, workPerformed: qcNotes || 'Standard service checklist completed.' });
      showMsg('success', 'Submitted to Service Supervisor QC Queue!');
    } catch (err) {
      showMsg('error', err?.message || 'Unable to submit QC.');
    } finally {
      setBusyAction('');
    }
  };

  const handleReferInsurance = async (e) => {
    e.preventDefault();
    setBusyAction('referral');
    try {
      const lead = await submitInsuranceReferral({
        customerName: job.customerName,
        customerPhone: job.customerPhone,
        vehicleReg: job.vehicleReg,
        vehicleMakeModel: job.vehicleMakeModel,
        policyType: refPolicyType,
        notes: refNotes.trim() || `Referred during ${job.category} (${job.id})`,
        bookingId: job.backendId,
      });
      setRefNotes('');
      const reward = lead?.lockedRewardAmount ? ` Locked reward: ₹${lead.lockedRewardAmount}.` : '';
      showMsg('success', `Insurance referral sent to Insurance Supervisor!${reward}`);
    } catch (err) {
      showMsg('error', err?.message || 'Unable to submit insurance referral.');
    } finally {
      setBusyAction('');
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B1F3A]">
        <ArrowLeft className="w-4 h-4" strokeWidth={1.75} /> Back to My Jobs
      </Link>

      {feedback.message && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Structured Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="font-mono text-sm font-semibold text-[#109B76]">{job.id}</span>
            <h1 className="text-2xl font-bold text-[#0B1F3A] mt-0.5">{job.vehicle}</h1>
            <p className="text-sm text-slate-500">{job.category} • {job.appointment}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3.5 py-1.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
              {job.status}
            </span>
            {(job.rawStatus === 'assigned' || job.rawStatus === 'dispatched') && (
              <button
                type="button"
                disabled={busyAction === 'accept'}
                onClick={handleAccept}
                className="px-4 py-2 rounded-xl bg-[#109B76] hover:bg-[#0d8565] disabled:opacity-60 text-white text-xs font-semibold"
              >
                {busyAction === 'accept' ? 'Accepting...' : 'Accept Job'}
              </button>
            )}
            {!job.isEmergency && (job.rawStatus === 'assigned' || job.rawStatus === 'accepted') && (
              <button
                type="button"
                disabled={busyAction === 'start'}
                onClick={handleStart}
                className="px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold"
              >
                {busyAction === 'start' ? 'Starting...' : 'Start Bay Service'}
              </button>
            )}
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0B1F3A] text-xs font-semibold"
              >
                <MapPin className="w-3.5 h-3.5 text-[#109B76]" strokeWidth={1.75} /> Directions
              </a>
            )}
            <button
              type="button"
              onClick={() => setShowReferral((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#0B1F3A] text-xs font-semibold transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} />
              Referral for Insurance
            </button>
          </div>
        </div>

        <div className="px-6 py-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm divide-y sm:divide-y-0">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Customer</p>
            <p className="font-semibold text-[#0B1F3A] mt-0.5">{job.customerName}</p>
            <p className="text-slate-500">{job.customerPhone}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Location / Mode</p>
            <p className="font-semibold text-[#0B1F3A] mt-0.5">
              {job.deliveryMode === 'doorstep' ? 'Doorstep / Pickup' : 'In-Bay Shop Visit'}
            </p>
            <p className="text-slate-500 truncate">{job.address}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Customer Notes</p>
            <p className="text-slate-700 mt-0.5">{job.problem}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Current Total</p>
            <p className="text-base font-extrabold text-[#0B1F3A] mt-0.5 tabular-nums">
              ₹{Number(job.estimatedAmount || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* Main Two-Column Action Workspace */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* 1. Extra-Work Estimates (Synced live to Customer) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-sm text-[#0B1F3A] flex items-center gap-2">
              <FilePlus2 className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} />
              Extra-Work Estimate (Customer Approval)
            </h2>
            <span className="text-[11px] text-slate-400">{job.estimates?.length || 0} submitted</span>
          </div>

          {job.estimates?.length > 0 && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
              {job.estimates.map((est, i) => (
                <div key={est._id || i} className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">{est.description || est.title}</p>
                    <p className="text-slate-500">{est.reason || 'Inspection finding'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-[#0B1F3A] tabular-nums">₹{Number(est.amount || 0).toLocaleString('en-IN')}</p>
                    <span
                      className={`text-[10px] uppercase font-bold ${
                        est.status === 'approved'
                          ? 'text-emerald-700'
                          : est.status === 'rejected'
                          ? 'text-rose-600'
                          : 'text-amber-600'
                      }`}
                    >
                      {est.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddEstimate} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Additional Part or Repair *</label>
              <input
                required
                value={estDesc}
                onChange={(e) => setEstDesc(e.target.value)}
                placeholder="e.g., Front Brake Pad Replacement (Bosch OEM)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Estimated Cost (₹) *</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={estAmount}
                  onChange={(e) => setEstAmount(e.target.value)}
                  placeholder="2450"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Inspection Reason</label>
                <input
                  value={estReason}
                  onChange={(e) => setEstReason(e.target.value)}
                  placeholder="Pads worn below 2mm"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busyAction === 'estimate'}
              className="w-full py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-slate-800 disabled:opacity-60 text-white font-semibold"
            >
              {busyAction === 'estimate' ? 'Sending Estimate...' : 'Send Estimate to Customer'}
            </button>
          </form>
        </div>

        {/* 2. Submit for Service Supervisor QC */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-sm text-[#0B1F3A] flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} />
              Quality Check & Completion Submission
            </h2>
            {(() => {
              const st = String(job.rawStatus || job.status || '').toLowerCase();
              const isSubmitted = st === 'qc_pending' || st.includes('pending verification');
              const isVerified = st === 'qc_approved' || st.includes('delivered') || st.includes('completed');
              const isInProgress = st === 'in_progress' || st.includes('in progress');
              return (
                <span
                  className={`text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                    isSubmitted
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : isVerified
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : isInProgress
                      ? 'bg-teal-50 text-teal-700 border border-teal-200'
                      : 'text-slate-500'
                  }`}
                >
                  {isSubmitted
                    ? 'SUBMITTED FOR QC'
                    : isVerified
                    ? 'VERIFIED'
                    : isInProgress
                    ? 'IN PROGRESS'
                    : (job.qcStatus || 'not_started').replace(/_/g, ' ')}
                </span>
              );
            })()}
          </div>

          <form onSubmit={handleSubmitQc} className="space-y-3 text-xs">
            <div className="space-y-2">
              {checklist.map((item, idx) => (
                <label key={item.label} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() =>
                      setChecklist((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, done: !c.done } : c))
                      )
                    }
                    className="rounded border-slate-300 text-[#109B76]"
                  />
                  <span className="text-slate-700 font-medium">{item.label}</span>
                </label>
              ))}
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Technician Work & QC Notes</label>
              <textarea
                rows={3}
                value={qcNotes}
                onChange={(e) => setQcNotes(e.target.value)}
                placeholder="Summarize work performed, parts fitted, and road-test results for Service Supervisor..."
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
            <button
              type="submit"
              disabled={busyAction === 'qc' || ['qc_approved', 'delivered', 'completed'].includes(job.rawStatus)}
              className="w-full py-3 rounded-xl bg-[#109B76] hover:bg-[#0d8565] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {busyAction === 'qc'
                ? 'Completing Job...'
                : job.rawStatus === 'qc_approved'
                ? 'QC Approved — Ready for Delivery'
                : ['delivered', 'completed'].includes(job.rawStatus)
                ? 'Service Completed'
                : 'Submit & Complete Job'}
            </button>
          </form>
        </div>
      </div>

      {/* 3. One-Tap Customer Insurance Referral */}
      {showReferral && (
      <div ref={referralRef} className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-sm text-[#0B1F3A] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#109B76]" strokeWidth={1.75} />
              Refer {job.customerName} for Car Insurance
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Submit a renewal or new policy referral to the Insurance Supervisor. Reward amount is locked at creation and credited automatically upon policy issuance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowReferral(false)}
            className="self-start sm:self-center px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
        <form onSubmit={handleReferInsurance} className="mt-4 grid sm:grid-cols-3 gap-3 text-xs items-end">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Recommended Policy Type</label>
            <select
              value={refPolicyType}
              onChange={(e) => setRefPolicyType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white"
            >
              <option value="comprehensive">Comprehensive Car Insurance</option>
              <option value="zero_dep">Zero Depreciation Cover</option>
              <option value="third_party">Third-Party Liability</option>
              <option value="renewal">Policy Renewal</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Bay Observation / Renewal Note</label>
            <input
              value={refNotes}
              onChange={(e) => setRefNotes(e.target.value)}
              placeholder="e.g., Policy expiring next month; interested in Zero Dep"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
          <button
            type="submit"
            disabled={busyAction === 'referral'}
            className="py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-slate-800 disabled:opacity-60 text-white font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <IndianRupee className="w-3.5 h-3.5" strokeWidth={1.75} />
            {busyAction === 'referral' ? 'Submitting...' : 'Submit Insurance Referral'}
          </button>
        </form>
      </div>
      )}
    </div>
  );
}

export function TechSchedulePage() {
  const { state } = useTech();
  const [view, setView] = useState('Daily');

  const filteredJobs = (state.jobs || []).filter((j) => {
    const dateStr = j.scheduledDate || j.appointmentDate || j.date;
    if (!dateStr) return true;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return true;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
    if (view === 'Daily') return diffDays === 0;
    if (view === 'Weekly') return diffDays >= 0 && diffDays <= 7;
    if (view === 'Monthly') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return true;
  });

  const getStatusClass = (status) => {
    const s = String(status || '').toLowerCase();
    if (s.includes('progress')) return 'bg-amber-50 text-amber-700 border-amber-200';
    if (s.includes('complet') || s.includes('deliver')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return 'bg-[#F0FDFA] text-[#0F766E] border-teal-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-extrabold text-[#0B1F3A]">My Schedule</h1>
        <div className="flex gap-2">
          {['Daily', 'Weekly', 'Monthly'].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${view === v ? 'bg-[#0B1F3A] text-white' : 'bg-white border'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <p className="text-xs font-semibold text-slate-500 uppercase">{view} Appointments</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-3">S.NO</th>
                <th className="py-3 px-3">BOOKING ID</th>
                <th className="py-3 px-3">DATE</th>
                <th className="py-3 px-3">WORK TIME SLOT</th>
                <th className="py-3 px-3">CUSTOMER &amp; VEHICLE</th>
                <th className="py-3 px-3">SERVICE DETAILS</th>
                <th className="py-3 px-3">STATUS</th>
                <th className="py-3 px-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                    No scheduled appointments found
                  </td>
                </tr>
              ) : (
                filteredJobs.map((j, idx) => {
                  const dateVal = j.scheduledDate || j.appointmentDate || j.date || '—';
                  const slotVal = j.timeSlot || j.slot || (j.appointment && j.appointment !== 'Scheduled Slot' ? j.appointment : '—');
                  const modeVal = j.serviceMode === 'doorstep' ? 'Doorstep Pickup' : 'In-Bay Shop Visit';
                  return (
                    <tr key={j.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-3 text-xs font-medium text-slate-500">{idx + 1}</td>
                      <td className="py-3.5 px-3 font-mono text-xs font-bold text-[#0B1F3A] whitespace-nowrap">{j.id}</td>
                      <td className="py-3.5 px-3 text-xs text-slate-700 whitespace-nowrap">{dateVal}</td>
                      <td className="py-3.5 px-3 text-xs font-medium text-slate-800 whitespace-nowrap">{slotVal}</td>
                      <td className="py-3.5 px-3">
                        <p className="text-xs font-bold text-[#0B1F3A]">{j.customerName || 'Customer'}</p>
                        <p className="text-[11px] text-slate-500">{j.vehicle || 'Car'}</p>
                      </td>
                      <td className="py-3.5 px-3 max-w-xs">
                        <p className="text-xs font-medium text-slate-800">{j.category || j.serviceName || 'Car Service'}</p>
                        <p className="text-[11px] text-slate-500">{modeVal}</p>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${getStatusClass(j.status)}`}>
                          {j.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <Link
                          to={`/jobs/${j.id}`}
                          className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-xl bg-[#058A5E] hover:bg-[#047857] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          Open Job
                        </Link>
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
}
