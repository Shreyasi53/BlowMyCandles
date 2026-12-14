import { useMemo } from 'react';

const COLORS = ['#f4a8d0', '#c7b8ff', '#f7d58b', '#ffffff'];

export default function SkyParticles() {
  const particles = useMemo(() => {
    return Array.from({ length: 26 }, (_, i) => {
      const size = 2 + (i % 3) * 1.4;
      return {
        id: i,
        left: `${(i * 37 + 11) % 98}%`,
        top: `${(i * 53 + 7) % 95}%`,
        size,
        color: COLORS[i % COLORS.length],
        dur: `${6 + (i % 5) * 1.8}s`,
        delay: `${-(i % 7) * 1.1}s`,
      };
    });
  }, []);

  return (
    <div className="sky-particles" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="sky-particle"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            '--dur': p.dur,
            '--delay': p.delay,
          }}
        />
      ))}
    </div>
  );
}
