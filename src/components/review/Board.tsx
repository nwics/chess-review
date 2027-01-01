import { Chess, type Square } from "chess.js";
import { useMemo, useRef, useState, type PointerEvent } from "react";
import { asset } from "@/lib/asset";
import type { Classification, Frame } from "@/lib/review/types";
import { classColor, ClassIcon } from "./icons";

export type ArrowKind = "best" | "pv" | "user" | "threat";
export interface BoardArrow {
  kind: ArrowKind;
  uci: string;
}

const FILES = "abcdefgh";
const PIECE_NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const SQUARES = Array.from({ length: 64 }, (_, i) => `${FILES[i % 8]}${8 - Math.floor(i / 8)}` as Square);

/** Column and row on screen, 0-7 from the top left. */
function cell(square: string, flipped: boolean) {
  const x = FILES.indexOf(square[0]);
  const y = 8 - Number(square[1]);
  return flipped ? { x: 7 - x, y: 7 - y } : { x, y };
}

function Arrow({ arrow, flipped }: { arrow: BoardArrow; flipped: boolean }) {
  const a = cell(arrow.uci.slice(0, 2), flipped);
  const b = cell(arrow.uci.slice(2, 4), flipped);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const start = { x: a.x + 0.5, y: a.y + 0.5 };
  const end = { x: b.x + 0.5, y: b.y + 0.5 };
  const knight = Math.abs(dx * dy) === 2;
  // Knight arrows turn a corner: long leg first.
  const corner = Math.abs(dx) > Math.abs(dy) ? { x: end.x, y: start.y } : { x: start.x, y: end.y };
  const from = knight ? corner : start;
  const length = Math.hypot(end.x - from.x, end.y - from.y);
  const u = { x: (end.x - from.x) / length, y: (end.y - from.y) / length };
  const at = (along: number, side = 0) => `${end.x - u.x * along - u.y * side},${end.y - u.y * along + u.x * side}`;
  const first = knight ? { x: (corner.x - start.x) / 2, y: (corner.y - start.y) / 2 } : u;
  const tail = `${start.x + first.x * 0.3},${start.y + first.y * 0.3}`;
  const color = `var(--arrow-${arrow.kind})`;
  return (
    <g opacity={0.82} data-arrow={arrow.kind} data-uci={arrow.uci}>
      <polyline
        points={[tail, ...(knight ? [`${corner.x},${corner.y}`] : []), at(0.34)].join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={0.17}
      />
      <polygon points={`${at(0)} ${at(0.36, 0.24)} ${at(0.36, -0.24)}`} fill={color} />
    </g>
  );
}

interface Props {
  frame: Frame;
  flipped: boolean;
  arrows: BoardArrow[];
  classification?: Classification;
  coordinates?: boolean;
  hintSquare?: string;
  /** When set, the side to move can play a move by click, drag or keyboard. */
  onMove?: (uci: string) => void;
}

export function Board({ frame, flipped, arrows, classification, coordinates = true, hintSquare, onMove }: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{ fen: string; square: Square } | null>(null);
  const [drag, setDrag] = useState<{ square: Square; startX: number; startY: number; dx: number; dy: number } | null>(null);
  const pressedAgain = useRef(false);

  const legal = useMemo(() => (onMove ? new Chess(frame.fen).moves({ verbose: true }) : []), [frame.fen, onMove]);
  const selected = onMove && selection?.fen === frame.fen ? selection.square : null;
  const targets = new Set(legal.filter((m) => m.from === selected).map((m) => m.to));
  const movable = new Set(legal.map((m) => m.from));
  const bySquare = new Map(frame.pieces.map((p) => [p.square, p]));
  const pick = (square: Square | null) => setSelection(square && { fen: frame.fen, square });

  const tryMove = (from: Square, to: Square) => {
    const m = legal.find((x) => x.from === from && x.to === to);
    if (!m) return false;
    pick(null);
    onMove?.(`${from}${to}${m.promotion ? "q" : ""}`);
    return true;
  };

  const squareAt = (e: PointerEvent): Square | null => {
    const rect = boardRef.current!.getBoundingClientRect();
    let x = Math.floor(((e.clientX - rect.left) / rect.width) * 8);
    let y = Math.floor(((e.clientY - rect.top) / rect.height) * 8);
    if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    if (flipped) [x, y] = [7 - x, 7 - y];
    return SQUARES[y * 8 + x];
  };

  const onPointerDown = (e: PointerEvent) => {
    const square = squareAt(e);
    if (e.button !== 0 || !square || !movable.has(square)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pressedAgain.current = selected === square;
    pick(square);
    setDrag({ square, startX: e.clientX, startY: e.clientY, dx: 0, dy: 0 });
  };
  const onPointerUp = (e: PointerEvent) => {
    const to = squareAt(e);
    if (drag) {
      if (to && to !== drag.square) tryMove(drag.square, to);
      else if (pressedAgain.current) pick(null);
    } else if (selected && to) {
      if (!tryMove(selected, to)) pick(null);
    }
    setDrag(null);
  };

  const highlighted = frame.move ? [frame.move.from, frame.move.to] : [];
  const highlight = classification ? classColor(classification) : "var(--sq-select)";
  const badge = classification && frame.move ? cell(frame.move.to, flipped) : null;

  return (
    <div
      ref={boardRef}
      role={onMove ? "group" : "img"}
      aria-label={
        onMove
          ? "Chess board. Choose a piece, then its destination."
          : `Chess board${frame.move ? `, last move ${frame.move.san}` : ", starting position"}`
      }
      className="relative size-full select-none"
      style={onMove && { touchAction: "none" }}
      onPointerDown={onMove && onPointerDown}
      onPointerMove={drag ? (e) => setDrag({ ...drag, dx: e.clientX - drag.startX, dy: e.clientY - drag.startY }) : undefined}
      onPointerUp={onMove && onPointerUp}
      onPointerCancel={() => setDrag(null)}
    >
      <div className="grid size-full grid-cols-8 grid-rows-8 overflow-hidden rounded">
        {Array.from({ length: 64 }, (_, i) => {
          const square = SQUARES[flipped ? 63 - i : i];
          const dark = (Math.floor(i / 8) + (i % 8)) % 2 === 1;
          const tint =
            square === selected || square === hintSquare
              ? "var(--sq-select)"
              : highlighted.includes(square)
                ? highlight
                : null;
          return (
            <div key={square} className="relative" style={{ background: dark ? "var(--sq-dark)" : "var(--sq-light)" }}>
              {tint && <div className="absolute inset-0 opacity-55" style={{ background: tint }} />}
              {coordinates && (
                <div
                  aria-hidden
                  className="absolute inset-0 text-[max(9px,calc(var(--board)/58))] leading-none font-bold"
                  style={{ color: dark ? "var(--sq-light)" : "#4f6d34" }}
                >
                  {i % 8 === 0 && <span className="absolute top-[5%] left-[5%]">{square[1]}</span>}
                  {i >= 56 && <span className="absolute right-[6%] bottom-[5%]">{square[0]}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {frame.pieces.map((p) => {
        const { x, y } = cell(p.square, flipped);
        const dragged = drag?.square === p.square;
        const offset = dragged ? ` translate(${drag.dx}px, ${drag.dy}px)` : "";
        return (
          <img
            key={p.id}
            src={asset(`/pieces/${p.color}${p.type.toUpperCase()}.svg`)}
            alt=""
            draggable={false}
            data-square={p.square}
            className="piece pointer-events-none absolute top-0 left-0 size-[12.5%]"
            style={{
              transform: `translate(${x * 100}%, ${y * 100}%)${offset}`,
              zIndex: dragged ? 30 : p.square === frame.move?.to ? 11 : 10,
              transitionDuration: dragged ? "0ms" : undefined,
            }}
          />
        );
      })}

      <svg viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-20 size-full" aria-hidden>
        {arrows.map((a) => (
          <Arrow key={a.kind} arrow={a} flipped={flipped} />
        ))}
      </svg>

      {badge && classification && (
        <div
          key={`${frame.fen}${flipped}`}
          className="badge-pop pointer-events-none absolute z-20 size-[5.6%] rounded-full shadow-[0_1px_4px_rgb(0_0_0/0.45)]"
          style={{
            left: `${Math.min(97.5, (badge.x + 0.94) * 12.5)}%`,
            top: `${Math.max(2.5, (badge.y + 0.06) * 12.5)}%`,
            transform: "translate(-50%, -50%)",
          }}
        >
          <ClassIcon type={classification} size="100%" label />
        </div>
      )}

      {onMove && (
        <div className="absolute inset-0 z-20 grid grid-cols-8 grid-rows-8">
          {Array.from({ length: 64 }, (_, i) => {
            const square = SQUARES[flipped ? 63 - i : i];
            const piece = bySquare.get(square);
            const target = targets.has(square);
            return (
              <button
                key={square}
                type="button"
                tabIndex={target || movable.has(square) ? 0 : -1}
                aria-pressed={square === selected}
                aria-label={`${square}${piece ? `, ${piece.color === "w" ? "white" : "black"} ${PIECE_NAMES[piece.type]}` : ""}${target ? ", legal destination" : ""}`}
                className={`grid place-items-center focus-visible:-outline-offset-3 ${movable.has(square) ? "cursor-grab" : ""}`}
                // detail 0 means keyboard; pointers are handled by the board.
                onClick={(e) => {
                  if (e.detail !== 0) return;
                  if (target && selected) tryMove(selected, square);
                  else pick(movable.has(square) && square !== selected ? square : null);
                }}
              >
                {target && (
                  <span
                    className={
                      piece ? "size-[88%] rounded-full border-[max(3px,0.6vmin)] border-black/25" : "size-[30%] rounded-full bg-black/25"
                    }
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
