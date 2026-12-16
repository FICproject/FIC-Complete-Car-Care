import React from 'react';
import { STATUS_STYLES } from '@cccp/design-tokens';

const SEMANTIC_MAP = {
  verified: { bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0', label: 'Verified' },
  completed: { bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0', label: 'Completed' },
  delivered: { bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0', label: 'Delivered' },
  policy_issued: { bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0', label: 'Policy Issued' },
  paid: { bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0', label: 'Paid' },
  dispatched: { bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0', label: 'Dispatched' },
  resolved: { bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0', label: 'Resolved' },
  active: { bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0', label: 'Active' },
  approved: { bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0', label: 'Approved' },

  pending: { bg: '#FFFBEB', text: '#92400E', border: '#FDE68A', label: 'Pending' },
  qc_pending: { bg: '#FFFBEB', text: '#92400E', border: '#FDE68A', label: 'QC Pending' },
  holding_window: { bg: '#FFFBEB', text: '#92400E', border: '#FDE68A', label: 'Holding Window' },
  pending_verification: { bg: '#FFFBEB', text: '#92400E', border: '#FDE68A', label: 'Pending Verification' },
  approved_pending_payout: { bg: '#FFFBEB', text: '#92400E', border: '#FDE68A', label: 'Pending Payout' },

  assigned: { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE', label: 'Assigned' },
  in_progress: { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE', label: 'In Progress' },
  quoted: { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE', label: 'Quoted' },
  contacted: { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE', label: 'Contacted' },
  ready_for_dispatch: { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE', label: 'Ready to Dispatch' },
  ready_for_payout: { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE', label: 'Ready for Payout' },
  new: { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE', label: 'New' },

  rejected: { bg: '#FEF2F2', text: '#991B1B', border: '#FECACA', label: 'Rejected' },
  rework_required: { bg: '#FEF2F2', text: '#991B1B', border: '#FECACA', label: 'Rework Required' },
  qc_rejected: { bg: '#FEF2F2', text: '#991B1B', border: '#FECACA', label: 'QC Rejected' },
  escalated: { bg: '#FEF2F2', text: '#991B1B', border: '#FECACA', label: 'Escalated' },
  open: { bg: '#FEF2F2', text: '#991B1B', border: '#FECACA', label: 'Open' },
  suspended: { bg: '#FFFBEB', text: '#B45309', border: '#FCD34D', label: 'Suspended' },
  dismissed: { bg: '#FEF2F2', text: '#991B1B', border: '#FCA5A5', label: 'Dismissed' },
  cancelled: { bg: '#F8FAFC', text: '#475569', border: '#CBD5E1', label: 'Cancelled' },
};

export function StatusBadge({ status, labelOverride }) {
  const key = String(status || '').toLowerCase();
  const tokenFallback = STATUS_STYLES[status];
  const style = SEMANTIC_MAP[key] || {
    bg: tokenFallback?.bg || '#F8FAFC',
    text: tokenFallback?.text || '#334155',
    border: '#E2E8F0',
    label: tokenFallback?.label || String(status || 'Unknown').replace(/_/g, ' '),
  };

  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-tight whitespace-nowrap border capitalize"
      style={{
        backgroundColor: style.bg,
        color: style.text,
        borderColor: style.border,
      }}
    >
      {labelOverride || style.label}
    </span>
  );
}
