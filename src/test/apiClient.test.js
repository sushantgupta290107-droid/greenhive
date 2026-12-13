import { describe, it, expect, vi, beforeEach } from 'vitest';
import { request } from '../services/apiClient';

describe('apiClient request()', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('TC03: clears auth storage and dispatches gh-unauthorized on 401 responses', async () => {
    localStorage.setItem('gh-token', 'expired-token');
    localStorage.setItem('gh-auth', 'true');
    localStorage.setItem('gh-user', '{"id":"1"}');

    const onUnauthorized = vi.fn();
    window.addEventListener('gh-unauthorized', onUnauthorized);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Session expired' }),
    });

    await expect(request('/user/profile')).rejects.toThrow('Session expired');
    expect(localStorage.getItem('gh-token')).toBeNull();
    expect(localStorage.getItem('gh-auth')).toBeNull();
    expect(localStorage.getItem('gh-user')).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    window.removeEventListener('gh-unauthorized', onUnauthorized);
  });
});
