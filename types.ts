export type GridSize = 6 | 7 | 8 | 9 | 11 | 12;

export enum CellState {
  EMPTY = 0,
  X = 1,
  QUEEN = 2,
}

export interface CellData {
  row: number;
  col: number;
  regionId: number;
  state: CellState;
  isError: boolean; // Visual cue for validation errors (the queen itself)
  isRowError?: boolean; // Part of a row with conflict
  isColError?: boolean; // Part of a col with conflict
}

export interface GameState {
  size: GridSize;
  grid: CellData[][];
  regions: number[][]; // Map of cell -> regionId
  status: 'playing' | 'won';
  timer: number;
}

export interface HintResponse {
  message: string;
  cell?: { row: number; col: number };
}