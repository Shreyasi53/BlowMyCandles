import { useEffect, useState } from 'react';
import { DUMMY_WISHES } from '../data/dummyWishes';
import PixelAvatar from './PixelAvatar';

const MAX_NAME = 30;
const MAX_WISH = 150;

function formatShortTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return 'now';
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function WishBox({ mobileOpen = false, onMobileClose }) {
  const [wishes, setWishes] = useState(() =>
    DUMMY_WISHES.map((item, idx) => ({
      ...item,
      likes: 3 + (idx * 2) % 5,
      liked: false,
    }))
  );
  const [name, setName] = useState('');
  const [wish, setWish] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isPaused, setIsPaused] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );

  const [isAdminMode] = useState(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).has('admin')
      : false
  );
  const [adminSecret, setAdminSecret] = useState('');

  // Pause polling when the tab is hidden
  useEffect(() => {
    const handleVisibility = () => setIsPaused(document.hidden);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // 5-second polling slot (will call GET /api/wishes in the API step)
  useEffect(() => {
    if (isPaused) return undefined;
    const timer = setInterval(() => {
      // Backend sync will run here
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanWish = wish.trim();

    if (!cleanName || !cleanWish) {
      setFeedback('Enter both your name and a wish.');
      return;
    }

    const newEntry = {
      _id: `local-${Date.now()}`,
      name: cleanName.slice(0, MAX_NAME),
      wish: cleanWish.slice(0, MAX_WISH),
      createdAt: new Date().toISOString(),
      likes: 0,
      liked: false,
    };

    // Show own wish immediately at the top
    setWishes((prev) => [newEntry, ...prev]);
    setWish('');
    setFeedback('');
  };

  const toggleHeart = (id) => {
    setWishes((prev) =>
      prev.map((item) => {
        if (item._id !== id) return item;
        const nextLiked = !item.liked;
        return {
          ...item,
          liked: nextLiked,
          likes: nextLiked ? item.likes + 1 : Math.max(0, item.likes - 1),
        };
      })
    );
  };

  const handleDelete = (id) => {
    if (!adminSecret.trim()) {
      setFeedback('Enter admin secret to delete comments.');
      return;
    }
    setWishes((prev) => prev.filter((item) => item._id !== id));
  };

  return (
    <section
      className={`pixel-panel wishes-panel ${mobileOpen ? 'is-mobile-open' : ''}`}
      aria-labelledby="wishes-heading"
    >
      <div className="panel-header mint">
        <h2 id="wishes-heading" className="panel-title">
          Birthday Wishes
        </h2>
        {onMobileClose && (
          <button
            type="button"
            className="px-btn sm mobile-close-btn"
            onClick={onMobileClose}
            aria-label="Close wishes"
          >
            ✕
          </button>
        )}
      </div>

      {isAdminMode && (
        <div style={{ padding: '8px 12px', borderBottom: '3px solid #2f223d', background: '#fff9f0' }}>
          <input
            type="password"
            className="px-input"
            placeholder="Admin secret (enables delete)"
            value={adminSecret}
            onChange={(e) => setAdminSecret(e.target.value)}
          />
        </div>
      )}

      {/* Scrollable Instagram-style comments list */}
      <div className="comments-scroll" aria-live="polite">
        {wishes.map((item) => (
          <article key={item._id} className="ig-comment">
            <PixelAvatar name={item.name} />

            <div className="ig-body">
              <div className="ig-top">
                <span className="ig-name">{item.name}</span>
                <time className="ig-time" dateTime={item.createdAt}>
                  {formatShortTime(item.createdAt)}
                </time>
                {isAdminMode && (
                  <button
                    type="button"
                    className="px-btn sm pink"
                    onClick={() => handleDelete(item._id)}
                  >
                    Del
                  </button>
                )}
              </div>
              <p className="ig-text">{item.wish}</p>
            </div>

            <div className="ig-actions">
              <button
                type="button"
                className={`heart-btn ${item.liked ? 'liked' : ''}`}
                aria-label={item.liked ? 'Unlike wish' : 'Like wish'}
                aria-pressed={item.liked}
                onClick={() => toggleHeart(item._id)}
              >
                {item.liked ? '♥' : '♡'}
              </button>
              <span className="heart-count">{item.likes}</span>
            </div>
          </article>
        ))}
      </div>

      {/* Fixed bottom comment composer */}
      <form className="comment-composer" onSubmit={handleSubmit}>
        <div className="composer-row">
          <input
            type="text"
            className="px-input"
            placeholder="Your name..."
            maxLength={MAX_NAME}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Your name"
            required
          />
          <span className="char-pill">
            {name.length}/{MAX_NAME}
          </span>
        </div>

        <div className="composer-row">
          <input
            type="text"
            className="px-input"
            placeholder="Add a birthday wish..."
            maxLength={MAX_WISH}
            value={wish}
            onChange={(e) => setWish(e.target.value)}
            aria-label="Your birthday wish"
            required
          />
          <button type="submit" className="px-btn pink">
            Post
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="char-pill">
            {wish.length}/{MAX_WISH} chars
          </span>
          {feedback && <p className="composer-error">{feedback}</p>}
        </div>
      </form>
    </section>
  );
}
