import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, Power, Plus, Wrench } from 'lucide-react';

const API_BASE = '/api/v1';

function getAdminToken() {
  return localStorage.getItem('cccp_admin_token') || localStorage.getItem('token') || '';
}

export function ServiceApprovalPage() {
  const [services, setServices] = useState([]);
  const [master, setMaster] = useState([]);
  const [tab, setTab] = useState('Pending');
  const [loading, setLoading] = useState(true);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [newMaster, setNewMaster] = useState({ serviceName: '', categoryName: 'Periodic Maintenance', basePrice: '', description: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = getAdminToken();
      const [sRes, mRes] = await Promise.all([
        fetch(`${API_BASE}/services/admin`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }),
        fetch(`${API_BASE}/services/master`),
      ]);
      const sJson = await sRes.json().catch(() => null);
      const mJson = await mRes.json().catch(() => null);
      if (sRes.ok && sJson?.success) setServices(sJson.data || []);
      if (mRes.ok && mJson?.success) setMaster(mJson.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const approveService = async (id) => {
    const token = getAdminToken();
    await fetch(`${API_BASE}/services/admin/${id}/approve`, {
      method: 'PATCH',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    await loadData();
  };

  const rejectService = async () => {
    if (!rejecting) return;
    const token = getAdminToken();
    await fetch(`${API_BASE}/services/admin/${rejecting._id}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ reason }),
    });
    setRejecting(null);
    setReason('');
    await loadData();
  };

  const toggleStatus = async (srv) => {
    const token = getAdminToken();
    await fetch(`${API_BASE}/services/admin/${srv._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ isActive: !srv.isActive }),
    });
    await loadData();
  };

  const addMasterService = async (e) => {
    e.preventDefault();
    const token = getAdminToken();
    await fetch(`${API_BASE}/services/admin/master`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ ...newMaster, basePrice: Number(newMaster.basePrice) }),
    });
    setNewMaster({ serviceName: '', categoryName: 'Periodic Maintenance', basePrice: '', description: '' });
    await loadData();
  };

  const filtered = services.filter((s) => {
    if (tab === 'Pending') return s.approvalStatus === 'Pending';
    if (tab === 'Approved') return s.approvalStatus === 'Approved';
    if (tab === 'Rejected') return s.approvalStatus === 'Rejected';
    if (tab === 'Active') return s.approvalStatus === 'Approved' && s.isActive;
    if (tab === 'Inactive') return s.approvalStatus === 'Approved' && !s.isActive;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Service Approval & Master Catalog</h1>
        <p className="text-sm text-slate-500">Review franchise service submissions, approve/reject pricing, and manage master services.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['Pending', 'Approved', 'Rejected', 'Active', 'Inactive', 'Master Catalog'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${
              tab === t ? 'bg-[#0F172A] text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Master Catalog' ? (
        <div className="space-y-4">
          <form onSubmit={addMasterService} className="bg-white rounded-2xl border border-slate-200 p-5 grid sm:grid-cols-4 gap-3">
            <input
              required
              value={newMaster.serviceName}
              onChange={(e) => setNewMaster((p) => ({ ...p, serviceName: e.target.value }))}
              placeholder="Service Name"
              className="px-3 py-2 border border-slate-200 rounded-xl text-sm"
            />
            <input
              required
              value={newMaster.categoryName}
              onChange={(e) => setNewMaster((p) => ({ ...p, categoryName: e.target.value }))}
              placeholder="Category"
              className="px-3 py-2 border border-slate-200 rounded-xl text-sm"
            />
            <input
              required
              type="number"
              value={newMaster.basePrice}
              onChange={(e) => setNewMaster((p) => ({ ...p, basePrice: e.target.value }))}
              placeholder="Base Price (₹)"
              className="px-3 py-2 border border-slate-200 rounded-xl text-sm"
            />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
              <Plus className="w-4 h-4" /> Add Master Service
            </button>
          </form>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {master.map((m) => (
              <div key={m._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
                <span className="text-xs font-semibold text-blue-600">{m.categoryName}</span>
                <h3 className="font-bold text-sm text-[#0F172A]">{m.serviceName}</h3>
                <p className="text-xs text-slate-500">Base Price: ₹{m.basePrice} • {m.estimatedDurationMins} mins</p>
              </div>
            ))}
          </div>
        </div>
      ) : loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Wrench className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="font-semibold text-sm text-[#0F172A]">No {tab.toLowerCase()} services</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <div key={s._id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-blue-600">{s.category}</span>
                  {s.isNewServiceRequest && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-semibold">New Service Request</span>
                  )}
                </div>
                <h3 className="font-bold text-base text-[#0F172A]">{s.serviceName}</h3>
                <p className="text-xs text-slate-500">
                  Franchise: <strong>{s.franchiseId?.workshopName || 'Unknown'}</strong> ({s.franchiseId?.city || ''}) • ₹{s.price} • {s.estimatedDuration} • {s.vehicleType}
                </p>
                {s.serviceImage && (
                  <div className="pt-1">
                    <img
                      src={s.serviceImage}
                      alt={s.serviceName}
                      className="w-24 h-16 rounded-lg object-cover border border-slate-200"
                    />
                  </div>
                )}
                {Array.isArray(s.supportingDocuments) && s.supportingDocuments.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-2">
                    {s.supportingDocuments.map((doc, idx) => (
                      <div key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <span className="font-medium text-slate-700 truncate max-w-[160px]">{doc.name}</span>
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline font-semibold"
                        >
                          Preview
                        </a>
                        <span className="text-slate-300">|</span>
                        <a
                          href={doc.url}
                          download={doc.name}
                          className="text-slate-600 hover:text-blue-600 font-semibold"
                        >
                          Download
                        </a>
                      </div>
                    ))}
                  </div>
                )}
                {s.rejectionReason && <p className="text-xs text-red-600">Rejected: {s.rejectionReason}</p>}
              </div>

              <div className="flex items-center gap-2">
                {s.approvalStatus !== 'Approved' && (
                  <button
                    type="button"
                    onClick={() => approveService(s._id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                )}
                {s.approvalStatus === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => setRejecting(s)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                )}
                {s.approvalStatus === 'Approved' && (
                  <button
                    type="button"
                    onClick={() => toggleStatus(s)}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold ${
                      s.isActive ? 'bg-slate-100 text-slate-700' : 'bg-blue-600 text-white'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" /> {s.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-[#0F172A]">Reject "{rejecting.serviceName}"</h3>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter rejection reason..."
              className="w-full p-3 border border-slate-200 rounded-xl text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejecting(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
              <button type="button" onClick={rejectService} className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold">Confirm Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
