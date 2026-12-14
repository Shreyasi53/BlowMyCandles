import { useEffect, useRef, useState } from 'react';
import pixelGirlSrc from '../assets/pixel-girl.jpg';

const REACTION_LINES = [
  { mood: 'curious', cue: '❗', text: 'Whoa—you poked me! 👀' },
  { mood: 'shy', cue: '🎉', text: "It's my Bday today!" },
  { mood: 'playful', cue: '🕯️', text: 'Did you blow the candles yet?' },
  { mood: 'happy', cue: '💌', text: 'Wish me in the comments!' },
  { mood: 'besties', cue: '🤍', text: 'Tap the cake for a slice 🍰' },
];

const HOVER_LINES = [
  "It's my Bday! 🎉",
  'Wish me! ✨',
  'Tap me to say hi! 👋',
];

function findDarkestCenter(data, w, xMin, xMax, yMin, yMax) {
  let bestX = Math.floor((xMin + xMax) / 2);
  let bestY = Math.floor((yMin + yMax) / 2);
  let minLum = 999;

  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      const p = (y * w + x) * 4;
      if (data[p + 3] < 128) continue;
      const lum = data[p] + data[p + 1] + data[p + 2];
      if (lum < minLum) {
        minLum = lum;
        bestX = x;
        bestY = y;
      }
    }
  }
  return { x: bestX, y: bestY };
}

