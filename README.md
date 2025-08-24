# Pixel Wars — Starter Pack

Este paquete incluye:
- `docs/GDD.md` — GDD completo (MVP).
- `docs/combos_sample_25.csv` — 25 combinaciones de ejemplo para el derivador.
- `docs/manual_template.md` — Plantilla del manual (para PDF).
- `server/` — API y derivador en TypeScript + tests (Vitest).
- `client/scripts/` — Stubs de Godot (BuildState y Pilot).

## Cómo correr los tests del servidor
```bash
cd server
npm install
npm run test
```

## Probar endpoints (con Fastify inject en tests)
- Ver `tests/integration/flow.spec.ts` y `tests/e2e/e2e.spec.ts`.

## Nota
Este paquete es un punto de partida para que Jules complete el proyecto final con:
- APKs Android (debug y release),
- Manual PDF con 200 combinaciones,
- Backend persistente (SQLite/Prisma),
- Integración cliente-servidor completa.
