/**
 * Authentication Service
 * Handles user sign in, registration, session checks, and token management.
 */

import { request } from './apiClient';

export const DEMO_CREDENTIALS = {
  username: 'admin',
  password: 'admin',
};

export const authService = {
  getDemoCredentials() {
    return DEMO_CREDENTIALS;
  },

  async login({ username, password }) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  async register(userData) {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  async getMe() {
    return request('/auth/me');
  },

  async logout() {
    try {
      await request('/auth/logout', { method: 'POST' });
    } catch (_) {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('gh-token');
      localStorage.removeItem('gh-auth');
      localStorage.removeItem('gh-user');
    }
  },

  isAuthenticated() {
    return Boolean(localStorage.getItem('gh-token'));
  },
};

export default authService;
