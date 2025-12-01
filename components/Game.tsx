import React, { useState, useEffect, useCallback } from "react";
import {
  Crown,
  X,
  RotateCcw,
  Lightbulb,
  Play,
  CheckCircle2,
} from "lucide-react";
import confetti from "canvas-confetti";
import { GridSize, CellState, CellData } from "../types";
import { generateLevel } from "../utils/generator";

const COLORS = [
  "bg-orange-200",
  "bg-emerald-200",
  "bg-sky-200",
  "bg-indigo-200",
  "bg-rose-200",
  "bg-amber-200",
  "bg-violet-200",
  "bg-lime-200",
  "bg-fuchsia-200",
  "bg-cyan-200",
  "bg-red-200",
  "bg-teal-200",
];

const BORDER_COLORS = [
  "border-orange-500",
  "border-emerald-500",
  "border-sky-500",
  "border-indigo-500",
  "border-rose-500",
  "border-amber-500",
  "border-violet-500",
  "border-lime-500",
  "border-fuchsia-500",
  "border-cyan-500",
  "border-red-500",
  "border-teal-500",
];

interface GameProps {
  initialSize?: GridSize;
}

export const Game: React.FC<GameProps> = ({ initialSize = 8 }) => {
  const [size, setSize] = useState<GridSize>(initialSize);
  const [grid, setGrid] = useState<CellData[][]>([]);
  const [solution, setSolution] = useState<{ r: number; c: number }[]>([]);
  const [isWon, setIsWon] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);

  const [highlightedCell, setHighlightedCell] = useState<{
    r: number;
    c: number;
  } | null>(null);
  const [hintCooldown, setHintCooldown] = useState(0);

  const startNewGame = useCallback((newSize: GridSize) => {
    setLoading(true);
    setIsWon(false);
    setTime(0);
    setHighlightedCell(null);
    setHintCooldown(0);

    setTimeout(() => {
      const { regions, solution: newSolution } = generateLevel(newSize);
      setSolution(newSolution);

      const newGrid: CellData[][] = Array(newSize)
        .fill(null)
        .map((_, r) =>
          Array(newSize)
            .fill(null)
            .map((_, c) => ({
              row: r,
              col: c,
              regionId: regions[r][c],
              state: CellState.EMPTY,
              isError: false,
              isRowError: false,
              isColError: false,
            })),
        );

      setGrid(newGrid);
      setSize(newSize);
      setLoading(false);
    }, 50);
  }, []);

  useEffect(() => {
    startNewGame(initialSize);
  }, [initialSize, startNewGame]);

  useEffect(() => {
    let interval: number;
    if (!isWon && !loading) {
      interval = window.setInterval(() => {
        setTime((t) => t + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isWon, loading]);

  useEffect(() => {
    let interval: number;
    if (hintCooldown > 0) {
      interval = window.setInterval(() => {
        setHintCooldown((prev) => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [hintCooldown]);

  useEffect(() => {
    if (isWon) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#4f46e5", "#059669", "#d97706", "#db2777"],
      });
    }
  }, [isWon]);

  const validateBoard = useCallback(
    (currentGrid: CellData[][]) => {
      let hasError = false;
      let queenCount = 0;
      const errors = new Set<string>();
      const errorRows = new Set<number>();
      const errorCols = new Set<number>();

      const markError = (r: number, c: number) => {
        errors.add(`${r},${c}`);
        hasError = true;
      };

      for (let i = 0; i < size; i++) {
        const rowQueens = [];
        const colQueens = [];
        for (let j = 0; j < size; j++) {
          if (currentGrid[i][j].state === CellState.QUEEN)
            rowQueens.push({ r: i, c: j });
          if (currentGrid[j][i].state === CellState.QUEEN)
            colQueens.push({ r: j, c: i });
        }

        if (rowQueens.length > 1) {
          errorRows.add(i);
          rowQueens.forEach((q) => markError(q.r, q.c));
        }
        if (colQueens.length > 1) {
          errorCols.add(i);
          colQueens.forEach((q) => markError(q.r, q.c));
        }

        queenCount += rowQueens.length;
      }

      const regionQueens: { [key: number]: { r: number; c: number }[] } = {};
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (currentGrid[r][c].state === CellState.QUEEN) {
            const regId = currentGrid[r][c].regionId;
            if (!regionQueens[regId]) regionQueens[regId] = [];
            regionQueens[regId].push({ r, c });
          }
        }
      }
      Object.values(regionQueens).forEach((queens) => {
        if (queens.length > 1) queens.forEach((q) => markError(q.r, q.c));
      });

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (currentGrid[r][c].state === CellState.QUEEN) {
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = r + dr;
                const nc = c + dc;
                if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
                  if (currentGrid[nr][nc].state === CellState.QUEEN) {
                    markError(r, c);
                    markError(nr, nc);
                  }
                }
              }
            }
          }
        }
      }

      const nextGrid = currentGrid.map((row) =>
        row.map((cell) => ({
          ...cell,
          isError: errors.has(`${cell.row},${cell.col}`),
          isRowError: errorRows.has(cell.row),
          isColError: errorCols.has(cell.col),
        })),
      );

      setGrid(nextGrid);

      if (!hasError && queenCount === size) {
        setIsWon(true);
      } else {
        setIsWon(false);
      }
    },
    [size],
  );

  const handleCellClick = (r: number, c: number, e: React.MouseEvent) => {
    if (isWon) return;
    e.preventDefault();
    const isRightClick = e.type === "contextmenu";

    setGrid((prev) => {
      const newGrid = prev.map((row) => [...row]);
      newGrid[r][c] = { ...newGrid[r][c] };
      const cell = newGrid[r][c];

      if (isRightClick) {
        if (cell.state === CellState.EMPTY) cell.state = CellState.X;
        else if (cell.state === CellState.X) cell.state = CellState.EMPTY;
        else if (cell.state === CellState.QUEEN) cell.state = CellState.X;
      } else {
        if (cell.state === CellState.EMPTY) cell.state = CellState.QUEEN;
        else if (cell.state === CellState.QUEEN) cell.state = CellState.EMPTY;
        else if (cell.state === CellState.X) cell.state = CellState.QUEEN;
      }

      requestAnimationFrame(() => validateBoard(newGrid));
      return newGrid;
    });
  };

  const handleHint = () => {
    if (isWon || hintCooldown > 0) return;
    const unplacedSolution = solution.find(
      (s) => grid[s.r][s.c].state !== CellState.QUEEN,
    );
    if (unplacedSolution) {
      setHighlightedCell(unplacedSolution);
      setHintCooldown(30);
      setTimeout(() => setHighlightedCell(null), 2000);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex flex-col items-center w-full max-w-4xl mx-auto p-2 md:p-8 animate-in fade-in duration-500">
      <div className="w-full flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg shadow-lg">
            <Crown className="w-6 h-6 md:w-8 md:h-8 text-white" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 tracking-tight">
            Queens
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 bg-white px-4 py-3 rounded-2xl shadow-sm border border-slate-200 w-full md:w-auto justify-center">
          <div className="font-mono text-xl font-medium text-slate-700 w-16 text-center">
            {formatTime(time)}
          </div>
          <div className="hidden sm:block h-6 w-px bg-slate-200"></div>
          <div className="flex gap-2 flex-wrap justify-center">
            {[6, 7, 8, 9, 11, 12, 13, 14, 15, 16].map((s) => (
              <button
                key={s}
                onClick={() => startNewGame(s as GridSize)}
                className={`w-8 h-8 rounded-full text-sm font-semibold transition-all ${
                  size === s
                    ? "bg-indigo-600 text-white shadow-md scale-110"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-start w-full justify-center">
        <div className="relative group select-none touch-none w-full flex justify-center">
          <div
            className="grid bg-slate-800 p-1 rounded-lg shadow-2xl overflow-hidden w-full max-w-[90vw] md:max-w-[600px] aspect-square"
            style={{
              gridTemplateColumns: `repeat(${size}, 1fr)`,
              gridTemplateRows: `repeat(${size}, 1fr)`,
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            {grid.map((row, r) =>
              row.map((cell, c) => {
                const region = cell.regionId;
                const topDiff = r > 0 && grid[r - 1][c].regionId !== region;
                const bottomDiff =
                  r < size - 1 && grid[r + 1][c].regionId !== region;
                const leftDiff = c > 0 && grid[r][c - 1].regionId !== region;
                const rightDiff =
                  c < size - 1 && grid[r][c + 1].regionId !== region;

                const borderClass = `
                  ${topDiff ? "border-t-2" : "border-t-[1px] border-t-black/5"}
                  ${bottomDiff ? "border-b-2" : "border-b-[1px] border-b-black/5"}
                  ${leftDiff ? "border-l-2" : "border-l-[1px] border-l-black/5"}
                  ${rightDiff ? "border-r-2" : "border-r-[1px] border-r-black/5"}
                  ${topDiff || bottomDiff || leftDiff || rightDiff ? BORDER_COLORS[region % BORDER_COLORS.length] : "border-slate-300"}
                `;

                const isHighlighted =
                  highlightedCell?.r === r && highlightedCell?.c === c;

                return (
                  <div
                    key={`${r}-${c}`}
                    onMouseDown={(e) => handleCellClick(r, c, e)}
                    onContextMenu={(e) => handleCellClick(r, c, e)}
                    className={`
                      relative cursor-pointer transition-colors duration-200 flex items-center justify-center
                      ${COLORS[region % COLORS.length]}
                      ${borderClass}
                      ${isHighlighted ? "ring-4 ring-yellow-400 z-20" : ""}
                      hover:brightness-95
                    `}
                  >
                    {(cell.isRowError || cell.isColError) && !cell.isError && (
                      <div className="absolute inset-0 bg-red-500/20 pointer-events-none" />
                    )}

                    {cell.isError && (
                      <div className="absolute inset-0 bg-red-500/40 pointer-events-none" />
                    )}

                    {cell.state === CellState.QUEEN && (
                      <Crown
                        className={`w-3/5 h-3/5 relative z-10 ${cell.isError ? "text-red-700 animate-pulse" : "text-slate-900 drop-shadow-sm"}`}
                        fill="currentColor"
                      />
                    )}
                    {cell.state === CellState.X && (
                      <X className="w-2/5 h-2/5 text-slate-500/50 relative z-10" />
                    )}
                  </div>
                );
              }),
            )}
          </div>

          {isWon && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/60 backdrop-blur-sm rounded-xl animate-in zoom-in duration-300">
              <div className="bg-white p-6 md:p-8 rounded-2xl shadow-2xl border border-indigo-100 flex flex-col items-center text-center mx-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                  <Crown className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">
                  Level Complete!
                </h2>
                <p className="text-slate-500 mb-6">
                  You solved the {size}x{size} grid in {formatTime(time)}.
                </p>
                <button
                  onClick={() => startNewGame(size)}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  <Play className="w-4 h-4" /> Next Level
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col w-full md:w-64 gap-4">
          <div className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
              Controls
            </h3>

            <button
              onClick={handleHint}
              disabled={hintCooldown > 0 || isWon}
              className="w-full flex items-center justify-between p-3 mb-3 bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 transition-colors border border-amber-200 disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              <span className="flex items-center gap-2 font-medium">
                <Lightbulb
                  className={`w-5 h-5 ${highlightedCell ? "text-yellow-500" : ""}`}
                />
                {hintCooldown > 0 ? `Wait ${hintCooldown}s` : "Get Hint"}
              </span>
            </button>

            <button
              onClick={() => startNewGame(size)}
              className="w-full flex items-center gap-3 p-3 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200"
            >
              <RotateCcw className="w-5 h-5" />
              <span className="font-medium">Reset Board</span>
            </button>
          </div>

          <div className="bg-indigo-50 p-4 md:p-6 rounded-2xl border border-indigo-100 flex-grow">
            <h3 className="text-sm font-bold text-indigo-900 mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              How to Play
            </h3>
            <ul className="space-y-3 text-sm text-indigo-800/80">
              <li className="flex gap-2">
                <span className="font-bold">•</span>
                <span>
                  Place one <strong>Queen</strong> in each row, col, & region.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold">•</span>
                <span> Queens can't touch (even diagonally).</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
