import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Clock,
  Camera,
  BarChart3,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { api } from '@cccp/shared-ui';
import { DashboardLayout } from '@cccp/shared-ui';
import { StatusBadge } from '@cccp/shared-ui';

const NAV = [
  { label: 'Dashboard', path: '/service-sup/dashboard', icon: LayoutDashboard },
  { label: 'SLA Board', path: '/service-sup/sla', icon: Clock },
  { label: 'QC Photo Queue', path: '/service-sup/qc', icon: Camera },
  { label: 'Technician Scorecard', path: '/service-sup/scorecard', icon: BarChart3 },
];

export function ServiceSupPortal() {
  const [bookings, setBookings] = useState([]);
  const [selectedQc, setSelectedQc] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [msg, setMsg] = useState('');

  const loadBookings = async () => {
    try {
      const res = await api.get('/bookings');
      setBookings(res.data?.bookings || []);
    } catch (err) {
      setMsg(err.message);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleQcDecision = async (bookingId, decision) => {
    await api.patch(`/bookings/${bookingId}/qc-review`, {
      decision,
      serviceSupRemarks: remarks || (decision === 'approve' ? 'QC Approved' : 'Please rework and re-upload After photo'),
    });
    setMsg(`Booking QC ${decision === 'approve' ? 'Approved' : 'Rejected for Rework'}.`);
    setSelectedQc(null);
    setRemarks('');
    loadBookings();
  };

  const handleEscalate = async (b) => {
    await api.post('/reports', {
      targetType: 'booking',
      targetId: b._id,
      targetLabel: `${b.bookingCode} (${b.franchiseId?.garageName || 'Garage'})`,
      issueCategory: 'SLA Breach / Delay',
      description: `Escalated by Service Supervisor for booking ${b.bookingCode}.`,
    });
    setMsg(`Escalation report for ${b.bookingCode} sent to Main Admin.`);
  };

  const qcQueue = bookings.filter((b) => b.status === 'qc_pending');
  const now = Date.now();

  return (
    <DashboardLayout navItems={NAV} title="Service Supervisor Portal (SLA & Technician QC)">
      {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>}

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">ACTIVE SERVICES</div>
          <div className="text-2xl font-extrabold mt-1">{bookings.filter((b) => b.status !== 'delivered').length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">AWAITING QC AUDIT</div>
          <div className="text-2xl font-extrabold text-purple-700 mt-1">{qcQueue.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">OVERDUE (SLA BREACH)</div>
          <div className="text-2xl font-extrabold text-red-600 mt-1">
            {bookings.filter((b) => !['completed', 'delivered'].includes(b.status) && new Date(b.slaDeadline).getTime() < now).length}
          </div>
        </div>
      </div>

      {/* QC Photo Inspector */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm mb-6">
        <h2 className="font-bold text-base text-slate-900 mb-3 flex items-center gap-2">
          <Camera size={18} strokeWidth={1.75} className="text-[#0F294A]" />
          <span>Photographic Quality Check (QC) Queue ({qcQueue.length})</span>
        </h2>

        {qcQueue.length === 0 ? (
          <p className="text-sm text-slate-500">No jobs currently awaiting QC inspection.</p>
        ) : (
          <div className="space-y-4">
            {qcQueue.map((b) => (
              <div key={b._id} className="p-4 rounded-xl border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm">{b.bookingCode} • {b.vehicleSnapshot?.registrationNumber}</span>
                    <span className="text-xs text-slate-500 ml-2">Tech: {b.assignedTechId?.name} • {b.franchiseId?.garageName}</span>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="border border-slate-200 rounded-lg p-2 bg-slate-50">
                    <div className="text-xs font-bold text-slate-600 mb-1.5">BEFORE PHOTO</div>
                    <img src={b.beforePhotoUrl || 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=600&q=80'} alt="Before" className="w-full h-44 object-cover rounded" />
                  </div>
                  <div className="border border-slate-200 rounded-lg p-2 bg-slate-50">
                    <div className="text-xs font-bold text-slate-600 mb-1.5">AFTER PHOTO</div>
                    <img src={b.afterPhotoUrl || 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=600&q=80'} alt="After" className="w-full h-44 object-cover rounded" />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <input
                    value={selectedQc === b._id ? remarks : ''}
                    onChange={(e) => { setSelectedQc(b._id); setRemarks(e.target.value); }}
                    placeholder="QC Remarks (Required if rejecting for rework)"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    onClick={() => handleQcDecision(b._id, 'reject')}
                    className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <XCircle size={15} strokeWidth={1.75} />
                    <span>Reject & Request Rework</span>
                  </button>
                  <button
                    onClick={() => handleQcDecision(b._id, 'approve')}
                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={15} strokeWidth={1.75} />
                    <span>Approve Quality</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Traffic-Light SLA Monitor */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-bold text-base text-slate-900 mb-3">Traffic-Light SLA Service Monitor</h2>
        <div className="space-y-2">
          {bookings.map((b) => {
            const overdue = !['completed', 'delivered'].includes(b.status) && new Date(b.slaDeadline).getTime() < now;
            return (
              <div key={b._id} className="p-3 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2.5">
                  <span className={`w-3 h-3 rounded-full ${overdue ? 'bg-red-600' : 'bg-emerald-500'}`} />
                  <span className="font-bold">{b.bookingCode}</span>
                  <span className="text-slate-600">{b.franchiseId?.garageName} • {b.serviceMode.replace('_', ' ')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={b.status} />
                  <button
                    onClick={() => handleEscalate(b)}
                    className="px-3 py-1.5 rounded bg-slate-100 hover:bg-red-50 text-red-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <AlertTriangle size={13} strokeWidth={1.75} />
                    <span>Report Admin</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}
