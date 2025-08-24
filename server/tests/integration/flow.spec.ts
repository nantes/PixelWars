// tests/integration/flow.spec.ts
import { describe, it, expect } from 'vitest';
import app from '../../src/api/app.js';

describe('integration flow', async () => {
  it('POST /derive returns a coherent BuildState', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/derive',
      payload: { width:5, height:5, code: '..I..|..I..|..I..|..I..|..T..' }
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.state).toBeDefined();
    expect(body.state.modules.weapons.length).toBeGreaterThan(0);
  });

  it('POST /match/simulate returns result and both states', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/match/simulate',
      payload: {
        A: { width:5, height:5, code: '..I..|..I..|..I..|..I..|..T..' },
        B: { width:5, height:5, code: 'OO...|OO...|..T..|.....|.....' }
      }
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.A).toBeDefined();
    expect(body.B).toBeDefined();
    expect(['A','B','draw']).toContain(body.result.winner);
  });
});
