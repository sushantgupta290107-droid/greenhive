import Icon from '../components/Icon';
import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import api from '../services/api';

const YOUTH_INSIGHTS = [
  { stat: '500+', insight: 'Textbooks are thrown away every year when they could be shared.' },
  { stat: '2 Tons', insight: 'Of e-waste is generated locally annually.' },
  { stat: '80%', insight: 'Of people say they want to recycle but don\'t know where the bins are.' },
  { stat: '3000+', insight: 'Single-use plastic cups are used in local cafeterias weekly.' },
];

const SECTORS = [
  { img: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&w=600&q=80', title: 'recycle', desc: 'Earn points by throwing waste in the correct bin.', route: 'recycling' },
  { img: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=600&q=80', title: 'eco map', desc: 'Find recycling bins, NGOs, and live city air quality (AQI) near you.', route: 'map' },
  { img: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80', title: 'share & chat', desc: 'Trade items with fellow students and message to arrange pickups.', route: 'share' },
  { img: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80', title: 'learn & earn', desc: 'Play daily quizzes, learn about the environment, and earn extra points.', route: 'learn' },
];

export default function HomePage() {
  const { navigate, user, addToast } = useApp();
  const [slide, setSlide] = useState(0);

  const [role, setRole] = useState('A Student');
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setSlide(s => (s + 1) % 3), 5000);
    return () => clearInterval(timer);
  }, []);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!name.trim() || !email.trim() || !subject.trim()) {
      setSubmitError('Please fill in your name, email, and subject.');
      return;
    }

    setSubmitting(true);
    try {
      await api.contact.submit({
        role,
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSucceeded(true);
      setEmail('');
      setSubject('');
      setMessage('');
      addToast('check', 'Message Sent', 'Your message was saved to the Green Hive team.');
    } catch (err) {
      setSubmitError(err.message || 'Could not submit your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="karo-page">
      <section className="karo-hero">
        <div className="karo-hero-slider">
          <div className={`karo-hero-slide ${slide === 0 ? 'active' : ''}`} style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=2000)' }} />
          <div className={`karo-hero-slide ${slide === 1 ? 'active' : ''}`} style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&q=80&w=2000)' }} />
          <div className={`karo-hero-slide ${slide === 2 ? 'active' : ''}`} style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&q=80&w=2000)' }} />
          <div className="karo-hero-overlay" />
        </div>

        <div className="karo-hero-content">
          <h1 className="karo-heading" style={{ color: '#fff' }}>Swap old items, use the right bins, <br />and keep the environment clean.</h1>
        </div>
      </section>

      <section className="karo-ticker-wrap">
        <div className="karo-ticker">
          {[...YOUTH_INSIGHTS, ...YOUTH_INSIGHTS].map((item, i) => (
            <div className="karo-ticker-item" key={i}>
              <span className="karo-ticker-stat">{item.stat}</span>
              <span className="karo-ticker-lbl">{item.insight}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="karo-mission">
        <div className="karo-mission-text">
          <span className="karo-eyebrow">A community initiative</span>
          <h2 className="karo-heading">Why we built this</h2>
          <p style={{ fontSize: '1.2rem', lineHeight: '1.6', color: '#ccc', maxWidth: '600px' }}>
            We were tired of seeing perfectly good electronics and books thrown away. Green Hive is our way to ensure items are reused by others, and waste ends up in the right bins.
          </p>
        </div>
        <div className="karo-mission-img" style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1200)' }} />
      </section>

      <section className="karo-section karo-sectors">
        <span className="karo-eyebrow">What to do?</span>
        <h2 className="karo-heading">Everything in one place</h2>
        <div className="karo-sector-grid">
          {SECTORS.map((s, i) => (
            <div className="karo-sector-card" key={i} onClick={() => navigate(s.route)} style={{ cursor: 'pointer' }}>
              <img src={s.img} alt={s.title} className="karo-sector-img" />
              <div className="karo-sector-content">
                <h3 className="karo-sector-title">{s.title}</h3>
                <p className="karo-sector-desc">{s.desc}</p>
                <a href="#" className="karo-link" onClick={(e) => { e.preventDefault(); navigate(s.route); }}>explore <Icon name="arrow-right" /></a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="karo-section karo-testimonials">
        <div className="karo-test-grid" style={{ marginTop: '3rem' }}>
          {[
            { title: 'Zero E-Waste', desc: 'No broken charger or battery should end up in a regular bin. Proper recycling is our biggest target.' },
            { title: 'Community Help', desc: 'Instead of throwing away old books or clothes, share them with others and help the community.' },
            { title: 'Awareness', desc: 'Teaching everyone that a small effort (like putting plastic in the right bin) can make a huge impact on nature.' }
          ].map((goal, i) => (
            <div className="karo-test-card" key={i}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '1rem', color: '#fff' }}>{goal.title}</div>
              <div style={{ fontSize: '1.1rem', lineHeight: '1.6', opacity: 0.9 }}>{goal.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="karo-section karo-contact">
        <span className="karo-eyebrow">Get in touch</span>
        <h2 className="karo-heading">Contact the team</h2>

        <form className="karo-form" onSubmit={handleContactSubmit}>
          {succeeded ? (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--karo-green)' }}>
              <Icon name="check-circle" style={{ fontSize: '4rem', marginBottom: '1rem' }} />
              <h2>Thanks for reaching out!</h2>
              <p>We've received your message and stored it securely. We'll get back to you soon.</p>
              <button
                type="button"
                className="karo-btn"
                style={{ marginTop: '1.25rem' }}
                onClick={() => setSucceeded(false)}
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <>
              <div className="karo-role-radios">
                <span style={{ fontWeight: '700', marginRight: '1rem' }}>I am:</span>
                {['A Student', 'Faculty / Staff', 'Other'].map((r) => (
                  <label className="karo-radio-label" key={r}>
                    <input
                      type="radio"
                      name="role"
                      value={r}
                      checked={role === r}
                      onChange={() => setRole(r)}
                      required
                    />{' '}
                    {r}
                  </label>
                ))}
              </div>

              <div className="karo-form-grid">
                <input
                  type="text"
                  name="name"
                  className="karo-input"
                  placeholder="Full Name *"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                />
                <input
                  type="email"
                  name="email"
                  className="karo-input"
                  placeholder="Your Email *"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
                <select
                  name="subject"
                  className="karo-input full"
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  required
                >
                  <option value="">What's this about? *</option>
                  <option value="Bug report / Issue">Bug report / Issue</option>
                  <option value="Join the team">Join the team</option>
                  <option value="Feedback or Suggestion">Feedback or Suggestion</option>
                  <option value="Other">Other</option>
                </select>
                <textarea
                  name="message"
                  className="karo-input full"
                  placeholder="Your Message"
                  rows="4"
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                />
                {submitError && (
                  <div className="full" style={{ color: '#c62828', fontSize: '0.9rem', fontWeight: 600 }}>
                    {submitError}
                  </div>
                )}
                <div className="full" style={{ textAlign: 'right' }}>
                  <button type="submit" className="karo-btn" disabled={submitting}>
                    {submitting ? 'Submitting...' : 'Submit Details'}
                  </button>
                </div>
              </div>
            </>
          )}
        </form>
      </section>

    </main>
  );
}
