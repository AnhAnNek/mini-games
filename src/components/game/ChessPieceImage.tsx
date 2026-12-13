import type { Color, PieceSymbol } from 'chess.js';

interface Props {
  color: Color;
  type: PieceSymbol;
  x: number;
  y: number;
  size: number;
}

export function ChessPieceImage({ color, type, x, y, size }: Props) {
  return (
    <image
      href={`/pieces/staunton/${color}${type}.svg`}
      x={x}
      y={y}
      width={size}
      height={size}
      pointerEvents="none"
      aria-hidden="true"
    />
  );
}
