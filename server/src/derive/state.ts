// src/derive/state.ts
export type Cell = '.'|'I'|'O'|'T'|'L'|'J'|'S'|'Z';
export interface LayoutSpec {
  width: number;
  height: number;
  code: string; // row-major, rows separated by '|' or a flat string length width*height
}
export interface Metrics {
  counts: Record<Exclude<Cell,'.'>, number>;
  totalCells: number;
  symmetryH: number;
  symmetryV: number;
  centerOfMass: { x: number; y: number };
  compacity: number; // 0..1 approximation
  components: number;
  wingspan: number;
  elongation: number;
  forwardBias: number; // -1..1 (negative = hacia popa, positivo = hacia proa)
}

export interface Modules {
  weapons: string[];
  defense: string[];
  mobility: string[];
  sensors: string[];
}

export interface BuildState {
  name: string;
  modules: Modules;
  stats: {
    hp: number;
    speed: number;
    turnRate: number;
    rof: number;
    damage: number;
    spread: number;
    cooldowns: Record<string, number>;
  };
  rarity: 'Común'|'Raro'|'Épico'|'Legendario';
  score: number;
}

export function parseLayout(spec: LayoutSpec): Cell[][] {
  const {width, height} = spec;
  const raw = spec.code.includes('|') ? spec.code : spec.code.match(new RegExp(`.{1,${width}}`, 'g'))!.join('|');
  const rows = raw.split('|');
  if (rows.length !== height) throw new Error(`Invalid height: expected ${height}, got ${rows.length}`);
  return rows.map(r => {
    if (r.length !== width) throw new Error(`Invalid width in row "${r}"`);
    return r.split('').map(c => ('.IOTLJSZ'.includes(c) ? (c as Cell) : '.'));
  });
}

function bbox(layout: Cell[][]) {
  const h = layout.length, w = layout[0].length;
  let minx=w, maxx=-1, miny=h, maxy=-1, count=0;
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) if (layout[y][x]!=='.') {
    count++;
    if (x<minx) minx=x; if (x>maxx) maxx=x;
    if (y<miny) miny=y; if (y>maxy) maxy=y;
  }
  if (count===0) return {minx:0,maxx:0,miny:0,maxy:0,w:0,h:0,count:0};
  return {minx,maxx,miny,maxy,w:(maxx-minx+1),h:(maxy-miny+1),count};
}

function flood(layout: Cell[][], x: number, y: number, seen: Set<string>) {
  const H = layout.length, W = layout[0].length;
  const key = (x:number,y:number)=>`${x},${y}`;
  const stack = [[x,y]]; seen.add(key(x,y));
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]] as const;
  while (stack.length) {
    const [cx,cy] = stack.pop()!;
    for (const [dx,dy] of dirs) {
      const nx=cx+dx, ny=cy+dy;
      if (nx>=0 && ny>=0 && nx<W && ny<H && layout[ny][nx]!=='.' && !seen.has(key(nx,ny))) {
        seen.add(key(nx,ny)); stack.push([nx,ny]);
      }
    }
  }
}

function countComponents(layout: Cell[][]) {
  const H = layout.length, W = layout[0].length;
  const seen = new Set<string>();
  let comps = 0;
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (layout[y][x]!=='.') {
    const k = `${x},${y}`;
    if (!seen.has(k)) { comps++; flood(layout,x,y,seen); }
  }
  return comps;
}

export function computeMetrics(layout: Cell[][]): Metrics {
  const H = layout.length, W = layout[0].length;
  const counts: Metrics['counts'] = {I:0,O:0,T:0,L:0,J:0,S:0,Z:0};
  let total=0;
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
    const c = layout[y][x];
    if (c!=='.') { counts[c]++; total++; }
  }
  // symmetry
  let hMatch = 0, vMatch = 0;
  let hCells = 0, vCells = 0;

  // Horizontal symmetry (comparing left and right halves)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < Math.floor(W / 2); x++) {
      const a = layout[y][x];
      const b = layout[y][W - 1 - x];
      if (a !== '.' || b !== '.') {
        hCells++;
        if (a === b) hMatch++;
      }
    }
  }
  const symmetryH = hCells > 0 ? hMatch / hCells : 1;

  // Vertical symmetry (comparing top and bottom halves)
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < Math.floor(H / 2); y++) {
      const a = layout[y][x];
      const c = layout[H - 1 - y][x];
      if (a !== '.' || c !== '.') {
        vCells++;
        if (a === c) vMatch++;
      }
    }
  }
  const symmetryV = vCells > 0 ? vMatch / vCells : 1;

  // center of mass
  let sx=0, sy=0;
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (layout[y][x]!=='.') { sx+=x; sy+=y; }
  const cx = total? sx/total : (W-1)/2;
  const cy = total? sy/total : (H-1)/2;

  // compacity approx: occupied / bbox area
  const bb = bbox(layout);
  const compacity = (bb.count && bb.w*bb.h)? (bb.count/(bb.w*bb.h)) : 0;

  // components
  const components = countComponents(layout);

  // wingspan, elongation
  const wingspan = bb.w;
  const elongation = bb.w && bb.h ? (bb.w / bb.h) : 0;

  // forward bias: -1..1 based on cy vs center
  const forwardBias = ( ( (H-1)/2 - cy ) / ((H-1)/2 || 1) ); // arriba=proa

  return {
    counts, totalCells: total,
    symmetryH, symmetryV,
    centerOfMass: {x: cx, y: cy},
    compacity, components, wingspan, elongation, forwardBias
  };
}

