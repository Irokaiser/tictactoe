import { Board as BoardT } from '../types';
import Cell from './Cell';

interface Props {
  board: BoardT;
  winningLine: number[] | null;
  onPlay: (i: number) => void;
  disabled: boolean;
}

export default function Board({ board, winningLine, onPlay, disabled }: Props) {
  return (
    <div className="board">
      {board.map((value, i) => (
        <Cell
          key={i}
          value={value}
          onClick={() => onPlay(i)}
          disabled={disabled}
          highlight={winningLine?.includes(i) ?? false}
        />
      ))}
    </div>
  );
}
