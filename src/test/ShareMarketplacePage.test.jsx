import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ShareMarketplacePage from '../pages/ShareMarketplacePage';
import api from '../services/api';

const mockAddToast = vi.fn();
const mockNavigate = vi.fn();
const mockOpenThread = vi.fn().mockResolvedValue('thr_1');
const mockSetUser = vi.fn();

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    addToast: mockAddToast,
    navigate: mockNavigate,
    openThread: mockOpenThread,
    user: { id: 'usr_1', name: 'Aarav' },
    setUser: mockSetUser,
  }),
}));

describe('ShareMarketplacePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(api.items, 'getItems').mockResolvedValue({
      items: [
        {
          id: 'item_1',
          title: 'Denim Jacket',
          category: 'Clothes',
          condition: 'Good',
          description: 'Warm denim jacket, size M.',
          pickup: 'Hostel Block A',
          postedBy: 'Priya',
          userId: 'usr_2',
          status: 'available',
          postedAt: new Date().toISOString(),
        },
      ],
    });
  });

  it('TC09: loads marketplace items, toggles Add Post form, and opens item detail', async () => {
    render(<ShareMarketplacePage />);

    await waitFor(() => {
      expect(screen.getByText('Denim Jacket')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /\+ add post/i }));
    const cancelBtns = screen.getAllByRole('button', { name: /cancel/i });
    expect(cancelBtns.length).toBeGreaterThan(0);
    fireEvent.click(cancelBtns[0]);

    fireEvent.click(screen.getByText('Denim Jacket'));
    expect(screen.getByRole('dialog', { name: /item: denim jacket/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /request item from priya/i }));
    await waitFor(() => expect(mockOpenThread).toHaveBeenCalled());
  });
});
