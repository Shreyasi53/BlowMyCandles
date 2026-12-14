import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import Cake3D from './components/Cake3D';
import PixelGirl from './components/PixelGirl';
import ReleaseNotes from './components/ReleaseNotes';
import WishBox from './components/WishBox';
import { useMicBlow } from './hooks/useMicBlow';

function firePastelConfetti() {
  const colors = ['#ffd1e3', '#e2d8ff', '#c9f4e2', '#ffe6a7', '#ff8fb8'];

  confetti({
    particleCount: 70,
    spread: 70,
    shapes: ['square'],
    origin: { x: 0.3, y: 0.52 },
    colors,
  });

  setTimeout(() => {
    confetti({
      particleCount: 45,
      spread: 85,
      shapes: ['square'],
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
      <header className="top-bar">
        <div className="brand-group">
          <span className="brand-badge">v2.0</span>
          <h1 className="brand-title">Blow My Candles</h1>
        </div>

        <button type="button" className="px-btn pink sm" onClick={() => setShowNotes(true)}>
          Me v2.0 Notes
        </button>
      </header>

      <main className="split-grid">
        {/* Left Side: Open Pastel Cake Area */}
        <section className="cake-zone" aria-label="Pixel Birthday Cake">
          <div className="cake-hint-pill">
            {candlesLit
              ? 'Click candles or blow into mic!'
              : sliceOut
                ? 'Enjoy your slice!'
                : 'Touch the cake for a slice!'}
          </div>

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

            {showSlicePopup && (
              <div className="slice-popup" role="status">
                <p>Here&apos;s the sweetest piece of my day, for you 🍰</p>
                <button
                  type="button"
                  className="px-btn sm mint"
                  onClick={() => setShowSlicePopup(false)}
                >
                  Aww, thanks!
                </button>
              </div>
            )}

            {error && <p className="cake-status-msg">{error}</p>}
          </div>
        </section>

        {/* Right Side: Instagram-style Comment Box */}
        <WishBox />
      </main>

      <PixelGirl />

      {showNotes && <ReleaseNotes onClose={() => setShowNotes(false)} />}
    </div>
  );
}
