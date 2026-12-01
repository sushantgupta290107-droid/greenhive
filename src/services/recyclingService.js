/**
 * Recycling & Community Impact Service
 * Handles dropoff logging, impact statistics, food share meals, and waste sorting guide data.
 */

import { request } from './apiClient';
import { MOCK_STATS, MOCK_SORTING_CATEGORIES, MOCK_ECO_TIPS } from '../mocks/mockData';

export const recyclingService = {
  /**
   * Log a recycling dropoff or donation
   * @param {{ category?: string, action?: 'recycled' | 'donated' }} data
   * @returns {Promise<{ message: string, user: object, mealsAvailable?: number }>}
   */
  async logRecycling(data) {
    try {
      return await request('/recycling/log', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    } catch (err) {
      if (err.isOffline) {
        console.warn('[recyclingService] Backend offline: Logged recycling action locally.');
        const cached = localStorage.getItem('gh-user');
        const user = cached ? JSON.parse(cached) : {};
        if (data.action === 'donated') {
          user.donated = (user.donated || 0) + 1;
        } else {
          user.recycled = (user.recycled || 0) + 1;
          user.points = (user.points || 0) + 15;
        }
        localStorage.setItem('gh-user', JSON.stringify(user));
        return { message: 'Action recorded locally.', user, mealsAvailable: 8 };
      }
      throw err;
    }
  },

  /**
   * Get community impact metrics (total items recycled, kg CO2 saved, meals available)
   * @returns {Promise<{ mealsAvailable: number, totalRecycled: number, totalCo2SavedKg: number }>}
   */
  async getStats() {
    try {
      return await request('/recycling/stats');
    } catch (err) {
      if (err.isOffline) {
        return MOCK_STATS;
      }
      throw err;
    }
  },

  /**
   * Claim an available community meal
   * @returns {Promise<{ message: string, mealsAvailable: number }>}
   */
  async claimMeal() {
    try {
      return await request('/recycling/claim-meal', { method: 'POST' });
    } catch (err) {
      if (err.isOffline) {
        return { message: 'Meal claimed locally.', mealsAvailable: 7 };
      }
      throw err;
    }
  },

  /**
   * Get sorting categories and guidelines for the interactive Sorting Guide
   * @returns {Promise<Array>}
   */
  async getSortingCategories() {
    try {
      const res = await request('/recycling/materials');
      if (Array.isArray(res) && res.length > 0) return res;
      if (res?.categories) return res.categories;
      return MOCK_SORTING_CATEGORIES;
    } catch (_) {
      return MOCK_SORTING_CATEGORIES;
    }
  },

  /**
   * Get eco-tips list
   * @returns {Promise<Array>}
   */
  async getEcoTips() {
    try {
      const res = await request('/recycling/tips');
      if (Array.isArray(res) && res.length > 0) return res;
      return MOCK_ECO_TIPS;
    } catch (_) {
      return MOCK_ECO_TIPS;
    }
  },
};

export default recyclingService;

