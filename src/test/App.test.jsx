import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

vi.mock('../services/socketClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  getSocket: vi.fn(() => null),
}));

describe('App routing', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    });
  });

  it('TC04: renders 404 NotFoundPage for unknown routes and navigates back home', async () => {
    localStorage.setItem('gh-token', 'valid-token');
    localStorage.setItem('gh-user', JSON.stringify({ id: 'usr_1', name: 'Test User', points: 50 }));
    window.history.replaceState({}, '', '/unknown-route-xyz');

    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /404 — page not found/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /back to home/i }));
    await waitFor(() => {
      expect(screen.getByText(/why we built this/i)).toBeInTheDocument();
    });
  });
});
