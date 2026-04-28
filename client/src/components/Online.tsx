import { useCallback, useEffect, useRef, useState } from 'react';
import Board from './Board';
import StatusBar from './StatusBar';
import { emptyBoard } from '../game';
import { GameState, Player } from '../types';

interface Props {
  onBack: () => void;
}

type Phase =
  | { kind: 'lobby' }
  | { kind: 'creating' }
  | { kind: 'joining' }
  | { kind: 'waiting'; code: string }
  | { kind: 'playing'; code: string }
  | { kind: 'opponent-left'; code: string };

const wsURL = () => {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
};

const initialGameState: GameState = {
  board: emptyBoard(),
  turn: 'X',
  winner: null,
  winningLine: null,
};

export default function Online({ onBack }: Props) {
  const [phase, setPhase] = useState<Phase>({ kind: 'lobby' });
  const [mySymbol, setMySymbol] = useState<Player>('X');
  const [state, setState] = useState<GameState>(initialGameState);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  const ensureSocket = useCallback((): WebSocket => {
    if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) {
      return wsRef.current;
    }
    const ws = new WebSocket(wsURL());
    wsRef.current = ws;

    ws.onmessage = (ev) => {
      let msg: {
        type: string;
        code?: string;
        symbol?: Player;
        board?: GameState['board'];
        turn?: Player;
        winner?: GameState['winner'];
        winningLine?: number[] | null;
        message?: string;
      };
      try { msg = JSON.parse(ev.data); } catch { return; }

      if (msg.type === 'created' && msg.code && msg.symbol) {
        setMySymbol(msg.symbol);
        setState(initialGameState);
        setPhase({ kind: 'waiting', code: msg.code });
      } else if (msg.type === 'joined' && msg.code && msg.symbol) {
        setMySymbol(msg.symbol);
        setPhase({ kind: 'playing', code: msg.code });
      } else if (msg.type === 'opponent-joined') {
        setPhase(prev => (prev.kind === 'waiting' ? { kind: 'playing', code: prev.code } : prev));
      } else if (msg.type === 'state' && msg.board && msg.turn) {
        setState({
          board: msg.board,
          turn: msg.turn,
          winner: msg.winner ?? null,
          winningLine: msg.winningLine ?? null,
        });
      } else if (msg.type === 'opponent-left') {
        setPhase(prev =>
          'code' in prev ? { kind: 'opponent-left', code: prev.code } : prev
        );
      } else if (msg.type === 'error') {
        setError(msg.message || 'Something went wrong');
        setPhase({ kind: 'lobby' });
      }
    };

    ws.onerror = () => {
      setError('Connection error. Is the server running?');
      setPhase(prev => (prev.kind === 'creating' || prev.kind === 'joining') ? { kind: 'lobby' } : prev);
    };
    ws.onclose = () => {
      if (wsRef.current === ws) wsRef.current = null;
      setPhase(prev => (prev.kind === 'creating' || prev.kind === 'joining') ? { kind: 'lobby' } : prev);
    };

    return ws;
  }, []);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, []);

  const sendWhenReady = (ws: WebSocket, payload: object) => {
    const data = JSON.stringify(payload);
    if (ws.readyState === WebSocket.OPEN) ws.send(data);
    else ws.addEventListener('open', () => ws.send(data), { once: true });
  };

  const create = () => {
    setError(null);
    setPhase({ kind: 'creating' });
    sendWhenReady(ensureSocket(), { type: 'create' });
  };

  const join = () => {
    setError(null);
    const code = joinCodeInput.trim().toUpperCase();
    if (code.length !== 5) {
      setError('Enter the 5-character code');
      return;
    }
    setPhase({ kind: 'joining' });
    sendWhenReady(ensureSocket(), { type: 'join', code });
  };

  const play = (i: number) => {
    if (state.winner || state.board[i]) return;
    if (state.turn !== mySymbol) return;
    wsRef.current?.send(JSON.stringify({ type: 'move', index: i }));
  };

  const restart = () => {
    wsRef.current?.send(JSON.stringify({ type: 'restart' }));
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore — older browsers / non-secure contexts
    }
  };

  const leaveAndBack = () => {
    wsRef.current?.close();
    wsRef.current = null;
    onBack();
  };

  if (phase.kind === 'lobby' || phase.kind === 'creating' || phase.kind === 'joining') {
    const busy = phase.kind !== 'lobby';
    return (
      <div className="online-lobby glass">
        <button className="link-btn back" onClick={leaveAndBack}>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          Menu
        </button>
        <h2>Play online</h2>
        {error && <div className="error">{error}</div>}
        <button className="btn btn-primary" onClick={create} disabled={busy}>
          <span className="btn-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </svg>
          </span>
          <span className="btn-label">
            <span className="btn-title">{phase.kind === 'creating' ? 'Creating…' : 'Create new game'}</span>
            <span className="btn-sub">Get a code to share with a friend</span>
          </span>
          <span className="btn-arrow">→</span>
        </button>
        <div className="divider"><span>or</span></div>
        <p className="join-label">Join with a code</p>
        <div className="join">
          <input
            type="text"
            placeholder="ABCDE"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))}
            onKeyDown={(e) => { if (e.key === 'Enter') join(); }}
            maxLength={5}
            autoComplete="off"
            spellCheck={false}
            className="code-input"
            disabled={busy}
          />
          <button className="btn-small btn-join" onClick={join} disabled={busy || joinCodeInput.length !== 5}>
            {phase.kind === 'joining' ? 'Joining…' : 'Join'}
          </button>
        </div>
      </div>
    );
  }

  if (phase.kind === 'waiting') {
    return (
      <div className="waiting glass">
        <button className="link-btn back" onClick={leaveAndBack}>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          Menu
        </button>
        <h2>Share this code</h2>
        <p className="hint">Send it to your opponent so they can join.</p>
        <div className="code-display" onClick={() => copyCode(phase.code)} title="Click to copy">
          {phase.code.split('').map((c, i) => (
            <span key={i} className="code-char" style={{ animationDelay: `${i * 60}ms` }}>{c}</span>
          ))}
        </div>
        <button className="btn-small" onClick={() => copyCode(phase.code)}>
          {copied ? 'Copied to clipboard' : 'Copy code'}
        </button>
        <div className="dots-loader" aria-hidden><span /><span /><span /></div>
        <p className="hint subtle">Waiting for opponent to join…</p>
      </div>
    );
  }

  // playing or opponent-left
  const labelX = mySymbol === 'X' ? 'You' : 'Opponent';
  const labelO = mySymbol === 'O' ? 'You' : 'Opponent';
  const myTurn = state.turn === mySymbol;
  const disconnected = phase.kind === 'opponent-left';

  return (
    <div className="game glass">
      <StatusBar
        turn={state.turn}
        winner={state.winner}
        labelX={labelX}
        labelO={labelO}
        onRestart={restart}
        onBack={leaveAndBack}
      />
      <div className="online-meta">
        <span className="badge">
          Code <strong>{phase.code}</strong>
        </span>
        <span className="badge">
          You are{' '}
          <strong className={mySymbol === 'X' ? 'x-color' : 'o-color'}>{mySymbol}</strong>
        </span>
      </div>
      <Board
        board={state.board}
        winningLine={state.winningLine}
        onPlay={play}
        disabled={!myTurn || !!state.winner || disconnected}
      />
      {disconnected && (
        <div className="banner-warn">Opponent disconnected. Head back to the menu to start a new game.</div>
      )}
      {!disconnected && !state.winner && (
        <p className="hint subtle">{myTurn ? 'Your move' : 'Waiting for opponent…'}</p>
      )}
    </div>
  );
}
