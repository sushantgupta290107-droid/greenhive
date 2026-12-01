import Icon from './Icon';
import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

const NAV_LINKS = [
  { id: 'home',      label: 'Home' },
  { id: 'recycling', label: 'Recycle' },
  { id: 'map',       label: 'Eco Map' },
  { id: 'share',     label: 'Community' },
  { id: 'learn',     label: 'Learn' },
  { id: 'profile',   label: 'Profile' },
];

export default function Navbar() {
  const { page, navigate, logout, user, unreadTotal } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!showLogout) return;
    const handle = (e) => {
      if (e.target.closest('.nav-user-menu')) return;
      setShowLogout(false);
    };
    document.addEventListener('click', handle);
    return () => document.removeEventListener('click', handle);
  }, [showLogout]);

  const handleNavClick = (id) => {
    setDrawerOpen(false);
    navigate(id);
  };

  return (
    <>
      <header className={`karo-navbar ${scrolled ? 'scrolled' : ''}`}>
        <button className="karo-nav-logo" onClick={() => handleNavClick('home')} style={{ background:'none', border:'none', cursor:'pointer' }}>
          <Icon name="leaf" /> Green Hive
        </button>

        <nav className="karo-nav-links">
          {NAV_LINKS.map(l => (
            <button
              key={l.id}
              id={`nav-link-${l.id}`}
              className={`karo-nav-link ${page === l.id ? 'active' : ''}`}
              onClick={() => handleNavClick(l.id)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: page === l.id ? 'var(--karo-green)' : undefined,
                fontWeight: page === l.id ? '700' : '600',
                borderBottom: page === l.id ? '2px solid var(--karo-green)' : '2px solid transparent',
                paddingBottom: '4px',
                display: 'inline-flex',
                alignItems: 'center'
              }}
            >
              {l.label}
            </button>
          ))}
        </nav>

        <div className="karo-nav-actions">
          <button
            id="nav-msg-btn"
            className={`nav-msg-btn ${page === 'messages' ? 'active' : ''}`}
            onClick={() => handleNavClick('messages')}
            aria-label={`Messages${unreadTotal > 0 ? ` (${unreadTotal} unread)` : ''}`}
            title="Messages"
            style={{
              position: 'relative',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: page === 'messages' ? 'var(--karo-green)' : 'var(--karo-bg-light)',
              border: '2px solid var(--karo-green)',
              cursor: 'pointer',
              color: page === 'messages' ? '#fff' : 'var(--karo-green)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0
            }}
          >
            <Icon name="message" size={18} />
            {unreadTotal > 0 && (
              <span
                className="msg-badge"
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  background: '#2E7D32',
                  color: '#fff',
                  fontSize: '0.65rem',
                  fontWeight: '700',
                  borderRadius: '10px',
                  minWidth: '18px',
                  height: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px',
                  lineHeight: 1,
                  border: '2px solid #fff',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.15)'
                }}
              >
                {unreadTotal > 9 ? '9+' : unreadTotal}
              </span>
            )}
          </button>

          <div className="nav-user-menu" style={{ position: 'relative' }}>
            <button
              className="nav-avatar-btn"
              onClick={e => { e.stopPropagation(); setShowLogout(v => !v); }}
              aria-label="User menu"
              aria-expanded={showLogout}
              style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--karo-bg-light)', border: '2px solid var(--karo-green)', cursor: 'pointer', fontWeight: 'bold', color: 'var(--karo-green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {(user.name || 'U').slice(0, 2).toUpperCase()}
            </button>
            {showLogout && (
              <div className="nav-dropdown" style={{ position: 'absolute', top: '100%', right: '0', background: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', padding: '1rem', borderRadius: '8px', minWidth: '160px', zIndex: 1000, marginTop: '10px' }}>
                <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--karo-text-dark)' }}>{user.name || 'User'}</div>
                <div style={{ fontSize: '0.85rem', color: '#666', marginBottom: '1rem' }}>{user.points} pts</div>
                <button onClick={logout} style={{ width: '100%', padding: '0.5rem', background: '#ffebee', color: '#c62828', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Sign Out</button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="karo-hamburger"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
          >
            ☰
          </button>
        </div>
      </header>

      {/* Mobile slide-out navigation drawer */}
      <div className={`karo-drawer ${drawerOpen ? 'open' : ''}`} aria-hidden={!drawerOpen}>
        <button
          type="button"
          className="karo-drawer-close"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
        >
          ✕
        </button>

        {NAV_LINKS.map((l, idx) => (
          <button
            key={l.id}
            type="button"
            className="karo-drawer-link"
            onClick={() => handleNavClick(l.id)}
            style={{ background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}
          >
            <span>0{idx + 1}</span> {l.label}
          </button>
        ))}

        <button
          type="button"
          className="karo-drawer-link"
          onClick={() => handleNavClick('messages')}
          style={{ background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}
        >
          <span>07</span> Messages {unreadTotal > 0 ? `(${unreadTotal})` : ''}
        </button>
      </div>
    </>
  );
}
