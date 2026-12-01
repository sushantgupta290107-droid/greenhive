import Icon from '../components/Icon';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '../context/AppContext';
import api from '../services/api';
import { compressImageToDataUrl } from '../utils/imageUtils';

const CATEGORIES = ['All', 'Clothes', 'Shoes', 'Other'];
const CONDITIONS = ['New', 'Good', 'Worn'];

const CONDITION_COLORS = {
  New:  { cls: 'badge-green', label: <><Icon name="zap" />  New</> },
  Good: { cls: 'badge-sky',   label: <><Icon name="check" />  Good</> },
  Worn: { cls: 'badge-earth', label: <><Icon name="refresh-cw" />  Worn</> },
};

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = (Date.now() - new Date(dateStr)) / 60000;
  if (diff < 60) return `${Math.max(0, Math.floor(diff))}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
}

function ItemDetailSheet({ item, currentUserId, onClose, onMessage, onDelete, onToggleClaim }) {
  const cond = CONDITION_COLORS[item.condition] || CONDITION_COLORS.Good;
  const isOwner = currentUserId && item.userId === currentUserId;
  const isClaimed = item.status === 'claimed';

  return (
    <div
      className="modal-overlay share-detail-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Item: ${item.title}`}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="share-detail-sheet">
        <button className="modal-close-btn" onClick={onClose} aria-label="Close detail">✕</button>

        <div className="share-detail-hero">
          {item.photo ? (
            <img src={item.photo} alt={item.title} className="share-detail-img" />
          ) : (
            <span className="share-detail-emoji"><Icon name={item.emoji || 'package'} /></span>
          )}
        </div>

        <div className="share-detail-body">
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <span className={`badge-tag ${cond.cls}`}>{cond.label}</span>
            <span className="badge-tag badge-green">{item.category}</span>
            {isClaimed && <span className="badge-tag badge-earth">Claimed</span>}
          </div>
          <h2 style={{ marginBottom: '0.5rem', fontSize: '1.4rem' }}>{item.title}</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: 1.7 }}>
            {item.description}
          </p>

          <div className="share-detail-meta-row">
            <span><Icon name="user" /> <strong>{item.postedBy}</strong></span>
            <span><Icon name="map-pin" /> {item.pickup}</span>
            <span><Icon name="clock" /> {timeAgo(item.postedAt)}</span>
            {item.distance && <span><Icon name="map" /> {item.distance}</span>}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
            {!isOwner && (
              <button
                className="btn btn-primary share-msg-btn"
                style={{ flex: 1 }}
                id={`request-item-btn-${item.id}`}
                onClick={() => onMessage(item)}
              >
                <Icon name="handshake" /> Request Item from {(item.postedBy || 'Poster').split(' ')[0]}
              </button>
            )}

            {isOwner && (
              <>
                <button
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                  onClick={() => onToggleClaim(item)}
                >
                  <Icon name={isClaimed ? 'refresh-cw' : 'check'} /> {isClaimed ? 'Mark Available' : 'Mark as Claimed'}
                </button>
                <button
                  className="btn btn-ghost"
                  style={{ color: '#c62828' }}
                  onClick={() => onDelete(item.id)}
                >
                  <Icon name="trash-2" /> Delete Listing
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AddPostForm({ onSubmit, onCancel, userName }) {
  const [form, setForm] = useState({
    title: '',
    category: 'Clothes',
    condition: 'Good',
    description: '',
    pickup: '',
  });
  const [photo, setPhoto] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef(null);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    setCompressing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhoto(dataUrl);
    } catch (err) {
      setPhotoError(err.message || 'Failed to process photo.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        photo,
        emoji: form.category === 'Clothes' ? 'shirt' : form.category === 'Shoes' ? 'footprints' : 'package',
        postedBy: userName || 'You',
        avatar: (userName || 'You').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="form-section" style={{ marginBottom: '2rem', animation: 'fadeInUp 0.35s ease' }}>
      <h3 style={{ marginBottom: '1.5rem' }}><Icon name="handshake" /> Post an Item to Share</h3>
      <form onSubmit={handleSubmit} id="share-item-form">
        <div className="grid-2" style={{ gap: '1rem' }}>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label" htmlFor="share-title">Item Title *</label>
            <input
              id="share-title"
              type="text"
              className="form-input"
              placeholder="e.g. Denim Jacket — Size M"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="share-category">Category</label>
            <select
              id="share-category"
              className="form-select"
              value={form.category}
              onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
            >
              {['Clothes', 'Shoes', 'Other'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="share-condition">Condition</label>
            <select
              id="share-condition"
              className="form-select"
              value={form.condition}
              onChange={e => setForm(f => ({ ...f, condition: e.target.value }))}
            >
              {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label" htmlFor="share-desc">Description</label>
            <textarea
              id="share-desc"
              className="form-textarea"
              placeholder="Tell others about size, fit, history or quirks..."
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3}
            />
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label" htmlFor="share-pickup">Pickup Location on Campus *</label>
            <input
              id="share-pickup"
              type="text"
              className="form-input"
              placeholder="e.g. Hostel Block B, Common Room / Library Steps"
              value={form.pickup}
              onChange={e => setForm(f => ({ ...f, pickup: e.target.value }))}
              required
            />
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label" htmlFor="share-photo-input">Item Photo (stored in Neon DB)</label>
            <input
              ref={fileRef}
              id="share-photo-input"
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handlePhotoChange}
            />
            <div className="share-photo-grid">
              {photo ? (
                <div className="share-photo-slot share-photo-slot--filled">
                  <img src={photo} alt="Preview" />
                  <button
                    type="button"
                    className="share-photo-remove"
                    aria-label="Remove photo"
                    onClick={() => {
                      setPhoto(null);
                      if (fileRef.current) fileRef.current.value = '';
                    }}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="share-photo-slot share-photo-slot--add"
                  onClick={() => fileRef.current?.click()}
                  disabled={compressing}
                >
                  <span><Icon name={compressing ? 'loader' : 'plus'} className={compressing ? 'spin' : ''} /></span>
                  <span>{compressing ? 'Optimizing…' : 'Upload Photo'}</span>
                </button>
              )}
            </div>
            {photoError && (
              <p style={{ color: '#c62828', fontSize: '0.82rem', marginTop: '0.4rem' }}>{photoError}</p>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>Cancel</button>
          <button type="submit" id="share-submit-btn" className="btn btn-primary" disabled={submitting || compressing}>
            {submitting ? <><Icon name="loader" className="spin" /> Posting…</> : 'Post Item (+20 pts)'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ShareMarketplacePage() {
  const { addToast, navigate, openThread, user, setUser } = useApp();
  const [listings, setListings] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [formSuccess, setFormSuccess] = useState(false);
  const [error, setError] = useState(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.items.getItems({ category: filter });
      const itemsList = Array.isArray(res) ? res : res?.items || [];
      setListings(itemsList);
    } catch (err) {
      console.warn('Backend items fetch failed:', err.message);
      setError('Could not connect to backend server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleAddPost = async (data) => {
    try {
      const postPayload = {
        title: data.title,
        category: data.category,
        condition: data.condition,
        description: data.description,
        pickup: data.pickup,
        distance: '0 km',
        postedBy: data.postedBy,
        avatar: data.avatar,
        photo: data.photo || null,
        emoji: data.emoji,
      };

      const res = await api.items.createItem(postPayload);
      const createdItem = res?.item || res || { ...postPayload, id: `share_${Date.now()}` };

      setListings(prev => [createdItem, ...prev]);

      // Backend POST /api/items already awards +20 points & increments donated
      if (res?.user) {
        setUser(res.user);
      } else if (typeof res?.userPoints === 'number') {
        setUser(prev => ({ ...prev, points: res.userPoints, donated: (prev.donated || 0) + 1 }));
      }
      addToast('leaf', '+20 pts', 'Item posted — nice sharing!');

      setFormSuccess(true);
      setShowForm(false);
      setTimeout(() => setFormSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to post item:', err);
      addToast('alert-triangle', 'Error Posting Item', err.message || 'Server error');
    }
  };

  const handleDeleteItem = async (itemId) => {
    try {
      await api.items.deleteItem(itemId);
      setListings(prev => prev.filter(it => it.id !== itemId));
      setSelectedItem(null);
      addToast('check', 'Listing Deleted', 'Your item has been removed.');
    } catch (err) {
      addToast('alert-triangle', 'Delete Failed', err.message || 'Could not delete item.');
    }
  };

  const handleToggleClaim = async (item) => {
    const nextStatus = item.status === 'claimed' ? 'available' : 'claimed';
    try {
      const res = await api.items.updateItem(item.id, { status: nextStatus });
      const updated = res?.item || { ...item, status: nextStatus };
      setListings(prev => prev.map(it => (it.id === item.id ? updated : it)));
      setSelectedItem(updated);
      addToast('check', nextStatus === 'claimed' ? 'Marked Claimed' : 'Marked Available', updated.title);
    } catch (err) {
      addToast('alert-triangle', 'Update Failed', err.message || 'Could not update item.');
    }
  };

  const handleMessagePoster = async (item) => {
    setSelectedItem(null);
    const threadId = await openThread(item);
    if (threadId) {
      navigate('messages');
      addToast('message', 'Chat Opened', `Started conversation with ${(item.postedBy || 'user').split(' ')[0]}`);
    }
  };

  return (
    <main id="main-content">
      <div className="page-banner">
        <div className="container">
          <h1><Icon name="handshake" /> Share &amp; Give</h1>
          <p>Give preloved clothes, shoes, and items a second life — post or browse to connect with neighbours.</p>
        </div>
      </div>

      <div className="section">
        <div className="container">

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="tabs" role="group" aria-label="Filter item listings">
              {CATEGORIES.map(c => (
                <button
                  key={c}
                  id={`share-filter-${c.toLowerCase()}`}
                  className={`tab-btn${filter === c ? ' active' : ''}`}
                  onClick={() => setFilter(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            <button
              id="share-add-post-btn"
              className="btn btn-primary"
              onClick={() => setShowForm(s => !s)}
            >
              {showForm ? '✕ Cancel' : '+ Add Post'}
            </button>
          </div>

          {formSuccess && (
            <div className="alert alert-success" style={{ marginBottom: '1.5rem', animation: 'fadeInUp 0.3s ease' }}>
              <span><Icon name="award" /></span>
              <span><strong>Item posted!</strong> You earned +20 pts for sharing.</span>
            </div>
          )}

          {error && (
            <div className="alert alert-warning" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span><Icon name="alert-triangle" /> {error}</span>
              <button className="btn btn-ghost btn-sm" onClick={fetchItems}>Retry</button>
            </div>
          )}

          {showForm && (
            <AddPostForm
              onSubmit={handleAddPost}
              onCancel={() => setShowForm(false)}
              userName={user?.name}
            />
          )}

          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}><Icon name="loader" className="spin" /></div>
              <h3>Loading shared items from backend…</h3>
            </div>
          ) : listings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}><Icon name="handshake" /></div>
              <h3>No items found in this category</h3>
              <p>Be the first to post an item!</p>
            </div>
          ) : (
            <div className="share-grid">
              {listings.map(item => {
                const cond = CONDITION_COLORS[item.condition] || CONDITION_COLORS.Good;
                const isOwner = user?.id && item.userId === user.id;
                const isClaimed = item.status === 'claimed';

                return (
                  <article
                    key={item.id}
                    className="share-card card"
                    aria-label={`Share item: ${item.title}`}
                    onClick={() => setSelectedItem(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && setSelectedItem(item)}
                    id={`share-card-${item.id}`}
                    style={isClaimed ? { opacity: 0.78 } : undefined}
                  >
                    <div className="share-card-img-wrap">
                      {item.photo ? (
                        <img src={item.photo} alt={item.title} className="share-card-img" loading="lazy" />
                      ) : (
                        <span className="share-card-emoji"><Icon name={item.emoji || 'package'} /></span>
                      )}
                      <span className={`share-card-cond-badge badge-tag ${cond.cls}`}>
                        {cond.label}
                      </span>
                    </div>

                    <div className="share-card-body">
                      <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                        <span className="badge-tag badge-green" style={{ fontSize: '0.7rem' }}>{item.category}</span>
                        {isClaimed && (
                          <span className="badge-tag badge-earth" style={{ fontSize: '0.7rem' }}>Claimed</span>
                        )}
                      </div>
                      <h3 className="share-card-title">{item.title}</h3>
                      <div className="share-card-meta">
                        <span><Icon name="user" /> {item.postedBy}</span>
                        {item.distance && <span><Icon name="map" /> {item.distance}</span>}
                        <span><Icon name="map-pin" /> {item.pickup}</span>
                      </div>
                      <div style={{ marginTop: '0.85rem' }}>
                        {isOwner ? (
                          <button
                            className="btn btn-outline"
                            style={{ fontSize: '0.78rem', padding: '0.4rem 0.75rem', width: '100%' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedItem(item);
                            }}
                          >
                            Manage Your Listing
                          </button>
                        ) : (
                          <button
                            className="btn btn-primary"
                            style={{ fontSize: '0.78rem', padding: '0.4rem 0.75rem', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMessagePoster(item);
                            }}
                          >
                            <Icon name="message" /> Message {(item.postedBy || 'Poster').split(' ')[0]}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '3rem', padding: '2rem', background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border-card)' }}>
            <p style={{ fontSize: '1rem' }}>
              <Icon name="sprout" /> <strong>{listings.length} items listed</strong> for sharing in your community
              <br />
              <span style={{ fontSize: '0.85rem', marginTop: '0.4rem', display: 'block' }}>
                Every item shared = less fast fashion waste + 20 pts for you <Icon name="heart" />
              </span>
            </p>
          </div>

        </div>
      </div>

      {selectedItem && (
        <ItemDetailSheet
          item={selectedItem}
          currentUserId={user?.id}
          onClose={() => setSelectedItem(null)}
          onMessage={handleMessagePoster}
          onDelete={handleDeleteItem}
          onToggleClaim={handleToggleClaim}
        />
      )}
    </main>
  );
}
