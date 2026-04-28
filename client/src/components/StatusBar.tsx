import type { ReactNode } from 'react';
import { Player, Winner } from '../types';

interface Props {
  turn: Player;
  winner: Winner;
  labelX?: string;
  labelO?: string;
  onRestart: () => void;
  onBack: () => void;
}

export default function StatusBar({ turn, winner, labelX, labelO, onRestart, onBack }: Props) {
  const lx = labelX ?? 'X';
  const lo = labelO ?? 'O';

  let status: ReactNode;
  if (winner === 'draw') {
    status = <span className="status-text status-draw">It's a draw</span>;
  } else if (winner) {
    const label = winner === 'X' ? lx : lo;
    const text = label === 'You' ? 'You win!' : `${label} wins!`;
    status = (
      <span className="status-text">
        <span className={winner === 'X' ? 'x-color' : 'o-color'}>{text}</span>
      </span>
    );
  } else {
    const label = turn === 'X' ? lx : lo;
    const colorClass = turn === 'X' ? 'x-color' : 'o-color';
    const isYou = label === 'You';
    const prefix = isYou ? 'Your' : label;
    const suffix = isYou ? ' turn' : "'s turn";
    status = (
      <>
        <span className="dot" data-player={turn} />
        <span className="status-text">
          <span className={colorClass}>{prefix}</span>
          <span className="status-tail">{suffix}</span>
        </span>
      </>
    );
  }

  return (
    <div className="status-bar">
      <button className="link-btn" onClick={onBack} aria-label="Back to menu">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 6l-6 6 6 6" />
        </svg>
        Menu
      </button>
      <div className="status">{status}</div>
      <button className="btn-small" onClick={onRestart}>
        {winner ? 'Play again' : 'Restart'}
      </button>
    </div>
  );
}
