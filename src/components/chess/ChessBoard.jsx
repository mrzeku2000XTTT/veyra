import { cn } from "@/lib/utils";

const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };

const isDarkSquare = (square) => {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return (file + rank) % 2 === 0;
};

export default function ChessBoard({
  board,
  orientation = "white",
  selected,
  targets = [],
  lastMove,
  locked = false,
  onSquare,
}) {
  const rows = orientation === "white" ? board : [...board].reverse().map((row) => [...row].reverse());

  return (
    <div className="w-full">
      <div className="grid grid-cols-8 overflow-hidden rounded-sm border border-border shadow-[0_1px_0_0_rgba(0,0,0,0.04)]">
        {rows.map((row, rowIndex) =>
          row.map((cell, cellIndex) => {
            const square = cell?.square ?? squareFrom(rowIndex, cellIndex, orientation);
            const dark = isDarkSquare(square);
            const isTarget = targets.includes(square);
            const isSelected = selected === square;
            const isLast = lastMove && (lastMove.from === square || lastMove.to === square);
            const showFile = orientation === "white" ? rowIndex === 7 : rowIndex === 0;
            const showRank = orientation === "white" ? cellIndex === 0 : cellIndex === 7;

            return (
              <button
                key={square}
                type="button"
                disabled={locked}
                onClick={() => onSquare?.(square)}
                className={cn(
                  "relative flex aspect-square items-center justify-center transition-colors",
                  dark ? "bg-board-dark" : "bg-board-light",
                  locked ? "cursor-default" : "cursor-pointer",
                  isSelected && "ring-2 ring-inset ring-[#C9A227]",
                )}
              >
                {isLast && !isSelected && <span className="absolute inset-0 bg-[#C9A227]/20" />}

                {isTarget && (
                  <span
                    className={cn(
                      "absolute rounded-full",
                      cell ? "inset-0 border-[3px] border-[#C9A227]/60" : "h-2 w-2 bg-[#C9A227]/70",
                    )}
                  />
                )}

                {cell && (
                  <span
                    className={cn(
                      "piece select-none text-[clamp(1.5rem,5.2vw,2.6rem)]",
                      cell.color === "w" ? "piece-light" : "piece-dark",
                    )}
                  >
                    {GLYPH[cell.type]}
                  </span>
                )}

                {showFile && (
                  <span
                    className={cn(
                      "absolute bottom-0.5 right-1 font-mono text-[8px]",
                      dark ? "text-board-light/60" : "text-board-dark/60",
                    )}
                  >
                    {square[0]}
                  </span>
                )}
                {showRank && (
                  <span
                    className={cn(
                      "absolute left-1 top-0.5 font-mono text-[8px]",
                      dark ? "text-board-light/60" : "text-board-dark/60",
                    )}
                  >
                    {square[1]}
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

function squareFrom(rowIndex, cellIndex, orientation) {
  const file = orientation === "white" ? cellIndex : 7 - cellIndex;
  const rank = orientation === "white" ? 7 - rowIndex : rowIndex;
  return `${String.fromCharCode(97 + file)}${rank + 1}`;
}