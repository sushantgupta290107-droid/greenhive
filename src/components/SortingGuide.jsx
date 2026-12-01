import Icon from './Icon';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { recyclingService } from '../services';
import { useApp } from '../context/AppContext';

export default function SortingGuide() {
  const { incrementRecycled, addToast } = useApp();
  const [categories,    setCategories]    = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [activeFilter,  setActiveFilter]  = useState('all');
  const [openCategory,  setOpenCategory]  = useState(null);
  const [dismissing,    setDismissing]    = useState(false);

  const triggerRefs   = useRef({});
  const sheetRef      = useRef(null);
  const closeBtnRef   = useRef(null);
  const swipeStartY   = useRef(null);

  useEffect(() => {
    let mounted = true;
    recyclingService.getSortingCategories()
      .then(data => {
        if (mounted) {
          setCategories(data || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const category = categories.find(c => c.id === openCategory);

  const visibleCats = activeFilter === 'all'
    ? categories
    : categories.filter(c => c.id === activeFilter);

  const openSheet = useCallback((id) => {
    setOpenCategory(id);
    setDismissing(false);
  }, []);

  const closeSheet = useCallback(() => {
    setDismissing(true);
    const prevId = openCategory;
    setTimeout(() => {
      setOpenCategory(null);
      setDismissing(false);
      if (prevId && triggerRefs.current[prevId]) {
        triggerRefs.current[prevId].focus();
      }
    }, 320);
  }, [openCategory]);

  useEffect(() => {
    if (openCategory && closeBtnRef.current) {
      const t = setTimeout(() => closeBtnRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
  }, [openCategory]);

  useEffect(() => {
    if (!openCategory) return;
    const onKey = (e) => { if (e.key === 'Escape') closeSheet(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openCategory, closeSheet]);

  useEffect(() => {
    document.body.style.overflow = openCategory ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [openCategory]);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el || !openCategory) return;

    const onTouchStart = (e) => {
      swipeStartY.current = e.touches[0].clientY;
    };

    const onTouchMove = (e) => {
      if (swipeStartY.current === null) return;
      const delta = e.touches[0].clientY - swipeStartY.current;
      if (delta > 0) {
        e.preventDefault();
        el.style.transform = `translateY(${Math.min(delta * 0.6, 160)}px)`;
        el.style.transition = 'none';
      }
    };

    const onTouchEnd = (e) => {
      if (swipeStartY.current === null) return;
      const delta = e.changedTouches[0].clientY - swipeStartY.current;
      el.style.transform = '';
      el.style.transition = '';
      if (delta > 80) closeSheet();
      swipeStartY.current = null;
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove',  onTouchMove,  { passive: false });
    el.addEventListener('touchend',   onTouchEnd,   { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove',  onTouchMove);
      el.removeEventListener('touchend',   onTouchEnd);
    };
  }, [openCategory, closeSheet]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>
        <Icon name="loader" className="spin" size={28} />
        <p style={{ marginTop: '0.5rem' }}>Loading waste sorting guide…</p>
      </div>
    );
  }

  return (
    <section aria-label="Sorting guide">
      <div className="sorting-filter-bar" role="group" aria-label="Filter by waste category">
        <div className="sorting-filter-chips">
          <button
            id="sort-filter-all"
            className={`sorting-chip${activeFilter === 'all' ? ' active' : ''}`}
            style={activeFilter === 'all' ? { borderColor: 'var(--primary)', color: 'var(--primary)' } : {}}
            onClick={() => setActiveFilter('all')}
            aria-pressed={activeFilter === 'all'}
          >
            All
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              id={`sort-filter-${cat.id}`}
              className={`sorting-chip${activeFilter === cat.id ? ' active' : ''}`}
              style={activeFilter === cat.id
                ? { borderColor: cat.color, color: cat.color, boxShadow: `0 2px 10px ${cat.color}28` }
                : {}
              }
              onClick={() => setActiveFilter(cat.id)}
              aria-pressed={activeFilter === cat.id}
            >
              <Icon name={cat.emoji || 'recycle'} /> {cat.label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="guide-grid" role="list">
        {visibleCats.map(cat => (
          <article
            key={cat.id}
            className="guide-card-tile"
            id={`category-card-${cat.id}`}
            role="listitem"
            style={{ '--cat-color': cat.color, '--cat-bg': cat.bgColor, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
          >
            <div
              onClick={() => openSheet(cat.id)}
              style={{ width: '100%', height: '140px', overflow: 'hidden', cursor: 'pointer', background: cat.bgColor }}
            >
              <img
                src={`/images/recycling/${cat.id}.jpg`}
                alt={cat.label}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                loading="lazy"
              />
            </div>
            <button
              ref={el => { triggerRefs.current[cat.id] = el; }}
              id={`guide-tile-btn-${cat.id}`}
              className="guide-tile-btn"
              onClick={() => openSheet(cat.id)}
              aria-haspopup="dialog"
              aria-expanded={openCategory === cat.id}
            >
              <span className="guide-tile-accent" aria-hidden="true" />
              <span className="guide-tile-icon" aria-hidden="true" style={{ fontSize: '1.25rem', color: cat.color }}>
                <Icon name={cat.emoji || 'recycle'} />
              </span>
              <span className="guide-tile-text">
                <span className="guide-tile-label">{cat.label}</span>
                <span className="guide-tile-hint">
                  {(cat.accept || []).length} accepted · {(cat.avoid || []).length} to avoid
                </span>
              </span>
              <span className="guide-tile-chevron" aria-hidden="true">›</span>
            </button>
          </article>
        ))}
      </div>

      <div className="alert alert-success" style={{ marginTop: '1.5rem' }}>
        <span aria-hidden="true"><Icon name="leaf" /></span>
        <span>
          <strong>Local facilities may vary.</strong> Check with your campus or municipal recycling centre for specific guidelines.
        </span>
      </div>

      {openCategory && category && (
        <>
          <div
            className="guide-sheet-backdrop"
            onClick={closeSheet}
            aria-hidden="true"
          />

          <dialog
            open
            ref={sheetRef}
            className={`guide-detail-sheet${dismissing ? ' dismissing' : ''}`}
            aria-modal="true"
            aria-label={`${category.label} recycling guide`}
          >
            <div className="guide-sheet-handle" aria-hidden="true" />

            <header className="guide-sheet-header" style={{ '--cat-color': category.color }}>
              <div className="guide-sheet-title-row">
                <span className="guide-sheet-icon" aria-hidden="true" style={{ fontSize: '1.5rem', color: category.color }}>
                  <Icon name={category.emoji || 'recycle'} />
                </span>
                <div>
                  <h2 className="guide-sheet-title">{category.label}</h2>
                  <p className="guide-sheet-summary">{category.summary}</p>
                </div>
              </div>
              <button
                ref={closeBtnRef}
                className="guide-sheet-close"
                onClick={closeSheet}
                id="guide-sheet-close-btn"
                aria-label={`Close ${category.label} guide`}
              >
                ✕
              </button>
            </header>

            <div className="guide-sheet-body">
              <div style={{ borderRadius: '12px', overflow: 'hidden', marginBottom: '1rem', maxHeight: '200px' }}>
                <img
                  src={`/images/recycling/${category.id}.jpg`}
                  alt={category.label}
                  style={{ width: '100%', height: '200px', objectFit: 'cover', display: 'block' }}
                />
              </div>

              <section className="guide-sheet-section" aria-label="Pro tip">
                <div className="guide-sheet-tip-block">
                  <span className="guide-tip-icon" aria-hidden="true"><Icon name="lightbulb" /></span>
                  <p className="guide-tip-text">
                    {category.id === 'paper'   && 'Flatten all cardboard before putting it out — it doubles how much fits in a bin.'}
                    {category.id === 'plastic' && 'Check the number inside the triangle. Numbers 1 and 2 are most widely accepted at kerbside.'}
                    {category.id === 'glass'   && 'Never break glass intentionally — loose shards are a hazard for recycling workers.'}
                    {category.id === 'metal'   && 'Crush aluminium cans — a crushed can takes up 40% less space in your bin.'}
                    {category.id === 'organic' && 'Layer greens (wet food scraps) with browns (dry leaves, cardboard) for fast, odour-free compost.'}
                    {category.id === 'ewaste'  && 'Most large electronics retailers have free take-back bins near the entrance.'}
                  </p>
                </div>
              </section>

              <section className="guide-sheet-section" aria-label="What to recycle and what to avoid">
                <div className="guide-sheet-do-dont">
                  <div className="guide-sheet-do">
                    <h3 className="guide-do-heading">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <circle cx="8" cy="8" r="7.5" stroke="currentColor" strokeWidth="1.3"/>
                        <path d="M4.5 8l2.5 2.5 4.5-4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Accepted
                    </h3>
                    <ul className="guide-sheet-list guide-sheet-list-do">
                      {(category.accept || []).map(item => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="guide-sheet-dont">
                    <h3 className="guide-dont-heading">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <circle cx="8" cy="8" r="7.5" stroke="currentColor" strokeWidth="1.3"/>
                        <path d="M5 5l6 6M11 5l-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                      Avoid
                    </h3>
                    <ul className="guide-sheet-list guide-sheet-list-dont">
                      {(category.avoid || []).map(item => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              <section className="guide-sheet-section guide-dyk" aria-label="Did you know">
                <p className="guide-dyk-label">
                  <span aria-hidden="true"><Icon name="globe" /></span> Did You Know?
                </p>
                <p className="guide-dyk-text">{category.didYouKnow}</p>
              </section>

              <div className="guide-sheet-cta" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => {
                    incrementRecycled(category.label);
                    addToast('recycle', '+15 pts', `Logged ${category.label} recycling!`);
                    closeSheet();
                  }}
                >
                  <Icon name="recycle" /> {category.cta || `Log ${category.label}`} (+15 pts)
                </button>
                <button
                  className="btn btn-ghost guide-sheet-back-btn"
                  onClick={closeSheet}
                  id="guide-sheet-back-btn"
                >
                  ← Back
                </button>
              </div>
            </div>
          </dialog>
        </>
      )}
    </section>
  );
}
