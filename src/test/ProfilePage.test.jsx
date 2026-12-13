import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ProfilePage from '../pages/ProfilePage';
import api from '../services/api';

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    user: {
      id: 'usr_1',
      name: 'Kabir',
      hostel: 'Hostel B',
      avatar: 'leaf',
      points: 120,
      recycled: 4,
      donated: 2,
      quizScore: 90,
      streak: 3,
      badges: ['quiz-master'],
    },
    setUser: vi.fn(),
    leaderboard: [],
    addToast: vi.fn(),
    refreshUserData: vi.fn(),
    navigate: vi.fn(),
  }),
}));

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TC06: shows validation error if profile name is cleared on edit', async () => {
    vi.spyOn(api.user, 'getPointsHistory').mockResolvedValue([]);
    render(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getByText(/no activity logged yet/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /edit/i }));
    fireEvent.change(screen.getByPlaceholderText(/your name/i), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/name cannot be empty/i);
  });
});
