import { useMemo } from 'react';

const PASTEL_BG = ['#ffd8e6', '#ebe2ff', '#d7f5e6', '#ffe9c7', '#d6ecff'];

export default function PixelAvatar({ name }) {
  const { bg, initial } = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    const color = PASTEL_BG[Math.abs(hash) % PASTEL_BG.length];
    const char = (name.trim()[0] || '?').toUpperCase();
    return { bg: color, initial: char };
  }, [name]);

  return (
    <div className="pixel-avatar" style={{ backgroundColor: bg }} aria-hidden="true">
      {initial}
    </div>
  );
}
