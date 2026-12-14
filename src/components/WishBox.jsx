import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [wishes, setWishes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [name, setName] = useState('');
  const [wish, setWish] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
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

  const likedIdsRef = useRef(new Set());

  const fetchWishes = useCallback(async () => {
    try {
      const res = await fetch('/api/wishes', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data.wishes)) return;

      setWishes(
        data.wishes.map((item) => ({
          ...item,
          liked: likedIdsRef.current.has(item._id),
        }))
      );
    } catch {
      // Keep current list on transient network errors
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Pause polling when the browser tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      const hidden = document.hidden;
      setIsPaused(hidden);
      if (!hidden) {
        fetchWishes();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [fetchWishes]);

  // Initial fetch + 5-second polling while tab is visible
  useEffect(() => {
    fetchWishes();
    if (isPaused) return undefined;
    const timer = setInterval(fetchWishes, 5000);
    return () => clearInterval(timer);
  }, [isPaused, fetchWishes]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanWish = wish.trim();

    if (!cleanName || !cleanWish) {
      setFeedback('Enter both your name and a wish.');
      return;
    }

    const tempId = `temp-${Date.now()}`;
    const optimisticEntry = {
      _id: tempId,
      name: cleanName.slice(0, MAX_NAME),
      wish: cleanWish.slice(0, MAX_WISH),
      createdAt: new Date().toISOString(),
      likes: 0,
      liked: false,
    };

    // Show user's own wish immediately at the top
    setWishes((prev) => [optimisticEntry, ...prev]);
    setWish('');
    setFeedback('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: optimisticEntry.name, wish: optimisticEntry.wish }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWishes((prev) => prev.filter((item) => item._id !== tempId));
        setFeedback(data.error || 'Could not post wish. Please try again.');
        return;
      }

      if (data.wish) {
        setWishes((prev) =>
          prev.map((item) =>
            item._id === tempId ? { ...data.wish, liked: false } : item
          )
        );
      }
    } catch {
      setWishes((prev) => prev.filter((item) => item._id !== tempId));
      setFeedback('Network error. Could not post wish.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleHeart = async (id) => {
    const target = wishes.find((item) => item._id === id);
    if (!target || id.startsWith('temp-')) return;

    const nextLiked = !target.liked;
    const delta = nextLiked ? 1 : -1;

    if (nextLiked) {
      likedIdsRef.current.add(id);
    } else {
      likedIdsRef.current.delete(id);
    }

    setWishes((prev) =>
      prev.map((item) =>
        item._id === id
          ? { ...item, liked: nextLiked, likes: Math.max(0, item.likes + delta) }
          : item
      )
    );

    try {
      await fetch('/api/wishes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, delta }),
      });
    } catch {
      // Non-critical UI interaction
    }
  };

  const handleDelete = async (id) => {
    if (!adminSecret.trim()) {
      setFeedback('Enter admin secret to delete comments.');
      return;
    }

    try {
      const res = await fetch(`/api/wishes?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-secret': adminSecret },
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback(data.error || 'Delete failed.');
        return;
      }

      setWishes((prev) => prev.filter((item) => item._id !== id));
      setFeedback('');
    } catch {
      setFeedback('Network error while deleting.');
    }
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
        <div style={{ padding: '8px 12px', borderBottom: '1px solid rgba(70,50,68,0.12)', background: '#fff9f0' }}>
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
        {isLoading ? (
          <p className="cake-status-msg">Loading wishes...</p>
        ) : wishes.length === 0 ? (
          <p className="cake-status-msg">No wishes yet—be the first to leave one!</p>
        ) : (
          wishes.map((item) => (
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
          ))
        )}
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
          <button type="submit" className="px-btn pink" disabled={isSubmitting}>
            {isSubmitting ? '...' : 'Post'}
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
