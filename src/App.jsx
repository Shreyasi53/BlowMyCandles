import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import Cake3D from './components/Cake3D';
import MobileWishModal from './components/MobileWishModal';
import MobileWishesWall from './components/MobileWishesWall';
import PixelGirl from './components/PixelGirl';
import SignatureLoader from './components/SignatureLoader';
import WishBox from './components/WishBox';
import { useMicBlow } from './hooks/useMicBlow';
import { useWishes } from './hooks/useWishes';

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
  const [mobileWishModalOpen, setMobileWishModalOpen] = useState(false);
  const popupTimerRef = useRef(null);
  const blowAudioRef = useRef(null);

  const wishesApi = useWishes();

  const blowOutCandles = useCallback(() => {
    setCandlesLit((lit) => {
      if (!lit) return false;
      firePastelConfetti();
      if (!blowAudioRef.current) {
        blowAudioRef.current = new Audio('/music/happy-birthday.wav');
      }
      blowAudioRef.current.currentTime = 0;
      blowAudioRef.current.play().catch(() => {});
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
    if (blowAudioRef.current) {
      blowAudioRef.current.pause();
      blowAudioRef.current.currentTime = 0;
    }
    setCandlesLit(true);
    setSliceOut(false);
    setShowSlicePopup(false);
  };

  useEffect(() => {
    return () => {
      clearTimeout(popupTimerRef.current);
      if (blowAudioRef.current) {
        blowAudioRef.current.pause();
      }
    };
  }, []);

  const scrollToWishes = () => {
    document.getElementById('mobile-wishes-wall')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="pixel-shell">
      <SignatureLoader />
      <main className="split-grid">
        {/* Left Side: Open Pastel Cake Area (100dvh hero on phone) */}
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

          {/* Mobile-only down arrow (bottom-center) & Wish Me (bottom-right) */}
          <button
            type="button"
            className="mobile-down-btn"
            onClick={scrollToWishes}
            aria-label="Scroll down to birthday wishes"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 5v14" />
              <path d="m19 12-7 7-7-7" />
            </svg>
          </button>

          <button
            type="button"
            className="px-btn pink mobile-wishes-fab"
            onClick={() => setMobileWishModalOpen(true)}
          >
            ♡ Wish Me
          </button>
        </section>

        {/* Right Side: Desktop Wishes Panel */}
        <WishBox
          wishesApi={wishesApi}
          onOpenWishModal={() => setMobileWishModalOpen(true)}
        />
      </main>

      {/* Mobile-only Wishes Wall below the cake */}
      <MobileWishesWall wishesApi={wishesApi} />

      {mobileWishModalOpen && (
        <MobileWishModal
          isSubmitting={wishesApi.isSubmitting}
          onSubmit={wishesApi.submitWish}
          onClose={() => setMobileWishModalOpen(false)}
          onViewWishes={scrollToWishes}
        />
      )}

      <PixelGirl
        candlesLit={candlesLit}
        sliceOut={sliceOut}
        showSliceMessage={showSlicePopup}
      />
    </div>
  );
}
