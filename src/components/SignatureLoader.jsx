import { useEffect, useRef, useState } from 'react';
import { SIGNATURE_PATHS, SIGNATURE_VIEWBOX } from '../data/signaturePaths';

const STAGGER_MS = 130;
const STROKE_MS = 380;
const TOTAL_DRAW_MS = STAGGER_MS * (SIGNATURE_PATHS.length - 1) + STROKE_MS;

export default function SignatureLoader() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [fading, setFading] = useState(false);
  const svgRef = useRef(null);

  useEffect(() => {
    if (!visible) return undefined;

    const svg = svgRef.current;
    if (svg) {
      const paths = svg.querySelectorAll('.sig-stroke');
      paths.forEach((path, i) => {
        const len = path.getTotalLength();
        path.style.strokeDasharray = `${len}`;
        path.style.strokeDashoffset = `${len}`;
        path.style.animation = `drawStroke ${STROKE_MS}ms ease-in-out ${i * STAGGER_MS}ms forwards`;
      });
    }

    const fadeTimer = setTimeout(() => setFading(true), TOTAL_DRAW_MS + 350);
    const hideTimer = setTimeout(() => setVisible(false), TOTAL_DRAW_MS + 750);
    // Safety fallback so loader never blocks the page
    const safetyTimer = setTimeout(() => setVisible(false), 5200);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
      clearTimeout(safetyTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`sig-loader ${fading ? 'is-fading' : ''}`}
      aria-hidden="true"
    >
      <div className="sig-loader-inner">
        <svg
          ref={svgRef}
          viewBox={SIGNATURE_VIEWBOX}
          className="sig-svg"
          fill="none"
          stroke="#463244"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <g transform="rotate(-11 220 105)">
            {SIGNATURE_PATHS.map((d, idx) => (
              <path
                key={idx}
                d={d}
                className={`sig-stroke ${idx === 13 ? 'is-heart' : ''}`}
              />
            ))}
          </g>
        </svg>

        <div className="sig-progress-track">
          <div
            className="sig-progress-fill"
            style={{ animationDuration: `${TOTAL_DRAW_MS}ms` }}
          />
        </div>
      </div>
    </div>
  );
}
