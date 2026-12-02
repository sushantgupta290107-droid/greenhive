import Icon from '../components/Icon';
import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import api from '../services/api';
import { compressImageToDataUrl } from '../utils/imageUtils';

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diffMin = (now - d) / 60000;
  if (diffMin < 1)    return 'Just now';
  if (diffMin < 60)   return `${Math.floor(diffMin)}m ago`;
  if (diffMin < 1440) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

function formatDay(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString())     return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
}

function Avatar({ initials = '?', size = 44 }) {
  const colors = [
    '#2E7D32', '#1565C0', '#E8652A', '#F9A825', '#6A1B9A', '#00838F',
  ];
  const color = colors[(initials.charCodeAt(0) || 65) % colors.length];
  return (
    <div
      className="msg-avatar"
      style={{ width: size, height: size, background: color, fontSize: Math.round(size * 0.38) }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

function ThreadList({ threads, onlineUserIds, onSelect, onNewChat }) {
  const [search, setSearch] = useState('');

  const filtered = threads.filter(t => {
    const q = search.toLowerCase();
    return t.participantName.toLowerCase().includes(q) || (t.itemTitle && t.itemTitle.toLowerCase().includes(q));
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <input
            type="search"
            className="map-search-input"
            placeholder="Search conversations or items..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: '100%', padding: '0.65rem 1rem 0.65rem 2.2rem' }}
          />
          <span style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#888' }}>
            <Icon name="search" size="1rem" />
          </span>
        </div>
        <button
          className="btn btn-primary"
          onClick={onNewChat}
          style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.65rem 1rem' }}
        >
          <Icon name="plus" /> New Chat
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="msg-empty-state" style={{ padding: '3rem 1rem', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-card)' }}>
          <div className="msg-empty-icon" style={{ fontSize: '2.5rem', color: 'var(--primary)', marginBottom: '0.5rem' }}>
            <Icon name="message" />
          </div>
          <h3>{search ? 'No matching conversations' : 'No conversations yet'}</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 400, margin: '0.5rem auto 1rem' }}>
            {search ? 'Try a different search term or start a new chat.' : 'Tap "Message [poster]" on any item in Community, or click New Chat to reach out to campus eco coordinators.'}
          </p>
          <button className="btn btn-primary" onClick={onNewChat}>
            <Icon name="plus" /> Start a Conversation
          </button>
        </div>
      ) : (
        <div className="thread-list" role="list" aria-label="Message threads">
          {filtered.map(t => {
            const lastMsg = (t.messages || [])[(t.messages || []).length - 1];
            const hasUnread = t.unreadCount > 0;
            const isOnline = Boolean(
              t.participantId && (onlineUserIds.includes(t.participantId) || (onlineUserIds.length === 0 && t.isOnline))
            );
            return (
              <button
                key={t.id}
                id={`thread-${t.id}`}
                className={`thread-row ${hasUnread ? 'thread-row--unread' : ''}`}
                onClick={() => onSelect(t)}
                role="listitem"
                aria-label={`Chat with ${t.participantName}${hasUnread ? `, ${t.unreadCount} unread` : ''}`}
              >
                <div className="thread-avatar-wrap" aria-hidden="true">
                  <Avatar initials={t.participantAvatar} size={50} />
                  {isOnline && <span className="thread-online-dot" />}
                </div>

                <div className="thread-info">
                  <div className="thread-top-row">
                    <span className={`thread-name ${hasUnread ? 'thread-name--bold' : ''}`}>
                      {t.participantName}
                    </span>
                    {lastMsg && (
                      <span className={`thread-time ${hasUnread ? 'thread-time--bold' : ''}`}>
                        {formatTime(lastMsg.timestamp)}
                      </span>
                    )}
                  </div>

                  {t.itemTitle && (
                    <div className="thread-item-chip">
                      <Icon name="tag" size="0.9em" /> {t.itemTitle}
                    </div>
                  )}

                  <div className="thread-preview-row">
                    <p className={`thread-preview ${hasUnread ? 'thread-preview--unread' : ''}`}>
                      {lastMsg
                        ? (
                          <>
                            {lastMsg.from === 'me' ? (
                              <>
                                <Icon
                                  name="check-check"
                                  size="0.95em"
                                  color={lastMsg.seen ? '#2196F3' : 'var(--text-muted)'}
                                />{' '}
                                You:{' '}
                              </>
                            ) : ''}
                            {lastMsg.attachmentPhoto && !lastMsg.text ? '📷 Photo' : lastMsg.text}
                          </>
                        )
                        : 'No messages yet — say hi!'}
                    </p>
                    {hasUnread && (
                      <span className="thread-badge" aria-label={`${t.unreadCount} unread`}>
                        {t.unreadCount > 9 ? '9+' : t.unreadCount}
                      </span>
                    )}
                  </div>
                </div>

                <span className="thread-chevron" aria-hidden="true">›</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function getSmartQuickReplies(thread, currentUserId) {
  const msgs = thread.messages || [];
  const isSeller = Boolean(currentUserId && thread.itemOwnerId && currentUserId === thread.itemOwnerId);
  const lastMsg = msgs[msgs.length - 1];

  if (!lastMsg) {
    return isSeller
      ? [
          "Hi! Let me know if you'd like to pick this up.",
          'Still available for pickup!',
          'Happy to share more details or photos.',
        ]
      : [
          'Hi, is this still available?',
          'What condition is it in?',
          'Where and when can I pick it up?',
        ];
  }

  const text = (lastMsg.text || '').toLowerCase();

  if (lastMsg.from === 'other') {
    if (lastMsg.attachmentPhoto) {
      return [
        'Thanks for the photo!',
        'Looks great! When can we meet?',
        'On my way shortly!',
      ];
    }
    if (/\b(available|still|have it|taken|claimed)\b/.test(text)) {
      return isSeller
        ? [
            "Yes, it's still available!",
            'Sorry, someone just claimed it.',
            'Yes! When would you like to pick it up?',
          ]
        : [
            'Great! Where can we meet?',
            'Can I pick it up today?',
            'Could you share a quick photo?',
          ];
    }
    if (/\b(where|location|meet|pickup|pick up|block|hostel|place|spot)\b/.test(text)) {
      return isSeller
        ? [
            'We can meet near the library steps.',
            "I'm at my hostel common room.",
            'What time works best for you?',
          ]
        : [
            'Library steps works for me!',
            'I can come to your hostel block.',
            'Can we meet today around 5 PM?',
          ];
    }
    if (/\b(when|time|today|tomorrow|pm|am|evening|morning|5|reach|coming|omw)\b/.test(text)) {
      return [
        'Works for me! See you then.',
        'Can we shift by 30 minutes?',
        'Message me once you reach!',
      ];
    }
    if (/\b(photo|pic|picture|image|condition)\b/.test(text)) {
      return isSeller
        ? [
            'Sure, sending a photo now!',
            "It's in great condition, barely used.",
            'Let me know if you want to inspect it in person.',
          ]
        : [
            'Thanks! Looks good to me.',
            'Where can we meet for pickup?',
            'Can I pick it up today?',
          ];
    }
    if (/\b(thanks|thank you|great|awesome|ok|okay|sure|sounds good|cool|yes)\b/.test(text)) {
      return isSeller
        ? [
            "You're welcome! See you soon.",
            'Let me know when you arrive.',
            'Happy to pass it on!',
          ]
        : [
            'See you soon!',
            "I'll message you when I'm there.",
            'Thanks again!',
          ];
    }
    return isSeller
      ? [
          "Yes, it's available!",
          'We can meet at the library steps.',
          'What time works best for you?',
        ]
      : [
          'Sounds good! What time works?',
          'Where can we meet for pickup?',
          'Thanks, see you soon!',
        ];
  }

  // Last message was sent by me -> suggest helpful follow-ups
  return isSeller
    ? [
        'Let me know what time works.',
        "I'll hold it for you until today evening.",
        'Ping me when you are near pickup!',
      ]
    : [
        'I can pick it up today if you are free.',
        'Let me know a good time & place.',
        'Could you share a photo of the item?',
      ];
}

function ChatView({ thread, onBack }) {
  const {
    user,
    sendMessage,
    markRead,
    onlineUserIds,
    typingByThread,
    emitTypingStart,
    emitTypingStop,
    addToast,
  } = useApp();
  const [input, setInput] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [pendingPhotoName, setPendingPhotoName] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [sendAnim, setSendAnim] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimer = useRef(null);
  const fileInputRef = useRef(null);

  const isOnline = Boolean(
    thread.participantId &&
      (onlineUserIds.includes(thread.participantId) || (onlineUserIds.length === 0 && thread.isOnline))
  );
  const typingInfo = typingByThread[thread.id];
  const isTyping = Boolean(typingInfo);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [(thread.messages || []).length, isTyping]);

  useEffect(() => {
    if (thread.unreadCount > 0) {
      markRead(thread.id);
    }
  }, [thread.id, thread.unreadCount, markRead]);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 150);
    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
      emitTypingStop(thread.id);
    };
  }, [thread.id, emitTypingStop]);

  const handleInputChange = (val) => {
    setInput(val);
    emitTypingStart(thread.id);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      emitTypingStop(thread.id);
    }, 1500);
  };

  const handleSend = (overrideText) => {
    const trimmed = (overrideText !== undefined ? overrideText : input).trim();
    if (!trimmed && !pendingPhoto) return;

    sendMessage(thread.id, {
      text: trimmed,
      attachmentPhoto: pendingPhoto || null,
      attachmentName: pendingPhotoName || null,
    });

    if (overrideText === undefined) {
      setInput('');
    }
    setPendingPhoto(null);
    setPendingPhotoName('');
    emitTypingStop(thread.id);
    setSendAnim(true);
    setTimeout(() => setSendAnim(false), 300);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSend();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPendingPhoto(dataUrl);
      setPendingPhotoName(file.name);
    } catch (err) {
      addToast('alert-triangle', 'Photo Error', err.message || 'Could not attach photo.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const grouped = [];
  let lastDay = null;
  (thread.messages || []).forEach(msg => {
    const day = new Date(msg.timestamp).toDateString();
    if (day !== lastDay) {
      grouped.push({ type: 'divider', day: formatDay(msg.timestamp), key: `d-${day}` });
      lastDay = day;
    }
    grouped.push({ type: 'msg', ...msg });
  });

  useEffect(() => {
    if (!lightboxPhoto) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxPhoto]);

  const quickReplies = getSmartQuickReplies(thread, user?.id);

  return (
    <div className="chat-view-full" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: '650px', background: 'var(--bg)' }}>
      {/* Header */}
      <div className="chat-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.85rem 1.25rem', borderBottom: '1px solid var(--border-card)', background: 'var(--bg-card)' }}>
        <button
          className="chat-back-btn btn"
          onClick={onBack}
          aria-label="Back to inbox"
          style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', padding: '0.2rem 0.5rem', color: 'var(--primary)' }}
        >
          ‹
        </button>

        <div className="chat-header-avatar" aria-hidden="true" style={{ position: 'relative' }}>
          <Avatar initials={thread.participantAvatar} size={42} />
          <span
            className="chat-online-dot"
            style={{
              position: 'absolute',
              bottom: 0,
              right: 0,
              width: 10,
              height: 10,
              background: isOnline ? '#43A047' : '#9E9E9E',
              borderRadius: '50%',
              border: '2px solid #fff',
            }}
          />
        </div>

        <div className="chat-header-info" style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>{thread.participantName}</div>
          <div style={{ fontSize: '0.78rem', color: isTyping ? 'var(--primary)' : isOnline ? '#43A047' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            {isTyping ? <><Icon name="edit-2" size="0.9em" /> typing…</> : isOnline ? <><Icon name="circle" size="0.6em" /> Online now</> : 'Offline'}
          </div>
        </div>

        {thread.itemTitle && (
          <div className="chat-item-pill" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'rgba(46,125,50,0.1)', color: 'var(--primary)', padding: '0.35rem 0.75rem', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 600 }}>
            <Icon name="tag" size="0.9em" /> <span>{thread.itemTitle}</span>
          </div>
        )}
      </div>

      {/* Messages Scroll Area */}
      <div
        className="chat-messages-area"
        role="log"
        aria-label="Chat messages"
        aria-live="polite"
        style={{ flex: 1, overflowY: 'auto', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
      >
        {(thread.messages || []).length === 0 && (
          <div className="chat-empty" style={{ textAlign: 'center', margin: 'auto', padding: '2rem' }}>
            <div className="chat-empty-avatar" aria-hidden="true" style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
              <Avatar initials={thread.participantAvatar} size={64} />
            </div>
            <p className="chat-empty-name" style={{ fontWeight: 700, fontSize: '1.1rem' }}>{thread.participantName}</p>
            <p className="chat-empty-hint" style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              This is the start of your conversation about <strong>{thread.itemTitle || 'this item'}</strong>.
            </p>
          </div>
        )}

        {grouped.map(item =>
          item.type === 'divider' ? (
            <div key={item.key} className="chat-day-divider" role="separator" style={{ textAlign: 'center', margin: '0.75rem 0' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'var(--bg-card)', padding: '0.2rem 0.65rem', borderRadius: '10px' }}>{item.day}</span>
            </div>
          ) : (
            <div
              key={item.id}
              className={`chat-bubble-row ${item.from === 'me' ? 'chat-bubble-row--me' : 'chat-bubble-row--other'}`}
              style={{
                display: 'flex',
                justifyContent: item.from === 'me' ? 'flex-end' : 'flex-start',
                alignItems: 'flex-end',
                gap: '0.5rem',
              }}
            >
              {item.from === 'other' && (
                <div className="chat-bubble-avatar" aria-hidden="true">
                  <Avatar initials={thread.participantAvatar} size={28} />
                </div>
              )}
              <div style={{ maxWidth: '75%', display: 'flex', flexDirection: 'column', alignItems: item.from === 'me' ? 'flex-end' : 'flex-start' }}>
                <div
                  className={`chat-bubble ${item.from === 'me' ? 'chat-bubble--me' : 'chat-bubble--other'}`}
                  style={{
                    padding: item.attachmentPhoto ? '0.5rem' : '0.7rem 1rem',
                    borderRadius: item.from === 'me' ? '18px 18px 2px 18px' : '18px 18px 18px 2px',
                    background: item.from === 'me' ? 'var(--primary)' : 'var(--bg-card)',
                    color: item.from === 'me' ? '#fff' : 'var(--text-primary)',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                    fontSize: '0.92rem',
                    lineHeight: '1.45',
                    wordBreak: 'break-word',
                  }}
                >
                  {item.attachmentPhoto && (
                    <img
                      src={item.attachmentPhoto}
                      alt={item.attachmentName || 'Shared attachment'}
                      onClick={() =>
                        setLightboxPhoto({
                          src: item.attachmentPhoto,
                          name: item.attachmentName || 'Shared photo',
                        })
                      }
                      title="Click to view full photo"
                      style={{
                        maxWidth: '260px',
                        maxHeight: '220px',
                        borderRadius: '12px',
                        display: 'block',
                        objectFit: 'cover',
                        cursor: 'pointer',
                        marginBottom: item.text ? '0.45rem' : 0,
                      }}
                    />
                  )}
                  {item.text && (
                    <div style={item.attachmentPhoto ? { padding: '0 0.4rem 0.2rem' } : undefined}>
                      {item.text}
                    </div>
                  )}
                </div>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.25rem', padding: '0 0.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  {formatTime(item.timestamp)}
                  {item.from === 'me' && (
                    <Icon
                      name="check-check"
                      size="1.05em"
                      color={item.seen ? '#2196F3' : 'var(--text-muted)'}
                      aria-label={item.seen ? 'Seen' : 'Sent'}
                    />
                  )}
                </span>
              </div>
            </div>
          )
        )}

        {isTyping && (
          <div className="chat-bubble-row chat-bubble-row--other" aria-label="Typing" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Avatar initials={thread.participantAvatar} size={28} />
            <div style={{ background: 'var(--bg-card)', padding: '0.5rem 0.85rem', borderRadius: '18px', border: '1px solid var(--border-card)', display: 'flex', gap: '4px', alignItems: 'center' }}>
              <span className="typing-dot" style={{ width: 6, height: 6, background: 'var(--primary)', borderRadius: '50%', animation: 'pulse 1s infinite' }} />
              <span className="typing-dot" style={{ width: 6, height: 6, background: 'var(--primary)', borderRadius: '50%', animation: 'pulse 1s infinite 0.2s' }} />
              <span className="typing-dot" style={{ width: 6, height: 6, background: 'var(--primary)', borderRadius: '50%', animation: 'pulse 1s infinite 0.4s' }} />
            </div>
          </div>
        )}

        <div ref={bottomRef} style={{ height: 4 }} />
      </div>

      {/* Quick replies */}
      <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', padding: '0.5rem 1rem', background: 'var(--bg-card)', borderTop: '1px solid var(--border-card)' }}>
        {quickReplies.map((q, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSend(q)}
            style={{
              fontSize: '0.78rem',
              padding: '0.35rem 0.75rem',
              borderRadius: '20px',
              border: '1px solid var(--primary)',
              background: 'rgba(46,125,50,0.06)',
              color: 'var(--primary)',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              fontWeight: '600',
            }}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Pending photo preview */}
      {pendingPhoto && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem 1rem', background: 'var(--bg-card)', borderTop: '1px solid var(--border-card)' }}>
          <img src={pendingPhoto} alt="Preview" style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover' }} />
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {pendingPhotoName || 'Attached photo'}
          </span>
          <button
            type="button"
            onClick={() => { setPendingPhoto(null); setPendingPhotoName(''); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#c62828', fontWeight: 700 }}
          >
            ✕ Remove
          </button>
        </div>
      )}

      {/* Input bar */}
      <form className="chat-input-bar" onSubmit={handleSubmit} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1rem', background: 'var(--bg-card)', borderTop: '1px solid var(--border-card)' }}>
        <input
          type="file"
          ref={fileInputRef}
          style={{ display: 'none' }}
          accept="image/*"
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="chat-attach-btn"
          aria-label="Attach photo"
          onClick={() => fileInputRef.current?.click()}
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.4rem', fontSize: '1.2rem', display: 'flex', alignItems: 'center' }}
          title="Attach photo of pickup spot or item"
        >
          <Icon name="paperclip" />
        </button>
        <input
          ref={inputRef}
          id="chat-msg-input"
          type="text"
          className="chat-input-field"
          placeholder={`Message ${thread.participantName.split(' ')[0]}…`}
          value={input}
          onChange={e => handleInputChange(e.target.value)}
          aria-label="Type a message"
          autoComplete="off"
          style={{ flex: 1, padding: '0.65rem 1rem', borderRadius: '25px', border: '1.5px solid var(--border-card)', background: 'var(--bg)', outline: 'none', fontSize: '0.9rem' }}
        />
        <button
          id="chat-send-btn"
          type="submit"
          className={`chat-send-btn ${sendAnim ? 'chat-send-btn--pulse' : ''}`}
          aria-label="Send message"
          disabled={!input.trim() && !pendingPhoto}
          style={{
            background: (input.trim() || pendingPhoto) ? 'var(--primary)' : '#ccc',
            color: '#fff',
            border: 'none',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: (input.trim() || pendingPhoto) ? 'pointer' : 'default',
            transition: 'background 0.2s ease',
          }}
        >
          <Icon name="send" size="1.1rem" />
        </button>
      </form>

      {lightboxPhoto && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Photo preview"
          onClick={e => e.target === e.currentTarget && setLightboxPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.85)',
            zIndex: 3000,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', maxWidth: '820px', color: '#fff' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {lightboxPhoto.name}
            </span>
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
              <a
                href={lightboxPhoto.src}
                download={lightboxPhoto.name || 'green-hive-photo.jpg'}
                className="btn btn-primary btn-sm"
                style={{ textDecoration: 'none', fontSize: '0.8rem' }}
              >
                Download
              </a>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close photo preview"
                style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: 'none', borderRadius: '50%', width: 34, height: 34, fontSize: '1.1rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
          </div>
          <img
            src={lightboxPhoto.src}
            alt={lightboxPhoto.name}
            style={{
              maxWidth: '92vw',
              maxHeight: '80vh',
              borderRadius: '12px',
              objectFit: 'contain',
              boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
            }}
          />
        </div>
      )}
    </div>
  );
}

function NewChatModal({ onClose, onStartChat }) {
  const { onlineUserIds } = useApp();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.messages.getContacts()
      .then(res => {
        if (res?.contacts) setContacts(res.contacts);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div
      className="modal-overlay"
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '480px', width: '100%', maxHeight: '80vh', overflowY: 'auto', padding: '1.5rem', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Icon name="users" /> New Conversation
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
        </div>
        <p style={{ fontSize: '0.88rem', color: '#666', marginBottom: '1rem' }}>
          Connect directly with campus sustainability coordinators, item traders, and student leads:
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '1.5rem', color: '#666' }}>
              <Icon name="loader" className="spin" /> Loading community members…
            </div>
          ) : contacts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem', color: '#666' }}>
              No other community members found yet.
            </div>
          ) : contacts.map((c, i) => {
            const cOnline = onlineUserIds.includes(c.id) || (onlineUserIds.length === 0 && c.isOnline);
            return (
              <div
                key={c.id || i}
                onClick={() => onStartChat(c)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  padding: '0.75rem',
                  border: '1px solid var(--border-card)',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(46,125,50,0.05)'}
                onMouseLeave={e => e.currentTarget.style.background = '#fff'}
              >
                <div style={{ position: 'relative' }}>
                  <Avatar initials={c.avatar} size={42} />
                  {cOnline && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        width: 10,
                        height: 10,
                        background: '#43A047',
                        borderRadius: '50%',
                        border: '2px solid #fff',
                      }}
                    />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{c.name}</div>
                  <div style={{ fontSize: '0.78rem', color: cOnline ? '#43A047' : 'var(--primary)' }}>
                    {cOnline ? 'Online · ' : ''}{c.role}
                  </div>
                </div>
                <button className="btn btn-primary" style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem' }}>
                  Chat
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  const { threads, markRead, unreadTotal, activeThreadId, setActiveThreadId, openThread, onlineUserIds } = useApp();
  const [activeThread, setActiveThread] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);

  const handleSelectThread = (t) => {
    markRead(t.id);
    setActiveThread(t);
    if (setActiveThreadId) setActiveThreadId(t.id);
  };

  const handleBack = () => {
    setActiveThread(null);
    if (setActiveThreadId) setActiveThreadId(null);
  };

  const handleStartContactChat = async (contact) => {
    setShowNewModal(false);
    await openThread({
      id: `contact_${contact.id || Date.now()}`,
      title: contact.role,
      userId: contact.id,
      postedBy: contact.name,
      avatar: contact.avatar,
    });
  };

  const liveThread = activeThreadId
    ? threads.find(t => t.id === activeThreadId)
    : (activeThread ? threads.find(t => t.id === activeThread.id) : null);

  if (liveThread) {
    return (
      <main id="main-content" className="messages-page messages-page--chat" style={{ minHeight: 'calc(100vh - 140px)', padding: 0 }}>
        <ChatView thread={liveThread} onBack={handleBack} />
      </main>
    );
  }

  return (
    <main id="main-content" className="messages-page messages-page--inbox page-content">
      <div className="page-banner">
        <div className="container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <h1 style={{ marginBottom: 0 }}><Icon name="message" /> Messages</h1>
            {unreadTotal > 0 && (
              <span className="inbox-unread-pill" aria-label={`${unreadTotal} unread`}>
                {unreadTotal} new
              </span>
            )}
          </div>
          <p>Chat with fellow students in real time about item pickups, recycling questions, and sharing.</p>
        </div>
      </div>

      <div className="section" style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
        <div className="container" style={{ maxWidth: 720 }}>
          <ThreadList
            threads={threads}
            onlineUserIds={onlineUserIds}
            onSelect={handleSelectThread}
            onNewChat={() => setShowNewModal(true)}
          />

          {threads.length > 0 && (
            <p className="inbox-footer-hint" style={{ marginTop: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              <Icon name="lightbulb" /> Tip: Tap any conversation to chat in real-time or attach pickup photos
            </p>
          )}
        </div>
      </div>

      {showNewModal && (
        <NewChatModal
          onClose={() => setShowNewModal(false)}
          onStartChat={handleStartContactChat}
        />
      )}
    </main>
  );
}
