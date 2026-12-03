import { deriveBuildState, parseLayout, BuildState } from '../server/src/derive/state.js';
import seedrandom from 'seedrandom';
import fs from 'fs/promises';
import path from 'path';

const PC_LIMIT = 20;
const GRID_WIDTH = 5;
const GRID_HEIGHT = 5;
const SEED = '42';
const NUM_COMBOS = 200;

// Placeholder layout generator: real combinatorial polyomino generator is TODO.
function generateRandomLayout(_rng: seedrandom.PRNG): string {
  return 'OO...|OO...|..T..|.....|.....';
}

async function generate() {
  const rng = seedrandom(SEED);
  const layouts: { code: string; state: BuildState }[] = [];

  while (layouts.length < NUM_COMBOS) {
    const code = generateRandomLayout(rng);
    const layout = parseLayout({ width: GRID_WIDTH, height: GRID_HEIGHT, code });
    const state = deriveBuildState(layout);
    layouts.push({ code, state });
  }

  const csvHeader =
    'ID,PiecesUsed,LayoutCode,StateName,Modules,HP,Speed,TurnRate,ROF,Damage,Spread,Cooldowns,Rarity,Notes\n';
  const csvRows = layouts.map((l, i) => {
    const { state } = l;
    const modules = [
      ...state.modules.weapons,
      ...state.modules.defense,
      ...state.modules.mobility,
      ...state.modules.sensors,
    ].join('; ');
    const cooldowns = Object.entries(state.stats.cooldowns)
      .map(([k, v]) => `${k}:${v}`)
      .join('; ');
    return `${i + 1},${PC_LIMIT},"${l.code}",${state.name},"${modules}",${state.stats.hp},${state.stats.speed.toFixed(2)},${state.stats.turnRate.toFixed(2)},${state.stats.rof.toFixed(2)},${state.stats.damage.toFixed(2)},${state.stats.spread.toFixed(2)},"${cooldowns}",${state.rarity},"PC Limit=${PC_LIMIT}"`;
  });

  await fs.writeFile(path.join(process.cwd(), 'docs', 'combos.csv'), csvHeader + csvRows.join('\n'));
  await fs.writeFile(
    path.join(process.cwd(), 'docs', 'manual_pixel_wars.md'),
    '# Pixel Wars Ship Manual\n\nPlaceholder ship catalog output.\n'
  );
}

generate().catch(e => {
  console.error('Failed to generate documentation:', e);
  process.exit(1);
});
