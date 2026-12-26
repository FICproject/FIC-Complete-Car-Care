import React, { useEffect, useState, useCallback } from 'react';
import {
  Wrench,
  Plus,
  Search,
  Edit3,
  Trash2,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  X,
  Upload,
  FileText,
  Download,
  Eye,
  Image as ImageIcon,
} from 'lucide-react';
import { franchiseRealtime } from '../services/realtime.js';

const API_BASE = '/api/v1';

function getToken() {
  return (
    sessionStorage.getItem('cccp_franchise_session_v2') ||
    localStorage.getItem('cccp_franchise_token') ||
    localStorage.getItem('token') ||
    ''
  );
}

const FALLBACK_MASTER_CATALOG = [
  {
    _id: '6b1bc719bb5b9315962dbf9f',
    serviceName: 'Complete 40-Point Periodic Service',
    categoryName: 'Periodic Car Maintenance',
    basePrice: 2499,
    estimatedDurationMins: 150,
    description: 'Synthetic engine oil replacement, oil/air filter change, brake inspection, and fluid top-up.',
  },
  {
    _id: '6b1bc719bb5b9315962dbf9e',
    serviceName: 'Deep Foam Wash & Interior Vacuuming',
    categoryName: 'Foam & Interior Detailing',
    basePrice: 799,
    estimatedDurationMins: 60,
    description: 'Snow foam exterior wash, interior deep vacuuming, dashboard dressing, and alloy cleaning.',
  },
  {
    _id: '6b1bc719bb5b9315962dbfa1',
    serviceName: 'AC Gas Top-Up & Cooling Audit',
    categoryName: 'AC, Battery & Mechanical',
    basePrice: 1199,
    estimatedDurationMins: 90,
    description: 'AC refrigerant recharge, compressor pressure test, and cabin filter cleaning.',
  },
  {
    _id: '6b1bc719bb5b9315962dbfa0',
    serviceName: '9H Ceramic Paint Protection',
    categoryName: 'Ceramic & PPF Protection',
    basePrice: 9999,
    estimatedDurationMins: 360,
    description: 'Multi-stage paint correction followed by 9H hydrophobic ceramic coating.',
  },
];

