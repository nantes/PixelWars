// src/api/app.ts
import Fastify from 'fastify';
import { PrismaClient } from '@prisma/client';
import { parseLayout, deriveBuildState } from '../derive/state.js';
import { assembleGrid, computeHullPhysics, PlacedPiece } from '../derive/hull.js';
import { simulateMatch } from '../services/match.js';
import { calculateElo } from '../services/elo.js';

const app = Fastify({ logger: true });
const prisma = new PrismaClient();

app.get('/health', async () => ({ ok: true }));

app.post('/hull/inspect', async (req, reply) => {
  const body = req.body as any;
  const { width = 6, height = 6, pieces, pcLimit = 24, core } = body || {};
  if (!Array.isArray(pieces) || pieces.length === 0) {
    return reply.status(400).send({ error: 'Missing pieces array' });
  }
  try {
    const grid = assembleGrid(width, height, pieces as PlacedPiece[], pcLimit);
    const corePos = core ?? { x: Math.floor(width / 2), y: Math.floor(height / 2) };
    const physics = computeHullPhysics(grid, corePos);
    const state = deriveBuildState(grid);
    return { grid, physics, state };
  } catch (e: any) {
    return reply.status(400).send({ error: e.message });
  }
});

app.post('/derive', async (req, reply) => {
  const body = req.body as any;
  const { width = 5, height = 5, code } = body;

  if (!code) {
    return reply.status(400).send({ error: 'Missing layout code' });
  }

  try {
    const layout = parseLayout({ width, height, code });
    const state = deriveBuildState(layout);
    return state;
  } catch (e: any) {
    return reply.status(400).send({ error: e.message });
  }
});

app.post('/match/simulate', async (req, reply) => {
  const body = req.body as any;
  const { A, B, seed } = body || {};
  if (!A?.code || !B?.code) return reply.status(400).send({ error: 'Missing A/B layouts' });
  if (!seed) return reply.status(400).send({ error: 'Missing seed' });

  try {
    const width = A.width ?? 5, height = A.height ?? 5;
    const layoutA = parseLayout({width, height, code: A.code});
    const layoutB = parseLayout({width, height, code: B.code});
    const stateA = deriveBuildState(layoutA);
    const stateB = deriveBuildState(layoutB);

    const result = simulateMatch(stateA, stateB, seed);
    return { stateA, stateB, result };
  } catch (e:any) {
    return reply.status(400).send({ error: e.message });
  }
});

app.post('/layout', async (req, reply) => {
  const body = req.body as any;
  const { deviceId, width = 5, height = 5, code } = body;

  if (!deviceId || !code) {
    return reply.status(400).send({ error: 'Missing deviceId or layout code' });
  }

  try {
    const user = await prisma.user.upsert({
      where: { deviceId },
      update: {},
      create: { deviceId },
    });

    const layout = parseLayout({ width, height, code });
    const state = deriveBuildState(layout);

    const savedLayout = await prisma.shipLayout.create({
      data: {
        userId: user.id,
        width,
        height,
        code,
        stateJson: JSON.stringify(state),
      },
    });

    return savedLayout;
  } catch (e: any) {
    app.log.error(e);
    return reply.status(500).send({ error: 'Failed to save layout' });
  }
});

app.post('/match/record', async (req, reply) => {
  const body = req.body as any;
  const { aLayoutId, bLayoutId, winner, scoreA, scoreB, seed } = body;

  if (!aLayoutId || !bLayoutId || !winner || !seed) {
    return reply.status(400).send({ error: 'Missing required match data' });
  }

  try {
    const layoutA = await prisma.shipLayout.findUnique({ where: { id: aLayoutId }, include: { user: { include: { ranks: true } } } });
    const layoutB = await prisma.shipLayout.findUnique({ where: { id: bLayoutId }, include: { user: { include: { ranks: true } } } });

    if (!layoutA || !layoutB) {
      return reply.status(404).send({ error: 'One or both layouts not found' });
    }

    const rankA = layoutA.user.ranks[0] ?? { league: 'Bronce', elo: 1000 };
    const rankB = layoutB.user.ranks[0] ?? { league: 'Bronce', elo: 1000 };

    const { newEloA, newEloB } = calculateElo(
        { elo: rankA.elo, league: rankA.league as any },
        { elo: rankB.elo, league: rankB.league as any },
        winner
    );

    await prisma.$transaction([
      prisma.leagueRank.upsert({
        where: { userId: layoutA.userId },
        update: { elo: newEloA },
        create: { userId: layoutA.userId, elo: newEloA, league: 'Bronce' }
      }),
      prisma.leagueRank.upsert({
        where: { userId: layoutB.userId },
        update: { elo: newEloB },
        create: { userId: layoutB.userId, elo: newEloB, league: 'Bronce' }
      }),
      prisma.match.create({
        data: { aLayoutId, bLayoutId, winner, scoreA, scoreB, seed }
      })
    ]);

    return { success: true, newEloA, newEloB };

  } catch (e: any) {
    app.log.error(e);
    return reply.status(500).send({ error: 'Failed to record match' });
  }
});

app.get('/leaderboard', async (req, reply) => {
  const query = req.query as any;
  const league = query.league ?? 'Bronce';
  const take = Math.min(Number(query.take ?? 100), 200);

  try {
    const leaderboard = await prisma.leagueRank.findMany({
      where: { league },
      orderBy: { elo: 'desc' },
      take,
      include: { user: { select: { deviceId: true } } }
    });
    return leaderboard;
  } catch (e: any) {
    app.log.error(e);
    return reply.status(500).send({ error: 'Failed to fetch leaderboard' });
  }
});

if (process.env.NODE_ENV !== 'test') {
  app.listen({ port: process.env.PORT ? Number(process.env.PORT) : 3000, host: '0.0.0.0' })
    .then(() => console.log('API listening'))
    .catch((err) => { console.error(err); process.exit(1); });
}

export default app;
