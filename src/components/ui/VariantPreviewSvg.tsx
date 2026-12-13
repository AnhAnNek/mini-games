import React from 'react';
import { ChessPieceImage } from '../game/ChessPieceImage';

/**
 * Clean original geometric SVG board previews:
 * - Chess: pieces centered inside 8x8 squares.
 * - Xiangqi: pieces centered strictly on 9x10 line intersections with River & Palaces.
 */
export function ChessBoardPreviewSvg() {
  const squares: React.ReactElement[] = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const isLight = (row + col) % 2 === 0;
      squares.push(
        <rect
          key={`${row}-${col}`}
          x={col * 20}
          y={row * 20}
          width={20}
          height={20}
          fill={isLight ? '#ebecd0' : '#779556'}
        />,
      );
    }
  }

  return (
    <svg
      viewBox="0 0 160 160"
      className="h-28 w-28 shrink-0 rounded-lg ring-1 ring-slate-300 dark:ring-slate-700"
      role="img"
      aria-label="International Chess 8x8 board preview"
    >
      {squares}
      {/* Highlighted sample last move (e2 -> e4) inside squares */}
      <rect x={80} y={120} width={20} height={20} fill="#10b981" fillOpacity="0.45" />
      <rect x={80} y={80} width={20} height={20} fill="#10b981" fillOpacity="0.55" />
      <ChessPieceImage color="w" type="p" x={81} y={81} size={18} />
      <ChessPieceImage color="b" type="k" x={81} y={1} size={18} />
    </svg>
  );
}

export function XiangqiBoardPreviewSvg({ locale }: { locale: 'vi' | 'en' }) {
  const padX = 16;
  const padY = 14;
  const dx = 16;
  const dy = 14.5;
  const width = padX * 2 + dx * 8;
  const height = padY * 2 + dy * 9;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-28 w-28 shrink-0 rounded-lg bg-[#d9b382] ring-1 ring-amber-800/40 dark:bg-[#3a2c1e] dark:ring-amber-500/30"
      role="img"
      aria-label="Chinese Chess Xiangqi 9x10 intersection board preview"
    >
      {/* Horizontal rank lines (10 ranks) */}
      {Array.from({ length: 10 }, (_, r) => (
        <line
          key={`h-${r}`}
          x1={padX}
          y1={padY + r * dy}
          x2={padX + 8 * dx}
          y2={padY + r * dy}
          stroke="currentColor"
          className="text-amber-950/70 dark:text-amber-200/55"
          strokeWidth="1"
        />
      ))}

      {/* Vertical file lines split by the River (except outer borders) */}
      {Array.from({ length: 9 }, (_, c) => {
        const x = padX + c * dx;
        if (c === 0 || c === 8) {
          return (
            <line
              key={`v-${c}`}
              x1={x}
              y1={padY}
              x2={x}
              y2={padY + 9 * dy}
              stroke="currentColor"
              className="text-amber-950/70 dark:text-amber-200/55"
              strokeWidth="1"
            />
          );
        }
        return (
          <g key={`v-${c}`}>
            <line
              x1={x}
              y1={padY}
              x2={x}
              y2={padY + 4 * dy}
              stroke="currentColor"
              className="text-amber-950/70 dark:text-amber-200/55"
              strokeWidth="1"
            />
            <line
              x1={x}
              y1={padY + 5 * dy}
              x2={x}
              y2={padY + 9 * dy}
              stroke="currentColor"
              className="text-amber-950/70 dark:text-amber-200/55"
              strokeWidth="1"
            />
          </g>
        );
      })}

      {/* Top & bottom palace diagonals */}
      <g stroke="currentColor" className="text-amber-950/70 dark:text-amber-200/55" strokeWidth="1">
        <line x1={padX + 3 * dx} y1={padY} x2={padX + 5 * dx} y2={padY + 2 * dy} />
        <line x1={padX + 5 * dx} y1={padY} x2={padX + 3 * dx} y2={padY + 2 * dy} />
        <line x1={padX + 3 * dx} y1={padY + 7 * dy} x2={padX + 5 * dx} y2={padY + 9 * dy} />
        <line x1={padX + 5 * dx} y1={padY + 7 * dy} x2={padX + 3 * dx} y2={padY + 9 * dy} />
      </g>

      {/* River label */}
      <text
        x={width / 2}
        y={padY + 4.5 * dy + 3}
        textAnchor="middle"
        fontSize="8.5"
        className="fill-amber-950/75 dark:fill-amber-200/75"
      >
        {locale === 'vi' ? 'Sông' : 'River'}
      </text>

      {/* Sample Black General on intersection (col 4, row 0) */}
      <g transform={`translate(${padX + 4 * dx}, ${padY})`}>
        <circle r="7.5" fill="#fef3c7" stroke="#1e293b" strokeWidth="1.2" />
        <text className="xiangqi-glyph" y="3" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0f172a">
          將
        </text>
      </g>

      {/* Sample Red General on intersection (col 4, row 9) */}
      <g transform={`translate(${padX + 4 * dx}, ${padY + 9 * dy})`}>
        <circle r="7.5" fill="#fef3c7" stroke="#b91c1c" strokeWidth="1.2" />
        <text className="xiangqi-glyph" y="3" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#b91c1c">
          帥
        </text>
      </g>

      {/* Sample Red Cannon on intersection (col 1, row 7) */}
      <g transform={`translate(${padX + 1 * dx}, ${padY + 7 * dy})`}>
        <circle r="7.5" fill="#fef3c7" stroke="#b91c1c" strokeWidth="1.2" />
        <text className="xiangqi-glyph" y="3" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#b91c1c">
          炮
        </text>
      </g>
    </svg>
  );
}
