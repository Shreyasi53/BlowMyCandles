import { useState } from 'react';
import confetti from 'canvas-confetti';
import { MAX_NAME, MAX_WISH } from '../hooks/useWishes';

export default function MobileWishModal({ isSubmitting, onSubmit, onClose, onViewWishes }) {
  const [name, setName] = useState('');
  const [wish, setWish] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    const result = await onSubmit(name, wish);
    if (result.ok) {
      setSent(true);
      setWish('');
      confetti({
        particleCount: 32,
        spread: 58,
        origin: { y: 0.68 },
        colors: ['#ff7fa8', '#ffd8e6', '#d7f5e6', '#ebe2ff'],
      });
    } else {
      // Keep entered name and wish intact on error
      setError(result.error);
    }
  };

  return (
    <div className="modal-backdrop wish-modal-backdrop" onClick={onClose}>
      <div
        className="modal-box wish-modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wish-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="wish-modal-header">
          <h2 id="wish-modal-title" className="panel-title">
            Leave a Birthday Wish
          </h2>
          <button type="button" className="wish-close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {sent ? (
          <div className="wish-sent-box">
            <span className="wish-sent-heart" aria-hidden="true">
              ♡
            </span>
            <p className="wish-sent-title">
              Thank you! Your wish made my day a little brighter. ♡
            </p>
            <div className="btn-row">
              {onViewWishes && (
                <button
                  type="button"
                  className="px-btn pink"
                  onClick={() => {
                    onClose();
                    onViewWishes();
                  }}
                >
                  Read Birthday Wishes ↓
                </button>
              )}
              <button type="button" className="px-btn" onClick={() => setSent(false)}>
                Send another
              </button>
            </div>
          </div>
        ) : (
          <form className="wish-modal-form" onSubmit={handleSubmit}>
            <div className="wish-field">
              <label htmlFor="modal-wish-name" className="wish-label">
                Your name
              </label>
              <input
                id="modal-wish-name"
                type="text"
                className="px-input"
                placeholder="e.g. Aarav"
                maxLength={MAX_NAME}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="wish-field">
              <div className="wish-label-row">
                <label htmlFor="modal-wish-text" className="wish-label">
                  Birthday wish
                </label>
                <span className="char-pill">
                  {wish.length}/{MAX_WISH}
                </span>
              </div>
              <textarea
                id="modal-wish-text"
                className="px-input mobile-wish-textarea"
                placeholder="Write something sweet..."
                maxLength={MAX_WISH}
                value={wish}
                onChange={(e) => setWish(e.target.value)}
                rows={3}
                required
              />
            </div>

            {error && <p className="composer-error">{error}</p>}

            <button type="submit" className="px-btn pink wish-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? 'Sending...' : 'Send my wish ♡'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
