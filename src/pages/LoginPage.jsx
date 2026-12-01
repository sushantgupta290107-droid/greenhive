import Icon from '../components/Icon';
import React, { useState } from 'react';
import api from '../services/api';
import { DEMO_CREDENTIALS } from '../services/authService';

export default function LoginPage({ onLogin }) {
  const [mode, setMode]         = useState('signin'); // 'signin' | 'signup'
  const [name, setName]         = useState('');
  const [username, setUsername] = useState('');
  const [hostel, setHostel]     = useState('Block A');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const uname = username.trim();
    if (!uname) {
      setError('Please enter a username.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);

    try {
      let res;
      if (mode === 'signup') {
        // Call backend registration endpoint: POST /api/auth/register
        res = await api.auth.register({
          name: name.trim(),
          username: uname,
          password,
          hostel,
        });
      } else {
        // Call backend login endpoint: POST /api/auth/login
        res = await api.auth.login({
          username: uname,
          password,
        });
      }

      if (res && res.token && res.user) {
        localStorage.setItem('gh-token', res.token);
        localStorage.setItem('gh-user', JSON.stringify(res.user));
        localStorage.setItem('gh-auth', 'true');
        if (onLogin) onLogin(res.user);
      } else {
        throw new Error('Unexpected response format from backend.');
      }
    } catch (err) {
      console.error('Auth error:', err);
      if (err.isOffline) {
        setError(
          'Cannot reach the backend server right now. If this is the first request after inactivity, please wait a few seconds and try again.'
        );
      } else {
        setError(err.message || 'Authentication failed. Please verify your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page" aria-label="Login page">
      <div className="login-card" role="main">
        <div className="login-card-header">
          <div className="login-logo-icon-sm" aria-hidden="true">
            <Icon name="leaf" />
          </div>
          <h1 className="login-title">
            {mode === 'signin' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="login-subtitle">
            {mode === 'signin' ? 'Sign in to your eco dashboard' : 'Join Green Hive sustainability community'}
          </p>

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', background: '#f5f7f5', padding: '4px', borderRadius: '8px' }}>
            <button
              type="button"
              onClick={() => { setMode('signin'); setError(''); }}
              style={{
                flex: 1,
                padding: '0.5rem',
                border: 'none',
                borderRadius: '6px',
                fontWeight: '700',
                fontSize: '0.85rem',
                cursor: 'pointer',
                background: mode === 'signin' ? '#ffffff' : 'transparent',
                color: mode === 'signin' ? 'var(--karo-green, #1B5E20)' : '#666',
                boxShadow: mode === 'signin' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.2s',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(''); }}
              style={{
                flex: 1,
                padding: '0.5rem',
                border: 'none',
                borderRadius: '6px',
                fontWeight: '700',
                fontSize: '0.85rem',
                cursor: 'pointer',
                background: mode === 'signup' ? '#ffffff' : 'transparent',
                color: mode === 'signup' ? 'var(--karo-green, #1B5E20)' : '#666',
                boxShadow: mode === 'signup' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.2s',
              }}
            >
              Sign Up
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="login-form" id="login-form" noValidate>
          {mode === 'signin' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.65rem 0.85rem',
                background: 'rgba(46, 125, 50, 0.08)',
                border: '1px dashed var(--karo-green, #1B5E20)',
                borderRadius: '8px',
                marginBottom: '1.25rem',
                fontSize: '0.82rem',
              }}
            >
              <div>
                <span style={{ fontWeight: 700, color: 'var(--karo-green, #1B5E20)', display: 'block' }}>
                  🔑 Demo Credentials
                </span>
                <span style={{ color: '#555', fontSize: '0.8rem' }}>
                  User: <strong style={{ color: '#1B5E20' }}>{DEMO_CREDENTIALS.username}</strong> &bull; Pass: <strong style={{ color: '#1B5E20' }}>{DEMO_CREDENTIALS.password}</strong>
                </span>
              </div>
              <button
                type="button"
                id="demo-autofill-btn"
                onClick={() => {
                  setUsername(DEMO_CREDENTIALS.username);
                  setPassword(DEMO_CREDENTIALS.password);
                  setError('');
                }}
                style={{
                  padding: '0.35rem 0.75rem',
                  background: 'var(--karo-green, #1B5E20)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 6px rgba(27,94,32,0.2)',
                  transition: 'opacity 0.2s',
                }}
                title="Fill demo credentials"
              >
                Auto-fill
              </button>
            </div>
          )}
          {mode === 'signup' && (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="register-name">
                  Full Name
                </label>
                <div className="login-input-wrap">
                  <span className="login-input-icon" aria-hidden="true">
                    <Icon name="user" />
                  </span>
                  <input
                    id="register-name"
                    type="text"
                    className="form-input login-input"
                    placeholder="e.g. Alex Johnson"
                    value={name}
                    onChange={e => { setName(e.target.value); setError(''); }}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="register-hostel">
                  Hostel / Residence Block
                </label>
                <div className="login-input-wrap">
                  <span className="login-input-icon" aria-hidden="true">
                    <Icon name="home" />
                  </span>
                  <input
                    id="register-hostel"
                    type="text"
                    className="form-input login-input"
                    placeholder="e.g. Block A, Room 204"
                    value={hostel}
                    onChange={e => { setHostel(e.target.value); setError(''); }}
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="login-username">
              Username
            </label>
            <div className="login-input-wrap">
              <span className="login-input-icon" aria-hidden="true">
                <Icon name="user" />
              </span>
              <input
                id="login-username"
                type="text"
                className="form-input login-input"
                placeholder="Enter your username"
                value={username}
                onChange={e => { setUsername(e.target.value); setError(''); }}
                autoComplete="username"
                autoFocus
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <div className="login-input-wrap">
              <span className="login-input-icon" aria-hidden="true">
                <Icon name="lock" />
              </span>
              <input
                id="login-password"
                type={showPass ? 'text' : 'password'}
                className="form-input login-input"
                placeholder="Enter your password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                required
                style={{ paddingRight: '3rem' }}
              />
              <button
                type="button"
                className="login-show-pass-btn"
                onClick={() => setShowPass(p => !p)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                <Icon name={showPass ? 'eye-off' : 'eye'} />
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error" role="alert" aria-live="polite" style={{ fontSize: '0.85rem', lineHeight: '1.4' }}>
              <Icon name="alert-triangle" /> {error}
            </div>
          )}

          <button
            id="login-submit-btn"
            type="submit"
            className="btn btn-primary login-submit-btn"
            disabled={loading}
          >
            {loading ? (
              <><Icon name="loader" className="spin" /> {mode === 'signin' ? 'Signing in…' : 'Creating account…'}</>
            ) : (
              <><Icon name="log-in" /> {mode === 'signin' ? 'Sign In' : 'Sign Up'}</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
