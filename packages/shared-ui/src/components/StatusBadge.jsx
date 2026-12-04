import React from 'react';
import { STATUS_STYLES } from '@cccp/design-tokens';

export function StatusBadge({ status, labelOverride }) {
  const style = STATUS_STYLES[status] || { bg: '#F1F5F9', text: '#475569', label: status };
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: style.text }} />
      {labelOverride || style.label}
    </span>
  );
}
