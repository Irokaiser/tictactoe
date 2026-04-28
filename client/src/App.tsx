import { useState, useCallback } from 'react';
import { Mode } from './types';
import Menu from './components/Menu';
import LocalGame from './components/LocalGame';
import Online from './components/Online';

export default function App() {
  const [mode, setMode] = useState<Mode>('menu');
  const back = useCallback(() => setMode('menu'), []);

  return (
    <div className="app">
      <div className="bg-gradient" />
      <header>
        <h1>
          <span className="x-color">Tic</span>
          <span className="o-color"> Tac </span>
          <span className="x-color">Toe</span>
        </h1>
        <div className="brand-grid" aria-hidden="true">
          <svg viewBox="0 0 60 60" width="86" height="86">
            <g stroke="rgba(255,255,255,0.28)" strokeWidth="1.6" strokeLinecap="round" fill="none">
              <line x1="22" y1="8" x2="22" y2="52" />
              <line x1="38" y1="8" x2="38" y2="52" />
              <line x1="8" y1="22" x2="52" y2="22" />
              <line x1="8" y1="38" x2="52" y2="38" />
            </g>
            <g fill="none" strokeLinecap="round" strokeWidth="2.8">
              <line x1="11" y1="11" x2="19" y2="19" stroke="#38bdf8" />
              <line x1="19" y1="11" x2="11" y2="19" stroke="#38bdf8" />
              <circle cx="45" cy="45" r="4.6" stroke="#f472b6" />
            </g>
          </svg>
        </div>
      </header>
      <main>
        {mode === 'menu' && (
          <Menu
            onLocal={() => setMode('local')}
            onOnline={() => setMode('online')}
          />
        )}
        {mode === 'local' && <LocalGame onBack={back} />}
        {mode === 'online' && <Online onBack={back} />}
      </main>
    </div>
  );
}
