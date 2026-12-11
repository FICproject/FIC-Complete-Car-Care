import { useState } from 'react';
import { StoreProduct } from '../../types/portal';

interface EquipmentVisualProps {
  product: Pick<StoreProduct, 'name' | 'sku' | 'imageUrl' | 'visualType' | 'brand'>;
  className?: string;
}

export function EquipmentVisual({ product, className = 'h-44 w-full' }: EquipmentVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200/70 p-4 ${className}`}
    >
      {/* Subtle engineering blueprint grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #CBD5E1 1px, transparent 1px), linear-gradient(to bottom, #CBD5E1 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="relative z-10 flex flex-col items-center">
        {product.visualType === 'vacuum' && (
          <svg width="84" height="84" viewBox="0 0 84 84" fill="none" aria-hidden="true">
            <rect x="24" y="24" width="36" height="40" rx="5" fill="#0B2545" />
            <rect x="28" y="16" width="28" height="10" rx="3" fill="#D97706" />
            <path d="M35 16V12H49V16" stroke="#0B2545" strokeWidth="3" strokeLinecap="round" />
            <circle cx="30" cy="68" r="5" fill="#334155" />
            <circle cx="54" cy="68" r="5" fill="#334155" />
            <path d="M60 36C68 36 72 42 72 52V64" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="31" y="34" width="22" height="18" rx="2" fill="#1E3A5F" />
          </svg>
        )}
        {product.visualType === 'diagnostics' && (
          <svg width="84" height="84" viewBox="0 0 84 84" fill="none" aria-hidden="true">
            <rect x="14" y="18" width="56" height="42" rx="6" fill="#0B2545" />
            <rect x="20" y="24" width="44" height="28" rx="2" fill="#F8FAFC" />
            <path d="M24 41L31 35L38 43L46 31L54 38L60 33" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="34" y="60" width="16" height="8" rx="2" fill="#334155" />
            <circle cx="42" cy="56" r="1.8" fill="#94A3B8" />
          </svg>
        )}
        {product.visualType === 'toolkit' && (
          <svg width="84" height="84" viewBox="0 0 84 84" fill="none" aria-hidden="true">
            <rect x="16" y="26" width="52" height="38" rx="4" fill="#0B2545" />
            <path d="M32 26V20C32 18.8954 32.8954 18 34 18H50C51.1046 18 52 18.8954 52 20V26" stroke="#D97706" strokeWidth="3" />
            <line x1="16" y1="39" x2="68" y2="39" stroke="#1E3A5F" strokeWidth="2" />
            <line x1="16" y1="51" x2="68" y2="51" stroke="#1E3A5F" strokeWidth="2" />
            <rect x="36" y="31" width="12" height="3" rx="1.5" fill="#D97706" />
            <rect x="36" y="43" width="12" height="3" rx="1.5" fill="#94A3B8" />
            <rect x="36" y="55" width="12" height="3" rx="1.5" fill="#94A3B8" />
          </svg>
        )}
        {product.visualType === 'chemical' && (
          <svg width="84" height="84" viewBox="0 0 84 84" fill="none" aria-hidden="true">
            <rect x="22" y="28" width="22" height="40" rx="4" fill="#0B2545" />
            <rect x="27" y="18" width="12" height="10" rx="2" fill="#D97706" />
            <rect x="26" y="38" width="14" height="16" rx="1.5" fill="#F8FAFC" />
            <rect x="48" y="34" width="18" height="34" rx="4" fill="#1E3A5F" />
            <rect x="52" y="26" width="10" height="8" rx="2" fill="#94A3B8" />
            <path d="M33 42L36 47H30L33 42Z" fill="#D97706" />
          </svg>
        )}
        {(product.visualType === 'pressure_washer' || product.visualType === 'polisher') && (
          <svg width="84" height="84" viewBox="0 0 84 84" fill="none" aria-hidden="true">
            <rect x="20" y="22" width="44" height="38" rx="5" fill="#0B2545" />
            <circle cx="42" cy="41" r="11" stroke="#D97706" strokeWidth="3.5" />
            <circle cx="42" cy="41" r="4" fill="#F8FAFC" />
            <rect x="26" y="60" width="32" height="6" rx="3" fill="#334155" />
          </svg>
        )}
        <span className="mt-2 font-mono text-[11px] font-medium tracking-wide text-slate-500">
          {product.sku}
        </span>
      </div>
    </div>
  );
}
