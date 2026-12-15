import { useState } from 'react';
import CommentItem from './CommentItem';

const PAGE_SIZE = 15;

export default function MobileWishesWall({ wishesApi }) {
  const { wishes, nowMs, isLoading, toggleHeart, deleteWish, submitReply } = wishesApi;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isAdminMode] = useState(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).has('admin')
      : false
  );
  const [adminSecret, setAdminSecret] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleDelete = async (id) => {
    const res = await deleteWish(id, adminSecret);
    if (!res.ok) setFeedback(res.error);
    else setFeedback('');
  };

  const visibleWishes = wishes.slice(0, visibleCount);
  const hasMore = wishes.length > visibleCount;

  return (
    <section id="mobile-wishes-wall" className="mobile-wishes-wall" aria-label="Birthday Wishes">
      <div className="wall-header">
        <div>
          <h2 className="wall-title">Birthday Wishes</h2>
          <p className="wall-subtitle">
            {wishes.length} {wishes.length === 1 ? 'wish' : 'wishes'}
          </p>
        </div>
      </div>

      {isAdminMode && (
        <div className="admin-secret-bar" style={{ marginBottom: '10px', borderRadius: '10px' }}>
          <input
            type="password"
            className="px-input"
            placeholder="Admin secret (enables delete)"
            value={adminSecret}
            onChange={(e) => setAdminSecret(e.target.value)}
          />
          {feedback && <p className="composer-error" style={{ marginTop: '6px' }}>{feedback}</p>}
        </div>
      )}

      <div className="feed-surface">
        {isLoading ? (
          <p className="feed-empty">Loading birthday wishes...</p>
        ) : wishes.length === 0 ? (
          <div className="feed-empty">
            <span className="feed-empty-icon" aria-hidden="true">
              ♡
            </span>
            <p className="feed-empty-title">No birthday wishes yet</p>
            <p className="feed-empty-sub">Tap &ldquo;♡ Wish Me&rdquo; above to send the first one.</p>
          </div>
        ) : (
          <>
            {visibleWishes.map((item) => (
              <CommentItem
                key={item._id}
                item={item}
                nowMs={nowMs}
                isAdminMode={isAdminMode}
                onToggleHeart={toggleHeart}
                onDelete={handleDelete}
                onSubmitReply={submitReply}
              />
            ))}
            {hasMore && (
              <button
                type="button"
                className="load-more-btn"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              >
                Load more wishes ({wishes.length - visibleCount} left)
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