function buildPixelSprites(img) {
  const w = 128;
  const h = 128;
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = w;
  baseCanvas.height = h;
  const bCtx = baseCanvas.getContext('2d');
  bCtx.imageSmoothingEnabled = false;
  bCtx.drawImage(img, 0, 0, w, h);

  // Strip outer pure-white background via edge flood-fill (keeps white inside hoodie/headphones)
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

  // Sample her exact skin tone from the nose bridge (64, 58)
  const noseIdx = (58 * w + 64) * 4;
  const skinColor = `rgb(${data[noseIdx]}, ${data[noseIdx + 1]}, ${data[noseIdx + 2]})`;

  // Exact centered eye-socket positions on the 128x128 chibi grid
  const leftEye = { x: 51, y: 58 };
  const rightEye = { x: 77, y: 58 };

  // Build 4-frame listening nod sheet (400% width):
  // Keep bottom hands/shoulders anchored while only the head nods down 0, 2, 3, 2 px!
  const listenSheet = document.createElement('canvas');
  listenSheet.width = w * 4;
  listenSheet.height = h;
  const lCtx = listenSheet.getContext('2d');
  lCtx.imageSmoothingEnabled = false;
  const nodOffsets = [0, 2, 3, 2];
  nodOffsets.forEach((dy, f) => {
    const ox = f * w;
    // Lower body / folded hands anchored at bottom
    lCtx.drawImage(baseCanvas, 0, 78, w, h - 78, ox, 78, w, h - 78);
    // Head & headphones nod down smoothly
    lCtx.drawImage(baseCanvas, 0, 0, w, 82, ox, dy, w, 82);
  });

  // Build 5-frame reaction sheet with open eyes & distinct expressions (500% width)
  const reactSheet = document.createElement('canvas');
  reactSheet.width = w * 5;
  reactSheet.height = h;
  const rCtx = reactSheet.getContext('2d');
  rCtx.imageSmoothingEnabled = false;

  for (let f = 0; f < 5; f++) {
    const ox = f * w;
    rCtx.drawImage(baseCanvas, ox, 0);

    const drawOpenEye = (cx, cy, pupilDx = 0) => {
      // Cover the entire closed-eyelash arc (including inner/outer tips) with skin tone
      rCtx.fillStyle = skinColor;
      rCtx.fillRect(ox + cx - 10, cy - 6, 20, 12);
      // White sclera
      rCtx.fillStyle = '#ffffff';
      rCtx.fillRect(ox + cx - 5, cy - 3, 10, 7);
      // Crisp dark upper lash
      rCtx.fillStyle = '#1c1221';
      rCtx.fillRect(ox + cx - 6, cy - 4, 12, 2);
      // Dark brown-plum iris / pupil
      rCtx.fillStyle = '#2d1b33';
      rCtx.fillRect(ox + cx - 3 + pupilDx, cy - 2, 6, 6);
      // White pixel catchlight
      rCtx.fillStyle = '#ffffff';
      rCtx.fillRect(ox + cx - 3 + pupilDx, cy - 2, 2, 2);
    };

    if (f === 0) {
      // Curious: wide open eyes glancing left
      drawOpenEye(leftEye.x, leftEye.y, -2);
      drawOpenEye(rightEye.x, rightEye.y, -2);
    } else if (f === 1) {
      // Shy: open eyes + soft blush
      drawOpenEye(leftEye.x, leftEye.y, 0);
      drawOpenEye(rightEye.x, rightEye.y, 0);
      rCtx.fillStyle = '#ff9ebb';
      rCtx.fillRect(ox + leftEye.x - 6, leftEye.y + 6, 10, 3);
      rCtx.fillRect(ox + rightEye.x - 4, rightEye.y + 6, 10, 3);
    } else if (f === 2) {
      // Playful wink: left eye open, right eye stays closed smile
      drawOpenEye(leftEye.x, leftEye.y, 0);
    } else if (f === 3) {
      // Happy: bright open eyes + gold sparkles
      drawOpenEye(leftEye.x, leftEye.y, 0);
      drawOpenEye(rightEye.x, rightEye.y, 0);
      rCtx.fillStyle = '#ffd43b';
      rCtx.fillRect(ox + leftEye.x - 10, leftEye.y - 7, 4, 4);
      rCtx.fillRect(ox + rightEye.x + 7, rightEye.y - 7, 4, 4);
    } else {
      // Besties: bright open eyes + soft blush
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
  const [hoverIdx, setHoverIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const reactionTimerRef = useRef(null);
  const nextTapAtRef = useRef(0);
  const audioCtxRef = useRef(null);
  const loopRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.src = pixelGirlSrc;
    img.onload = () => {
      setSprites(buildPixelSprites(img));
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setHoverIdx((i) => (i + 1) % HOVER_LINES.length);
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
    const notes = [523.25, 659.25, 783.99, 987.77, 880.0, 783.99];
    let step = 0;

    const playNote = () => {
      if (!audioCtxRef.current) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = notes[step % notes.length];
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.48);
      step += 1;
    };

    playNote();
    loopRef.current = setInterval(playNote, 540);
    setIsPlaying(true);
  };

  useEffect(() => {
    return () => {
      stopMusic();
      clearTimeout(reactionTimerRef.current);
    };
  }, []);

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

  const cakeStatusText = showSliceMessage
    ? "Here's the sweetest piece of my day, for you 🍰"
    : !candlesLit && !sliceOut
      ? 'Touch the cake for a slice! 🍰'
      : candlesLit
        ? 'Click candles or blow into mic! 🕯️'
        : 'Make a wish! ✨';

  return (
    <div
      className={`pixel-girl-dock ${isPlaying ? 'is-jamming' : ''} ${reactionStage > 0 ? 'is-reacting' : ''}`}
      onMouseEnter={() => {
        setHovered(true);
        setHoverIdx((i) => (i + 1) % HOVER_LINES.length);
      }}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Always-visible Speech & Music Bubble (ported from saikat.in MusicPet) */}
      <div className="girl-bubble is-visible" role="status">
        <div className="girl-bubble-text">
          {activeReaction
            ? activeReaction.text
            : showSliceMessage
              ? cakeStatusText
              : hovered
                ? HOVER_LINES[hoverIdx]
                : cakeStatusText}
        </div>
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

      {/* Clickable Pixel Girl Sprite (nods when listening, opens eyes on touch) */}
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
