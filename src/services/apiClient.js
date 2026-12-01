/**
 * API Client
 * Centralized HTTP request client with Bearer authorization and error handling.
 */

const DEFAULT_API_BASE = import.meta.env.PROD
  ? 'https://greenhive.onrender.com/api'
  : '/api';
const RAW_API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API_BASE).trim();
export const API_BASE_URL = RAW_API_BASE.replace(/\/+$/, '');

export function getSocketBaseUrl() {
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    return API_BASE_URL.replace(/\/api$/i, '');
  }
  return window.location.origin;
}

/**
 * Standard HTTP request wrapper
 * @param {string} endpoint - API path (e.g. '/auth/login')
 * @param {RequestInit} options - fetch options
 */
export async function request(endpoint, options = {}) {
  const token = localStorage.getItem('gh-token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      if (res.status === 401 && !cleanEndpoint.startsWith('/auth/login') && !cleanEndpoint.startsWith('/auth/register')) {
        localStorage.removeItem('gh-token');
        localStorage.removeItem('gh-auth');
        localStorage.removeItem('gh-user');
        window.dispatchEvent(new CustomEvent('gh-unauthorized'));
      }

      const message = data?.message || data?.error || `Request failed with status ${res.status}`;
      const err = new Error(message);
      err.status = res.status;
      err.data = data;
      // Mark as offline only when backend is unreachable or proxy fails
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        err.isOffline = true;
      }
      throw err;
    }

    return data;
  } catch (err) {
    if (err.isOffline || err.status) {
      throw err;
    }
    if (
      err.name === 'TypeError' ||
      err.message?.includes('fetch') ||
      err.message?.includes('Failed to fetch') ||
      err.message?.includes('NetworkError')
    ) {
      const offlineErr = new Error(
        `Backend server unreachable at ${API_BASE_URL}. Please check your connection or try again in a moment.`
      );
      offlineErr.isOffline = true;
      offlineErr.status = 0;
      throw offlineErr;
    }
    throw err;
  }
}

export default request;
