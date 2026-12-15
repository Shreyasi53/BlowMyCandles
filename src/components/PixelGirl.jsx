import { useEffect, useRef, useState } from 'react';
import pixelGirlSrc from '../assets/pixel-girl.jpg';

const REACTION_LINES = [
  { mood: 'curious', cue: '❗', text: 'Whoa—you poked me! 👀' },
  { mood: 'shy', cue: '🎉', text: "It's my Bday today!" },
  { mood: 'playful', cue: '🕯️', text: 'Did you blow the candles yet?' },
  { mood: 'happy', cue: '💌', text: 'Wish me in the comments!' },
  { mood: 'besties', cue: '🤍', text: "Oh, you're back 🤍" },
];

const RANDOM_LINES = [
  "It's my Bday! 🎉",
  'Wish me! ✨',
  'Feeling 22 vibes 🎧',
  'Make a big wish! 🌟',
  'Tap me to say hi! 👋',
];

function buildPixelSprites(img) {
  const w = 128;
  const h = 128;
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = w;
  baseCanvas.height = h;
  const bCtx = baseCanvas.getContext('2d');
  bCtx.imageSmoothingEnabled = false;
  bCtx.drawImage(img, 0, 0, w, h);

  // Strip outer pure-white background via edge flood-fill
  const imageData = bCtx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const visited = new Uint8Array(w * h);

  const isBg = (idx) => {
    const p = idx * 4;
    return data[p + 3] < 128 || (data[p] > 228 && data[p + 1] > 228 && data[p + 2] > 228);
  };

  const queue = [];
  for (let x = 0; x < w; x++) queue.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) queue.push(y * w, y * w + (w - 1));

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    if (visited[idx] || !isBg(idx)) continue;
    visited[idx] = 1;
    data[idx * 4 + 3] = 0;

    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) queue.push(idx - 1);
    if (x < w - 1) queue.push(idx + 1);
    if (y > 0) queue.push(idx - w);
    if (y < h - 1) queue.push(idx + w);
  }
  bCtx.putImageData(imageData, 0, 0);

  const noseIdx = (58 * w + 64) * 4;
  const skinColor = `rgb(${data[noseIdx]}, ${data[noseIdx + 1]}, ${data[noseIdx + 2]})`;
  const leftEye = { x: 51, y: 58 };
  const rightEye = { x: 77, y: 58 };

  // 4-frame listening nod sheet (shoulders/hands anchored, head nods)
  const listenSheet = document.createElement('canvas');
  listenSheet.width = w * 4;
  listenSheet.height = h;
  const lCtx = listenSheet.getContext('2d');
  lCtx.imageSmoothingEnabled = false;
  const nodOffsets = [0, 2, 3, 2];
  nodOffsets.forEach((dy, f) => {
    const ox = f * w;
    lCtx.drawImage(baseCanvas, 0, 78, w, h - 78, ox, 78, w, h - 78);
    lCtx.drawImage(baseCanvas, 0, 0, w, 82, ox, dy, w, 82);
  });

  // 5-frame reaction sheet with open eyes & distinct expressions
  const reactSheet = document.createElement('canvas');
  reactSheet.width = w * 5;
  reactSheet.height = h;
  const rCtx = reactSheet.getContext('2d');
  rCtx.imageSmoothingEnabled = false;

  for (let f = 0; f < 5; f++) {
    const ox = f * w;
    rCtx.drawImage(baseCanvas, ox, 0);

    const drawOpenEye = (cx, cy, pupilDx = 0) => {
      rCtx.fillStyle = skinColor;
      rCtx.fillRect(ox + cx - 10, cy - 6, 20, 12);
      rCtx.fillStyle = '#ffffff';
      rCtx.fillRect(ox + cx - 5, cy - 3, 10, 7);
      rCtx.fillStyle = '#1c1221';
      rCtx.fillRect(ox + cx - 6, cy - 4, 12, 2);
      rCtx.fillStyle = '#2d1b33';
      rCtx.fillRect(ox + cx - 3 + pupilDx, cy - 2, 6, 6);
      rCtx.fillStyle = '#ffffff';
      rCtx.fillRect(ox + cx - 3 + pupilDx, cy - 2, 2, 2);
    };

    if (f === 0) {
      drawOpenEye(leftEye.x, leftEye.y, -2);
      drawOpenEye(rightEye.x, rightEye.y, -2);
    } else if (f === 1) {
      drawOpenEye(leftEye.x, leftEye.y, 0);
      drawOpenEye(rightEye.x, rightEye.y, 0);
      rCtx.fillStyle = '#ff9ebb';
      rCtx.fillRect(ox + leftEye.x - 6, leftEye.y + 6, 10, 3);
      rCtx.fillRect(ox + rightEye.x - 4, rightEye.y + 6, 10, 3);
    } else if (f === 2) {
      drawOpenEye(leftEye.x, leftEye.y, 0);
    } else if (f === 3) {
      drawOpenEye(leftEye.x, leftEye.y, 0);
      drawOpenEye(rightEye.x, rightEye.y, 0);
      rCtx.fillStyle = '#ffd43b';
      rCtx.fillRect(ox + leftEye.x - 10, leftEye.y - 7, 4, 4);
      rCtx.fillRect(ox + rightEye.x + 7, rightEye.y - 7, 4, 4);
    } else {
      drawOpenEye(leftEye.x, leftEye.y, 0);
      drawOpenEye(rightEye.x, rightEye.y, 0);
      rCtx.fillStyle = '#ff9ebb';
      rCtx.fillRect(ox + leftEye.x - 6, leftEye.y + 6, 10, 3);
      rCtx.fillRect(ox + rightEye.x - 4, rightEye.y + 6, 10, 3);
    }
  }

  return {
    listenUrl: listenSheet.toDataURL('image/png'),
    reactUrl: reactSheet.toDataURL('image/png'),
  };
}

