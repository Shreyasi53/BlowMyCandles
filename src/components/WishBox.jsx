import { useState } from 'react';
import CommentItem from './CommentItem';

const PAGE_SIZE = 15;

export default function WishBox({ wishesApi, onOpenWishModal }) {
  const {
    wishes,
    nowMs,
    isLoading,
    submitReply,
    toggleHeart,
    deleteWish,
  } = wishesApi;
  const [feedback, setFeedback] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [isAdminMode] = useState(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).has('admin')
      : false
  );
  const [adminSecret, setAdminSecret] = useState('');

  const handleDelete = async (id) => {
    const result = await deleteWish(id, adminSecret);
    if (!result.ok) {
      setFeedback(result.error);
    } else {
      setFeedback('');
    }
  };

  const visibleWishes = wishes.slice(0, visibleCount);
  const hasMore = wishes.length > visibleCount;

  return (
    <section className="pixel-panel wishes-panel" aria-labelledby="wishes-heading">
      <div className="panel-header mint">
        <h2 id="wishes-heading" className="panel-title">
          Birthday Wishes
        </h2>
        {onOpenWishModal && (
          <button type="button" className="px-btn sm pink" onClick={onOpenWishModal}>
            ♡ Wish Me
          </button>
        )}
      </div>

      {isAdminMode && (
        <div className="admin-secret-bar">
          <input
            type="password"
            className="px-input"
            placeholder="Admin secret (enables delete)"
            value={adminSecret}
            onChange={(e) => setAdminSecret(e.target.value)}
          />
          {feedback && (
            <p className="composer-error" style={{ marginTop: '6px' }}>
              {feedback}
            </p>
          )}
        </div>
      )}

      {/* Continuous divider-separated comment feed */}
      <div className="comments-scroll feed-container" aria-live="polite">
        {isLoading ? (
          <p className="feed-empty">Loading birthday wishes...</p>
        ) : wishes.length === 0 ? (
          <div className="feed-empty">
            <span className="feed-empty-icon" aria-hidden="true">
              ♡
            </span>
            <p className="feed-empty-title">No birthday wishes yet</p>
            <p className="feed-empty-sub">Click &ldquo;♡ Wish Me&rdquo; above to leave a sweet note.</p>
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
