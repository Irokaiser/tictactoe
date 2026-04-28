import { WebSocketServer, WebSocket } from 'ws';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type Symbol_ = 'X' | 'O';
type Cell = Symbol_ | null;
type Board = Cell[];
type Winner = Symbol_ | 'draw' | null;

interface Player {
  ws: WebSocket;
  symbol: Symbol_;
}

interface Game {
  code: string;
  board: Board;
  turn: Symbol_;
  winner: Winner;
  winningLine: number[] | null;
  players: Player[];
}

const games = new Map<string, Game>();

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function generateCode(): string {
  let code: string;
  do {
    code = '';
    for (let i = 0; i < 5; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
  } while (games.has(code));
  return code;
}

const LINES: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function checkWinner(board: Board): { winner: Winner; line: number[] | null } {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every(c => c !== null)) return { winner: 'draw', line: null };
  return { winner: null, line: null };
}

function send(ws: WebSocket, data: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function broadcastState(game: Game) {
  for (const p of game.players) {
    send(p.ws, {
      type: 'state',
      board: game.board,
      turn: game.turn,
      winner: game.winner,
      winningLine: game.winningLine,
    });
  }
}

const distDir = path.resolve(__dirname, '../../client/dist');
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  if (!fs.existsSync(distDir)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Tic-tac-toe server is up. Run the Vite client at http://localhost:5173');
    return;
  }
  let urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/') urlPath = '/index.html';
  const filePath = path.normalize(path.join(distDir, urlPath));
  if (!filePath.startsWith(distDir)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      fs.readFile(path.join(distDir, 'index.html'), (e2, idx) => {
        if (e2) { res.writeHead(404); res.end('Not Found'); return; }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(idx);
      });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  let currentGame: Game | null = null;
  let currentSymbol: Symbol_ | null = null;

  ws.on('message', (data) => {
    let msg: { type?: string; code?: string; index?: number };
    try {
      msg = JSON.parse(data.toString());
    } catch {
      return;
    }

    if (msg.type === 'create') {
      const code = generateCode();
      const game: Game = {
        code,
        board: Array(9).fill(null),
        turn: 'X',
        winner: null,
        winningLine: null,
        players: [{ ws, symbol: 'X' }],
      };
      games.set(code, game);
      currentGame = game;
      currentSymbol = 'X';
      send(ws, { type: 'created', code, symbol: 'X' });
    } else if (msg.type === 'join') {
      const code = String(msg.code || '').toUpperCase();
      const game = games.get(code);
      if (!game) {
        send(ws, { type: 'error', message: 'Game not found' });
        return;
      }
      if (game.players.length >= 2) {
        send(ws, { type: 'error', message: 'Game is full' });
        return;
      }
      game.players.push({ ws, symbol: 'O' });
      currentGame = game;
      currentSymbol = 'O';
      send(ws, { type: 'joined', code, symbol: 'O' });
      for (const p of game.players) {
        send(p.ws, { type: 'opponent-joined' });
      }
      broadcastState(game);
    } else if (msg.type === 'move') {
      if (!currentGame || !currentSymbol) return;
      const idx = Number(msg.index);
      if (!Number.isInteger(idx) || idx < 0 || idx > 8) return;
      if (currentGame.winner) return;
      if (currentGame.turn !== currentSymbol) return;
      if (currentGame.board[idx] !== null) return;
      currentGame.board[idx] = currentSymbol;
      const result = checkWinner(currentGame.board);
      currentGame.winner = result.winner;
      currentGame.winningLine = result.line;
      if (!result.winner) {
        currentGame.turn = currentGame.turn === 'X' ? 'O' : 'X';
      }
      broadcastState(currentGame);
    } else if (msg.type === 'restart') {
      if (!currentGame) return;
      currentGame.board = Array(9).fill(null);
      currentGame.turn = 'X';
      currentGame.winner = null;
      currentGame.winningLine = null;
      broadcastState(currentGame);
    }
  });

  ws.on('close', () => {
    if (!currentGame) return;
    currentGame.players = currentGame.players.filter(p => p.ws !== ws);
    if (currentGame.players.length === 0) {
      games.delete(currentGame.code);
    } else {
      for (const p of currentGame.players) {
        send(p.ws, { type: 'opponent-left' });
      }
    }
  });
});

const PORT = Number(process.env.PORT) || 8787;
server.listen(PORT, () => {
  console.log(`Tic-tac-toe server listening on http://localhost:${PORT}`);
  console.log(`WebSocket endpoint: ws://localhost:${PORT}/ws`);
});
