import Icon from '../components/Icon';
import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import SortingGuide from '../components/SortingGuide';
import { recyclingService } from '../services';

export default function RecyclingPage() {
  const { mealsAvailable, communityStats, incrementDonated, claimMeal, addToast } = useApp();
  const [activeTab, setActiveTab] = useState('guide');
  const [tips, setTips]           = useState([]);

  useEffect(() => {
    recyclingService.getEcoTips().then(data => setTips(data || [])).catch(() => {});
  }, []);

  const handleDonateMeal = async () => {
    await incrementDonated();
    addToast('utensils', 'Meal Shared!', 'Thank you for donating a surplus meal to the campus pool.');
  };

  const handleClaimMeal = async () => {
    if (mealsAvailable <= 0) return;
    await claimMeal();
    addToast('check', 'Meal Claimed', 'Enjoy your community meal! Pick up from the dining sharing counter.');
  };

  return (
    <main id="main-content">
      <div className="page-banner" role="banner">
        <div className="container">
          <h1><Icon name="recycle" /> Recycling &amp; Food Share</h1>
          <p>Learn what goes where, share surplus campus meals, and track community impact.</p>
        </div>
      </div>

      <div style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-card)', padding: '0.75rem 0', position: 'sticky', top: 'var(--header-h)', zIndex: 100 }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'center' }}>
          <div className="tabs" role="tablist" aria-label="Recycling sections">
            {[
              { id: 'guide', label: <><Icon name="file-text" /> Sorting Guide</> },
              { id: 'food',  label: <><Icon name="utensils" /> Food Share</> },
              { id: 'tips',  label: <><Icon name="lightbulb" /> Eco Tips</> },
            ].map(t => (
              <button
                key={t.id}
                role="tab"
                id={`recycling-tab-${t.id}`}
                className={`tab-btn${activeTab === t.id ? ' active' : ''}`}
                onClick={() => setActiveTab(t.id)}
                aria-selected={activeTab === t.id}
                aria-controls={`recycling-panel-${t.id}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="section">
        <div className="container">
          {activeTab === 'guide' && (
            <div id="recycling-panel-guide" role="tabpanel" aria-labelledby="recycling-tab-guide">
              <div className="section-header" style={{ marginBottom: '1.5rem' }}>
                <h2>What Goes <span className="text-gradient">Where?</span></h2>
                <p>Filter by category, then tap a card to view guidelines and log recycling (+15 pts).</p>
              </div>
              <SortingGuide />
            </div>
          )}

          {activeTab === 'food' && (
            <div id="recycling-panel-food" role="tabpanel" aria-labelledby="recycling-tab-food">
              <div className="section-header" style={{ marginBottom: '2rem' }}>
                <h2><Icon name="utensils" /> Campus Food <span className="text-gradient">Sharing</span></h2>
                <p>Reduce food waste by sharing extra mess/cafeteria meals or claiming an available meal.</p>
              </div>

              <div className="grid-3" style={{ marginBottom: '2rem' }}>
                <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--primary)' }}>{mealsAvailable}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Meals Available Now</div>
                </div>
                <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--primary)' }}>{communityStats.totalRecycled}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Community Items Recycled</div>
                </div>
                <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--primary)' }}>{communityStats.totalCo2SavedKg} kg</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Estimated CO₂ Saved</div>
                </div>
              </div>

              <div className="card" style={{ padding: '2rem', maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
                <h3 style={{ marginBottom: '0.5rem' }}>Share or Claim a Meal</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
                  Have an unused dining coupon or extra packed meal? Donate it to the community pool so another student can claim it instead of letting it go to waste.
                </p>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button
                    id="food-donate-btn"
                    className="btn btn-primary"
                    onClick={handleDonateMeal}
                  >
                    <Icon name="heart" /> Donate a Surplus Meal
                  </button>
                  <button
                    id="food-claim-btn"
                    className="btn btn-outline"
                    onClick={handleClaimMeal}
                    disabled={mealsAvailable <= 0}
                  >
                    <Icon name="utensils" /> {mealsAvailable > 0 ? `Claim Meal (${mealsAvailable} left)` : 'No Meals Available'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tips' && (
            <div id="recycling-panel-tips" role="tabpanel" aria-labelledby="recycling-tab-tips">
              <div className="section-header" style={{ marginBottom: '2rem' }}>
                <h2><Icon name="lightbulb" /> Top Eco <span className="text-gradient">Tips</span></h2>
                <p>Small daily habits that add up to enormous environmental savings.</p>
              </div>

              <div className="grid-3">
                {tips.map((tip, i) => (
                  <div key={tip.title} className="card tip-card">
                    <div className="tip-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</div>
                    <div className="tip-content">
                      <h4>{tip.title}</h4>
                      <p style={{ fontSize: '0.9rem', marginTop: '0.3rem' }}>{tip.body}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{
                marginTop: '2.5rem',
                background: 'linear-gradient(135deg, rgba(46,125,50,0.08), rgba(102,187,106,0.05))',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-xl)',
                padding: '2rem',
                textAlign: 'center',
              }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }} aria-hidden="true"><Icon name="globe" /></div>
                <h3 style={{ marginBottom: '0.5rem' }}>Did You Know?</h3>
                <p style={{ maxWidth: '600px', margin: '0 auto', fontSize: '1.05rem' }}>
                  Recycling one aluminium can saves enough energy to run a TV for <strong>3 hours</strong>.{' '}
                  Recycling a tonne of paper saves <strong>17 trees</strong> and 7,000 gallons of water.
                </p>
              </div>
            </div>
          )}

        </div>
      </div>
    </main>
  );
}
