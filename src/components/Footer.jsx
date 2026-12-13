import Icon from './Icon';
import React from 'react';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { navigate, addToast } = useApp();

  const linkBtnStyle = {
    background: 'none',
    border: 'none',
    padding: 0,
    color: '#aaa',
    font: 'inherit',
    cursor: 'pointer',
    textAlign: 'left',
  };

  return (
    <footer className="karo-footer" role="contentinfo">
      <div className="karo-footer-grid">
        <div className="karo-footer-col">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.5rem', fontWeight: '800', color: 'var(--karo-green-light)', marginBottom: '1rem' }}>
            <Icon name="leaf" /> Green Hive
          </div>
          <p style={{ color: '#ccc', lineHeight: '1.6', fontSize: '0.9rem', marginBottom: '2rem' }}>
            Together We Create Change.<br/> Empowering students and communities to reduce waste, share items, and build a greener tomorrow.
          </p>
        </div>

        <div className="karo-footer-col">
          <h4>take action</h4>
          <ul className="karo-footer-links">
            {[
              { label: 'Recycle E-Waste', page: 'recycling' },
              { label: 'Eco Map & AQI', page: 'map' },
              { label: 'Share Items', page: 'share' },
              { label: 'Messages', page: 'messages' },
              { label: 'Learn & Earn', page: 'learn' },
              { label: 'Your Profile', page: 'profile' }
            ].map(l => (
              <li key={l.page}>
                <button type="button" style={linkBtnStyle} onClick={() => navigate(l.page)}>{l.label}</button>
              </li>
            ))}
          </ul>
        </div>

        <div className="karo-footer-col">
          <h4>other links</h4>
          <ul className="karo-footer-links">
            {[
              { label: 'About Us', page: 'home' },
              { label: 'Our Mission', page: 'home' },
              { label: 'Learn & Quizzes', page: 'learn' },
              { label: 'Community Rules', info: 'Share items honestly and use campus drop-off points responsibly.' },
              { label: 'Contact Support', page: 'home' },
            ].map(item => (
              <li key={item.label}>
                <button
                  type="button"
                  style={linkBtnStyle}
                  onClick={() => {
                    if (item.info) {
                      addToast('info', item.label, item.info);
                    } else {
                      navigate(item.page);
                    }
                  }}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>


      </div>


    </footer>
  );
}
