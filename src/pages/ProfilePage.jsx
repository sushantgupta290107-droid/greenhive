import Icon from '../components/Icon';
import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import api from '../services/api';

const MEDAL = [
  <Icon key="gold" name="award" style={{ color: '#FFD700' }} />,
  <Icon key="silver" name="award" style={{ color: '#C0C0C0' }} />,
  <Icon key="bronze" name="award" style={{ color: '#CD7F32' }} />
];

const AVATAR_OPTIONS = ['leaf', 'sprout', 'trophy', 'globe', 'flame', 'award'];

export default function ProfilePage({ initialTab = null }) {
  const { user, setUser, leaderboard, addToast, refreshUserData, navigate } = useApp();
  const resolvedInitialTab = initialTab === 'leaderboard' ? 'leaderboard' : 'stats';
  const [activeTab, setActiveTab] = useState(resolvedInitialTab);
  const [editing, setEditing] = useState(false);
  const [formName, setFormName] = useState(user.name || '');
  const [formHostel, setFormHostel] = useState(user.hostel || '');
  const [formAvatar, setFormAvatar] = useState(user.avatar || 'leaf');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pointsHistory, setPointsHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [boardLoading, setBoardLoading] = useState(false);

  useEffect(() => {
    if (initialTab === 'leaderboard' || initialTab === 'stats') {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    setHistoryLoading(true);
    setHistoryError('');
    refreshUserData();
    api.user.getPointsHistory()
      .then(list => {
        if (active) setPointsHistory(Array.isArray(list) ? list : []);
      })
      .catch(err => {
        if (active) setHistoryError(err.message || 'Could not load recent activity.');
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => { active = false; };
  }, [refreshUserData, user.points]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (navigate) {
      navigate(tabId === 'leaderboard' ? 'profile/leaderboard' : 'profile/stats');
    }
    if (tabId === 'leaderboard') {
      setBoardLoading(true);
      Promise.resolve(refreshUserData()).finally(() => setBoardLoading(false));
    }
  };

  // Combine live backend leaderboard with user if needed (memoized)
  const sorted = useMemo(() => {
    const combinedBoard = [...(leaderboard || [])];
    if (user && user.id) {
      const existingIndex = combinedBoard.findIndex(u => u.id === user.id || u.id === 'current_user');
      if (existingIndex === -1) {
        combinedBoard.push({ ...user, avatar: user.avatar || 'leaf' });
      } else {
        combinedBoard[existingIndex] = { ...combinedBoard[existingIndex], ...user };
      }
    }
    return [...combinedBoard].sort((a, b) => (b.points || 0) - (a.points || 0));
  }, [leaderboard, user]);

  const userRank = useMemo(() => sorted.findIndex(u => u.id === user?.id) + 1 || 1, [sorted, user?.id]);
  const ecoPct = Math.min(100, Math.round(((user?.points || 0) / 500) * 100));

  const handleSave = async () => {
    if (!formName.trim()) {
      setFormError('Name cannot be empty.');
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        name: formName.trim(),
        hostel: formHostel.trim() || user.hostel,
        avatar: formAvatar,
      };
      const res = await api.user.updateProfile(payload);
      if (res && res.user) {
        setUser(res.user);
        localStorage.setItem('gh-user', JSON.stringify(res.user));
      } else {
        setUser(prev => {
          const next = { ...prev, ...payload };
          localStorage.setItem('gh-user', JSON.stringify(next));
          return next;
        });
      }
      setEditing(false);
      addToast('check', 'Profile Updated', 'Your changes have been saved.');
    } catch (err) {
      console.warn('Backend update failed:', err);
      addToast('alert-triangle', 'Update Failed', err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main id="main-content">
      <div className="page-banner">
        <div className="container">
          <h1><Icon name="user" /> My Profile</h1>
          <p>Track your eco-impact and community standing.</p>
        </div>
      </div>

      <div className="section">
        <div className="container">
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--border-card)',
            padding: '2rem',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            gap: '2rem',
            flexWrap: 'wrap',
            boxShadow: 'var(--shadow-md)',
          }}>
            <div style={{
              width: '90px', height: '90px', borderRadius: '50%',
              background: 'linear-gradient(135deg,var(--primary),var(--accent))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2.5rem', boxShadow: 'var(--shadow-green)', flexShrink: 0,
            }} aria-hidden="true"><Icon name={user.avatar || 'leaf'} /></div>

            <div style={{ flex: 1 }}>
              {editing ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      id="profile-name-input"
                      className="form-input"
                      value={formName}
                      onChange={e => setFormName(e.target.value)}
                      placeholder="Your name"
                      style={{ maxWidth: '220px' }}
                    />
                    <input
                      id="profile-hostel-input"
                      className="form-input"
                      value={formHostel}
                      onChange={e => setFormHostel(e.target.value)}
                      placeholder="Hostel / Block"
                      style={{ maxWidth: '220px' }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginRight: '0.25rem' }}>Avatar:</span>
                    {AVATAR_OPTIONS.map(av => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => setFormAvatar(av)}
                        className={`btn btn-sm ${formAvatar === av ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ padding: '0.35rem 0.55rem' }}
                        aria-label={`Select ${av} avatar`}
                      >
                        <Icon name={av} />
                      </button>
                    ))}
                  </div>
                  {formError && (
                    <div role="alert" style={{ color: '#c62828', fontSize: '0.84rem', fontWeight: 600 }}>
                      {formError}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      id="profile-save-btn"
                      className="btn btn-primary btn-sm"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(false); setFormError(''); }} disabled={saving}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <h2 style={{ marginBottom: '0.3rem' }}>{user.name || 'Your Name'}</h2>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setFormName(user.name || '');
                      setFormHostel(user.hostel || '');
                      setFormAvatar(user.avatar || 'leaf');
                      setEditing(true);
                    }}
                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}
                  >
                    <Icon name="edit-2" size={14} /> Edit
                  </button>
                </div>
              )}
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{user.hostel || 'Campus Block A'}</p>
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, background: 'linear-gradient(135deg,var(--primary),var(--accent))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  {user.points || 0}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Eco Points</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>
                  #{userRank}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Campus Rank</div>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
            <div className="tabs" role="tablist" aria-label="Profile sections">
              {[
                { id: 'stats',       label: <><Icon name="globe" />  Eco Stats</>    },
                { id: 'leaderboard', label: <><Icon name="trophy" />  Leaderboard</>  },
              ].map(t => (
                <button
                  key={t.id}
                  role="tab"
                  id={`profile-tab-${t.id}`}
                  className={`tab-btn${activeTab === t.id ? ' active' : ''}`}
                  onClick={() => handleTabChange(t.id)}
                  aria-selected={activeTab === t.id}
                  aria-controls={`profile-panel-${t.id}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'stats' && (
            <div id="profile-panel-stats" role="tabpanel" aria-labelledby="profile-tab-stats">
              <div className="grid-2" style={{ gap: '2rem', alignItems: 'start' }}>
                <div className="card" style={{ padding: '2rem' }}>
                  <h3 style={{ marginBottom: '1.5rem' }}><Icon name="globe" /> Eco Progress</h3>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontWeight: 600 }}>
                      <span>Eco Points</span>
                      <span>{user.points || 0} / 500</span>
                    </div>
                    <div style={{ height: '10px', background: 'var(--border)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', width: `${ecoPct}%`,
                        background: 'linear-gradient(90deg, var(--primary), var(--accent))',
                        borderRadius: 'var(--radius-full)',
                        transition: 'width 1s ease',
                      }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-card)' }}>
                    {[
                      { icon: 'recycle', value: user.recycled || 0, label: 'Items Recycled' },
                      { icon: 'utensils', value: user.donated || 0, label: 'Items / Meals Shared' },
                      { icon: 'brain', value: `${user.quizScore || 0}%`, label: 'Best Quiz Score' },
                      { icon: 'flame', value: user.streak || 0, label: 'Day Streak' },
                    ].map(s => (
                      <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ color: 'var(--primary)', fontSize: '1.2rem' }} aria-hidden="true"><Icon name={s.icon} /></div>
                        <div>
                          <div style={{ fontWeight: 700, lineHeight: 1.1 }}>{s.value}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{s.label}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card" style={{ padding: '2rem' }}>
                  <h3 style={{ marginBottom: '1rem' }}><Icon name="award" /> Achievements &amp; Badges</h3>
                  {Array.isArray(user.badges) && user.badges.length > 0 ? (
                    <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                      {user.badges.map(b => (
                        <span
                          key={b}
                          className="badge-tag badge-green"
                          style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', textTransform: 'capitalize' }}
                        >
                          <Icon name="award" /> {b.replace(/-/g, ' ')}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      Score 90%+ on the Eco Quiz or keep up your recycling streak to unlock badges!
                    </p>
                  )}

                  <hr style={{ margin: '1.5rem 0', border: 'none', borderTop: '1px solid var(--border-card)' }} />
                  <h4 style={{ marginBottom: '0.75rem', fontSize: '0.95rem' }}><Icon name="clock" /> Recent Eco Points Activity</h4>
                  {historyLoading ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading activity…</p>
                  ) : historyError ? (
                    <p role="alert" style={{ color: '#c62828', fontSize: '0.85rem' }}>{historyError}</p>
                  ) : pointsHistory.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No activity logged yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '220px', overflowY: 'auto' }}>
                      {pointsHistory.slice(0, 10).map(entry => (
                        <div
                          key={entry.id}
                          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', padding: '0.45rem 0.65rem', background: 'var(--bg)', borderRadius: '8px' }}
                        >
                          <span style={{ color: 'var(--text-primary)' }}>{entry.reason}</span>
                          <strong style={{ color: 'var(--primary)', whiteSpace: 'nowrap', marginLeft: '0.5rem' }}>+{entry.amount} pts</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <div id="profile-panel-leaderboard" role="tabpanel" aria-labelledby="profile-tab-leaderboard">
              <div className="section-header" style={{ marginBottom: '2rem' }}>
                <h2><Icon name="trophy" /> Community <span className="text-gradient">Leaderboard</span></h2>
                <p>Rankings updated in real-time from the backend based on eco-points earned.</p>
              </div>

              <div className="leaderboard" style={{ maxWidth: '700px', margin: '0 auto' }}>
                <div className="leaderboard-header">
                  <h3><Icon name="leaf" /> Eco Champions</h3>
                  <span style={{ fontSize: '0.8rem', opacity: 0.85 }}>{sorted.length} members</span>
                </div>

                {boardLoading && sorted.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading leaderboard from backend…
                  </div>
                ) : sorted.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No leaderboard members found yet.
                  </div>
                ) : (
                  sorted.map((u, i) => {
                    const isCurrentUser = u.id === user?.id;
                    return (
                      <div
                        key={u.id || i}
                        className={`leaderboard-row${i < 3 ? ` top-${i+1}` : ''}`}
                        style={isCurrentUser ? { background: 'rgba(46,125,50,0.08)', borderLeft: '3px solid var(--primary)' } : {}}
                        aria-label={`Rank ${i+1}: ${u.name}, ${u.points} points`}
                      >
                        <div className={`rank-badge ${i < 3 ? `rank-${i+1}` : 'rank-other'}`}>
                          {i < 3 ? MEDAL[i] : i + 1}
                        </div>
                        <div className="rank-avatar" aria-hidden="true">{u.avatar ? <Icon name={u.avatar} /> : <Icon name="leaf" />}</div>
                        <div className="rank-info">
                          <div className="rank-name">
                            {u.name}
                            {isCurrentUser && <span style={{ marginLeft: '0.5rem', fontSize: '0.72rem', background: 'var(--accent)', color: '#fff', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>You</span>}
                          </div>
                          <div className="rank-sub">{u.hostel || 'Hostel'} · {u.recycled || 0} recycled · {u.donated || 0} meals shared</div>
                        </div>
                        <div className="rank-points">
                          {u.points || 0}
                          <span className="pts-label">pts</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
