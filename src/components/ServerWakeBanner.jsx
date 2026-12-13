import React, { useState, useEffect, useRef } from 'react';
import Icon from './Icon';
import { pingServer, subscribeServerStatus, getServerStatus } from '../services/apiClient';

export default function ServerWakeBanner() {
  const [status, setStatus] = useState(() => getServerStatus());
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [justWoke, setJustWoke] = useState(false);
  const wakeTimerRef = useRef(null);

  useEffect(() => {
    const unsub = subscribeServerStatus((next) => {
      setStatus(next);
      if (next === 'waking') {
        setSecondsLeft(30);
        setJustWoke(false);
      } else if (next === 'awake') {
        setJustWoke(true);
        if (wakeTimerRef.current) clearTimeout(wakeTimerRef.current);
        wakeTimerRef.current = setTimeout(() => setJustWoke(false), 2500);
      }
    });

    // Initial check: if /api/ping takes >1.5s, show the waking banner immediately
    let settled = false;
    const coldHint = setTimeout(() => {
      if (!settled) {
        setStatus('waking');
        setSecondsLeft(30);
      }
    }, 1500);

    pingServer().then((ok) => {
      settled = true;
      clearTimeout(coldHint);
      if (ok) {
        setStatus('awake');
      }
    });

    return () => {
      unsub();
      clearTimeout(coldHint);
      if (wakeTimerRef.current) clearTimeout(wakeTimerRef.current);
    };
  }, []);

  // Countdown & auto-retry while server is waking
  useEffect(() => {
    if (status !== 'waking') return undefined;

    const countdown = setInterval(() => {
      setSecondsLeft(s => (s > 1 ? s - 1 : 1));
    }, 1000);

    const retry = setInterval(() => {
      pingServer();
    }, 3500);

    return () => {
      clearInterval(countdown);
      clearInterval(retry);
    };
  }, [status]);

  if (status === 'awake' && !justWoke) return null;
  if (status === 'checking') return null;

  const isWaking = status === 'waking';

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 9999,
        width: '100%',
        padding: '0.6rem 1rem',
        background: isWaking ? '#FFF8E1' : '#E8F5E9',
        color: isWaking ? '#7A5C00' : '#1B5E20',
        borderBottom: `1px solid ${isWaking ? '#FFE082' : '#A5D6A7'}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.6rem',
        fontSize: '0.88rem',
        fontWeight: 700,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
      }}
    >
      {isWaking ? (
        <>
          <Icon name="loader" className="spin" size={16} />
          <span>
            Server isn&apos;t awake yet — please wait up to 30 seconds ({secondsLeft}s)…
          </span>
        </>
      ) : (
        <>
          <Icon name="check-circle" size={16} />
          <span>Server is awake and ready!</span>
        </>
      )}
    </div>
  );
}
