/**
 * Messages & Chat Service
 * Handles user-to-user conversation threads, message delivery, and read receipts.
 */

import { request } from './apiClient';
import { MOCK_THREADS } from '../mocks/mockData';

export const messagesService = {
  /**
   * Fetch all active conversation threads for current user
   * @returns {Promise<{ threads: Array }>}
   */
  async getThreads() {
    try {
      const res = await request('/messages/threads');
      if (Array.isArray(res)) return { threads: res };
      return res?.threads ? res : { threads: [] };
    } catch (err) {
      if (err.isOffline) {
        console.warn('[messagesService] Backend offline: Using mock message threads.');
        return { threads: MOCK_THREADS };
      }
      throw err;
    }
  },

  /**
   * Fetch full message history of a specific thread
   * @param {string} threadId
   * @returns {Promise<{ messages: Array }>}
   */
  async getThreadMessages(threadId) {
    try {
      return await request(`/messages/threads/${threadId}/messages`);
    } catch (err) {
      if (err.isOffline) {
        const thread = MOCK_THREADS.find(t => t.id === threadId);
        return { messages: thread ? thread.messages : [] };
      }
      throw err;
    }
  },

  /**
   * Create or open a thread regarding a shared item
   * @param {{ itemId?: string, itemTitle?: string, recipientName?: string, recipientAvatar?: string, initialMessage?: string }} threadData
   * @returns {Promise<{ thread: object }>}
   */
  async createThread(threadData) {
    try {
      return await request('/messages/threads', {
        method: 'POST',
        body: JSON.stringify(threadData),
      });
    } catch (err) {
      if (err.isOffline) {
        console.warn('[messagesService] Backend offline: Created mock thread.');
        const newThread = {
          id: `thread_${Date.now()}`,
          itemId: threadData.itemId || null,
          itemTitle: threadData.itemTitle || 'Community Item',
          participantName: threadData.recipientName || 'Community Member',
          participantAvatar: threadData.recipientAvatar || 'CM',
          unreadCount: 0,
          messages: [
            {
              id: `msg_${Date.now()}`,
              from: 'me',
              text: threadData.initialMessage || 'Hi! Is this item still available?',
              timestamp: new Date().toISOString(),
            },
          ],
        };
        return { thread: newThread };
      }
      throw err;
    }
  },

  /**
   * Fetch campus eco contacts & community users
   * @returns {Promise<{ contacts: Array }>}
   */
  async getContacts() {
    try {
      const res = await request('/messages/contacts');
      return res?.contacts ? res : { contacts: [] };
    } catch (err) {
      if (err.isOffline) {
        return { contacts: [] };
      }
      throw err;
    }
  },

  /**
   * Send a new message (text and/or compressed photo) to a thread
   * @param {string} threadId
   * @param {string | { text?: string, attachmentPhoto?: string, attachmentName?: string }} payload
   * @returns {Promise<{ message: object, thread: object }>}
   */
  async sendMessage(threadId, payload) {
    const body = typeof payload === 'string' ? { text: payload } : (payload || {});
    try {
      return await request(`/messages/threads/${threadId}/messages`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
    } catch (err) {
      if (err.isOffline) {
        const newMsg = {
          id: `msg_${Date.now()}`,
          from: 'me',
          text: body.text || '',
          attachmentPhoto: body.attachmentPhoto || null,
          attachmentName: body.attachmentName || null,
          timestamp: new Date().toISOString(),
        };
        return { message: newMsg };
      }
      throw err;
    }
  },

  /**
   * Mark all unread messages in a thread as read
   * @param {string} threadId
   * @returns {Promise<{ success: boolean }>}
   */
  async markRead(threadId) {
    try {
      return await request(`/messages/threads/${threadId}/read`, {
        method: 'PUT',
      });
    } catch (err) {
      return { success: true };
    }
  },
};

export default messagesService;

