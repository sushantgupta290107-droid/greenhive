/**
 * Messages & Chat Service
 * Handles user-to-user conversation threads, message delivery, and read receipts.
 */

import { request } from './apiClient';

export const messagesService = {
  async getThreads() {
    const res = await request('/messages/threads');
    if (Array.isArray(res)) return { threads: res };
    return res?.threads ? res : { threads: [] };
  },

  async getThreadMessages(threadId) {
    return request(`/messages/threads/${threadId}/messages`);
  },

  async createThread(threadData) {
    return request('/messages/threads', {
      method: 'POST',
      body: JSON.stringify(threadData),
    });
  },

  async getContacts() {
    const res = await request('/messages/contacts');
    return res?.contacts ? res : { contacts: [] };
  },

  async sendMessage(threadId, payload) {
    const body = typeof payload === 'string' ? { text: payload } : (payload || {});
    return request(`/messages/threads/${threadId}/messages`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async markRead(threadId) {
    return request(`/messages/threads/${threadId}/read`, {
      method: 'PUT',
    });
  },
};

export default messagesService;
