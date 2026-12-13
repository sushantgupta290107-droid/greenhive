/**
 * API Client
 * Centralized HTTP request client with Bearer authorization, cold-start tracking, and error handling.
 */

const DEFAULT_API_BASE = import.meta.env.PROD
  ? 'https://greenhive.onrender.com/api'
  : '/api';
const RAW_API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API_BASE).trim();
export const API_BASE_URL = RAW_API_BASE.replace(/\/+$/, '');

let currentServerStatus = 'checking'; // 'checking' | 'waking' | 'awake'
const statusListeners = new Set();

function emitServerStatus(status) {
  if (currentServerStatus === status) return;
  currentServerStatus = status;
  statusListeners.forEach(fn => {
    try {
      fn(status);
    } catch (err) {
      console.warn('Status listener error:', err);
    }
  });
}

export function getServerStatus() {
  return currentServerStatus;
}

export function subscribeServerStatus(fn) {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
}

export function getSocketBaseUrl() {
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    return API_BASE_URL.replace(/\/api$/i, '');
  }
  return window.location.origin;
}

export async function pingServer() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${API_BASE_URL}/ping`, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      emitServerStatus('awake');
      return true;
    }
  } catch (_) {
    clearTimeout(timer);
  }
  emitServerStatus('waking');
  return false;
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

  const slowTimer = setTimeout(() => {
    if (currentServerStatus !== 'awake') {
      emitServerStatus('waking');
    }
  }, 2500);

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });
    clearTimeout(slowTimer);

    if (res.status < 500) {
      emitServerStatus('awake');
    }

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      if (res.status === 401 && !cleanEndpoint.startsWith('/auth/login') && !cleanEndpoint.startsWith('/auth/register')) {
        localStorage.removeItem('gh-token');
        localStorage.removeItem('gh-auth');
        localStorage.removeItem('gh-user');
        window.dispatchEvent(new CustomEvent('gh-unauthorized'));
      }

      if (res.status === 502 || res.status === 503 || res.status === 504) {
        emitServerStatus('waking');
      }

      const message = data?.message || data?.error || `Request failed with status ${res.status}`;
      const err = new Error(message);
      err.status = res.status;
      err.data = data;
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        err.isOffline = true;
      }
      throw err;
    }

    return data;
  } catch (err) {
    clearTimeout(slowTimer);
    if (err.isOffline || err.status) {
      throw err;
    }
    if (
      err.name === 'TypeError' ||
      err.message?.includes('fetch') ||
      err.message?.includes('Failed to fetch') ||
      err.message?.includes('NetworkError')
    ) {
      emitServerStatus('waking');
      const offlineErr = new Error(
        `Backend server is waking up at ${API_BASE_URL}. Please wait ~30 seconds and try again.`
      );
      offlineErr.isOffline = true;
      offlineErr.status = 0;
      throw offlineErr;
    }
    throw err;
  }
}

export default request;
