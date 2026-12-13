import Icon from '../components/Icon';
import React, { useState } from 'react';
import api from '../services/api';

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
    if (uname.length < 2) {
      setError('Username must be at least 2 characters.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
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

          <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.85rem', color: '#666' }}>
            {mode === 'signin' ? (
              <>
                New to Green Hive?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setError(''); }}
                  style={{ background: 'none', border: 'none', color: 'var(--karo-green, #1B5E20)', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('signin'); setError(''); }}
                  style={{ background: 'none', border: 'none', color: 'var(--karo-green, #1B5E20)', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}
