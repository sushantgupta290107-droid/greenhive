/**
 * User & Leaderboard Service
 * Handles user profile, eco-points, streak tracking, badges, and community leaderboard.
 */

import { request } from './apiClient';

export const userService = {
  async getProfile() {
    return request('/user/profile');
  },

  async updateProfile(profileData) {
    return request('/user/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },

  async awardPoints(amount, reason) {
    return request('/user/points', {
      method: 'POST',
      body: JSON.stringify({ amount, reason }),
    });
  },

  async unlockBadge(badgeId) {
    return request('/user/badges', {
      method: 'POST',
      body: JSON.stringify({ badgeId }),
    });
  },

  async getPointsHistory() {
    const res = await request('/user/points/history');
    return Array.isArray(res?.history) ? res.history : [];
  },

  async getLeaderboard() {
    const res = await request('/leaderboard');
    return Array.isArray(res) ? { leaderboard: res } : res;
  },
};

export default userService;
