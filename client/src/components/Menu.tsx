interface Props {
  onLocal: () => void;
  onOnline: () => void;
}

export default function Menu({ onLocal, onOnline }: Props) {
  return (
    <div className="menu glass">
      <p className="subtitle">Choose your mode</p>
      <button className="btn btn-primary" onClick={onLocal}>
        <span className="btn-icon">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="8" r="3.2" />
            <circle cx="17" cy="9" r="2.6" />
            <path d="M3 19c0-2.8 2.7-5 6-5s6 2.2 6 5" />
            <path d="M14.5 18.5c.4-2.2 2.5-3.7 5-3.7 2 0 3.5 1 4 2.5" />
          </svg>
        </span>
        <span className="btn-label">
          <span className="btn-title">Local 2-Player</span>
          <span className="btn-sub">Play side by side on this device</span>
        </span>
        <span className="btn-arrow">→</span>
      </button>
      <button className="btn btn-secondary" onClick={onOnline}>
        <span className="btn-icon">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18" />
            <path d="M12 3c2.8 3.2 4.3 6.2 4.3 9s-1.5 5.8-4.3 9c-2.8-3.2-4.3-6.2-4.3-9S9.2 6.2 12 3z" />
          </svg>
        </span>
        <span className="btn-label">
          <span className="btn-title">Online</span>
          <span className="btn-sub">Share a 5-letter code with a friend</span>
        </span>
        <span className="btn-arrow">→</span>
      </button>
    </div>
  );
}
