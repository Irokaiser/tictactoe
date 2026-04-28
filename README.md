# Tic Tac Toe

A TypeScript tic-tac-toe web app with local 2-player and online play. Online matches use a 5-character room code shared between friends, brokered by a Node WebSocket server.

## Stack

- **Client** — Vite + React + TypeScript
- **Server** — Node + TypeScript + `ws` (WebSocket)

## Running locally (dev)

You'll run two processes: the WebSocket server and the Vite dev server. The Vite server proxies `/ws` to the backend, so the client uses one URL for both HTTP and WebSocket traffic.

```bash
# Terminal 1 — backend (port 8787)
cd server
npm install
npm run dev

# Terminal 2 — frontend (port 5173)
cd client
npm install
npm run dev
```

Then open <http://localhost:5173>.

## Production build

```bash
cd client && npm install && npm run build
cd ../server && npm install && npm run build && npm start
```

The server hosts the built client and the WebSocket endpoint together on the same port (default `8787`). Set `PORT=...` to override.

## How online play works

1. Player A clicks **Create new game** and gets a 5-character code (e.g. `K7QF2`).
2. Player A shares the code with Player B (copy-to-clipboard provided).
3. Player B clicks **Join game**, enters the code, and the match starts.
4. Either player can hit **Restart** / **Play again** to reset the board.

For two players on different networks, the server needs a public address. Any host that allows long-lived TCP/WebSocket connections (Fly.io, Railway, Render, a small VPS, etc.) works.

## Layout

```
tictactoe/
├── client/              # Vite + React + TS frontend
│   ├── src/
│   │   ├── components/  # Menu, Board, Cell, StatusBar, LocalGame, Online
│   │   ├── App.tsx
│   │   ├── game.ts      # Win/draw detection
│   │   ├── styles.css
│   │   └── types.ts
│   └── ...
└── server/              # Node + ws WebSocket server
    └── src/index.ts
```

## Approach

I split the app into two small TypeScript packages — a Vite/React client and a Node `ws` server — talking over a single WebSocket endpoint. Local mode runs entirely client-side; online mode uses the server as the source of truth for board state, turn order, and win/draw detection. The client only sends moves; the server validates them and broadcasts the resulting state to both players. That keeps the two clients impossible to desync and removes any "trust the peer" cheating surface.

Online rooms are keyed by a 5-character code drawn from a 32-character alphabet that omits visually ambiguous characters (no `0`/`O`, no `1`/`I`/`L`), with collision-checking on creation. Rooms live in an in-memory `Map` and are deleted when both players disconnect.

UI is intentionally a single dark theme with two accent colors (cyan for X, pink for O) — a glassmorphism card on top of an animated gradient background, with SVG marks that draw themselves in via stroke-dash animation. There's no UI framework; just hand-written CSS, which keeps the bundle small and the design coherent.

## How I used AI tools

This project was built collaboratively with Claude (Anthropic's Claude Code). I used it for:

- **Scaffolding** — generating the initial folder structure, `package.json`/`tsconfig.json` for both packages, and the WebSocket protocol shape.
- **Implementation** — writing the React components, the server's room/state logic, and the CSS theme in one pass, then iterating.
- **Debugging UI issues** — fixing cell sizing (a CSS Grid `1fr` vs. `minmax(0, 1fr)` issue), grammar bugs in the status bar (`"You's turn"` → `"Your turn"`), and an SVG gradient that wasn't rendering reliably under React StrictMode.
- **Verification** — running `tsc --noEmit` and `vite build` after each change to catch regressions before they hit the browser.

I reviewed every change before accepting it. The AI was good at producing fully-working scaffolding and at chasing down small bugs from a screenshot, but I made the architectural decisions (server-authoritative model, no React state library, code-based matchmaking instead of a lobby).

## Trade-offs

- **In-memory rooms only** — restarting the server drops all in-progress games. Acceptable for a demo; would need Redis/Postgres for anything real.
- **No reconnection** — if a player's socket drops, the game ends. A reconnect token + grace period would fix it but adds meaningful complexity.
- **Unilateral restart** — either player can hit "Restart" and the board resets immediately, with no confirmation from the other side. Simpler UX, but a request/accept flow would be friendlier.
- **React + Vite** for what is essentially a 9-cell grid — pulls in ~150KB of JS for convenience. A vanilla-TS rewrite could ship in under 20KB, but component composition would be uglier.
- **No automated tests** — `game.ts` is small and the protocol is small, so I leaned on manual play and `tsc` strict mode. Unit tests for `checkWinner` and an integration test for the WebSocket flow would be the first thing to add.
- **No rate limiting / abuse protection** on the WebSocket. Fine for trusted local play; a public deployment would need it.
- **Codes never expire** — abandoned rooms (one player created, never joined, never disconnected cleanly) sit in the `Map`. A TTL sweep would handle it.

## What I'd improve with more time

- **Accounts & usernames** — email/password or OAuth (GitHub, Google) login backed by Postgres, with a chosen display name shown in the status bar instead of "You" / "Opponent". Anonymous play still allowed via guest accounts.
- **Profiles & history** — per-user game history, win/loss/draw record, and a list of past opponents.
- **ELO matchmaking** — every ranked online game adjusts each player's ELO rating (K-factor ~32, starting at 1200). A "Quick match" button finds an opponent within a sliding ELO window — narrow at first, widening every few seconds until a match is found. Code-based private games stay unranked.
- **Leaderboard** — global top-100 by ELO, plus a friends-only view.
- **Friends & invites** — add other users by username; invite a friend directly to a private room instead of copy-pasting a code.
- **Anti-abuse for ranked** — per-account rate limiting, disconnect penalty (forfeit if you leave a ranked game in progress), and basic Cloudflare-style protection on the WebSocket endpoint.
- **Reconnection** — issue each player a session token on join, let them rejoin the same room within ~30s of disconnect (also doubles as the disconnect-penalty grace window for ranked games).
- **Rematch flow** — "Player X wants a rematch" with accept/decline, plus persistent score across rematches.
- **Single-player vs. AI** — a third mode using minimax (trivially solvable for tic-tac-toe), useful as a tutorial / warm-up before ranked play.
- **Animated winning line** — draw a stroke through the three winning cells instead of just glowing them.
- **Shared protocol types** — extract the WebSocket message shapes into a shared package so client and server can't drift.
- **Tests** — Vitest for `game.ts` and the ELO calculation, plus a small Node script that opens two WebSocket clients and plays a full game to verify the server.
- **Sound + haptics** — a subtle click on placement and a fanfare on win.
- **Deployment-ready config** — Dockerfile, `fly.toml`, and a `wss://` upgrade path with proper origin checking.
