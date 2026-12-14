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
    if (status === 401 || (status === 403 && message.includes('Account inactive or not found'))) {
      localStorage.removeItem('fic_token');
      localStorage.removeItem('fic_user');
      localStorage.removeItem('fic_franchise');
      localStorage.removeItem('fic_kyc');
      const prefixMatch = window.location.pathname.match(/^\/(admin-portal|service-sup-portal|insurance-sup-portal|franchise-portal|technician-portal)/);
      const loginPath = prefixMatch ? `${prefixMatch[0]}/login` : '/login';
      if (window.location.pathname !== loginPath) {
        window.location.href = loginPath;
      }
    }
    return Promise.reject(new Error(message));
  }
);
