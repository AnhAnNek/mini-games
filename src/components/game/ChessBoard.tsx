'use client';

import {
  memo, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent,
} from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { ChessPieceImage } from './ChessPieceImage';

export interface BoardMove {
  from: Square;
  to: Square;
}

interface Props {
  fen: string;
  flipped?: boolean;
  selected: Square | null;
  legalTargets: ReadonlySet<Square>;
  lastMove?: BoardMove | null;
  hint?: BoardMove | null;
  interactive: boolean;
  locale: 'vi' | 'en';
  label: string;
  onSquare: (square: Square) => void;
  onDrop: (from: Square, to: Square) => void;
}

const CELL = 80;
const SIZE = CELL * 8;
const FILES = 'abcdefgh';
const PIECE_NAMES = {
  vi: { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua', w: 'Trắng', bSide: 'Đen' },
  en: { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King', w: 'White', bSide: 'Black' },
};

function toSquare(row: number, column: number, flipped: boolean): Square {
  return `${FILES[flipped ? 7 - column : column]}${flipped ? row + 1 : 8 - row}` as Square;
}

function coordinates(square: Square, flipped: boolean) {
  const column = FILES.indexOf(square[0]!);
  const row = 8 - Number(square[1]);
  return { x: (flipped ? 7 - column : column) * CELL, y: (flipped ? 7 - row : row) * CELL };
}

type Drag = { id: number; from: Square; clientX: number; clientY: number; active: boolean };
type DragPiece = { from: Square; color: Color; type: PieceSymbol; x: number; y: number };

export const ChessBoard = memo(function ChessBoard({
  fen, flipped = false, selected, legalTargets, lastMove, hint, interactive, locale, label, onSquare, onDrop,
}: Props) {
  const chess = useMemo(() => new Chess(fen), [fen]);
  const inCheck = chess.isCheck();
  const turn = chess.turn();
  const names = PIECE_NAMES[locale];
  const board = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const ghost = useRef<SVGGElement>(null);
  const suppressClick = useRef(false);
  const [focusedSquare, setFocusedSquare] = useState<Square | null>(null);
  const [dragPiece, setDragPiece] = useState<DragPiece | null>(null);

  function pointerPosition(event: PointerEvent<SVGGElement>) {
    const bounds = board.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return null;
    return {
      x: (event.clientX - bounds.left) * SIZE / bounds.width,
      y: (event.clientY - bounds.top) * SIZE / bounds.height,
    };
  }

  function startDrag(event: PointerEvent<SVGGElement>, from: Square) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    if (!interactive || chess.get(from)?.color !== turn) return;
    drag.current = { id: event.pointerId, from, clientX: event.clientX, clientY: event.clientY, active: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<SVGGElement>) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    const position = pointerPosition(event);
    if (!position) return;

    if (!gesture.active) {
      if (Math.hypot(event.clientX - gesture.clientX, event.clientY - gesture.clientY) < 5) return;
      const piece = chess.get(gesture.from);
      if (!interactive || !piece || piece.color !== turn) return;
      gesture.active = true;
      setDragPiece({ from: gesture.from, type: piece.type, color: piece.color, ...position });
    }
    ghost.current?.setAttribute('transform', `translate(${position.x} ${position.y})`);
  }

  function endDrag(event: PointerEvent<SVGGElement>, cancelled = false) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    drag.current = null;
    if (!gesture.active) return;

    suppressClick.current = true;
    setDragPiece(null);
    if (cancelled || !interactive) return;

    const position = pointerPosition(event);
    if (!position || position.x < 0 || position.y < 0 || position.x >= SIZE || position.y >= SIZE) return;
    const to = toSquare(Math.floor(position.y / CELL), Math.floor(position.x / CELL), flipped);
    if (gesture.from !== to) onDrop(gesture.from, to);
  }

  function onCellKey(event: KeyboardEvent<SVGGElement>, square: Square, row: number, column: number) {
    const offsets: Record<string, [number, number]> = {
      ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
    };
    const offset = offsets[event.key];
    if (offset) {
      event.preventDefault();
      const nextRow = Math.max(0, Math.min(7, row + offset[0]));
      const nextColumn = Math.max(0, Math.min(7, column + offset[1]));
      board.current?.querySelector<SVGGElement>(`[data-square="${toSquare(nextRow, nextColumn, flipped)}"]`)?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSquare(square);
    }
  }

  const dragTargets = useMemo(() => {
    if (!dragPiece) return null;
    return new Set(chess.moves({ square: dragPiece.from, verbose: true }).map((move) => move.to));
  }, [chess, dragPiece]);

  return (
    <svg ref={board} viewBox={`0 0 ${SIZE} ${SIZE}`} className="chess-board block w-full overflow-hidden rounded-lg" role="grid" aria-label={label}>
      {Array.from({ length: 8 }, (_, row) => (
        <g key={row} role="row">
          {Array.from({ length: 8 }, (_, column) => {
            const square = toSquare(row, column, flipped);
            const piece = chess.get(square);
            const x = column * CELL;
            const y = row * CELL;
            const dark = (row + column) % 2 === 1;
            const chosen = (dragPiece?.from ?? selected) === square;
            const target = (dragTargets ?? legalTargets).has(square);
            const recent = square === lastMove?.from || square === lastMove?.to;
            const checked = inCheck && piece?.type === 'k' && piece.color === turn;
            const pieceLabel = piece ? `, ${names[piece.type]} ${piece.color === 'w' ? names.w : names.bSide}` : '';
            const draggable = interactive && piece?.color === turn;

            return (
              <g
                key={square}
                role="gridcell"
                tabIndex={square === (focusedSquare ?? toSquare(0, 0, flipped)) ? 0 : -1}
                onFocus={() => setFocusedSquare(square)}
                data-dragging={dragPiece?.from === square || undefined}
                data-square={square}
                aria-selected={chosen}
                aria-label={square + pieceLabel}
                className={`chess-board-cell ${draggable ? 'chess-board-draggable' : interactive ? 'cursor-pointer' : ''}`}
                onPointerDown={(event) => startDrag(event, square)}
                onPointerMove={moveDrag}
                onPointerUp={(event) => endDrag(event)}
                onPointerCancel={(event) => endDrag(event, true)}
                onLostPointerCapture={(event) => endDrag(event, true)}
                onClick={() => {
                  if (suppressClick.current) suppressClick.current = false;
                  else onSquare(square);
                }}
                onKeyDown={(event) => onCellKey(event, square, row, column)}
              >
                <rect x={x} y={y} width={CELL} height={CELL} fill={dark ? '#779556' : '#ebecd0'} />
                {recent && <rect x={x} y={y} width={CELL} height={CELL} fill="#d0e45d" opacity=".46" />}
                {chosen && <rect x={x} y={y} width={CELL} height={CELL} fill="#dbea83" opacity=".73" />}
                {checked && <rect x={x} y={y} width={CELL} height={CELL} fill="#ed595d" opacity=".60" />}
                {hint?.from === square && (
                  <rect x={x + 4} y={y + 4} width="72" height="72" rx="5" fill="none" stroke="#075985" strokeWidth="4" strokeDasharray="7 4" pointerEvents="none" aria-hidden="true" />
                )}
                {hint?.to === square && (
                  <rect x={x + 4} y={y + 4} width="72" height="72" rx="5" fill="#38bdf8" fillOpacity=".35" stroke="#075985" strokeWidth="4" pointerEvents="none" aria-hidden="true" />
                )}
                {target && <circle cx={x + 40} cy={y + 40} r={piece ? 35 : 10} fill={piece ? 'none' : '#182515'} opacity=".33" stroke={piece ? '#182515' : 'none'} strokeWidth="5" pointerEvents="none" />}
                {row === 7 && <text x={x + 5} y={y + 75} className="chess-board-coordinate" fill={dark ? '#f8fafc' : '#4f6636'}>{square[0]}</text>}
                {column === 0 && <text x={x + 5} y={y + 15} className="chess-board-coordinate" fill={dark ? '#f8fafc' : '#4f6636'}>{square[1]}</text>}
                <rect className="chess-board-focus" x={x + 4} y={y + 4} width="72" height="72" rx="5" fill="none" stroke="#172516" strokeWidth="4" pointerEvents="none" aria-hidden="true" />
              </g>
            );
          })}
        </g>
      ))}
      <g pointerEvents="none" aria-hidden="true">
        {chess.board().flat().map((piece) => {
          if (!piece) return null;
          const { square, color, type } = piece;
          const { x, y } = coordinates(square, flipped);
          const source = lastMove?.to === square ? lastMove.from : null;
          const from = source && coordinates(source, flipped);
          const animation = from ? {
            '--move-x': `${from.x - x}px`,
            '--move-y': `${from.y - y}px`,
          } as CSSProperties : undefined;
          return (
            <g
              key={from ? `${square}:${fen}` : square}
              className={from ? 'chess-piece-moving' : undefined}
              style={animation}
              opacity={dragPiece?.from === square ? .2 : 1}
            >
              <ChessPieceImage color={color} type={type} x={x + 5} y={y + 5} size={70} />
            </g>
          );
        })}
      </g>
      {dragPiece && (
        <g ref={ghost} transform={`translate(${dragPiece.x} ${dragPiece.y})`} pointerEvents="none" aria-hidden="true">
          <ChessPieceImage color={dragPiece.color} type={dragPiece.type} x={-35} y={-35} size={70} />
        </g>
      )}
    </svg>
  );
});
