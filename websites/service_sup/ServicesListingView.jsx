import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api, portalRealtime } from '@cccp/shared-ui';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  RefreshCw,
  Search,
  Wrench,
  X,
  XCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const STATUS_TABS = [
  { key: 'All', label: 'All Services' },
  { key: 'Pending', label: 'Pending Approval' },
  { key: 'Approved', label: 'Approved' },
  { key: 'Rejected', label: 'Rejected' },
  { key: 'Draft', label: 'Draft' },
];

const PAGE_SIZE = 10;

export function ServicesListingView() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [selectedService, setSelectedService] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState('');

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/services/admin');
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res?.data?.data) ? res.data.data : [];
      setServices(list);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load services from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
    const unsubSvc = portalRealtime.subscribe('service:updated', loadServices);
    const unsubResync = portalRealtime.onResync(loadServices);
    return () => {
      unsubSvc();
      unsubResync();
    };
  }, [loadServices]);

  const categories = useMemo(() => {
    const set = new Set(services.map((s) => s.category).filter(Boolean));
    return Array.from(set).sort();
  }, [services]);

  const stats = useMemo(() => {
    return {
      total: services.length,
      pending: services.filter((s) => s.approvalStatus === 'Pending').length,
      approved: services.filter((s) => s.approvalStatus === 'Approved').length,
      rejected: services.filter((s) => s.approvalStatus === 'Rejected').length,
    };
  }, [services]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (statusFilter !== 'All' && s.approvalStatus !== statusFilter) return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (q) {
        const franchiseName = s.franchiseId?.workshopName || '';
        const match =
          (s.serviceName || '').toLowerCase().includes(q) ||
          (s.category || '').toLowerCase().includes(q) ||
          franchiseName.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [services, statusFilter, categoryFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredServices.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedServices = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredServices.slice(start, start + PAGE_SIZE);
  }, [filteredServices, currentPage]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, categoryFilter, search]);

  const handleApprove = async (srv) => {
    setActionLoadingId(srv._id);
    setError('');
    setSuccessMsg('');
    try {
      await api.patch(`/services/admin/${srv._id}/approve`);
      setSuccessMsg(`"${srv.serviceName}" approved and published to the Customer Website.`);
      if (selectedService?._id === srv._id) setSelectedService(null);
      await loadServices();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to approve service.');
    } finally {
      setActionLoadingId('');
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setActionLoadingId(rejectTarget._id);
    setError('');
    setSuccessMsg('');
    try {
      await api.patch(`/services/admin/${rejectTarget._id}/reject`, {
        reason: rejectReason.trim() || 'Does not meet CCCP service guidelines',
      });
      setSuccessMsg(`"${rejectTarget.serviceName}" was rejected.`);
      setRejectTarget(null);
      setRejectReason('');
      if (selectedService?._id === rejectTarget._id) setSelectedService(null);
      await loadServices();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to reject service.');
    } finally {
      setActionLoadingId('');
    }
  };

  const statusBadge = (status) => {
    if (status === 'Approved') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" /> Approved
        </span>
      );
    }
    if (status === 'Pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3.5 h-3.5" /> Pending Approval
        </span>
      );
    }
    if (status === 'Rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
          <XCircle className="w-3.5 h-3.5" /> Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
        {status || 'Draft'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Services</p>
          <p className="text-2xl font-bold text-slate-900 mt-2">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Approval</p>
          <p className="text-2xl font-bold text-amber-600 mt-2">{stats.pending}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Approved</p>
          <p className="text-2xl font-bold text-emerald-600 mt-2">{stats.approved}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Rejected</p>
          <p className="text-2xl font-bold text-red-600 mt-2">{stats.rejected}</p>
        </div>
      </div>

      {/* Feedback Banners */}
      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  statusFilter === tab.key
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={loadServices}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service name, category, or franchise..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white text-slate-700"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading franchise services...</div>
        ) : paginatedServices.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Wrench className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-900">No services found</p>
            <p className="text-xs text-slate-500">No franchise service submissions match the current filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3 w-12">S.NO</th>
                  <th className="py-3 px-3">Service Name</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Franchise</th>
                  <th className="py-3 px-3">Price</th>
                  <th className="py-3 px-3">Submitted</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {paginatedServices.map((srv, idx) => {
                  const busy = actionLoadingId === srv._id;
                  return (
                    <tr key={srv._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 text-slate-500 font-medium tabular-nums">
                        {(currentPage - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900">{srv.serviceName}</td>
                      <td className="py-3 px-3 text-slate-600">{srv.category}</td>
                      <td className="py-3 px-3 text-slate-700">
                        {srv.franchiseId?.workshopName || 'Franchise'}
                        {srv.franchiseId?.city ? (
                          <span className="text-xs text-slate-400 block">{srv.franchiseId.city}</span>
                        ) : null}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">₹{Number(srv.price || 0).toLocaleString('en-IN')}</td>
                      <td className="py-3 px-3 text-xs text-slate-500">
                        {srv.createdAt ? new Date(srv.createdAt).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td className="py-3 px-3">{statusBadge(srv.approvalStatus)}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedService(srv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" /> View
                          </button>
                          {srv.approvalStatus !== 'Approved' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleApprove(srv)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                          )}
                          {srv.approvalStatus !== 'Rejected' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setRejectTarget(srv);
                                setRejectReason('');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredServices.length > PAGE_SIZE && (
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
            <span>
              Page {currentPage} of {totalPages} ({filteredServices.length} services)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View Details Modal */}
      {selectedService && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedService.serviceName}</h3>
                <p className="text-xs text-slate-500">
                  {selectedService.category} • {selectedService.franchiseId?.workshopName || 'Franchise'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm text-slate-700">
              {selectedService.serviceImage && (
                <div className="pb-2">
                  <img
                    src={selectedService.serviceImage}
                    alt={selectedService.serviceName}
                    className="w-full max-h-48 object-cover rounded-xl border border-slate-200"
                  />
                </div>
              )}
              <p><strong>Price:</strong> ₹{Number(selectedService.price || 0).toLocaleString('en-IN')}</p>
              <p><strong>Duration:</strong> {selectedService.estimatedDuration || `${selectedService.estimatedDurationMins || 90} mins`}</p>
              <p><strong>Vehicle Type:</strong> {selectedService.vehicleType || 'Four Wheeler'}</p>
              <p><strong>Status:</strong> {selectedService.approvalStatus}</p>
              {selectedService.description && (
                <p><strong>Description:</strong> {selectedService.description}</p>
              )}
              {Array.isArray(selectedService.supportingDocuments) && selectedService.supportingDocuments.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <p className="font-semibold text-slate-800 text-xs">Supporting Documents</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedService.supportingDocuments.map((doc, idx) => (
                      <div key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <span className="font-medium text-slate-700 truncate max-w-[180px]">{doc.name}</span>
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
                </div>
              )}
              {selectedService.rejectionReason && (
                <p className="text-red-600"><strong>Rejection Reason:</strong> {selectedService.rejectionReason}</p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              {selectedService.approvalStatus !== 'Approved' && (
                <button
                  type="button"
                  onClick={() => handleApprove(selectedService)}
                  disabled={actionLoadingId === selectedService._id}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  Approve Service
                </button>
              )}
              {selectedService.approvalStatus !== 'Rejected' && (
                <button
                  type="button"
                  onClick={() => {
                    setRejectTarget(selectedService);
                    setRejectReason('');
                  }}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                >
                  Reject Service
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleRejectSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Reject Service</h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Provide a reason for rejecting <strong>{rejectTarget.serviceName}</strong>:
            </p>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Pricing or description does not meet CCCP guidelines"
              className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoadingId === rejectTarget._id}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