export default function PixelGirl({ candlesLit, sliceOut, showSliceMessage }) {
  const [sprites, setSprites] = useState(null);
  const [taps, setTaps] = useState(0);
  const [reactionStage, setReactionStage] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [randomMsg, setRandomMsg] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const reactionTimerRef = useRef(null);
  const nextTapAtRef = useRef(0);
  const audioRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.src = pixelGirlSrc;
    img.onload = () => {
      setSprites(buildPixelSprites(img));
    };
  }, []);

  // Periodically show random birthday messages & cake prompts
  useEffect(() => {
    const pickRandom = () => {
      const cakePrompt = !candlesLit && !sliceOut
        ? 'Touch the cake for a slice! 🍰'
        : candlesLit
          ? 'Click candles or blow into mic! 🕯️'
          : 'Make a wish! ✨';
      const pool = [cakePrompt, cakePrompt, ...RANDOM_LINES];
      return pool[Math.floor(Math.random() * pool.length)];
    };

    setRandomMsg(pickRandom());

    const timer = setInterval(() => {
      // Alternate between showing track info ('') and a random message
      setRandomMsg((prev) => (prev ? '' : pickRandom()));
    }, 4500);

    return () => clearInterval(timer);
  }, [candlesLit, sliceOut]);

  useEffect(() => {
    return () => {
      clearTimeout(reactionTimerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const togglePlay = async (e) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        audio.muted = isMuted;
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const audio = audioRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (audio) {
      audio.muted = nextMuted;
    }
  };

  const handlePetTouch = () => {
    const now = performance.now();
    if (now < nextTapAtRef.current) return;
    nextTapAtRef.current = now + 900;

    const nextStage = (taps % 5) + 1;
    setTaps((t) => t + 1);
    setReactionStage(nextStage);

    clearTimeout(reactionTimerRef.current);
    reactionTimerRef.current = setTimeout(() => {
      setReactionStage(0);
    }, nextStage >= 4 ? 3200 : 2600);
  };

  const activeReaction = reactionStage > 0 ? REACTION_LINES[reactionStage - 1] : null;

  const bubbleContent = activeReaction ? (
    activeReaction.text
  ) : showSliceMessage ? (
    "Here's the sweetest piece of my day, for you 🍰"
  ) : hovered ? (
    RANDOM_LINES[taps % RANDOM_LINES.length]
  ) : randomMsg ? (
    randomMsg
  ) : (
    <span className="girl-track">
      <strong>22</strong>
      <span>Taylor Swift</span>
    </span>
  );

  return (
    <div
      className={`pixel-girl-dock ${isPlaying && !isMuted ? 'is-jamming' : ''} ${reactionStage > 0 ? 'is-reacting' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <audio ref={audioRef} src="/music/22-taylor-swift.mp3" preload="none" loop />

      {/* Music & Speech Bubble */}
      <div className="girl-bubble is-visible" role="status">
        <div className="girl-bubble-text">{bubbleContent}</div>
        <div className="girl-controls">
          <button
            type="button"
            className="girl-music-btn"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause 22 by Taylor Swift' : 'Play 22 by Taylor Swift'}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5-11-6.5z" />
              </svg>
            )}
          </button>
          <button
            type="button"
            className="girl-music-btn ghost"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute music' : 'Mute music'}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? (
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                <path d="m16 9 5 6m0-6-5 6" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M19 6a9 9 0 0 1 0 12" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Floating reaction cue & pixel hearts */}
      {activeReaction && (
        <span className="pet-cue" aria-hidden="true">
          {activeReaction.cue}
        </span>
      )}

      {reactionStage >= 4 && (
        <div className="pet-hearts" aria-hidden="true">
          {[0, 1, 2].map((idx) => (
            <svg
              key={idx}
              className={`pet-heart h${idx + 1}`}
              viewBox="0 0 9 8"
              width="14"
              height="12"
            >
              <path
                fill="#ff6b9d"
                d="M1 0h2v1h3V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1Z"
              />
            </svg>
          ))}
        </div>
      )}

      {/* Floating music notes */}
      <span className="music-note note-1" aria-hidden="true">
        ♪
      </span>
      <span className="music-note note-2" aria-hidden="true">
        ♫
      </span>

      {/* Clickable Pixel Girl Sprite */}
      {sprites && (
        <button
          type="button"
          className="pet-touch-btn"
          onClick={handlePetTouch}
          aria-label="Say hello to birthday girl"
        >
          <span
            className="pet-sprite"
            style={{ backgroundImage: `url(${sprites.listenUrl})` }}
            aria-hidden="true"
          />
          <span
            className="pet-reaction"
            style={{
              backgroundImage: `url(${sprites.reactUrl})`,
              '--reaction-frame': Math.max(0, reactionStage - 1),
            }}
            aria-hidden="true"
          />
        </button>
      )}
    </div>
  );
}
