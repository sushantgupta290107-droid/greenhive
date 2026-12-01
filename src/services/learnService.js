/**
 * Learn & Gamified Quiz Service
 * Handles sustainability modules, daily quizzes, environmental facts, and government schemes.
 */

import { request } from './apiClient';

export const learnService = {
  async getQuizzes() {
    const res = await request('/learn/quizzes');
    if (Array.isArray(res)) return res;
    if (res?.quizzes) return res.quizzes;
    return [];
  },

  async submitQuiz(submission) {
    return request('/learn/quizzes/submit', {
      method: 'POST',
      body: JSON.stringify(submission),
    });
  },

  async getFacts() {
    const res = await request('/learn/facts');
    if (Array.isArray(res)) return res;
    if (res?.facts) return res.facts;
    return [];
  },

  async getSchemes() {
    const res = await request('/learn/schemes');
    if (Array.isArray(res)) return res;
    if (res?.schemes) return res.schemes;
    return [];
  },

  async getMaterialGuide() {
    const res = await request('/learn/materials');
    return {
      categories: Array.isArray(res?.categories) ? res.categories : [],
      materials: Array.isArray(res?.materials) ? res.materials : [],
    };
  },
};

export default learnService;
