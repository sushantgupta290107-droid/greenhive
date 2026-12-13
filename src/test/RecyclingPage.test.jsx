import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import RecyclingPage from '../pages/RecyclingPage';
import { recyclingService } from '../services';

const mockIncrementRecycled = vi.fn().mockResolvedValue();
const mockIncrementDonated = vi.fn().mockResolvedValue();
const mockClaimMeal = vi.fn().mockResolvedValue();
const mockAddToast = vi.fn();

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    mealsAvailable: 3,
    communityStats: { totalRecycled: 120, totalCo2SavedKg: 96 },
    incrementRecycled: mockIncrementRecycled,
    incrementDonated: mockIncrementDonated,
    claimMeal: mockClaimMeal,
    addToast: mockAddToast,
  }),
}));

describe('RecyclingPage & SortingGuide', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(recyclingService, 'getSortingCategories').mockResolvedValue([
      {
        id: 'plastic',
        label: 'Plastic',
        emoji: 'recycle',
        color: '#1e88e5',
        bgColor: '#e3f2fd',
        summary: 'Clean bottles and containers.',
        accept: ['PET bottles'],
        avoid: ['Dirty wrappers'],
        didYouKnow: 'Plastic takes hundreds of years to break down.',
      },
    ]);
    vi.spyOn(recyclingService, 'getEcoTips').mockResolvedValue([
      { title: 'Rinse Bottles', body: 'Always rinse containers before recycling.' },
    ]);
  });

  it('TC07: loads sorting categories and switches to Food Share and Eco Tips tabs', async () => {
    render(<RecyclingPage />);

    await waitFor(() => {
      expect(screen.getAllByText('Plastic').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('tab', { name: /food share/i }));
    expect(screen.getByText(/campus food/i)).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /donate a surplus meal/i }));
    await waitFor(() => expect(mockIncrementDonated).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: /claim meal \(3 left\)/i }));
    await waitFor(() => expect(mockClaimMeal).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('tab', { name: /eco tips/i }));
    expect(screen.getByText('Rinse Bottles')).toBeInTheDocument();
  });
});
