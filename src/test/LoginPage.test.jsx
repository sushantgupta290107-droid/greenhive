import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from '../pages/LoginPage';
import api from '../services/api';

describe('LoginPage', () => {
  it('TC01: stores token and calls onLogin when sign in succeeds', async () => {
    const mockUser = { id: 'usr_1', name: 'Aarav', points: 50 };
    vi.spyOn(api.auth, 'login').mockResolvedValue({
      token: 'jwt-abc',
      user: mockUser,
    });
    const onLogin = vi.fn();

    render(<LoginPage onLogin={onLogin} />);
    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'aarav' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'pass123' } });
    fireEvent.click(screen.getAllByRole('button', { name: /^sign in$/i })[1]);

    await waitFor(() => expect(onLogin).toHaveBeenCalledWith(mockUser));
    expect(localStorage.getItem('gh-token')).toBe('jwt-abc');
    expect(localStorage.getItem('gh-auth')).toBe('true');
  });

  it('TC02: rejects 1-char username before calling backend', () => {
    const loginSpy = vi.spyOn(api.auth, 'login');
    render(<LoginPage onLogin={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'a' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: '1234' } });
    fireEvent.click(screen.getAllByRole('button', { name: /^sign in$/i })[1]);

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 2 characters/i);
    expect(loginSpy).not.toHaveBeenCalled();
  });
});
