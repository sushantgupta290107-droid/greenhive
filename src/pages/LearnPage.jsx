import Icon from '../components/Icon';
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { learnService } from '../services';
import quizQuestions from '../data/quizData.json';
import wasteCategories from '../data/wasteCategories.json';
import schemesData from '../data/schemes.json';
import factsData from '../data/facts.json';
import recyclingMaterials from '../data/recyclingMaterials.json';

function QuizComponent({ onComplete }) {
  const { awardPoints, addToast, setUser } = useApp();
  const [questions,   setQuestions]   = useState(quizQuestions);
  const [current,     setCurrent]     = useState(0);
  const [selected,    setSelected]    = useState(null);
  const [score,       setScore]       = useState(0);
  const [answered,    setAnswered]    = useState(false);
  const [done,        setDone]        = useState(false);
  const [history,     setHistory]     = useState([]);
  const [showReview,  setShowReview]  = useState(false);

  useEffect(() => {
    learnService.getQuizzes().then(q => {
      if (Array.isArray(q) && q.length > 0) setQuestions(q);
    });
  }, []);

  const q        = questions[current] || questions[0];
  const progress = ((current) / questions.length) * 100;
  const totalPts = questions.reduce((a, item) => a + (item.points || 10), 0);

  const handleSelect = (idx) => {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    const isCorrect = idx === q.correct;
    if (isCorrect) {
      const pts = q.points || 10;
      setScore(s => s + pts);
      awardPoints(pts, `Correct! "${q.options[idx]}"`);
    }
    setHistory(h => [...h, { q, selected: idx, wasCorrect: isCorrect }]);
  };

  const handleNext = () => {
    if (current + 1 >= questions.length) {
      const finalScore = score;
      const pct = Math.round((finalScore / totalPts) * 100);
      setDone(true);
      learnService.submitQuiz({ score: finalScore, totalPts, percentage: pct })
        .then((res) => {
          if (res?.user) {
            setUser(res.user);
          }
          if (pct >= 90) {
            addToast('award', 'Achievement Unlocked!', 'You earned the "quiz master" badge!');
          }
        })
        .catch(() => {});
      if (onComplete) onComplete(pct);
    } else {
      setCurrent(c => c + 1);
      setSelected(null);
      setAnswered(false);
    }
  };

  const reset = () => {
    setCurrent(0); setSelected(null); setScore(0);
    setAnswered(false); setDone(false); setHistory([]); setShowReview(false);
  };

  const finalScore = done ? score : 0;
  const pctScore   = Math.round(finalScore / totalPts * 100);

  if (done) {
    if (showReview) {
      return (
        <div className="quiz-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <button className="btn btn-outline" style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }} onClick={() => setShowReview(false)}>← Back</button>
            <h3 style={{ margin: 0 }}>Answer Review</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {history.map(({ q, selected, wasCorrect }, i) => (
              <div key={i} style={{ border: `2px solid ${wasCorrect ? '#4caf50' : '#ef5350'}`, borderRadius: 'var(--radius-lg)', padding: '1rem 1.25rem', background: wasCorrect ? 'rgba(76,175,80,0.05)' : 'rgba(239,83,80,0.05)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
                  <span>{wasCorrect ? <Icon name="check" /> : <Icon name="x" />}</span>
                  <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Q{i + 1} · {q.category}</span>
                </div>
                <p style={{ fontWeight: 600, marginBottom: '0.75rem', fontSize: '0.95rem' }}>{q.question}</p>
                {q.options.map((opt, oi) => {
                  const isCorrectOpt  = oi === q.correct;
                  const isSelectedOpt = oi === selected;
                  let bg = 'transparent', color = 'var(--text-primary)', border = '1px solid var(--border-card)';
                  if (isCorrectOpt)             { bg = 'rgba(76,175,80,0.12)'; color = '#2e7d32'; border = '1px solid #4caf50'; }
                  else if (isSelectedOpt && !wasCorrect) { bg = 'rgba(239,83,80,0.12)'; color = '#c62828'; border = '1px solid #ef5350'; }
                  return (
                    <div key={oi} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.45rem 0.75rem', borderRadius: 'var(--radius-md)', background: bg, border, color, marginBottom: '0.35rem', fontSize: '0.88rem' }}>
                      <span style={{ fontWeight: 700, minWidth: 18 }}>{String.fromCharCode(65 + oi)}.</span>
                      <span style={{ flex: 1 }}>{opt}</span>
                      {isCorrectOpt && <span style={{ marginLeft: 'auto', fontWeight: 700 }}><><Icon name="check" size="0.9em" /> Correct</></span>}
                      {isSelectedOpt && !wasCorrect && <span style={{ marginLeft: 'auto', fontWeight: 700 }}><><Icon name="x" size="0.9em" /> Your answer</></span>}
                    </div>
                  );
                })}
                <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', marginTop: '0.6rem', fontStyle: 'italic' }}><Icon name="lightbulb" /> {q.explanation}</p>
              </div>
            ))}
          </div>
          <button className="btn btn-primary" style={{ width: '100%', marginTop: '1.5rem' }} onClick={reset}><><Icon name="refresh-cw" size="0.9em" /> Try Again</></button>
        </div>
      );
    }

    return (
      <div className="quiz-card">
        <div className="quiz-score">
          <div className="score-circle" style={{ borderColor: pctScore >= 80 ? '#4caf50' : pctScore >= 60 ? '#ff9800' : '#ef5350' }}>
            <span style={{ fontSize: '1.6rem', fontWeight: 800, color: pctScore >= 80 ? '#4caf50' : pctScore >= 60 ? '#ff9800' : '#ef5350' }}>{pctScore}%</span>
          </div>
          <h2 style={{ marginBottom: '0.4rem' }}>
            {pctScore >= 80 ? <><Icon name="award" />  Excellent!</> : pctScore >= 60 ? <><Icon name="check" />  Good Job!</> : <><Icon name="book" />  Keep Learning!</>}
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            You scored <strong style={{ color: 'var(--primary)' }}>{finalScore}/{totalPts} points</strong>
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
            <span style={{ background: 'rgba(76,175,80,0.12)', color: '#2e7d32', borderRadius: 'var(--radius-full)', padding: '0.3rem 0.85rem', fontSize: '0.82rem', fontWeight: 600 }}><Icon name="check-circle" size="0.9em" /> {history.filter(h => h.wasCorrect).length} correct</span>
            <span style={{ background: 'rgba(239,83,80,0.12)', color: '#c62828', borderRadius: 'var(--radius-full)', padding: '0.3rem 0.85rem', fontSize: '0.82rem', fontWeight: 600 }}><Icon name="x" /> {history.filter(h => !h.wasCorrect).length} wrong</span>
          </div>
          {pctScore >= 90 && (
            <div className="alert alert-success" style={{ marginBottom: '1.25rem', justifyContent: 'center' }}><Icon name="award" /> You unlocked the <strong>Quiz Master</strong> badge!</div>
          )}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" id="quiz-retry-btn" onClick={reset}><><Icon name="refresh-cw" size="0.9em" /> Try Again</></button>
            <button className="btn btn-outline" id="quiz-review-btn" onClick={() => setShowReview(true)}><Icon name="file-text" /> Review Answers</button>
            <button className="btn btn-outline" id="quiz-share-btn" onClick={() => addToast('leaf', 'Result shared!', `${pctScore}% on Green Hive Quiz!`)}><Icon name="share" /> Share</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="quiz-card" role="form" aria-label="Eco quiz">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
        <span style={{ fontWeight: 600 }}>Question {current + 1} <span style={{ opacity: 0.6 }}>of {questions.length}</span></span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="badge-tag badge-green">{q.category}</span>
          <span style={{ fontWeight: 700, color: 'var(--primary)' }}>+{q.points} pts</span>
        </div>
      </div>
      <div className="quiz-progress" role="progressbar" aria-valuenow={current} aria-valuemin={0} aria-valuemax={questions.length}>
        <div className="quiz-progress-bar" style={{ width: `${progress}%` }} />
      </div>

      <p className="quiz-question">{q.question}</p>

      <div className="quiz-options" role="group" aria-label="Answer options">
        {q.options.map((opt, i) => {
          let cls = 'quiz-option';
          if (answered) {
            if (i === q.correct)                cls += ' correct';
            else if (i === selected)            cls += ' wrong';
          }
          return (
            <button key={i} id={`quiz-option-${current}-${i}`} className={cls} onClick={() => handleSelect(i)} disabled={answered} aria-pressed={selected === i}>
              <span className="quiz-option-letter">{String.fromCharCode(65 + i)}</span>
              <span style={{ flex: 1 }}>{opt}</span>
              {answered && i === q.correct && <span style={{ marginLeft: 'auto', fontWeight: 700, color: '#2e7d32' }}><Icon name="check" size="0.9em" /></span>}
              {answered && i === selected && i !== q.correct && <span style={{ marginLeft: 'auto', fontWeight: 700, color: '#c62828' }}><Icon name="x" size="0.9em" /></span>}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className={`quiz-feedback ${selected === q.correct ? 'feedback-correct' : 'feedback-wrong'}`} style={{ marginTop: '1rem' }}>
          {selected === q.correct
            ? <><strong><Icon name="check-circle" size="0.9em" /> Correct!</strong> {q.explanation}</>
            : <><strong><Icon name="x" /> Wrong.</strong> Correct answer: <strong>"{q.options[q.correct]}"</strong><br /><span style={{ opacity: 0.9 }}><Icon name="lightbulb" /> {q.explanation}</span></>
          }
        </div>
      )}

      {answered && (
        <button id="quiz-next-btn" className="btn btn-primary" style={{ marginTop: '1rem', width: '100%' }} onClick={handleNext}>
          {current + 1 >= questions.length ? <><Icon name="trophy" /> See Results</> : 'Next Question →'}
        </button>
      )}

      <div style={{ marginTop: '0.75rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        Score so far: <strong style={{ color: 'var(--primary)' }}>{score} pts</strong>
      </div>
    </div>
  );
}

const GAME_BINS = [
  { id: 'recycling', label: 'Recycle',   icon: 'recycle',  color: 'bin-green',  accepts: ['recycling'] },
  { id: 'organic',   label: 'Compost',   icon: 'sprout',  color: 'bin-earth',  accepts: ['organic']   },
  { id: 'hazardous', label: 'Hazardous', icon: 'alert-triangle',  color: 'bin-yellow', accepts: ['hazardous'] },
  { id: 'general',   label: 'General',   icon: 'trash-2', color: 'bin-black',  accepts: ['general']   },
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getAllItems() {
  return wasteCategories.flatMap(cat => cat.items.map(item => ({ ...item, category: cat.id })));
}

function WasteGame() {
  const { awardPoints } = useApp();
  const allItems = getAllItems();

  const [queue,    setQueue]    = useState(() => shuffle(allItems));
  const [qIdx,     setQIdx]     = useState(0);
  const [score,    setScore]    = useState(0);
  const [streak,   setStreak]   = useState(0);
  const [correct,  setCorrect]  = useState(0);
  const [total,    setTotal]    = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [animKey,  setAnimKey]  = useState(0);

  const current    = queue[qIdx % queue.length];
  const correctBin = GAME_BINS.find(b => b.accepts.includes(current.category));
  const accuracy   = total > 0 ? Math.round((correct / total) * 100) : 0;

  const nextItem = useCallback(() => {
    setQIdx(i => i + 1);
    setFeedback(null);
    setAnimKey(k => k + 1);
  }, []);

  const handleBin = (bin) => {
    if (feedback) return;
    const isCorrect  = bin.accepts.includes(current.category);
    const newStreak  = isCorrect ? streak + 1 : 0;
    setStreak(newStreak);
    setTotal(t => t + 1);
    if (isCorrect) {
      const pts = newStreak >= 3 ? 15 : 10;
      setScore(s => s + pts);
      setCorrect(c => c + 1);
      awardPoints(pts, newStreak >= 3 ? <><Icon name="flame" />  Streak x${newStreak}! +${pts}</> : `Correct sort! +${pts}`);
      setFeedback({ isCorrect: true, tip: current.tip, streak: newStreak, pts });
    } else {
      setFeedback({ isCorrect: false, correctBin, chosenBin: bin, tip: current.tip });
    }
    setTimeout(nextItem, 2200);
  };

  const resetGame = () => {
    setQueue(shuffle(allItems)); setQIdx(0); setScore(0); setStreak(0);
    setCorrect(0); setTotal(0); setFeedback(null); setAnimKey(k => k + 1);
  };

  return (
    <div className="waste-game">
      <div className="game-score" role="status" aria-live="polite">
        <div className="game-score-item"><div className="value">{score}</div><div className="label">Points</div></div>
        <div className="game-score-item"><div className="value">{streak}<span style={{ fontSize: '0.9rem' }}><Icon name="flame" /></span></div><div className="label">Streak</div></div>
        <div className="game-score-item"><div className="value">{accuracy}%</div><div className="label">Accuracy</div></div>
        <div className="game-score-item"><div className="value">{total}</div><div className="label">Sorted</div></div>
      </div>

      <div className="waste-game-area">
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Which bin does this belong in?</p>

        <div key={animKey} className="waste-item-display" aria-live="polite" style={{ animation: 'modalPopIn 0.35s cubic-bezier(0.175,0.885,0.32,1.275)' }}>
          {current.emoji}
        </div>
        <div className="waste-item-name">{current.name}</div>

        {feedback && (
          <div className={`quiz-feedback ${feedback.isCorrect ? 'feedback-correct' : 'feedback-wrong'}`} style={{ marginTop: '0.75rem' }} role="alert">
            {feedback.isCorrect ? (
              <>
                <strong><Icon name="check-circle" size="0.9em" /> Correct!</strong> {feedback.tip}
                {feedback.streak >= 3 && <span style={{ display: 'block', marginTop: '0.2rem', fontWeight: 700, color: 'var(--primary)' }}><Icon name="flame" /> {feedback.streak}-streak! +{feedback.pts} pts</span>}
              </>
            ) : (
              <>
                <strong><Icon name="x" /> Wrong!</strong> <strong>"{current.name}"</strong> goes in the <strong style={{ color: 'var(--primary)' }}>{feedback.correctBin?.label}</strong> bin, not {feedback.chosenBin?.label}.
                <br /><span style={{ opacity: 0.9, fontSize: '0.85rem' }}><Icon name="lightbulb" /> {feedback.tip}</span>
              </>
            )}
          </div>
        )}

        <div className="waste-bins" role="group" aria-label="Recycling bins">
          {GAME_BINS.map(bin => {
            const isCorrectHighlight = feedback && !feedback.isCorrect && bin.id === feedback.correctBin?.id;
            return (
              <button
                key={bin.id}
                id={`game-bin-${bin.id}`}
                className={`waste-bin ${bin.color}${isCorrectHighlight ? ' bin-correct-highlight' : ''}`}
                onClick={() => handleBin(bin)}
                disabled={!!feedback}
                aria-label={`${bin.label} bin`}
              >
                <span className="bin-icon" aria-hidden="true"><Icon name={bin.icon} /></span>
                <span className="bin-label">{bin.label}</span>
                {isCorrectHighlight && <span style={{ display: 'block', fontSize: '0.65rem', fontWeight: 700, color: '#2e7d32', marginTop: '0.2rem' }}>← Correct!</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>3+ in a row = bonus points! <Icon name="flame" /></p>
        <button className="btn btn-outline" style={{ padding: '0.35rem 0.9rem', fontSize: '0.82rem' }} onClick={resetGame}><><Icon name="refresh-cw" /> Reset</></button>
      </div>
    </div>
  );
}

function RecyclingProcessModal({ material, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const phaseColors = { Collection: 'var(--primary)', Sorting: 'var(--sky)', Processing: 'var(--yellow)', 'End Product': 'var(--reward)' };

  return (
    <div className="modal-overlay process-modal-overlay" role="dialog" aria-modal="true" aria-label={`${material.label} recycling process`} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="process-modal">
        <div className="process-modal-header">
          <span className="process-modal-emoji"><Icon name={material.emoji} /></span>
          <div>
            <h2 className="process-modal-title">{material.label} — Full Recycling Process</h2>
            <a href={material.qrUrl} target="_blank" rel="noreferrer" className="process-modal-src-link"><Icon name="paperclip" /> Source: {material.sourceLabel} ↗</a>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <ol className="process-steps-list" aria-label="Recycling steps">
          {material.steps.map(step => (
            <li key={step.step} className="process-step">
              <div className="process-step-num" style={{ background: phaseColors[step.phase] || 'var(--primary)' }}>{step.step}</div>
              <div className="process-step-body">
                <div className="process-step-phase-tag" style={{ color: phaseColors[step.phase] || 'var(--primary)' }}>{step.phase}</div>
                <h4 className="process-step-title">{step.title}</h4>
                <p className="process-step-detail">{step.detail}</p>
                {step.image && <img src={step.image} alt={step.title} className="process-step-img" loading="lazy" />}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function SchemesBrowser() {
  const [filter, setFilter] = useState('All');
  const [schemes, setSchemes] = useState(schemesData);

  useEffect(() => {
    learnService.getSchemes().then(data => {
      if (Array.isArray(data) && data.length > 0) setSchemes(data);
    });
  }, []);

  const categories     = ['All', ...new Set(schemes.map(s => s.category))];
  const visibleSchemes = filter === 'All' ? schemes : schemes.filter(s => s.category === filter);

  return (
    <div className="schemes-browser">
      <h3 style={{ marginBottom: '0.5rem' }}>Browse Indian Sustainability Initiatives</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>All sources are Indian govt. / registered organisations.</p>
      <div className="sorting-filter-chips" style={{ marginBottom: '1.5rem' }}>
        {categories.map(cat => (
          <button key={cat} className={`sorting-chip ${filter === cat ? 'active' : ''}`} onClick={() => setFilter(cat)}>{cat}</button>
        ))}
      </div>
      <div className="schemes-grid">
        {visibleSchemes.map(s => (

          <div key={s.id} className="scheme-card">
            <div className="scheme-card-icon"><Icon name={s.icon} /></div>
            <p className="scheme-card-fact">"{s.fact}"</p>
            <h4 className="scheme-card-title">{s.title}</h4>
            <p className="scheme-card-desc">{s.description}</p>
            <div style={{ marginTop: '0.25rem', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>For: {s.forWho}</div>
            <a href={s.sourceUrl} target="_blank" rel="noreferrer" className="scheme-card-link">Visit Official Portal ↗</a>
          </div>
        ))}
      </div>
    </div>
  );
}

const INDIA_FACTS = [
  { icon: 'factory', fact: "India generates over 3.5 million tonnes of plastic waste annually — the CPCB EPR portal mandates producers to collect it back. Only ~30% is formally recycled.", source: 'CPCB EPR Portal, 2023', material: 'plastic',  region: '🇮🇳 India' },
  { icon: 'truck', fact: "India is the world's third-largest e-waste generator at 3.2 million MT/year. Karo Sambhav and Attero offer free authorised pickup across 500+ cities.",            source: 'Global E-Waste Monitor, 2024', material: 'ewaste',  region: '🇮🇳 India' },
  { icon: 'tree', fact: "India lost 1.5 million hectares of tree cover between 2001–2023. The Green India Mission targets afforesting 5 million hectares by 2030.",                       source: 'Global Forest Watch / MoEFCC', material: 'paper',   region: '🇮🇳 India' },
  { icon: 'trash-2', fact: "India generates 62 million tonnes of municipal solid waste per year. SWM Rules 2016 mandate wet-dry-hazardous segregation at source in every household.",     source: 'MoEFCC SWM Rules, 2022', material: 'organic', region: '🇮🇳 India' },
  { icon: 'zap', fact: "Recycled aluminium uses 95% less energy than smelting bauxite. India's aluminium recycling rate has grown to ~40% — highest among base metals.",              source: 'CPCB / Aluminium Association of India', material: 'metal',   region: '🇮🇳 India' },
  { icon: 'flask-conical', fact: "India produces 4 million tonnes of glass annually; recycled glass (cullet) melts at lower temperatures, saving 25% energy per tonne produced.",               source: 'Indian Glass Forum, 2023', material: 'glass',   region: '🇮🇳 India' },
];

function FactsSection({ onOpenProcess }) {
  const [search, setSearch] = useState('');
  const [allFacts, setAllFacts] = useState(() => [
    ...INDIA_FACTS,
    ...factsData.map(f => ({ ...f, material: null, region: 'Global' })),
  ]);

  useEffect(() => {
    learnService.getFacts().then(data => {
      if (Array.isArray(data) && data.length > 0) {
        setAllFacts(data);
      }
    });
  }, []);

  const filtered = search
    ? allFacts.filter(f => f.fact.toLowerCase().includes(search.toLowerCase()) || f.source.toLowerCase().includes(search.toLowerCase()))
    : allFacts;

  return (
    <div>
      <div style={{ position: 'relative', marginBottom: '2rem' }}>
        <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}><Icon name="search" /></span>
        <input
          type="text"
          placeholder="Search facts…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: '100%', boxSizing: 'border-box', padding: '0.75rem 2.5rem', border: '1.5px solid var(--border-card)', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '0.95rem', outline: 'none', fontFamily: 'inherit' }}
        />
        {search && (
          <button onClick={() => setSearch('')} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1.1rem' }}>✕</button>
        )}
      </div>

      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}><Icon name="search" /></div>
          <p>No facts matching "<strong>{search}</strong>"</p>
        </div>
      )}

      <div className="grid-3">
        {filtered.map((item, i) => (
          <div
            key={i}
            className="fact-flipcard"
            onClick={() => item.material && onOpenProcess(item.material)}
            role={item.material ? "button" : "article"}
            tabIndex={item.material ? 0 : undefined}
            onKeyDown={e => e.key === 'Enter' && item.material && onOpenProcess(item.material)}
            aria-label={item.fact}
            style={{ cursor: item.material ? 'pointer' : 'default' }}
          >
            <div className="card" style={{ padding: '1.75rem', height: '100%', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '2.2rem' }}><Icon name={item.icon} /></span>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.2rem 0.6rem', borderRadius: 'var(--radius-full)', background: item.region?.includes('India') ? 'rgba(255,153,0,0.12)' : 'rgba(33,150,243,0.1)', color: item.region?.includes('India') ? '#e65100' : '#1565c0' }}>
                  {item.region === 'Global' ? <><Icon name="globe" /> Global</> : item.region}
                </span>
              </div>
              <p style={{ fontSize: '0.9rem', lineHeight: '1.65', color: 'var(--text-primary)', marginBottom: '0.75rem', flexGrow: 1 }}>{item.fact}</p>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: item.material ? '0.75rem' : '0' }}><Icon name="book" /> {item.source}</div>
              {item.material && (
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--primary)' }}>
                  <Icon name="search" /> Tap to see full process →
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LearnPage() {
  const [activeTab,       setActiveTab]       = useState('quiz');
  const [processMaterial, setProcessMaterial] = useState(null);

  const openProcessModal = (materialId) => {
    const mat = recyclingMaterials.find(m => m.id === materialId);
    if (mat) setProcessMaterial(mat);
  };

  return (
    <main id="main-content">
      <div className="page-banner">
        <div className="container">
          <h1><Icon name="book" /> Eco Learning Hub</h1>
          <p>Test your knowledge, play the sorting game, and explore fascinating eco facts.</p>
        </div>
      </div>

      <div style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-card)', padding: '1rem 0', position: 'sticky', top: 'var(--nav-height)', zIndex: 100 }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'center' }}>
          <div className="tabs" role="tablist" aria-label="Learning sections">
            {[
              { id: 'quiz',  label: <><Icon name="brain" />  Eco Quiz</>    },
              { id: 'game',  label: <><Icon name="gamepad2" />  Sorting Game</> },
              { id: 'facts', label: <><Icon name="globe" />  Did You Know</> },
            ].map(t => (
              <button key={t.id} role="tab" id={`learn-tab-${t.id}`} className={`tab-btn${activeTab === t.id ? ' active' : ''}`} onClick={() => setActiveTab(t.id)} aria-selected={activeTab === t.id} aria-controls={`learn-panel-${t.id}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="section">
        <div className="container">

          {activeTab === 'quiz' && (
            <div id="learn-panel-quiz" role="tabpanel" aria-labelledby="learn-tab-quiz">
              <div className="section-header" style={{ marginBottom: '2rem' }}>
                <div className="badge">{quizQuestions.length} Questions</div>
                <h2><Icon name="brain" /> Eco <span className="text-gradient">Quiz</span></h2>
                <p>Test your sustainability knowledge. Wrong answers reveal the correct one instantly!</p>
              </div>
              <QuizComponent onComplete={() => {}} />
            </div>
          )}

          {activeTab === 'game' && (
            <div id="learn-panel-game" role="tabpanel" aria-labelledby="learn-tab-game">
              <div className="section-header" style={{ marginBottom: '2rem' }}>
                <div className="badge">Interactive</div>
                <h2><Icon name="gamepad2" /> Waste Sorting <span className="text-gradient">Game</span></h2>
                <p>Click the correct bin for each item. Wrong picks reveal where it really belongs!</p>
              </div>
              <WasteGame />
            </div>
          )}

          {activeTab === 'facts' && (
            <div id="learn-panel-facts" role="tabpanel" aria-labelledby="learn-tab-facts">
              <div className="section-header" style={{ marginBottom: '2rem' }}>
                <h2><Icon name="globe" /> Did You <span className="text-gradient">Know?</span></h2>
                <p>Search all facts, read their sources, and tap 🇮🇳 India cards to see the full recycling process.</p>
              </div>
              <FactsSection onOpenProcess={openProcessModal} />

              <hr style={{ margin: '3rem 0', border: 'none', borderTop: '1px solid var(--border-card)' }} />

              <SchemesBrowser />
            </div>
          )}

        </div>
      </div>

      {processMaterial && (
        <RecyclingProcessModal material={processMaterial} onClose={() => setProcessMaterial(null)} />
      )}
    </main>
  );
}
