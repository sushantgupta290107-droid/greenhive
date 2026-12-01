/**
 * Recycling & Community Impact Service
 * Handles dropoff logging, impact statistics, food share meals, and waste sorting guide data.
 */

import { request } from './apiClient';

export const recyclingService = {
  async logRecycling(data) {
    return request('/recycling/log', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getStats() {
    return request('/recycling/stats');
  },

  async claimMeal() {
    return request('/recycling/claim-meal', { method: 'POST' });
  },

  async getSortingCategories() {
    const res = await request('/recycling/materials');
    if (Array.isArray(res)) return res;
    if (res?.categories) return res.categories;
    return [];
  },

  async getEcoTips() {
    const res = await request('/recycling/tips');
    return Array.isArray(res) ? res : [];
  },
};

export default recyclingService;