export function ServiceManagementPage() {
  const [services, setServices] = useState([]);
  const [masterCatalog, setMasterCatalog] = useState(FALLBACK_MASTER_CATALOG);
  const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [serviceImageFile, setServiceImageFile] = useState(null);
  const [serviceImagePreview, setServiceImagePreview] = useState('');
  const [supportingDocs, setSupportingDocs] = useState([]);
  const [existingDocs, setExistingDocs] = useState([]);
  const [isDraggingImage, setIsDraggingImage] = useState(false);

  const [form, setForm] = useState({
    masterServiceId: '',
    isNewServiceRequest: false,
    serviceName: '',
    category: 'Periodic Maintenance',
    description: '',
    price: '',
    vehicleType: 'Four Wheeler',
    estimatedDuration: '90 mins',
    serviceImage: '',
    availability: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = getToken();
      const [frRes, masterRes] = await Promise.all([
        fetch(`${API_BASE}/services/franchise`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
        fetch(`${API_BASE}/services/master`),
      ]);
      const frJson = await frRes.json().catch(() => null);
      const masterJson = await masterRes.json().catch(() => null);
      if (frRes.ok && frJson?.success) {
        setServices(frJson.data?.services || []);
        setStats(frJson.data?.stats || { total: 0, active: 0, pending: 0, inactive: 0 });
      }
      if (masterRes.ok && masterJson?.success) {
        setMasterCatalog(masterJson.data || []);
      }
    } catch {
      setError('Unable to load services from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const unsub = franchiseRealtime.subscribe('service:updated', () => {
      loadData();
    });
    return () => unsub();
  }, [loadData]);

  const resetUploadState = () => {
    setServiceImageFile(null);
    setServiceImagePreview('');
    setSupportingDocs([]);
    setExistingDocs([]);
    setUploadProgress(0);
    setModalError('');
  };

  const openAdd = () => {
    setEditing(null);
    resetUploadState();
    setForm({
      masterServiceId: '',
      isNewServiceRequest: false,
      serviceName: '',
      category: 'Periodic Maintenance',
      description: '',
      price: '',
      vehicleType: 'Four Wheeler',
      estimatedDuration: '90 mins',
      serviceImage: '',
      availability: true,
    });
    setModalOpen(true);
  };

  const openEdit = (srv) => {
    setEditing(srv);
    resetUploadState();
    setExistingDocs(Array.isArray(srv.supportingDocuments) ? srv.supportingDocuments : []);
    setForm({
      masterServiceId: srv.masterServiceId || '',
      isNewServiceRequest: Boolean(srv.isNewServiceRequest),
      serviceName: srv.serviceName,
      category: srv.category,
      description: srv.description || '',
      price: String(srv.price),
      vehicleType: srv.vehicleType || 'Four Wheeler',
      estimatedDuration: srv.estimatedDuration || '90 mins',
      serviceImage: srv.serviceImage || '',
      availability: Boolean(srv.availability),
    });
    setModalOpen(true);
  };

  const handleSelectMaster = (id) => {
    const m = masterCatalog.find((x) => x._id === id);
    if (!m) {
      setForm((p) => ({ ...p, masterServiceId: '' }));
      return;
    }
    setForm((p) => ({
      ...p,
      masterServiceId: m._id,
      isNewServiceRequest: false,
      serviceName: m.serviceName,
      category: m.categoryName,
      description: m.description || '',
      price: String(m.basePrice || ''),
      estimatedDuration: `${m.estimatedDurationMins || 90} mins`,
    }));
  };

  const handleImageFileSelect = (file) => {
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!validTypes.includes(file.type) && !['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
      setModalError('Service image must be JPG, JPEG, PNG, or WEBP.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setModalError('Service image must be smaller than 10 MB.');
      return;
    }
    setModalError('');
    setServiceImageFile(file);
    setServiceImagePreview(URL.createObjectURL(file));
  };

  const handleDocsSelect = (fileList) => {
    const files = Array.from(fileList || []);
    const validExts = ['pdf', 'jpg', 'jpeg', 'png', 'xls', 'xlsx'];
    const accepted = [];
    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (!validExts.includes(ext)) {
        setModalError(`Unsupported file "${file.name}". Allowed: PDF, JPG, JPEG, PNG, XLS, XLSX.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        setModalError(`"${file.name}" exceeds the 10 MB size limit.`);
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length > 0) {
      setModalError('');
      setSupportingDocs((prev) => [...prev, ...accepted]);
    }
  };

  const formatFileSize = (bytes = 0) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleSubmit = async (isDraft = false) => {
    if (!form.serviceName.trim() || !form.category.trim() || form.price === '' || Number(form.price) < 0) {
      setModalError('Service Name, Category, and a valid Price are required.');
      return;
    }
    setSaving(true);
    setError('');
    setModalError('');
    setUploadProgress(0);
    try {
      const token = getToken();
      const url = editing ? `${API_BASE}/services/franchise/${editing._id}` : `${API_BASE}/services/franchise`;
      const method = editing ? 'PATCH' : 'POST';

      const fd = new FormData();
      fd.append('masterServiceId', form.masterServiceId || '');
      fd.append('isNewServiceRequest', String(Boolean(form.isNewServiceRequest)));
      fd.append('serviceName', form.serviceName.trim());
      fd.append('category', form.category.trim());
      fd.append('description', form.description || '');
      fd.append('price', String(Number(form.price)));
      fd.append('vehicleType', form.vehicleType || 'Four Wheeler');
      fd.append('estimatedDuration', form.estimatedDuration || '90 mins');
      fd.append('serviceImage', form.serviceImage || '');
      fd.append('availability', String(Boolean(form.availability)));
      fd.append('isDraft', String(Boolean(isDraft)));
      fd.append(
        'resubmit',
        String(Boolean(!isDraft && editing && (editing.approvalStatus === 'Rejected' || editing.approvalStatus === 'Draft')))
      );

      if (editing) {
        fd.append('existingDocuments', JSON.stringify(existingDocs));
      }
      if (serviceImageFile) {
        fd.append('serviceImageFile', serviceImageFile);
      }
      supportingDocs.forEach((doc) => {
        fd.append('supportingDocuments', doc);
      });

      const json = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url, true);
        if (token) {
          xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        }
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
          }
        };
        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText || '{}');
            resolve({ ok: xhr.status >= 200 && xhr.status < 300, parsed });
          } catch {
            resolve({ ok: false, parsed: { message: 'Invalid server response' } });
          }
        };
        xhr.onerror = () => reject(new Error('Network error while saving service.'));
        xhr.send(fd);
      });

      if (!json.ok || !json.parsed?.success) {
        setModalError(json.parsed?.message || 'Failed to save service');
        return;
      }
      setModalOpen(false);
      setSuccessMsg(json.parsed?.message || (isDraft ? 'Service saved as draft.' : 'Service submitted for admin approval.'));
      await loadData();
    } catch (err) {
      setModalError(err?.message || 'Network error while saving service.');
    } finally {
      setSaving(false);
      setUploadProgress(0);
    }
  };

  const toggleAvailability = async (srv) => {
    const token = getToken();
    await fetch(`${API_BASE}/services/franchise/${srv._id}/availability`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ availability: !srv.availability }),
    });
    await loadData();
  };

  const handleDelete = async (srv) => {
    if (!window.confirm(`Delete "${srv.serviceName}"?`)) return;
    const token = getToken();
    await fetch(`${API_BASE}/services/franchise/${srv._id}`, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    await loadData();
  };

  const filtered = services.filter((s) => {
    const matchesSearch =
      !search ||
      s.serviceName.toLowerCase().includes(search.toLowerCase()) ||
      s.category.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'All' || s.approvalStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusBadge = (status) => {
    if (status === 'Approved') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Rejected') return 'bg-red-50 text-red-700 border-red-200';
    if (status === 'Draft') return 'bg-slate-100 text-slate-600 border-slate-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">Service Management</h1>
          <p className="text-sm text-slate-500">Add, price, and manage services offered at your franchise center.</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Service
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Services', value: stats.total, color: 'text-[#0F172A]' },
          { label: 'Active Services', value: stats.active, color: 'text-emerald-600' },
          { label: 'Pending Approval', value: stats.pending, color: 'text-amber-600' },
          { label: 'Inactive Services', value: stats.inactive, color: 'text-slate-500' },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['All', 'Approved', 'Pending', 'Rejected', 'Draft'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                statusFilter === st ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Loading services...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[320px] flex flex-col items-center justify-center text-center p-8">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
            <Wrench className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A]">No Services Found</h2>
          <p className="text-sm text-slate-500 max-w-md mt-1.5">
            Add services from the CCCP master catalog or request a new service for admin approval.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((srv) => (
            <div key={srv._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-[#2563EB]">{srv.category}</span>
                    <h3 className="font-bold text-base text-[#0F172A]">{srv.serviceName}</h3>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadge(srv.approvalStatus)}`}>
                    {srv.approvalStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{srv.description || 'Standard CCCP service'}</p>
                <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-[#0F172A]">
                    ₹{Number(srv.price).toLocaleString('en-IN')}
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200">{srv.estimatedDuration}</span>
                  <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200">{srv.vehicleType}</span>
                </div>
                {srv.approvalStatus === 'Rejected' && srv.rejectionReason && (
                  <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">Reason: {srv.rejectionReason}</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleAvailability(srv)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    srv.availability ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {srv.availability ? 'Available' : 'Unavailable'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(srv)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(srv)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 !mt-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-[#0F172A]">{editing ? 'Edit Service' : 'Add Service'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {!editing && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Select from Master Catalog</label>
                <select
                  value={form.masterServiceId}
                  onChange={(e) => handleSelectMaster(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="">-- Choose Master Service or Enter Custom --</option>
                  {masterCatalog.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.serviceName} ({m.categoryName} • Base ₹{m.basePrice})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Service Name</label>
                <input
                  value={form.serviceName}
                  onChange={(e) => setForm((p) => ({ ...p, serviceName: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  placeholder="e.g. Full Synthetic Oil Change"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  {[
                    ...new Set([
                      'Periodic Maintenance',
                      'Periodic Car Maintenance',
                      'Foam & Interior Detailing',
                      'Ceramic & PPF Protection',
                      'AC, Battery & Mechanical',
                      'Wash & Polish',
                      'Denting & Painting',
                      'Tyre & Wheel Care',
                      'Diagnostics & Electrical',
                      'General Service',
                      ...masterCatalog.map((m) => m.categoryName).filter(Boolean),
                      ...(form.category ? [form.category] : []),
                    ]),
                  ].map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Price (₹)</label>
                <input
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Estimated Duration</label>
                <input
                  value={form.estimatedDuration}
                  onChange={(e) => setForm((p) => ({ ...p, estimatedDuration: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Vehicle Type</label>
                <select
                  value={form.vehicleType}
                  onChange={(e) => setForm((p) => ({ ...p, vehicleType: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="Four Wheeler">Four Wheeler</option>
                  <option value="Two Wheeler">Two Wheeler</option>
                  <option value="Both">Both</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Service Image URL</label>
                <input
                  value={form.serviceImage}
                  onChange={(e) => setForm((p) => ({ ...p, serviceImage: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  placeholder="https://..."
                />
                {form.serviceImage && !serviceImageFile && (
                  <div className="mt-2 flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-slate-50">
                    <img
                      src={form.serviceImage}
                      alt="URL preview"
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-white"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <span className="text-[11px] text-slate-600 truncate">Image URL preview</span>
                  </div>
                )}
              </div>
            </div>

            {/* Option B: Upload Service Image */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Upload Service Image</label>
                {serviceImageFile && form.serviceImage && (
                  <span className="text-[11px] font-medium text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded-full">
                    Uploaded image will be saved (prioritized over URL)
                  </span>
                )}
              </div>

              {!serviceImageFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(true);
                  }}
                  onDragLeave={() => setIsDraggingImage(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(false);
                    handleImageFileSelect(e.dataTransfer.files?.[0]);
                  }}
                  className={`border-2 border-dashed rounded-xl p-4 text-center transition-colors ${
                    isDraggingImage ? 'border-[#2563EB] bg-blue-50/60' : 'border-slate-200 bg-slate-50/60 hover:border-blue-300'
                  }`}
                >
                  <ImageIcon className="w-6 h-6 text-[#2563EB] mx-auto mb-1.5" />
                  <p className="text-xs text-slate-600">
                    Drag & drop an image here, or{' '}
                    <label className="text-[#2563EB] font-semibold cursor-pointer hover:underline">
                      Upload Image
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0])}
                      />
                    </label>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">JPG, JPEG, PNG, WEBP (max 10 MB)</p>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={serviceImagePreview}
                      alt="Uploaded preview"
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] truncate">{serviceImageFile.name}</p>
                      <p className="text-[11px] text-slate-500">{formatFileSize(serviceImageFile.size)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50">
                      Change Image
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0])}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setServiceImageFile(null);
                        setServiceImagePreview('');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-600 hover:bg-red-100"
                    >
                      Remove Image
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>

            {/* Supporting Documents Upload */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Upload Supporting Documents</label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-[#2563EB] text-xs font-semibold cursor-pointer hover:bg-blue-100">
                  <Upload className="w-3.5 h-3.5" />
                  Select Files
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.xls,.xlsx"
                    className="hidden"
                    onChange={(e) => {
                      handleDocsSelect(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <p className="text-[11px] text-slate-400">
                Service Brochure, Price List, Service Details, Product Info (PDF, JPG, JPEG, PNG, XLS, XLSX • max 10 MB each)
              </p>

              {(existingDocs.length > 0 || supportingDocs.length > 0) && (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {existingDocs.map((doc, idx) => (
                    <div
                      key={`${doc.url}-${idx}`}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-[#2563EB] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0F172A] truncate">{doc.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {doc.extension || 'FILE'} • {formatFileSize(doc.size)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#2563EB]"
                          title="Preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={doc.url}
                          download={doc.name}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#2563EB]"
                          title="Download"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setExistingDocs((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {supportingDocs.map((file, idx) => {
                    const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
                    const previewUrl = URL.createObjectURL(file);
                    return (
                      <div
                        key={`${file.name}-${idx}`}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-blue-100 bg-blue-50/40"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-[#2563EB] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F172A] truncate">{file.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {ext} • {formatFileSize(file.size)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={previewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#2563EB]"
                            title="Preview"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setSupportingDocs((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {saving && uploadProgress > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>Uploading...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#2563EB] transition-all" style={{ width: `${uploadProgress}%` }} />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.availability}
                  onChange={(e) => setForm((p) => ({ ...p, availability: e.target.checked }))}
                />
                Available for booking
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSubmit(true)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSubmit(false)}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
                >
                  {saving ? 'Submitting...' : 'Submit for Approval'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
