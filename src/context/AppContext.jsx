import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket, getSocket } from '../services/socketClient';

const AppContext = createContext(null);

const today = () => new Date().toISOString().slice(0, 10);

function parseRoute(rawPath) {
  const cleaned = String(rawPath || '').replace(/^\/+|\/+$/g, '');
  if (!cleaned) return { page: 'home', subRoute: null };
  const [first, ...rest] = cleaned.split('/');
  return { page: first, subRoute: rest.length > 0 ? rest.join('/') : null };
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('gh-user');
      return saved ? JSON.parse(saved) : {
        id: null,
        name: 'Eco Member',
        hostel: 'Campus',
        points: 0,
        recycled: 0,
        donated: 0,
        quizScore: 0,
        streak: 0,
        lastActionDate: null,
        badges: [],
      };
    } catch (_) {
      return { id: null, name: 'Eco Member', hostel: 'Campus', points: 0, recycled: 0, donated: 0, quizScore: 0, streak: 0, lastActionDate: null, badges: [] };
    }
  });

  const [leaderboard, setLeaderboard] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [routeInfo, setRouteInfo] = useState(() => parseRoute(window.location.pathname));
  const page = routeInfo.page;
  const subRoute = routeInfo.subRoute;

  const [mealsAvailable, setMealsAvailable] = useState(0);
  const [communityStats, setCommunityStats] = useState({ totalRecycled: 0, totalCo2SavedKg: 0 });
  const [lastLoggedAction, setLastLoggedAction] = useState(null);
  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [typingByThread, setTypingByThread] = useState({});

  const activeThreadIdRef = useRef(activeThreadId);
  const pageRef = useRef(page);
  useEffect(() => {
    activeThreadIdRef.current = activeThreadId;
  }, [activeThreadId]);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const addToast = useCallback((icon, title, message) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, icon, title, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const markRead = useCallback(async (threadId) => {
    setThreads(prev =>
      prev.map(t => (t.id === threadId ? { ...t, unreadCount: 0 } : t))
    );

    try {
      await api.messages.markRead(threadId);
    } catch (_) {}
  }, []);

  // ── Fetch Real Data from Backend on Load ────────────────────────────────────
  const refreshUserData = useCallback(async () => {
    const token = localStorage.getItem('gh-token');
    if (!token) return;

    try {
      const userRes = await api.user.getProfile();
      if (userRes && userRes.user) {
        setUser(userRes.user);
        localStorage.setItem('gh-user', JSON.stringify(userRes.user));
      }
    } catch (err) {
      console.warn('Backend user profile fetch failed:', err.message);
    }

    try {
      const threadsRes = await api.messages.getThreads();
      if (Array.isArray(threadsRes)) {
        setThreads(threadsRes);
      } else if (threadsRes && Array.isArray(threadsRes.threads)) {
        setThreads(threadsRes.threads);
        if (Array.isArray(threadsRes.onlineUserIds)) {
          setOnlineUserIds(threadsRes.onlineUserIds);
        }
      }
    } catch (err) {
      console.warn('Backend threads fetch failed:', err.message);
    }

    try {
      const lbRes = await api.leaderboard.getLeaderboard();
      if (Array.isArray(lbRes)) {
        setLeaderboard(lbRes);
      } else if (lbRes && Array.isArray(lbRes.leaderboard)) {
        setLeaderboard(lbRes.leaderboard);
      }
    } catch (err) {
      console.warn('Backend leaderboard fetch failed:', err.message);
    }

    try {
      const statsRes = await api.recycling.getStats();
      if (statsRes && typeof statsRes.mealsAvailable === 'number') {
        setMealsAvailable(statsRes.mealsAvailable);
      }
      if (statsRes && typeof statsRes.totalRecycled === 'number') {
        setCommunityStats({
          totalRecycled: statsRes.totalRecycled,
          totalCo2SavedKg: statsRes.totalCo2SavedKg || 0,
        });
      }
    } catch (err) {
      console.warn('Backend stats fetch failed:', err.message);
    }
  }, []);

  useEffect(() => {
    refreshUserData();
  }, [refreshUserData]);

  // ── Real-Time Socket.io Connection ──────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('gh-token');
    if (!token) return undefined;

    const socket = connectSocket(token);
    if (!socket) return undefined;

    const handleOnline = (ids) => {
      if (Array.isArray(ids)) setOnlineUserIds(ids);
    };

    const handleThreadUpdated = ({ thread }) => {
      if (!thread || !thread.id) return;
      socket.emit('thread:join', thread.id);
      setThreads(prev => {
        const exists = prev.some(t => t.id === thread.id);
        const next = exists
          ? prev.map(t => (t.id === thread.id ? thread : t))
          : [thread, ...prev];
        return [...next].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
      });
    };

    const handleMessageNew = ({ threadId, message, thread }) => {
      if (!threadId || !message) return;
      const isViewingThread = pageRef.current === 'messages' && activeThreadIdRef.current === threadId;

      setThreads(prev => {
        const exists = prev.some(t => t.id === threadId);
        if (thread && thread.id) {
          const updatedThread = isViewingThread ? { ...thread, unreadCount: 0 } : thread;
          const next = exists
            ? prev.map(t => (t.id === threadId ? updatedThread : t))
            : [updatedThread, ...prev];
          return [...next].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
        }

        return prev.map(t => {
          if (t.id !== threadId) return t;
          const already = (t.messages || []).some(m => m.id === message.id);
          if (already) return t;
          return {
            ...t,
            unreadCount: isViewingThread ? 0 : (t.unreadCount || 0) + 1,
            messages: [...(t.messages || []), message],
          };
        });
      });

      if (isViewingThread) {
        markRead(threadId);
      } else {
        addToast('message', message.senderName || 'New message', message.text || 'Sent a photo');
      }
    };

    const handleTypingStart = ({ threadId, userId, userName }) => {
      if (!threadId || !userId) return;
      setTypingByThread(prev => ({ ...prev, [threadId]: { userId, userName } }));
    };

    const handleTypingStop = ({ threadId }) => {
      if (!threadId) return;
      setTypingByThread(prev => {
        if (!prev[threadId]) return prev;
        const copy = { ...prev };
        delete copy[threadId];
        return copy;
      });
    };

    const handleThreadRead = ({ threadId, readAt }) => {
      if (!threadId) return;
      const readMs = readAt ? new Date(readAt).getTime() : Date.now();
      setThreads(prev =>
        prev.map(t => {
          if (t.id !== threadId) return t;
          return {
            ...t,
            otherLastReadAt: readAt || new Date().toISOString(),
            messages: (t.messages || []).map(m =>
              m.from === 'me' && new Date(m.timestamp).getTime() <= readMs
                ? { ...m, seen: true }
                : m
            ),
          };
        })
      );
    };

    const handleConnect = () => {
      socket.emit('presence:get');
    };

    socket.on('connect', handleConnect);
    socket.on('users:online', handleOnline);
    socket.on('thread:updated', handleThreadUpdated);
    socket.on('message:new', handleMessageNew);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);
    socket.on('thread:read', handleThreadRead);

    if (socket.connected) {
      socket.emit('presence:get');
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('users:online', handleOnline);
      socket.off('thread:updated', handleThreadUpdated);
      socket.off('message:new', handleMessageNew);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
      socket.off('thread:read', handleThreadRead);
    };
  }, [addToast, markRead, user?.id]);

  // Keep localStorage gh-user synced
  useEffect(() => {
    if (user && user.id) {
      localStorage.setItem('gh-user', JSON.stringify(user));
    }
  }, [user]);

  const unreadTotal = threads.reduce((sum, t) => sum + (t.unreadCount || 0), 0);

  // ── Open or Create a Conversation Thread ────────────────────────────────────
  const openThread = useCallback(async (item) => {
    try {
      const res = await api.messages.createThread({
        itemId: item.id || null,
        itemTitle: item.title || 'Community Item',
        recipientId: item.userId || item.recipientId || null,
        recipientName: item.postedBy || 'Community Member',
        recipientAvatar: item.avatar || (item.postedBy ? item.postedBy.slice(0, 2).toUpperCase() : 'CM'),
        initialMessage: item.initialMessage || null,
      });

      const thread = res?.thread || res;
      if (thread && thread.id) {
        const socket = getSocket();
        if (socket) socket.emit('thread:join', thread.id);

        setThreads(prev => {
          const exists = prev.some(t => t.id === thread.id);
          return exists ? prev.map(t => (t.id === thread.id ? thread : t)) : [thread, ...prev];
        });
        setActiveThreadId(thread.id);
        return thread.id;
      }
    } catch (err) {
      console.error('Failed to create thread on backend:', err);
      addToast('alert-triangle', 'Cannot Open Chat', err.message || 'Please try again.');
      return null;
    }
    return null;
  }, [addToast]);

  // ── Send Message ────────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (threadId, payload) => {
    const body = typeof payload === 'string' ? { text: payload } : (payload || {});
    const tempId = `m_${Date.now()}`;
    const optimisticMsg = {
      id: tempId,
      from: 'me',
      seen: false,
      text: body.text || '',
      attachmentPhoto: body.attachmentPhoto || null,
      attachmentName: body.attachmentName || null,
      timestamp: new Date().toISOString(),
    };

    setThreads(prev =>
      prev.map(t =>
        t.id === threadId
          ? {
              ...t,
              messages: [...(t.messages || []), optimisticMsg],
            }
          : t
      )
    );

    try {
      const res = await api.messages.sendMessage(threadId, body);
      if (res && res.thread) {
        setThreads(prev => prev.map(t => (t.id === threadId ? res.thread : t)));
      }
    } catch (err) {
      console.warn('Failed to send message to backend:', err.message);
      addToast('alert-triangle', 'Message Failed', err.message || 'Could not deliver message.');
    }
  }, [addToast]);

  const receiveMessage = useCallback((threadId, text) => {
    setThreads(prev =>
      prev.map(t =>
        t.id === threadId
          ? {
              ...t,
              unreadCount: (t.unreadCount || 0) + 1,
              messages: [
                ...(t.messages || []),
                { id: `m_${Date.now()}`, from: 'other', text, timestamp: new Date().toISOString() },
              ],
            }
          : t
      )
    );
  }, []);

  const emitTypingStart = useCallback((threadId) => {
    const socket = getSocket();
    if (socket && threadId) {
      socket.emit('typing:start', { threadId });
    }
  }, []);

  const emitTypingStop = useCallback((threadId) => {
    const socket = getSocket();
    if (socket && threadId) {
      socket.emit('typing:stop', { threadId });
    }
  }, []);

  // ── Award Points ────────────────────────────────────────────────────────────
  const awardPoints = useCallback(async (amount, reason) => {
    try {
      const reasonStr = typeof reason === 'string' ? reason : 'Eco challenge reward';
      const res = await api.user.awardPoints(amount, reasonStr);
      if (res && res.user) {
        setUser(res.user);
      }
      if (res?.awarded === 0) {
        addToast('info', 'Daily Limit Reached', res.message);
      } else {
        addToast('leaf', `+${res?.awarded || amount} pts`, reason);
      }
    } catch (err) {
      console.warn('Failed to sync awarded points with backend:', err.message);
    }
  }, [addToast]);

  const updateStreak = useCallback((prev) => {
    const lastDate = prev.lastActionDate;
    const todayStr = today();
    if (lastDate === todayStr) return prev;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    const newStreak = lastDate === yesterdayStr ? (prev.streak || 0) + 1 : 1;
    const isNewRecord = newStreak > 1 && newStreak % 3 === 0;
    return { ...prev, streak: newStreak, lastActionDate: todayStr, _streakNewRecord: isNewRecord };
  }, []);

  // ── Increment Recycled ──────────────────────────────────────────────────────
  const incrementRecycled = useCallback(async (category = 'Items') => {
    setUser(prev => {
      const updated = updateStreak(prev);
      if (updated._streakNewRecord) {
        setTimeout(() => addToast('flame', `${updated.streak}-day streak!`, 'Keep the momentum going!'), 800);
      }
      const { _streakNewRecord, ...clean } = updated;
      return { ...clean, recycled: (clean.recycled || 0) + 1 };
    });
    setLastLoggedAction('recycling');
    setTimeout(() => setLastLoggedAction(null), 1600);

    try {
      const res = await api.recycling.logRecycling({ category, action: 'recycled' });
      if (res && res.user) {
        setUser(res.user);
      }
      if (res && typeof res.totalRecycled === 'number') {
        setCommunityStats({
          totalRecycled: res.totalRecycled,
          totalCo2SavedKg: res.totalCo2SavedKg || 0,
        });
      }
    } catch (err) {
      console.warn('Failed to log recycling to backend:', err.message);
    }
  }, [updateStreak, addToast]);

  // ── Increment Donated ───────────────────────────────────────────────────────
  const incrementDonated = useCallback(async () => {
    setUser(prev => {
      const updated = updateStreak(prev);
      const { _streakNewRecord, ...clean } = updated;
      return { ...clean, donated: (clean.donated || 0) + 1 };
    });
    setMealsAvailable(m => Math.max(0, m + 1));
    setLastLoggedAction('share');
    setTimeout(() => setLastLoggedAction(null), 1600);

    try {
      const res = await api.recycling.logRecycling({ action: 'donated' });
      if (res && res.user) {
        setUser(res.user);
      }
      if (res && typeof res.mealsAvailable === 'number') {
        setMealsAvailable(res.mealsAvailable);
      }
      if (res && typeof res.totalRecycled === 'number') {
        setCommunityStats({
          totalRecycled: res.totalRecycled,
          totalCo2SavedKg: res.totalCo2SavedKg || 0,
        });
      }
    } catch (err) {
      console.warn('Failed to log donation to backend:', err.message);
    }
  }, [updateStreak]);

  // ── Claim Meal ──────────────────────────────────────────────────────────────
  const claimMeal = useCallback(async () => {
    setMealsAvailable(m => Math.max(0, m - 1));

    try {
      const res = await api.recycling.claimMeal();
      if (res && typeof res.mealsAvailable === 'number') {
        setMealsAvailable(res.mealsAvailable);
      }
    } catch (err) {
      console.warn('Failed to claim meal on backend:', err.message);
    }
  }, []);

  // ── Browser Navigation ──────────────────────────────────────────────────────
  useEffect(() => {
    const handlePopState = (e) => {
      if (e.state && e.state.route) {
        setRouteInfo(parseRoute(e.state.route));
      } else {
        setRouteInfo(parseRoute(window.location.pathname));
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.history.replaceState({ route: window.location.pathname }, '', window.location.pathname);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((p, replace = false) => {
    const parsed = parseRoute(p);
    setRouteInfo(parsed);
    const url = parsed.page === 'home' && !parsed.subRoute
      ? '/'
      : `/${parsed.page}${parsed.subRoute ? `/${parsed.subRoute}` : ''}`;
    if (replace) {
      window.history.replaceState({ route: url }, '', url);
    } else {
      window.history.pushState({ route: url }, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // ── Logout ──────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    disconnectSocket();
    try {
      await api.auth.logout();
    } catch (_) {}
    localStorage.removeItem('gh-token');
    localStorage.removeItem('gh-auth');
    localStorage.removeItem('gh-user');
    window.location.reload();
  }, []);

  // ── Unlock Badge ──────────────────────────────────────────────────────────
  const unlockBadge = useCallback(async (badgeId) => {
    let wasNew = false;
    setUser(prev => {
      const currentBadges = prev.badges || [];
      if (currentBadges.includes(badgeId)) return prev;
      wasNew = true;
      return { ...prev, badges: [...currentBadges, badgeId] };
    });
    if (wasNew) {
      addToast('award', 'Achievement Unlocked!', `You earned the "${badgeId.replace(/-/g, ' ')}" badge!`);
    }
    try {
      const res = await api.user.unlockBadge(badgeId);
      if (res && res.user) {
        setUser(res.user);
      }
    } catch (_) {}
  }, [addToast]);

  return (
    <AppContext.Provider value={{
      user, setUser,
      leaderboard,
      toasts, addToast, removeToast,
      page, subRoute, navigate,
      awardPoints,
      unlockBadge,
      incrementRecycled,
      incrementDonated,
      claimMeal,
      mealsAvailable,
      communityStats,
      lastLoggedAction,
      logout,
      threads,
      activeThreadId,
      setActiveThreadId,
      unreadTotal,
      openThread,
      sendMessage,
      receiveMessage,
      markRead,
      refreshUserData,
      onlineUserIds,
      typingByThread,
      emitTypingStart,
      emitTypingStop,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
