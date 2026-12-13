import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LearnPage from '../pages/LearnPage';
import { learnService } from '../services';

const mockAwardPoints = vi.fn();
const mockAddToast = vi.fn();
const mockSetUser = vi.fn();

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    awardPoints: mockAwardPoints,
    addToast: mockAddToast,
    setUser: mockSetUser,
  }),
}));

describe('LearnPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(learnService, 'getQuizzes').mockResolvedValue([
      {
        id: 'q1',
        category: 'Recycling',
        question: 'Which bin is for clean paper?',
        options: ['Blue Bin', 'Food Bin'],
        correct: 0,
        points: 10,
        explanation: 'Dry paper goes in the blue recycling bin.',
      },
    ]);
    vi.spyOn(learnService, 'submitQuiz').mockResolvedValue({ user: { id: 'usr_1', quizScore: 100 } });
    vi.spyOn(learnService, 'getMaterialGuide').mockResolvedValue({
      categories: [{ id: 'paper', label: 'Paper', emoji: 'scroll', color: '#1976d2', items: ['Newspaper'] }],
      materials: [],
    });
    vi.spyOn(learnService, 'getFacts').mockResolvedValue([
      { id: 'f1', icon: 'globe', fact: 'Glass is 100% recyclable.', source: 'EPA', region: 'Global' },
    ]);
    vi.spyOn(learnService, 'getSchemes').mockResolvedValue([]);
  });

  it('TC08: loads quiz question, awards points on correct answer, and switches tabs', async () => {
    render(<LearnPage />);

    await waitFor(() => {
      expect(screen.getByText(/which bin is for clean paper/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /blue bin/i }));
    expect(mockAwardPoints).toHaveBeenCalledWith(10, expect.stringContaining('Blue Bin'));

    fireEvent.click(screen.getByRole('tab', { name: /sorting game/i }));
    expect(screen.getByRole('heading', { name: /waste sorting/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /did you know/i }));
    await waitFor(() => {
      expect(screen.getByText(/glass is 100% recyclable/i)).toBeInTheDocument();
    });
  });
});
