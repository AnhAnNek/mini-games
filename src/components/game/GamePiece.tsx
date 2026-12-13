import type { PieceSymbol } from 'chess.js';
import type { BoardPiece } from '@/core/game/board';
import type { GameVariant } from '@/core/game/types';
import type { XiangqiPieceType } from '@/core/xiangqi';
import { ChessPieceImage } from './ChessPieceImage';

const xiangqiCharacters = {
  w: { k: '帥', a: '仕', b: '相', n: '傌', r: '俥', c: '炮', p: '兵' },
  b: { k: '將', a: '士', b: '象', n: '馬', r: '車', c: '砲', p: '卒' },
};

const chessNames = {
  vi: { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' },
  en: { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' },
};

const xiangqiNames = {
  vi: { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', c: 'Pháo', a: 'Sĩ', k: 'Tướng' },
  en: { p: 'Soldier', n: 'Horse', b: 'Elephant', r: 'Chariot', c: 'Cannon', a: 'Advisor', k: 'General' },
};

export function sideName(variant: GameVariant, color: BoardPiece['color'], locale: 'vi' | 'en') {
  if (color === 'b') return locale === 'vi' ? 'Đen' : 'Black';
  if (variant === 'XIANGQI') return locale === 'vi' ? 'Đỏ' : 'Red';
  return locale === 'vi' ? 'Trắng' : 'White';
}

export function pieceName(variant: GameVariant, type: BoardPiece['type'], locale: 'vi' | 'en') {
  return variant === 'CHESS' ? chessNames[locale][type as PieceSymbol] : xiangqiNames[locale][type as XiangqiPieceType];
}

export function GamePiece({ variant, type, color, x, y, size }: BoardPiece & {
  variant: GameVariant;
  x: number;
  y: number;
  size: number;
}) {
  if (variant === 'CHESS') return <ChessPieceImage type={type as PieceSymbol} color={color} x={x} y={y} size={size} />;

  const ink = color === 'w' ? '#a5211a' : '#262321';
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 64})`}>
      <circle cx="32" cy="34" r="30" fill="#72512e" />
      <circle cx="32" cy="31" r="29" fill="#fff1cf" stroke={ink} strokeWidth="2" />
      <circle cx="32" cy="31" r="25" fill="none" stroke={ink} strokeOpacity=".62" />
      <text x="32" y="32" textAnchor="middle" dominantBaseline="central" fill={ink} fontSize="34" fontWeight="700" className="xiangqi-glyph">
        {xiangqiCharacters[color][type as XiangqiPieceType]}
      </text>
    </g>
  );
}
