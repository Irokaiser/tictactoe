import { useCallback, useState } from 'react';
import Board from './Board';
import StatusBar from './StatusBar';
import { checkWinner, emptyBoard } from '../game';
import { GameState } from '../types';

interface Props {
  onBack: () => void;
}

const initialState: GameState = {
  board: emptyBoard(),
  turn: 'X',
  winner: null,
  winningLine: null,
};

export default function LocalGame({ onBack }: Props) {
  const [state, setState] = useState<GameState>(initialState);

  const play = useCallback((i: number) => {
    setState(prev => {
      if (prev.winner || prev.board[i]) return prev;
      const board = prev.board.slice();
      board[i] = prev.turn;
      const { winner, line } = checkWinner(board);
      return {
        board,
        turn: prev.turn === 'X' ? 'O' : 'X',
        winner,
        winningLine: line,
      };
    });
  }, []);

  const restart = useCallback(() => setState(initialState), []);

  return (
    <div className="game glass">
      <StatusBar
        turn={state.turn}
        winner={state.winner}
        onRestart={restart}
        onBack={onBack}
      />
      <Board
        board={state.board}
        winningLine={state.winningLine}
        onPlay={play}
        disabled={!!state.winner}
      />
    </div>
  );
}
