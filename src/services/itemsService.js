/**
 * Items / Share & Give Service
 * Handles listing, filtering, posting, and managing preloved community items.
 */

import { request } from './apiClient';
import { MOCK_ITEMS } from '../mocks/mockData';

export const itemsService = {
  /**
   * Get shared items with optional category/condition/search filtering
   * @param {{ category?: string, condition?: string, search?: string }} filters
   * @returns {Promise<{ items: Array }>}
   */
  async getItems(filters = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(filters).filter(([_, v]) => v !== undefined && v !== null && v !== 'All' && v !== '')
    );
    const queryString = new URLSearchParams(cleanParams).toString();

    try {
      const res = await request(`/items${queryString ? `?${queryString}` : ''}`);
      if (Array.isArray(res)) return { items: res };
      return res?.items ? res : { items: [] };
    } catch (err) {
      if (err.isOffline) {
        console.warn('[itemsService] Backend offline: Using mock item listings.');
        let items = [...MOCK_ITEMS];
        if (filters.category && filters.category !== 'All') {
          items = items.filter(it => it.category.toLowerCase() === filters.category.toLowerCase());
        }
        if (filters.search) {
          const s = filters.search.toLowerCase();
          items = items.filter(it => it.title.toLowerCase().includes(s) || it.description.toLowerCase().includes(s));
        }
        return { items };
      }
      throw err;
    }
  },

  /**
   * Get details of a single item
   * @param {string} id
   * @returns {Promise<{ item: object }>}
   */
  async getItemById(id) {
    try {
      return await request(`/items/${id}`);
    } catch (err) {
      if (err.isOffline) {
        const item = MOCK_ITEMS.find(it => it.id === id) || MOCK_ITEMS[0];
        return { item };
      }
      throw err;
    }
  },

  /**
   * Post a new item to share
   * @param {object} itemData
   * @returns {Promise<{ message: string, item: object }>}
   */
  async createItem(itemData) {
    try {
      return await request('/items', {
        method: 'POST',
        body: JSON.stringify(itemData),
      });
    } catch (err) {
      if (err.isOffline) {
        console.warn('[itemsService] Backend offline: Saved item locally.');
        const newItem = {
          ...itemData,
          id: `item_${Date.now()}`,
          postedAt: new Date().toISOString(),
          distance: '0 km',
        };
        return {
          message: 'Item saved locally (offline mode).',
          item: newItem,
        };
      }
      throw err;
    }
  },

  /**
   * Update or claim an item listing
   * @param {string} id
   * @param {object} data
   * @returns {Promise<{ message: string, item: object }>}
   */
  async updateItem(id, data) {
    try {
      return await request(`/items/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    } catch (err) {
      if (err.isOffline) {
        return { message: 'Item updated locally.', item: { id, ...data } };
      }
      throw err;
    }
  },

  /**
   * Delete an item listing
   * @param {string} id
   * @returns {Promise<{ message: string }>}
   */
  async deleteItem(id) {
    try {
      return await request(`/items/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (err.isOffline) {
        return { message: 'Item deleted locally.' };
      }
      throw err;
    }
  },
};

export default itemsService;

