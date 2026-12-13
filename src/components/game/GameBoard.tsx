'use client';

import {
  memo, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent,
} from 'react';
import { boardPosition, type BoardMove, type BoardPiece } from '@/core/game/board';
import type { GameVariant } from '@/core/game/types';
import { CHESS_BOARD_SPEC } from '@/core/chess';
import { XIANGQI_BOARD_SPEC, XIANGQI_FILES } from '@/core/xiangqi';
import { GamePiece, pieceName, sideName } from './GamePiece';

interface Props {
  variant?: GameVariant;
  fen: string;
  flipped?: boolean;
  selected: string | null;
  legalTargets: ReadonlySet<string>;
  lastMove?: BoardMove | null;
  hint?: BoardMove | null;
  interactive: boolean;
  locale: 'vi' | 'en';
  label: string;
  onSquare: (square: string) => void;
  onDrop: (from: string, to: string) => void;
}

const CELL = 80;
const HALF = CELL / 2;

type Drag = { id: number; from: string; clientX: number; clientY: number; active: boolean };
type DragPiece = BoardPiece & { from: string; x: number; y: number };

function XiangqiGrid({ locale }: { locale: 'vi' | 'en' }) {
  const start = HALF;
  const end = HALF + 8 * CELL;
  const topRiver = HALF + 4 * CELL;
  const bottomRiver = HALF + 5 * CELL;
  const bottom = HALF + 9 * CELL;
  const leftPalace = HALF + 3 * CELL;
  const rightPalace = HALF + 5 * CELL;

  return (
    <g aria-hidden="true" pointerEvents="none">
      <rect width={CELL * 9} height={CELL * 10} fill="#f2d7a6" />
      <g fill="none" stroke="#84582d" strokeWidth="2">
        <rect x={start} y={start} width={8 * CELL} height={9 * CELL} />
        {Array.from({ length: 8 }, (_, index) => {
          const y = start + (index + 1) * CELL;
          return <path key={y} d={`M${start} ${y}H${end}`} />;
        })}
        {Array.from({ length: 7 }, (_, index) => {
          const x = start + (index + 1) * CELL;
          return <path key={x} d={`M${x} ${start}V${topRiver}M${x} ${bottomRiver}V${bottom}`} />;
        })}
        {[start, start + 7 * CELL].map((y) => (
          <path key={y} d={`M${leftPalace} ${y}L${rightPalace} ${y + 2 * CELL}M${rightPalace} ${y}L${leftPalace} ${y + 2 * CELL}`} />
        ))}
      </g>
      <text x={4.5 * CELL} y={5 * CELL} textAnchor="middle" dominantBaseline="central" fill="#805831" fontSize="22" fontWeight="600">
        {locale === 'vi' ? 'Sông' : 'River'}
      </text>
    </g>
  );
}

