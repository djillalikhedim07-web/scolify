import React, { useMemo } from 'react';

interface QRCodeMarkProps {
  seed: string;
  size?: number;
  darkColor?: string;
  className?: string;
}

/** Deterministic crisp SVG verification matrix styled as a QR code for receipts & student ID cards */
export const QRCodeMark: React.FC<QRCodeMarkProps> = ({
  seed,
  size = 76,
  darkColor = '#1E3A8A',
  className = '',
}) => {
  const modules = useMemo(() => {
    const grid = 15;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const isFinder = (r: number, c: number) => {
      const inTL = r < 5 && c < 5;
      const inTR = r < 5 && c >= grid - 5;
      const inBL = r >= grid - 5 && c < 5;
      if (!inTL && !inTR && !inBL) return null;
      const lr = r >= grid - 5 ? r - (grid - 5) : r;
      const lc = c >= grid - 5 ? c - (grid - 5) : c;
      if (lr === 0 || lr === 4 || lc === 0 || lc === 4) return true;
      if (lr === 2 && lc === 2) return true;
      return false;
    };

    const rects: { x: number; y: number }[] = [];
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const finder = isFinder(r, c);
        if (finder !== null) {
          if (finder) rects.push({ x: c, y: r });
          continue;
        }
        // Leave quiet gutter next to finders
        if ((r === 5 && c < 6) || (c === 5 && r < 6) || (r === 5 && c >= grid - 6) || (c === grid - 6 && r < 6) || (r === grid - 6 && c < 6) || (c === 5 && r >= grid - 6)) {
          continue;
        }
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        if ((hash >>> 0) % 100 < 52) {
          rects.push({ x: c, y: r });
        }
      }
    }
    return { rects, grid };
  }, [seed]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-1 -1 ${modules.grid + 2} ${modules.grid + 2}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`rounded-lg bg-white border border-slate-200 p-1 shrink-0 ${className}`}
      aria-label="QR Code"
    >
      {modules.rects.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width={0.92}
          height={0.92}
          rx={0.18}
          fill={darkColor}
        />
      ))}
    </svg>
  );
};
