export type Player = 'X' | 'O';
export type Cell = Player | null;
export type Board = Cell[];
export type Winner = Player | 'draw' | null;

export interface GameState {
  board: Board;
  turn: Player;
  winner: Winner;
  winningLine: number[] | null;
}

export type Mode = 'menu' | 'local' | 'online';
