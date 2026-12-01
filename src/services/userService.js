/**
 * User & Leaderboard Service
 * Handles user profile, eco-points, streak tracking, and community leaderboard.
 */

import { request } from './apiClient';
import { MOCK_USER, MOCK_LEADERBOARD } from '../mocks/mockData';

export const userService = {
  /**
   * Fetch current user profile
   * @returns {Promise<{ user: object }>}
   */
  async getProfile() {
    try {
      return await request('/user/profile');
    } catch (err) {
      if (err.isOffline) {
        console.warn('[userService] Backend offline: Using cached/mock user profile.');
        const cached = localStorage.getItem('gh-user');
        return { user: cached ? JSON.parse(cached) : MOCK_USER };
      }
      throw err;
    }
  },

  /**
   * Update profile information
   * @param {{ name?: string, hostel?: string, avatar?: string }} profileData
   * @returns {Promise<{ message: string, user: object }>}
   */
  async updateProfile(profileData) {
    try {
      return await request('/user/profile', {
        method: 'PUT',
        body: JSON.stringify(profileData),
      });
    } catch (err) {
      if (err.isOffline) {
        console.warn('[userService] Backend offline: Updated profile locally.');
        const cached = localStorage.getItem('gh-user');
        const user = cached ? JSON.parse(cached) : MOCK_USER;
        const updated = { ...user, ...profileData };
        localStorage.setItem('gh-user', JSON.stringify(updated));
        return { message: 'Profile updated locally', user: updated };
      }
      throw err;
    }
  },

  /**
   * Award eco points with a verified action reason
   * @param {number} amount
   * @param {string} reason
   * @returns {Promise<{ user: object, points: number }>}
   */
  async awardPoints(amount, reason) {
    try {
      return await request('/user/points', {
        method: 'POST',
        body: JSON.stringify({ amount, reason }),
      });
    } catch (err) {
      if (err.isOffline) {
        const cached = localStorage.getItem('gh-user');
        const user = cached ? JSON.parse(cached) : MOCK_USER;
        const updated = { ...user, points: (user.points || 0) + amount };
        localStorage.setItem('gh-user', JSON.stringify(updated));
        return { user: updated, points: updated.points };
      }
      throw err;
    }
  },

  /**
   * Unlock an achievement badge
   * @param {string} badgeId
   * @returns {Promise<{ user: object }>}
   */
  async unlockBadge(badgeId) {
    try {
      return await request('/user/badges', {
        method: 'POST',
        body: JSON.stringify({ badgeId }),
      });
    } catch (err) {
      if (err.isOffline) {
        const cached = localStorage.getItem('gh-user');
        const user = cached ? JSON.parse(cached) : MOCK_USER;
        const badges = Array.isArray(user.badges) ? user.badges : [];
        const updated = badges.includes(badgeId) ? user : { ...user, badges: [...badges, badgeId] };
        localStorage.setItem('gh-user', JSON.stringify(updated));
        return { user: updated };
      }
      throw err;
    }
  },

  /**
   * Fetch live community leaderboard
   * @returns {Promise<{ leaderboard: Array }>}
   */
  async getLeaderboard() {
    try {
      const res = await request('/leaderboard');
      return Array.isArray(res) ? { leaderboard: res } : res;
    } catch (err) {
      if (err.isOffline) {
        console.warn('[userService] Backend offline: Using mock leaderboard.');
        return { leaderboard: MOCK_LEADERBOARD };
      }
      throw err;
    }
  },
};

export default userService;

