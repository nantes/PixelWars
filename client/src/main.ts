import { COLORS, HangarGrid, PieceType, Rotation } from './hangar';

const canvas = document.getElementById('hangar') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const statsOut = document.getElementById('stats-out') as HTMLPreElement;
const paletteEl = document.getElementById('palette') as HTMLDivElement;

const hangar = new HangarGrid(8, 8, 24);
let selected: PieceType = 'T';
let rotation: Rotation = 0;

const pieces: PieceType[] = ['I', 'O', 'T', 'L', 'J', 'S', 'Z'];
for (const p of pieces) {
  const btn = document.createElement('button');
  btn.textContent = p;
  if (p === selected) btn.classList.add('active');
  btn.onclick = () => {
    selected = p;
    paletteEl.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.textContent === p));
    render();
  };
  paletteEl.appendChild(btn);
}

document.getElementById('rotate-btn')!.onclick = () => {
  rotation = (((rotation + 90) % 360) as Rotation);
  render();
};

document.getElementById('clear-btn')!.onclick = () => {
  hangar.clear();
  render();
};

window.addEventListener('keydown', e => {
  if (e.key.toLowerCase() === 'r') {
    rotation = (((rotation + 90) % 360) as Rotation);
    render();
  }
});

canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const cellPx = canvas.width / hangar.width;
  const gx = Math.floor((e.clientX - rect.left) / cellPx);
  const gy = Math.floor((e.clientY - rect.top) / cellPx);
  hangar.place(selected, rotation, gx, gy);
  render();
});

function render() {
  const cellPx = canvas.width / hangar.width;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < hangar.height; y++) {
    for (let x = 0; x < hangar.width; x++) {
      const c = hangar.grid[y][x];
      if (c !== '.') {
        ctx.fillStyle = COLORS[c];
        ctx.fillRect(x * cellPx + 2, y * cellPx + 2, cellPx - 4, cellPx - 4);
      }
      ctx.strokeStyle = '#1e293b';
      ctx.strokeRect(x * cellPx, y * cellPx, cellPx, cellPx);
    }
  }

  statsOut.textContent = [
    `Piece: ${selected} (${rotation} deg)`,
    `Construction Points: ${hangar.usedPc} / ${hangar.maxPc}`,
    `Layout code:`,
    hangar.toCode(),
  ].join('\n');
}

render();
