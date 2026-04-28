import { Player } from '../types';

interface Props {
  value: Player | null;
  onClick: () => void;
  disabled: boolean;
  highlight: boolean;
}

export default function Cell({ value, onClick, disabled, highlight }: Props) {
  const classes = ['cell'];
  if (value) classes.push(value);
  if (highlight) classes.push('highlight');

  return (
    <button
      className={classes.join(' ')}
      onClick={onClick}
      disabled={disabled || !!value}
      aria-label={value ?? 'empty cell'}
    >
      {value === 'X' && (
        <svg viewBox="0 0 100 100" className="symbol x" key="x">
          <line x1="22" y1="22" x2="78" y2="78" />
          <line x1="78" y1="22" x2="22" y2="78" />
        </svg>
      )}
      {value === 'O' && (
        <svg viewBox="0 0 100 100" className="symbol o" key="o">
          <circle cx="50" cy="50" r="30" />
        </svg>
      )}
    </button>
  );
}
