import { useMemo } from 'react';

const AVATAR_PALETTE = ['#ff8fb8', '#b8a3ff', '#7fdcb6', '#f7b267', '#89c2ff'];

export default function PixelAvatar({ name }) {
  const { cells, bg, fg } = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    const absHash = Math.abs(hash);
    const fgColor = AVATAR_PALETTE[absHash % AVATAR_PALETTE.length];
    const bgColor = '#fff9f0';

    // 5x5 symmetric pixel sprite
    const grid = [];
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 3; x++) {
        const bit = ((absHash >> (y * 3 + x)) & 1) === 1;
        if (bit) {
          grid.push([x, y]);
          if (x !== 2) {
            grid.push([4 - x, y]);
          }
        }
      }
    }

    // Ensure at least a cute center pixel if hash was sparse
    if (grid.length === 0) {
      grid.push([1, 1], [3, 1], [2, 2], [1, 3], [2, 3], [3, 3]);
    }

    return { cells: grid, bg: bgColor, fg: fgColor };
  }, [name]);

  return (
    <div className="pixel-avatar" aria-hidden="true">
      <svg width="30" height="30" viewBox="0 0 5 5" shapeRendering="crispEdges">
        <rect width="5" height="5" fill={bg} />
        {cells.map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="1" height="1" fill={fg} />
        ))}
      </svg>
    </div>
  );
}
