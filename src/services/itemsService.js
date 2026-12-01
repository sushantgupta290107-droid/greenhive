/**
 * Items / Share & Give Service
 * Handles listing, filtering, posting, and managing preloved community items.
 */

import { request } from './apiClient';

export const itemsService = {
  async getItems(filters = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(filters).filter(([_, v]) => v !== undefined && v !== null && v !== 'All' && v !== '')
    );
    const queryString = new URLSearchParams(cleanParams).toString();
    const res = await request(`/items${queryString ? `?${queryString}` : ''}`);
    if (Array.isArray(res)) return { items: res };
    return res?.items ? res : { items: [] };
  },

  async getItemById(id) {
    return request(`/items/${id}`);
  },

  async createItem(itemData) {
    return request('/items', {
      method: 'POST',
      body: JSON.stringify(itemData),
    });
  },

  async updateItem(id, data) {
    return request(`/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteItem(id) {
    return request(`/items/${id}`, { method: 'DELETE' });
  },
};

export default itemsService;
