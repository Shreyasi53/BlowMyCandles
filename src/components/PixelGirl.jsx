import { useEffect, useRef, useState } from 'react';

const MESSAGES = [
  "It's my Bday! 🎉",
  'Wish me! ✨',
  'Blow my candles! 🕯️',
  'Tap the cake for a slice 🍰',
  'Chilling in v2.0 🎧',
];

export default function PixelGirl() {
  const [hovered, setHovered] = useState(false);
  const [msgIndex, setMsgIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioCtxRef = useRef(null);
  const loopRef = useRef(null);

  // Rotate message periodically so different messages appear at different times
  useEffect(() => {
    const timer = setInterval(() => {
      setMsgIndex((i) => (i + 1) % MESSAGES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const stopMusic = () => {
    if (loopRef.current) {
      clearInterval(loopRef.current);
      loopRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsPlaying(false);
  };

  const toggleMusic = (e) => {
    e.stopPropagation();
    if (isPlaying) {
      stopMusic();
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;
    // Soft pastel 8-bit melody notes (C5, E5, G5, B5, A5, G5)
    const notes = [523.25, 659.25, 783.99, 987.77, 880.0, 783.99];
    let step = 0;

    const playNote = () => {
      if (!audioCtxRef.current) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = notes[step % notes.length];
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
      step += 1;
    };

    playNote();
    loopRef.current = setInterval(playNote, 520);
    setIsPlaying(true);
  };

  useEffect(() => stopMusic, []);

  const handleMouseEnter = () => {
    setHovered(true);
    setMsgIndex((i) => (i + 1) % MESSAGES.length);
  };

  return (
    <div
      className="pixel-girl-dock"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setHovered(false)}
      onClick={() => {
        setHovered((v) => !v);
        setMsgIndex((i) => (i + 1) % MESSAGES.length);
      }}
    >
      {/* Speech bubble (like screenshot 2) */}
      <div className={`girl-bubble ${hovered ? 'is-visible' : ''}`} role="status">
        <div className="girl-bubble-text">{MESSAGES[msgIndex]}</div>
        <button
          type="button"
          className="girl-music-btn"
          onClick={toggleMusic}
          aria-label={isPlaying ? 'Pause birthday chill music' : 'Play birthday chill music'}
          title={isPlaying ? 'Pause music' : 'Play chill tune'}
        >
          {isPlaying ? '⏸' : '♪'}
        </button>
      </div>

      {/* Floating pixel music notes */}
      <span className="music-note note-1" aria-hidden="true">
        ♪
      </span>
      <span className="music-note note-2" aria-hidden="true">
        ♫
      </span>

      {/* Cute Pixel Girl with Headphones SVG */}
      <svg
        width="76"
        height="76"
        viewBox="0 0 24 24"
        className="pixel-girl-svg"
        shapeRendering="crispEdges"
        aria-label="Pixel girl chilling with music"
      >
        {/* Hair back */}
        <rect x="6" y="4" width="12" height="10" fill="#2f223d" />
        <rect x="5" y="7" width="14" height="8" fill="#2f223d" />
        {/* Hair highlight */}
        <rect x="8" y="4" width="6" height="2" fill="#594370" />

        {/* Face */}
        <rect x="7" y="7" width="10" height="7" fill="#ffd9c0" />
        {/* Rosy cheeks */}
        <rect x="8" y="11" width="2" height="1" fill="#ff9ec4" />
        <rect x="14" y="11" width="2" height="1" fill="#ff9ec4" />
        {/* Happy closed eyes */}
        <rect x="8" y="10" width="2" height="1" fill="#2f223d" />
        <rect x="14" y="10" width="2" height="1" fill="#2f223d" />
        {/* Little smile */}
        <rect x="11" y="12" width="2" height="1" fill="#c96b84" />

        {/* Bangs */}
        <rect x="7" y="6" width="10" height="2" fill="#2f223d" />
        <rect x="7" y="8" width="2" height="1" fill="#2f223d" />
        <rect x="15" y="8" width="2" height="1" fill="#2f223d" />

        {/* Headphones band & ear cups */}
        <rect x="6" y="3" width="12" height="2" fill="#ff8fb8" />
        <rect x="4" y="8" width="2" height="5" fill="#ff8fb8" />
        <rect x="18" y="8" width="2" height="5" fill="#ff8fb8" />
        <rect x="5" y="9" width="1" height="3" fill="#fff9f0" />
        <rect x="18" y="9" width="1" height="3" fill="#fff9f0" />

        {/* Pastel lavender hoodie */}
        <rect x="5" y="15" width="14" height="7" fill="#2f223d" />
        <rect x="6" y="15" width="12" height="7" fill="#e2d8ff" />
        {/* Cream inner shirt */}
        <rect x="10" y="15" width="4" height="5" fill="#fff9f0" />
        {/* Hands resting */}
        <rect x="8" y="20" width="3" height="2" fill="#ffd9c0" />
        <rect x="13" y="20" width="3" height="2" fill="#ffd9c0" />
      </svg>
    </div>
  );
}
