import axios from 'axios';

export const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fic_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status;
    const message = err.response?.data?.message || err.message || 'Request failed';
    const requestUrl = err.config?.url || '';
    const isAuthFailure =
      status === 401 ||
      (status === 403 && message.includes('Account inactive or not found'));
    if (isAuthFailure) {
      const reason = `Session ended (${status}) while calling ${requestUrl || 'API'}: ${message}. Please sign in again.`;
      console.warn('[API Auth]', reason);
      try {
        sessionStorage.setItem('fic_logout_reason', reason);
      } catch {
        // ignore storage restrictions
      }
      localStorage.removeItem('fic_token');
      localStorage.removeItem('fic_user');
      localStorage.removeItem('fic_franchise');
      localStorage.removeItem('fic_kyc');
      const prefixMatch = window.location.pathname.match(/^\/(admin-portal|franchise-portal|technician-portal)/);
      const loginPath = prefixMatch ? `${prefixMatch[0]}/login` : '/login';
      if (window.location.pathname !== loginPath) {
        window.location.href = loginPath;
      }
    }
    return Promise.reject(new Error(message));
  }
);
