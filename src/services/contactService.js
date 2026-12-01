import { request } from './apiClient';

export const contactService = {
  /**
   * Submit a contact form message to the backend (stored in Neon PostgreSQL)
   * @param {{ role: string, name: string, email: string, subject: string, message?: string }} data
   */
  async submit(data) {
    return request('/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

export default contactService;
