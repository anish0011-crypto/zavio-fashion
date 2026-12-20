import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('zavio_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.method === 'get') {
    config.params = { ...(config.params || {}), _t: Date.now() };
  }
  return config;
});

export const notifyCatalogUpdated = () => {
  try {
    localStorage.setItem('zavio_catalog_sync', String(Date.now()));
    window.dispatchEvent(new Event('zavio-catalog-updated'));
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('zavio_catalog_channel');
      bc.postMessage({ type: 'CATALOG_UPDATED', at: Date.now() });
      bc.close();
    }
  } catch {
    // Ignore storage/channel errors
  }
};

export const formatPrice = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export default api;
