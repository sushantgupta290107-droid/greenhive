import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import HomePage from '../pages/HomePage';
import api from '../services/api';

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    navigate: vi.fn(),
    user: { id: 'usr_1', name: 'Riya' },
    addToast: vi.fn(),
  }),
}));

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TC05: rejects invalid email format on contact form before calling backend', () => {
    const submitSpy = vi.spyOn(api.contact, 'submit');
    render(<HomePage />);

    fireEvent.change(screen.getByPlaceholderText(/your email/i), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Feedback or Suggestion' } });
    fireEvent.click(screen.getByRole('button', { name: /submit details/i }));

    expect(screen.getByText(/valid email address/i)).toBeInTheDocument();
    expect(submitSpy).not.toHaveBeenCalled();
  });
});