export function deriveBuildState(layout: Cell[][]): BuildState {
  const m = computeMetrics(layout);
  const mods: Modules = { weapons:[], defense:[], mobility:[], sensors:[] };
  let hp = 100, speed = 1.0, turn = 0.9, rof = 1.0, dmg = 1.0, spread = 0.0;
  const cd: Record<string,number> = {};

  // Weapons
  if (m.counts.I >= 2) { rof += 0.2; }
  if (m.counts.I >= 3) { mods.weapons.push('Laser1'); rof += 0.1; }
  if (m.counts.L >= 1 && m.counts.J >= 1) { mods.weapons.push('MultiSide'); spread += 0.05; }
  if ((m.counts.S + m.counts.Z) >= 2) { mods.weapons.push('Spread'); spread += 0.2; mods.weapons.push('Mines'); }

  // Defense
  if (m.counts.O >= 2) { hp += 20; }
  if (m.counts.O >= 3) { mods.defense.push('BubbleShield'); cd['Shield']=10; }
  if (m.compacity > 0.7 && (m.symmetryH+m.symmetryV)/2 > 0.6) { mods.defense.push('DamageReduce'); }

  // Mobility
  if (m.forwardBias > 0.25) { speed += 0.15; turn -= 0.05; }
  if (m.wingspan >= 4) { turn -= 0.05; }
  if (m.elongation > 1.5) { mods.mobility.push('Dash'); cd['Dash']=3; }

  // Sensors
  if (m.counts.T >= 2) { mods.sensors.push('Radar'); }
  if (m.counts.T >= 2 && (m.symmetryH+m.symmetryV)/2 > 0.6) { mods.sensors.push('Autotrack'); }
  if ((m.symmetryH+m.symmetryV)/2 < 0.35) { mods.sensors.push('GlitchCamo'); cd['Camo']=5; }

  // Score & rarity
  let score = 0;
  score += (mods.weapons.length*15) + (mods.defense.length*12) + (mods.mobility.length*10) + (mods.sensors.length*8);
  score += Math.max(0, (m.compacity-0.5))*20;
  score += Math.max(0, (m.symmetryH-0.5))*10 + Math.max(0,(m.symmetryV-0.5))*10;
  score += (m.counts.I>=3 ? 10:0) + (m.counts.O>=3 ? 10:0) + (m.counts.T>=2 ? 8:0);
  const rarity = score>=80?'Legendario': score>=55?'Épico': score>=30?'Raro': 'Común';

  return {
    name: suggestStateName(mods),
    modules: mods,
    stats: { hp, speed, turnRate: turn, rof, damage: dmg, spread, cooldowns: cd },
    rarity, score
  };
}

function suggestStateName(mods: Modules): string {
  const has = (cat: keyof Modules, k: string) => mods[cat].includes(k);
  if (has('weapons','Laser1') && has('sensors','Autotrack')) return 'Sniper Autotrack';
  if (has('defense','BubbleShield') && has('mobility','Dash')) return 'Tanky Dash';
  if (has('weapons','Spread') && has('weapons','Mines')) return 'Swarm';
  if (has('weapons','MultiSide') && mods.weapons.length>=2) return 'Sidewinder';
  if (has('weapons','Laser1')) return 'Sniper';
  if (mods.defense.length>=2) return 'Fortress';
  if (mods.weapons.length>=2) return 'Glass Cannon';
  return 'Balanced';
}
