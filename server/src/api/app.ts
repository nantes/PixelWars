// src/api/app.ts
import Fastify from 'fastify';
import { parseLayout, deriveBuildState } from '../derive/state.js';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ ok: true }));

app.post('/derive', async (req, reply) => {
  const body = req.body as any;
  const width = body?.width ?? 5;
  const height = body?.height ?? 5;
  const code = body?.code;
  if (!code) return reply.status(400).send({ error: 'Missing code' });
  try {
    const layout = parseLayout({width, height, code});
    const state = deriveBuildState(layout);
    return { state };
  } catch (e:any) {
    return reply.status(400).send({ error: e.message });
  }
});

app.post('/match/simulate', async (req, reply) => {
  const body = req.body as any;
  const { A, B } = body || {};
  if (!A?.code || !B?.code) return reply.status(400).send({ error: 'Missing A/B layouts' });
  const width = A.width ?? 5, height = A.height ?? 5;
  const LA = parseLayout({width, height, code: A.code});
  const LB = parseLayout({width, height, code: B.code});
  const SA = deriveBuildState(LA);
  const SB = deriveBuildState(LB);
  const result = headlessBattle(SA, SB);
  return { A: SA, B: SB, result };
});

export function headlessBattle(A:any, B:any) {
  // Minimalistic deterministic battle: score = hp*0.6 + speed*20 + rof*25 + damage*30 + (defense mods)*10 + (weapons mods)*5
  const scoreA = A.stats.hp*0.6 + A.stats.speed*20 + A.stats.rof*25 + A.stats.damage*30 + A.modules.defense.length*10 + A.modules.weapons.length*5;
  const scoreB = B.stats.hp*0.6 + B.stats.speed*20 + B.stats.rof*25 + B.stats.damage*30 + B.modules.defense.length*10 + B.modules.weapons.length*5;
  const winner = scoreA===scoreB ? 'draw' : (scoreA>scoreB ? 'A':'B');
  const log = { scoreA, scoreB, winner, timestamp: new Date().toISOString() };
  return log;
}

if (process.env.NODE_ENV !== 'test') {
  app.listen({ port: process.env.PORT ? Number(process.env.PORT) : 3000, host: '0.0.0.0' })
    .then(() => console.log('API listening'))
    .catch((err) => { console.error(err); process.exit(1); });
}

export default app;