export const GameBoard = memo(function GameBoard({
  variant = 'CHESS', fen, flipped = false, selected, legalTargets, lastMove, hint, interactive, locale, label, onSquare, onDrop,
}: Props) {
  const xiangqi = variant === 'XIANGQI';
  const { files, ranks } = xiangqi ? XIANGQI_BOARD_SPEC : CHESS_BOARD_SPEC;
  const fileNames = xiangqi ? XIANGQI_FILES : 'abcdefgh';
  const lowestRank = xiangqi ? 0 : 1;
  const highestRank = lowestRank + ranks - 1;
  const width = CELL * files;
  const height = CELL * ranks;
  const position = useMemo(() => boardPosition(variant, fen), [variant, fen]);
  const pieces = useMemo(() => new Map(position.pieces.map((piece) => [piece.square, piece])), [position]);
  const { check: inCheck, turn } = position;

  function toSquare(row: number, column: number) {
    return `${fileNames[flipped ? files - 1 - column : column]}${flipped ? row + lowestRank : highestRank - row}`;
  }

  function coordinates(square: string) {
    const column = fileNames.indexOf(square[0]!);
    const row = highestRank - Number(square[1]);
    return { x: (flipped ? files - 1 - column : column) * CELL, y: (flipped ? ranks - 1 - row : row) * CELL };
  }
  const board = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const ghost = useRef<SVGGElement>(null);
  const suppressClick = useRef(false);
  const [focusedSquare, setFocusedSquare] = useState<string | null>(null);
  const [dragPiece, setDragPiece] = useState<DragPiece | null>(null);

  function pointerPosition(event: PointerEvent<SVGGElement>) {
    const transform = board.current?.getScreenCTM();
    if (!transform) return null;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    return { x, y };
  }

  function startDrag(event: PointerEvent<SVGGElement>, from: string) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    if (!interactive || pieces.get(from)?.color !== turn) return;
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
      const piece = pieces.get(gesture.from);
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
    if (!position || position.x < 0 || position.y < 0 || position.x >= width || position.y >= height) return;
    const to = toSquare(Math.floor(position.y / CELL), Math.floor(position.x / CELL));
    if (gesture.from !== to) onDrop(gesture.from, to);
  }

  function onCellKey(event: KeyboardEvent<SVGGElement>, square: string, row: number, column: number) {
    const offsets: Record<string, [number, number]> = {
      ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
    };
    const offset = offsets[event.key];
    if (offset) {
      event.preventDefault();
      const nextRow = Math.max(0, Math.min(ranks - 1, row + offset[0]));
      const nextColumn = Math.max(0, Math.min(files - 1, column + offset[1]));
      board.current?.querySelector<SVGGElement>(`[data-square="${toSquare(nextRow, nextColumn)}"]`)?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (interactive) onSquare(square);
    }
  }

  const dragTargets = useMemo(() => {
    if (!dragPiece) return null;
    return new Set(position.legalTargets(dragPiece.from));
  }, [position, dragPiece]);

  const grid = (
    <svg ref={board} viewBox={`0 0 ${width} ${height}`} className={`chess-board block h-auto w-full overflow-hidden rounded-lg${xiangqi ? ' xiangqi-board' : ''}`} role="grid" aria-label={label}>
      {xiangqi && <XiangqiGrid locale={locale} />}
      {Array.from({ length: ranks }, (_, row) => (
        <g key={row} role="row">
          {Array.from({ length: files }, (_, column) => {
            const square = toSquare(row, column);
            const piece = pieces.get(square);
            const x = column * CELL;
            const y = row * CELL;
            const dark = (row + column) % 2 === 1;
            const chosen = (dragPiece?.from ?? selected) === square;
            const target = (dragTargets ?? legalTargets).has(square);
            const recent = square === lastMove?.from || square === lastMove?.to;
            const checked = inCheck && piece?.type === 'k' && piece.color === turn;
            const pieceLabel = piece ? `, ${pieceName(variant, piece.type, locale)} ${sideName(variant, piece.color, locale)}` : '';
            const draggable = interactive && piece?.color === turn;

            return (
              <g
                key={square}
                role="gridcell"
                tabIndex={square === (focusedSquare ?? toSquare(0, 0)) ? 0 : -1}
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
                  else if (interactive) onSquare(square);
                }}
                onKeyDown={(event) => onCellKey(event, square, row, column)}
              >
                <rect x={x} y={y} width={CELL} height={CELL} fill={xiangqi ? 'transparent' : dark ? '#779556' : '#ebecd0'} />
                {!xiangqi && recent && <rect x={x} y={y} width={CELL} height={CELL} fill="#d0e45d" opacity=".46" />}
                {!xiangqi && chosen && <rect x={x} y={y} width={CELL} height={CELL} fill="#dbea83" opacity=".73" />}
                {!xiangqi && checked && <rect x={x} y={y} width={CELL} height={CELL} fill="#ed595d" opacity=".60" />}
                {xiangqi && (recent || chosen || checked) && <circle cx={x + HALF} cy={y + HALF} r="38" fill={checked ? '#e24c40' : chosen ? '#e5a72c' : '#daa618'} opacity=".53" />}
                {hint?.from === square && (
                  <rect x={x + 4} y={y + 4} width="72" height="72" rx="5" fill="none" stroke="#075985" strokeWidth="4" strokeDasharray="7 4" pointerEvents="none" aria-hidden="true" />
                )}
                {hint?.to === square && (
                  <rect x={x + 4} y={y + 4} width="72" height="72" rx="5" fill="#38bdf8" fillOpacity=".35" stroke="#075985" strokeWidth="4" pointerEvents="none" aria-hidden="true" />
                )}
                {target && <circle cx={x + 40} cy={y + 40} r={piece ? 35 : 10} fill={piece ? 'none' : '#182515'} opacity=".33" stroke={piece ? '#182515' : 'none'} strokeWidth="5" pointerEvents="none" />}
                {row === ranks - 1 && <text x={x + 5} y={y + 75} className="chess-board-coordinate" fill={xiangqi ? '#66421f' : dark ? '#f8fafc' : '#4f6636'}>{square[0]}</text>}
                {column === 0 && <text x={x + 5} y={y + 15} className="chess-board-coordinate" fill={xiangqi ? '#66421f' : dark ? '#f8fafc' : '#4f6636'}>{square[1]}</text>}
                <rect className="chess-board-focus" x={x + 4} y={y + 4} width="72" height="72" rx="5" fill="none" stroke="#172516" strokeWidth="4" pointerEvents="none" aria-hidden="true" />
              </g>
            );
          })}
        </g>
      ))}
      <g pointerEvents="none" aria-hidden="true">
        {position.pieces.map((piece) => {
          const { square, color, type } = piece;
          const { x, y } = coordinates(square);
          const source = lastMove?.to === square ? lastMove.from : null;
          const from = source && coordinates(source);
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
              <GamePiece variant={variant} color={color} type={type} x={x + 5} y={y + 5} size={70} />
            </g>
          );
        })}
      </g>
      {dragPiece && (
        <g ref={ghost} transform={`translate(${dragPiece.x} ${dragPiece.y})`} pointerEvents="none" aria-hidden="true">
          <GamePiece variant={variant} color={dragPiece.color} type={dragPiece.type} x={-35} y={-35} size={70} />
        </g>
      )}
    </svg>
  );

  if (!xiangqi) return grid;

  return (
    <div className="relative">
      {grid}
      <div role="status" className="pointer-events-none absolute inset-x-0 bottom-full z-10 flex justify-center">
        {inCheck && (
          <span className="xiangqi-check-banner rounded-full border border-white/75 bg-red-700 px-3 py-1 text-sm font-bold text-white shadow-md">
            {locale === 'vi' ? 'Chiếu tướng!' : 'Check!'}
          </span>
        )}
      </div>
    </div>
  );
});
