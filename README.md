# Pixel Wars

A 1v1 2D modular spaceship construction and arena combat game. Players snap tetromino pieces (`I`, `O`, `T`, `L`, `J`, `S`, `Z`) onto a ship grid within a Construction Point (`PC`) budget; how pieces connect determines active modules (lasers, lateral cannons, mines, shields, thrusters, sensors) as well as physical hull properties (mass, center of mass, moment of inertia, symmetry, and structural fracture paths).

## Stack

- **Server & simulation core:** TypeScript, Node.js, Fastify, Prisma + SQLite (`server/`).
- **Web client:** TypeScript, Vite, HTML5 Canvas (`client/`).
- **Tests:** Vitest on both server and client. Runs locally with no external services.

## Current status (built vs. stubbed / TODO)

### Built today
- Grid layout parser, symmetry/compacity/elongation metrics, and rule-based module derivation (`server/src/derive/state.ts`).
- Canonical tetromino rotation, placement validation, mass, center-of-mass, parallel-axis moment of inertia, and core-connectivity fracture check (`server/src/derive/hull.ts`).
- League ELO calculation (`server/src/services/elo.ts`), Fastify REST endpoints (`server/src/api/app.ts`), and SQLite Prisma schema (`server/prisma/schema.prisma`).
- Initial HTML5 Canvas ship hangar editor (`client/src/hangar.ts`).

### Stubbed or TODO
- **Real-time 2D rigid-body battle simulation (`server/src/services/match.ts`):** `simulateMatch(stateA, stateB, seed)` is currently a static weighted-sum placeholder that ignores `seed` and runs no spatial ticks, projectiles, or physics.
- **Dynamic mid-combat block destruction & cleavage:** Destroying a block mid-fight does not yet split severed components into drifting debris or dynamically recompute center-of-mass, angular inertia, thruster torque, and lost module synergies during a live match.
- **Piece draft / shop loop between rounds:** Coupling newly drafted or bought tetrominoes onto surviving hulls across rounds is not built yet.
- **Seed-exact match replay & Canvas battle renderer:** Recording and replaying deterministic tick frames in the browser arena is not built yet.
- **Combinatorial / MCTS ship-builder balance prober (`tools/generate_combos.ts`):** Layout generation is currently a static placeholder; searching the polyomino design space to detect dominant ship shapes under a `PC` cap is TODO.

## Build and test

```bash
cd server && npm install && npm test
cd ../client && npm install && npm test && npm run build
```

## License

MIT, copyright (c) 2025-2026 Ivan Cetta. See `LICENSE`.
