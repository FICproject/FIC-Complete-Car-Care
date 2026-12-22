declare const globalThis: {
  __FIC_API_BASE_URL__?: string;
  process?: { env?: Record<string, string | undefined> };
};

const DEFAULT_API_BASE_URL = 'https://fic-complete-car-care.onrender.com/api/v1';

export function getApiBaseUrl(): string {
  const override =
    globalThis.__FIC_API_BASE_URL__ ||
    globalThis.process?.env?.API_BASE_URL ||
    globalThis.process?.env?.FIC_API_BASE_URL;
  if (typeof override === 'string' && /^https?:\/\//i.test(override.trim())) {
    return override.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE_URL;
}

export const API_BASE_URL = getApiBaseUrl();

export function getWsBaseUrl(): string {
  const base = API_BASE_URL.replace(/\/api\/v1\/?$/i, '');
  return base.replace(/^http/i, 'ws') + '/ws';
}
