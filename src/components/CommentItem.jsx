import { useState } from 'react';
import { formatRelativeTime, MAX_NAME, MAX_WISH } from '../hooks/useWishes';
import PixelAvatar from './PixelAvatar';

export default function CommentItem({
  item,
  nowMs,
  isAdminMode,
  onToggleHeart,
  onDelete,
  onSubmitReply,
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyName, setReplyName] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (sendingReply) return;
    setReplyError('');
    setSendingReply(true);
    const res = await onSubmitReply(item._id, replyName, replyText);
    setSendingReply(false);
    if (res.ok) {
      setReplyText('');
      setReplyOpen(false);
    } else {
      setReplyError(res.error);
    }
  };

  const replies = Array.isArray(item.replies) ? item.replies : [];

  return (
    <article className="feed-comment">
      <div className="feed-row">
        <PixelAvatar name={item.name} />

        <div className="feed-body">
          <div className="feed-meta">
            <span className="feed-username">{item.name}</span>
            <span className="feed-dot" aria-hidden="true">
              ·
            </span>
            <time className="feed-time" dateTime={item.createdAt}>
              {formatRelativeTime(item.createdAt, nowMs)}
            </time>
            {isAdminMode && (
              <button
                type="button"
                className="feed-del-btn"
                onClick={() => onDelete(item._id)}
              >
                Delete
              </button>
            )}
          </div>

          <p className="feed-text">{item.wish}</p>

          <button
            type="button"
            className="feed-reply-trigger"
            onClick={() => setReplyOpen((v) => !v)}
          >
            {replyOpen ? 'Cancel' : 'Reply'}
          </button>
        </div>

        <div className="feed-like-col">
          <button
            type="button"
            className={`heart-btn ${item.liked ? 'liked' : ''}`}
            aria-label={item.liked ? 'Unlike wish' : 'Like wish'}
            aria-pressed={item.liked}
            onClick={() => onToggleHeart(item._id)}
          >
            {item.liked ? '♥' : '♡'}
          </button>
          <span className="heart-count">{item.likes}</span>
        </div>
      </div>

      {/* Visually nested replies */}
      {replies.length > 0 && (
        <div className="feed-replies">
          {replies.map((r) => (
            <div key={r._id} className="feed-reply-item">
              <PixelAvatar name={r.name} />
              <div className="feed-body">
                <div className="feed-meta">
                  <span className="feed-username">{r.name}</span>
                  <span className="feed-dot" aria-hidden="true">
                    ·
                  </span>
                  <time className="feed-time" dateTime={r.createdAt}>
                    {formatRelativeTime(r.createdAt, nowMs)}
                  </time>
                </div>
                <p className="feed-text">{r.text}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {replyOpen && (
        <form className="feed-reply-form" onSubmit={handleReplySubmit}>
          <input
            type="text"
            className="px-input reply-input"
            placeholder="Your name"
            maxLength={MAX_NAME}
            value={replyName}
            onChange={(e) => setReplyName(e.target.value)}
            required
          />
          <div className="composer-row">
            <input
              type="text"
              className="px-input reply-input"
              placeholder={`Reply to ${item.name}...`}
              maxLength={MAX_WISH}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              required
            />
            <button type="submit" className="px-btn sm pink" disabled={sendingReply}>
              {sendingReply ? '...' : 'Reply'}
            </button>
          </div>
          {replyError && <p className="composer-error">{replyError}</p>}
        </form>
      )}
    </article>
  );
}
