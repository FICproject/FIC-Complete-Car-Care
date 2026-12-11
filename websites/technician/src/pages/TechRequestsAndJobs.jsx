import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, CheckCircle2, XCircle, Phone, MapPin, ArrowLeft, Camera } from 'lucide-react';
import { useTech, JOB_STATUSES } from '../store/techStore';

export function TechRequestsPage() {
  const { state, acceptRequest, rejectRequest } = useTech();
  const [tab, setTab] = useState('All');
  const [rejectId, setRejectId] = useState(null);
  const [reason, setReason] = useState('');

  const tabs = ['All', 'New', 'Assigned', 'Accepted', 'Rejected', 'Expired'];
  const filtered = state.requests.filter((r) => tab === 'All' || r.status === tab);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Service Requests</h1>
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

      <div className="space-y-4">
        {filtered.map((r) => (
          <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#0B1F3A]">{r.id}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold">{r.status}</span>
                <span className="text-xs text-slate-500">Priority: {r.priority}</span>
              </div>
              <h2 className="font-bold text-base text-[#0B1F3A] mt-1">{r.vehicle} — {r.category}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{r.problem}</p>
              <p className="text-xs text-slate-500 mt-1">
                {r.customerName} ({r.customerPhone}) • {r.appointment} • Est. ₹{r.estimatedCharges}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {['New', 'Assigned'].includes(r.status) && (
                <>
                  <button
                    onClick={() => acceptRequest(r.id)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    onClick={() => setRejectId(r.id)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </>
              )}
              <a href={`tel:${r.customerPhone}`} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border text-xs font-semibold text-slate-700">
                <Phone className="w-3.5 h-3.5" /> Contact
              </a>
            </div>
          </div>
        ))}
      </div>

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
  const { state } = useTech();
  const [tab, setTab] = useState('All');
  const [search, setSearch] = useState('');
  const tabs = ['All', 'Accepted', 'In Progress', 'On Hold', 'Completed', 'Cancelled'];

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
        <h1 className="text-2xl font-extrabold text-[#0B1F3A]">My Jobs</h1>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search job ID, customer, vehicle..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          />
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
              <th className="p-4 w-16">S.No.</th>
              <th className="p-4">Job ID</th>
              <th className="p-4">Vehicle & Service</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Appointment</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((j, idx) => (
              <tr key={j.id} className="hover:bg-slate-50">
                <td className="p-4 text-xs font-semibold text-slate-500">{idx + 1}</td>
                <td className="p-4 font-mono text-xs font-bold text-[#0B1F3A]">{j.id}</td>
                <td className="p-4">
                  <p className="font-semibold text-[#0B1F3A]">{j.vehicle}</p>
                  <p className="text-xs text-slate-500">{j.category}</p>
                </td>
                <td className="p-4 text-xs">{j.customerName}</td>
                <td className="p-4 text-xs text-slate-600">{j.appointment}</td>
                <td className="p-4">
                  <span className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold">{j.status}</span>
                </td>
                <td className="p-4">
                  <Link to={`/jobs/${j.id}`} className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold">
                    Manage
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TechJobDetailsPage() {
  const { id } = useParams();
  const { state, updateJob, generateReport } = useTech();
  const job = state.jobs.find((j) => j.id === id) || state.jobs[0];

  const [inspection, setInspection] = useState(job?.inspectionNotes || '');
  const [diagnosis, setDiagnosis] = useState(job?.diagnosis || '');
  const [work, setWork] = useState(job?.workPerformed || '');
  const [notes, setNotes] = useState(job?.completionNotes || '');

  if (!job) return <div>Job not found.</div>;

  return (
    <div className="space-y-6">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
        <ArrowLeft className="w-4 h-4" /> Back to My Jobs
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b">
          <div>
            <span className="font-mono text-xs font-bold text-orange-600">{job.id} • {job.requestId}</span>
            <h1 className="text-2xl font-extrabold text-[#0B1F3A]">{job.vehicle}</h1>
            <p className="text-xs text-slate-500">{job.category} • Supervisor: {job.supervisor}</p>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-orange-50 text-orange-700 text-xs font-bold w-fit">{job.status}</span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-xs text-slate-600">
          <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-orange-500" /> {job.customerName} ({job.customerPhone})</p>
          <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-orange-500" /> {job.address}</p>
        </div>

        {/* Workflow Actions */}
        <div className="pt-2 flex flex-wrap gap-2">
          {[
            { label: 'On The Way', status: 'On The Way' },
            { label: 'Mark Arrived', status: 'Arrived' },
            { label: 'Start Service', status: 'In Progress' },
            { label: 'Put On Hold', status: 'On Hold' },
            { label: 'Parts Required', status: 'Parts Required' },
            { label: 'Submit Completed', status: 'Completed' },
          ].map((btn) => (
            <button
              key={btn.status}
              onClick={() => updateJob(job.id, { status: btn.status }, `Status changed to ${btn.status}`)}
              className="px-3 py-1.5 rounded-xl bg-[#0B1F3A] hover:bg-slate-800 text-white text-xs font-semibold"
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inspection, Diagnosis, Work & Images */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <h2 className="font-bold text-[#0B1F3A]">Inspection & Work Execution</h2>
          <textarea rows={2} value={inspection} onChange={(e) => setInspection(e.target.value)} placeholder="Inspection findings..." className="w-full p-3 rounded-xl border text-xs" />
          <textarea rows={2} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Problem diagnosis..." className="w-full p-3 rounded-xl border text-xs" />
          <textarea rows={2} value={work} onChange={(e) => setWork(e.target.value)} placeholder="Work performed..." className="w-full p-3 rounded-xl border text-xs" />
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Completion notes..." className="w-full p-3 rounded-xl border text-xs" />
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              onClick={() =>
                updateJob(
                  job.id,
                  { inspectionNotes: inspection, diagnosis, workPerformed: work, completionNotes: notes },
                  'Updated inspection & work notes'
                )
              }
              className="px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold"
            >
              Save Work Details
            </button>
            <button
              onClick={() => {
                generateReport(job);
                updateJob(job.id, {}, 'Generated Service Report');
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Generate Service Report
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="font-bold text-[#0B1F3A]">Before & After Images + Activity Log</h2>
          <div className="flex gap-3">
            <button
              onClick={() =>
                updateJob(
                  job.id,
                  { beforeImages: [...job.beforeImages, 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=400&q=80'] },
                  'Uploaded Before Image'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold"
            >
              <Camera className="w-4 h-4 text-orange-500" /> + Before Image
            </button>
            <button
              onClick={() =>
                updateJob(
                  job.id,
                  { afterImages: [...job.afterImages, 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=400&q=80'] },
                  'Uploaded After Image'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold"
            >
              <Camera className="w-4 h-4 text-emerald-600" /> + After Image
            </button>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto pt-2 border-t">
            {job.history.map((h, i) => (
              <div key={i} className="text-xs text-slate-600">
                <span className="font-semibold text-[#0B1F3A]">{h.action}</span> • {h.by} ({h.time})
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TechSchedulePage() {
  const { state } = useTech();
  const [view, setView] = useState('Daily');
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
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
        <p className="text-xs font-semibold text-slate-500 uppercase">{view} Appointments</p>
        {state.jobs.map((j) => (
          <div key={j.id} className="p-4 rounded-xl border border-slate-200 flex justify-between items-center text-sm">
            <div>
              <p className="font-bold text-[#0B1F3A]">{j.appointment}</p>
              <p className="text-xs text-slate-600">{j.vehicle} • {j.customerName}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold">{j.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
