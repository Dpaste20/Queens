import { GridSize } from '../types';

// Helper to check if a position is safe for a queen in the solution generation phase
// Note: In generation, we only care about Row, Col, and Diagonals (Adjacency). 
// We generate regions AFTER placing queens to ensure validity.
function isSafe(queens: { r: number, c: number }[], r: number, c: number): boolean {
  for (const q of queens) {
    if (q.r === r) return false; // Same row
    if (q.c === c) return false; // Same col
    
    // Check adjacency (including diagonals) - King's move distance
    if (Math.abs(q.r - r) <= 1 && Math.abs(q.c - c) <= 1) return false;
  }
  return true;
}

// Backtracking to find a valid placement of N queens on NxN grid with "No Touch" rule
function solveNQueensNoTouch(size: number, row: number, currentQueens: { r: number, c: number }[]): { r: number, c: number }[] | null {
  if (row === size) {
    return currentQueens;
  }

  // Randomize column order to create random puzzles
  const cols = Array.from({ length: size }, (_, i) => i);
  for (let i = cols.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cols[i], cols[j]] = [cols[j], cols[i]];
  }

  for (const col of cols) {
    if (isSafe(currentQueens, row, col)) {
      const result = solveNQueensNoTouch(size, row + 1, [...currentQueens, { r: row, c: col }]);
      if (result) return result;
    }
  }

  return null;
}

// Region growing algorithm
function generateRegions(size: number, queens: { r: number, c: number }[]): number[][] {
  const regions: number[][] = Array(size).fill(0).map(() => Array(size).fill(-1));
  
  // Queue for BFS: [row, col, regionId]
  let queue: { r: number, c: number, id: number }[] = [];

  // Initialize with queen positions
  queens.forEach((q, idx) => {
    regions[q.r][q.c] = idx;
    queue.push({ r: q.r, c: q.c, id: idx });
  });

  // Shuffle queue slightly to add randomness to growth shapes
  queue.sort(() => Math.random() - 0.5);

  const directions = [
    { r: -1, c: 0 }, { r: 1, c: 0 }, { r: 0, c: -1 }, { r: 0, c: 1 }
  ];

  while (queue.length > 0) {
    // Pick a random element from the queue (or just pop for standard BFS)
    const index = Math.floor(Math.random() * queue.length);
    const current = queue[index];
    queue.splice(index, 1); // Remove it

    // Try to grow to neighbors
    for (const d of directions) {
      const nr = current.r + d.r;
      const nc = current.c + d.c;

      if (nr >= 0 && nr < size && nc >= 0 && nc < size && regions[nr][nc] === -1) {
        regions[nr][nc] = current.id;
        queue.push({ r: nr, c: nc, id: current.id });
      }
    }
  }

  // Fallback: Check for any unassigned cells (islands) and assign to neighbor
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (regions[r][c] === -1) {
        // Find a valid neighbor
        const neighbors = directions
          .map(d => ({ r: r + d.r, c: c + d.c }))
          .filter(n => n.r >= 0 && n.r < size && n.c >= 0 && n.c < size && regions[n.r][n.c] !== -1);
        
        if (neighbors.length > 0) {
           regions[r][c] = regions[neighbors[0].r][neighbors[0].c];
        } else {
           regions[r][c] = 0;
        }
      }
    }
  }

  return regions;
}

export const generateLevel = (size: GridSize): { regions: number[][], solution: { r: number, c: number }[] } => {
  // 1. Generate Queens Placement
  // Try up to 20 times to find a valid config (it's fast for N<=12)
  let queens = null;
  for(let i=0; i<20; i++) {
     queens = solveNQueensNoTouch(size, 0, []);
     if(queens) break;
  }

  if (!queens) {
    // Fallback: Simple diagonal placement if solver fails (unlikely)
    queens = Array.from({ length: size }, (_, i) => ({ r: i, c: (i * 2) % size })); 
  }

  // 2. Generate Regions based on placement
  const regions = generateRegions(size, queens);
  
  return { regions, solution: queens };
};