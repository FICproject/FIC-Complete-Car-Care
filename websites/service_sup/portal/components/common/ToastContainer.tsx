import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';

export function ToastContainer() {
  const { toasts, dismissToast } = usePortal();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-lg"
        >
          <div className="flex items-start gap-2.5">
            {t.type === 'success' && (
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" strokeWidth={1.75} />
            )}
            {t.type === 'warning' && (
              <AlertTriangle className="mt-0.5 h-4 w-4 text-[#D97706] shrink-0" strokeWidth={1.75} />
            )}
            {t.type === 'info' && (
              <Info className="mt-0.5 h-4 w-4 text-[#0B2545] shrink-0" strokeWidth={1.75} />
            )}
            <div>
              <div className="text-xs font-semibold text-slate-900">{t.title}</div>
              {t.detail && <div className="mt-0.5 text-xs text-slate-600">{t.detail}</div>}
            </div>
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      ))}
    </div>
  );
}
