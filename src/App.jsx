import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import Cake3D from './components/Cake3D';
import PixelGirl from './components/PixelGirl';
import ReleaseNotes from './components/ReleaseNotes';
import WishBox from './components/WishBox';
import { useMicBlow } from './hooks/useMicBlow';

function firePastelConfetti() {
  const colors = ['#ffd8e6', '#ebe2ff', '#d7f5e6', '#ffe9c7', '#ff7fa8'];

  confetti({
    particleCount: 75,
    spread: 72,
    origin: { x: 0.3, y: 0.52 },
    colors,
  });

  setTimeout(() => {
    confetti({
      particleCount: 45,
      spread: 85,
      origin: { x: 0.3, y: 0.42 },
      colors,
    });
  }, 160);
}

export default function App() {
  const [candlesLit, setCandlesLit] = useState(true);
  const [sliceOut, setSliceOut] = useState(false);
  const [showSlicePopup, setShowSlicePopup] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [mobileWishesOpen, setMobileWishesOpen] = useState(false);
  const popupTimerRef = useRef(null);

  const blowOutCandles = useCallback(() => {
    setCandlesLit((lit) => {
      if (!lit) return false;
      firePastelConfetti();
      return false;
    });
  }, []);

  const { isListening, micLevel, error, startListening, stopListening } = useMicBlow({
    onBlow: blowOutCandles,
  });

  const handleCakeClick = () => {
    if (candlesLit || sliceOut) return;
    setSliceOut(true);
    clearTimeout(popupTimerRef.current);
    popupTimerRef.current = setTimeout(() => {
      setShowSlicePopup(true);
    }, 1500);
  };

  const handleRelight = () => {
    clearTimeout(popupTimerRef.current);
    setCandlesLit(true);
    setSliceOut(false);
    setShowSlicePopup(false);
  };

  useEffect(() => {
    return () => clearTimeout(popupTimerRef.current);
  }, []);

  return (
    <div className="pixel-shell">
      <main className="split-grid">
        {/* Left Side: Open Pastel Cake Area */}
        <section className="cake-zone" aria-label="Birthday Cake">
          <h1 className="mobile-title">Blow My Candles</h1>
          <Cake3D
            candlesLit={candlesLit}
            sliceOut={sliceOut}
            onBlow={blowOutCandles}
            onCakeClick={handleCakeClick}
          />

          <div className="cake-actions-bar">
            {candlesLit ? (
              <div className="btn-row">
                <button
                  type="button"
                  className="px-btn pink"
                  onClick={isListening ? stopListening : startListening}
                >
                  {isListening ? 'Stop mic' : 'Blow with mic'}
                </button>
                <button type="button" className="px-btn sm lavender" onClick={() => setShowNotes(true)}>
                  Me v2.0
                </button>
              </div>
            ) : (
              <div className="btn-row">
                {!sliceOut && (
                  <button type="button" className="px-btn mint" onClick={handleCakeClick}>
                    Cut a slice
                  </button>
                )}
                <button type="button" className="px-btn lavender" onClick={handleRelight}>
                  Relight candles
                </button>
                <button type="button" className="px-btn sm" onClick={() => setShowNotes(true)}>
                  Me v2.0
                </button>
              </div>
            )}

            {isListening && candlesLit && (
              <div className="mic-bar-box" aria-live="polite">
                <span>Mic:</span>
                <div className="mic-track">
                  <div className="mic-fill" style={{ width: `${micLevel}%` }} />
                </div>
                <span>{micLevel}%</span>
              </div>
            )}

            {error && <p className="cake-status-msg">{error}</p>}
          </div>
        </section>

        {/* Right Side: Instagram-style Comment Box (always shown on desktop, bottom sheet on mobile) */}
        {mobileWishesOpen && (
          <div
            className="mobile-sheet-backdrop"
            onClick={() => setMobileWishesOpen(false)}
            aria-hidden="true"
          />
        )}
        <WishBox
          mobileOpen={mobileWishesOpen}
          onMobileClose={() => setMobileWishesOpen(false)}
        />
      </main>

      {/* Mobile-only button to open the Wishes panel */}
      {!mobileWishesOpen && (
        <button
          type="button"
          className="px-btn pink mobile-wishes-fab"
          onClick={() => setMobileWishesOpen(true)}
          aria-label="Open birthday wishes"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span>Wishes</span>
        </button>
      )}

      <PixelGirl
        candlesLit={candlesLit}
        sliceOut={sliceOut}
        showSliceMessage={showSlicePopup}
      />

      {showNotes && <ReleaseNotes onClose={() => setShowNotes(false)} />}
    </div>
  );
}
