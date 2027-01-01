// The faces of the 15 AIs, drawn in code until there is real art. Each is drawn in a 200 by 200 square
// with its middle at 0, 0. mood is 'calm', 'gloat' or 'hurt'.
const TAU = Math.PI * 2;
const MOODS = { calm: { lid: 0.25, brow: 0, smile: 0.35 }, gloat: { lid: 0.5, brow: 0.35, smile: 1 }, hurt: { lid: 0, brow: -0.45, smile: -0.8 } };

const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const hoop = (g, x, y, r, width, color, from = 0, to = TAU) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.arc(x, y, r, from, to); g.stroke(); };
const shape = (g, fill, points) => { g.fillStyle = fill; g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const box = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const curve = (g, color, width, ...p) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
const glow = (g, x, y, r, color) => {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, 'rgba(0,0,0,0)');
  disc(g, x, y, r, light);
};

// Two round eyes with lids and brows. lidColor matches what is behind them.
function eyes(g, mood, { x = 0, y = -15, gap = 30, r = 17, white = '#ffffff', pupil = '#10131c', lidColor = null, brow = '#10131c' }) {
  const m = MOODS[mood], small = mood === 'hurt' ? 0.34 : 0.5;
  for (const side of [-1, 1]) {
    const ex = x + side * gap;
    disc(g, ex, y, r, white);
    disc(g, ex + (mood === 'hurt' ? 0 : 2), y + r * 0.15, r * small, pupil);
    if (lidColor && m.lid) { g.save(); g.beginPath(); g.arc(ex, y, r + 1, 0, TAU); g.clip(); g.fillStyle = lidColor; g.fillRect(ex - r - 1, y - r - 1, r * 2 + 2, r * 2 * m.lid); g.restore(); }
    if (brow) { g.strokeStyle = brow; g.lineWidth = 6; g.beginPath(); g.moveTo(ex - side * r, y - r - 7 + m.brow * 16); g.lineTo(ex + side * r, y - r - 7 - m.brow * 16); g.stroke(); }
  }
}

const mouth = (g, mood, { x = 0, y = 32, w = 32, color = '#10131c', width = 6 }) => {
  const bend = MOODS[mood].smile * w * 0.7;
  curve(g, color, width, x - w, y - bend * 0.35, x, y + bend, x + w, y - bend * 0.35);
};

const FACES = {
  clippy(g, mood) {
    for (const [width, color] of [[17, '#4f6a90'], [10, '#c5d6ee']]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(34, -18); g.lineTo(34, 46); g.arc(4, 46, 30, 0, Math.PI); g.lineTo(-26, -48);
      g.arc(14, -48, 40, Math.PI, 0); g.lineTo(54, 50); g.arc(4, 50, 50, 0, Math.PI); g.lineTo(-46, -10);
      g.stroke();
    }
    eyes(g, mood, { x: 4, y: -28, gap: 25, r: 20, lidColor: '#7fb4ff', brow: '#e8eefc' });
  },
  eliza(g, mood, color) {
    box(g, -82, -70, 164, 130, 12, '#1a2b20');
    box(g, -72, -60, 144, 110, 6, '#04140a');
    box(g, -30, 60, 60, 12, 2, '#1a2b20');
    box(g, -56, 70, 112, 12, 4, '#1a2b20');
    g.fillStyle = color;
    g.textAlign = 'center';
    g.font = 'bold 46px monospace';
    g.fillText({ calm: 'o _ o', gloat: '^ ‿ ^', hurt: '> _ <' }[mood], 0, 0);
    g.font = '17px monospace';
    g.fillText({ calm: 'GO ON.', gloat: 'I SEE.', hurt: 'WHY?' }[mood], 0, 34);
  },
  alyssa(g, mood, color) {
    box(g, -46, -62, 92, 140, 20, '#2a3244');
    g.fillStyle = '#1a2030';
    for (let y = 10; y < 66; y += 13) for (let x = -32; x <= 32; x += 13) { g.beginPath(); g.arc(x, y, 3.6, 0, TAU); g.fill(); }
    glow(g, 0, -62, 80, 'rgba(79,216,255,0.5)');
    g.strokeStyle = mood === 'hurt' ? '#ff6a5a' : color;
    g.lineWidth = 11;
    g.beginPath(); g.ellipse(0, -62, 46, 15, 0, 0, TAU); g.stroke();
    eyes(g, mood, { y: -22, gap: 19, r: 12, lidColor: '#2a3244', brow: null });
    for (const [r, a] of [[66, 0.8], [84, 0.4]]) for (const side of [0, Math.PI]) {
      g.globalAlpha = mood === 'gloat' ? 1 : a;
      hoop(g, 0, 0, r, 5, color, side - 0.5, side + 0.5);
    }
    g.globalAlpha = 1;
  },
  sherlock(g, mood) {
    disc(g, 0, 18, 58, '#e7b98c');
    shape(g, '#8a5a2c', [[-64, -8], [-50, -58], [0, -78], [50, -58], [64, -8]]);
    g.strokeStyle = '#5f3b1a'; g.lineWidth = 4;
    for (const x of [-30, 0, 30]) { g.beginPath(); g.moveTo(x, -66 + Math.abs(x) * 0.3); g.lineTo(x * 1.25, -8); g.stroke(); }
    shape(g, '#704520', [[-94, 2], [-60, -16], [60, -16], [94, 2], [58, -2], [-58, -2]]);
    disc(g, 0, -80, 8, '#ffb52e');
    eyes(g, mood, { y: 16, gap: 24, r: 13, lidColor: '#e7b98c', brow: '#5f3b1a' });
    hoop(g, 24, 16, 21, 5, '#ffd98a');
    curve(g, '#ffd98a', 3, 44, 22, 62, 40, 54, 70);
    mouth(g, mood, { y: 48, w: 20, color: '#5f3b1a', width: 5 });
  },
  risi(g, mood) {
    glow(g, 0, 0, 98, 'rgba(229,140,255,0.45)');
    disc(g, 0, 0, 70, '#1b1030');
    const high = { calm: 24, gloat: 46, hurt: 10 }[mood];
    g.save(); g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.clip();
    g.globalCompositeOperation = 'lighter';
    [['#e02fa0', 0], ['#2fb8e0', 1.7], ['#7a4bff', 3.4]].forEach(([color, shift]) => {
      g.globalAlpha = 0.75; g.fillStyle = color; g.beginPath(); g.moveTo(-72, 26);
      for (let x = -72; x <= 72; x += 3) g.lineTo(x, 26 + Math.sin(x / 17 + shift) * high * Math.cos(x / 72 * 1.5));
      for (let x = 72; x >= -72; x -= 3) g.lineTo(x, 26 - Math.sin(x / 17 + shift) * high * Math.cos(x / 72 * 1.5));
      g.fill();
    });
    g.restore();
    hoop(g, 0, 0, 70, 5, '#e9b8ff');
    eyes(g, mood, { y: -24, gap: 24, r: 14, lidColor: '#1b1030', brow: '#e9b8ff' });
  },
  tarvis(g, mood, color) {
    glow(g, 0, 0, 95, 'rgba(255,106,90,0.3)');
    hoop(g, 0, 0, 86, 4, '#ffc24a');
    for (let i = 0; i < 12; i++) hoop(g, 0, 0, 74, 12, color, i * TAU / 12, i * TAU / 12 + 0.34);
    disc(g, 0, 0, 60, '#3a1014');
    eyes(g, mood, { y: -12, gap: 23, r: 14, white: '#ffe2a8', lidColor: '#3a1014', brow: '#ffc24a' });
    mouth(g, mood, { y: 20, w: 18, color: '#ffc24a', width: 5 });
    shape(g, '#ffc24a', [[0, 46], [-28, 32], [-28, 62]]);
    shape(g, '#ffc24a', [[0, 46], [28, 32], [28, 62]]);
    disc(g, 0, 47, 7, color);
  },
  hal(g, mood) {
    box(g, -58, -92, 116, 184, 8, '#20242e');
    box(g, -50, -84, 100, 26, 3, '#3f6fb0');
    g.fillStyle = '#ffffff'; g.font = 'bold 19px monospace'; g.textAlign = 'center'; g.fillText('HAL7200', 0, -64);
    disc(g, 0, 4, 50, '#9aa4b8');
    disc(g, 0, 4, 44, '#0a0204');
    const size = { calm: 26, gloat: 36, hurt: 13 }[mood];
    glow(g, 0, 4, 44, 'rgba(255,40,30,0.9)');
    disc(g, 0, 4, size, '#e0140c');
    disc(g, 0, 4, size * 0.45, '#ffd23e');
    disc(g, -18, -18, 6, 'rgba(255,255,255,0.7)');
    g.fillStyle = '#0c0e14';
    for (let y = 66; y < 88; y += 7) g.fillRect(-44, y, 88, 4);
  },
  deepThink(g, mood, color) {
    box(g, -58, 66, 116, 22, 6, color);
    shape(g, color, [[-46, 68], [-30, 20], [-48, -34], [48, -34], [30, 20], [46, 68]]);
    shape(g, '#a8ccff', [[-56, -34], [-46, -52], [46, -52], [56, -34]]);
    box(g, -6, -94, 12, 42, 2, '#a8ccff');
    box(g, -18, -84, 36, 11, 2, '#a8ccff');
    eyes(g, mood, { y: -8, gap: 17, r: 12, lidColor: color });
    mouth(g, mood, { y: 24, w: 15, width: 5 });
  },
  gronk(g, mood, color) {
    shape(g, '#5c6474', [[-62, -20], [-70, -72], [-36, -58], [-12, -88], [10, -60], [44, -84], [46, -52], [72, -58], [62, -10]]);
    box(g, -60, -48, 120, 122, 34, color);
    const drop = mood === 'hurt' ? 20 : 0;
    g.save(); g.translate(0, drop); g.rotate(drop ? 0.18 : 0);
    shape(g, '#10131c', [[-62, -28], [62, -28], [56, 2], [14, 4], [5, -14], [-5, -14], [-14, 4], [-56, 2]]);
    shape(g, '#ffffff', [[-44, -22], [-34, -22], [-42, -6], [-50, -6]]);
    shape(g, '#ffffff', [[24, -22], [34, -22], [26, -6], [18, -6]]);
    g.restore();
    if (drop) eyes(g, mood, { y: -18, gap: 25, r: 10, brow: null });
    if (mood === 'hurt') mouth(g, mood, { y: 50, w: 22 });
    else curve(g, '#10131c', 7, -20, 42, 10, 50, 34, mood === 'gloat' ? 20 : 30);
  },
  ares(g, mood, color) {
    shape(g, '#d83a2a', [[-78, -36], [-60, -82], [0, -98], [60, -82], [78, -36], [52, -58], [0, -68], [-52, -58]]);
    shape(g, color, [[-56, -50], [0, -72], [56, -50], [60, 30], [30, 80], [14, 84], [14, 10], [-14, 10], [-14, 84], [-30, 80], [-60, 30]]);
    box(g, -14, 10, 28, 66, 2, '#2a120a');
    shape(g, '#2a120a', [[-48, -22], [-10, -6], [-10, 12], [-42, 8]]);
    shape(g, '#2a120a', [[48, -22], [10, -6], [10, 12], [42, 8]]);
    const r = { calm: 6, gloat: 9, hurt: 4 }[mood];
    for (const side of [-1, 1]) { glow(g, side * 27, -1, 20, 'rgba(255,230,120,0.9)'); disc(g, side * 27, -1, r, '#fff3c4'); }
    g.strokeStyle = '#ffd98a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -70); g.lineTo(0, -8); g.stroke();
  },
  chatPdq(g, mood, color) {
    box(g, -80, -68, 160, 118, 32, color);
    shape(g, color, [[-46, 44], [-54, 86], [-4, 46]]);
    eyes(g, mood, { y: -20, gap: 30, r: 16, lidColor: color, brow: '#0d3524' });
    if (mood === 'calm') for (const x of [-22, 0, 22]) disc(g, x, 22, 6, '#0d3524');
    else mouth(g, mood, { y: 22, w: 28, color: '#0d3524', width: 7 });
  },
  sados(g, mood, color) {
    g.strokeStyle = '#4a5468'; g.lineWidth = 12;
    g.beginPath(); g.moveTo(-34, -98); g.lineTo(-18, -58); g.moveTo(34, -98); g.lineTo(18, -58); g.stroke();
    disc(g, 0, 4, 68, '#dfe5f0');
    shape(g, '#aab4c8', [[-68, 0], [68, 0], [66, 16], [-66, 16]]);
    disc(g, 0, 6, 36, '#171b26');
    glow(g, 0, 6, 44, 'rgba(255,210,62,0.55)');
    const open = { calm: 15, gloat: 9, hurt: 24 }[mood];
    g.fillStyle = mood === 'hurt' ? '#ff6a5a' : color;
    g.beginPath(); g.ellipse(0, 6, 25, open, mood === 'gloat' ? -0.2 : 0, 0, TAU); g.fill();
    disc(g, 0, 6, 7, '#171b26');
    g.strokeStyle = '#8a94a8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -64); g.lineTo(0, -32); g.moveTo(0, 42); g.lineTo(0, 71); g.stroke();
  },
  smyth(g, mood) {
    shape(g, '#1b222c', [[-88, 96], [-56, 52], [56, 52], [88, 96]]);
    shape(g, '#e8eefc', [[-22, 52], [22, 52], [0, 92]]);
    shape(g, '#10131c', [[-7, 58], [7, 58], [10, 96], [-10, 96]]);
    box(g, -46, -62, 92, 122, 34, '#d9b294');
    shape(g, '#3a2a1e', [[-48, -24], [-46, -66], [0, -84], [46, -66], [48, -24], [36, -50], [-36, -50]]);
    const slip = mood === 'hurt' ? 9 : 0;
    box(g, -42, -20 + slip, 36, 22, 7, '#0a0d12');
    box(g, 6, -20 + slip, 36, 22, 7, '#0a0d12');
    g.fillStyle = '#0a0d12'; g.fillRect(-46, -18 + slip, 92, 5);
    for (const x of [-34, 14]) shape(g, '#9fe07a', [[x, -15 + slip], [x + 9, -15 + slip], [x + 3, -5 + slip], [x - 3, -5 + slip]]);
    mouth(g, mood, { y: 34, w: 18, color: '#6b4030', width: 5 });
    curve(g, '#e8eefc', 4, 47, 0, 62, 24, 50, 52);
  },
  spaceNet(g, mood) {
    shape(g, '#aab8cc', [[-62, -40], [-38, -84], [38, -84], [62, -40], [56, 14], [36, 30], [34, 74], [-34, 74], [-36, 30], [-56, 14]]);
    shape(g, '#dbe6f4', [[-50, -46], [-32, -74], [10, -76], [-20, -48]]);
    shape(g, '#171b26', [[-50, -22], [-8, -12], [-12, 16], [-44, 14]]);
    shape(g, '#171b26', [[50, -22], [8, -12], [12, 16], [44, 14]]);
    shape(g, '#171b26', [[0, 16], [-9, 36], [9, 36]]);
    const r = { calm: 8, gloat: 11, hurt: 5 }[mood];
    for (const side of [-1, 1]) { glow(g, side * 28, 1, 26, 'rgba(255,40,30,0.9)'); disc(g, side * 28, 1, r, '#ff3a2a'); disc(g, side * 28, 1, r * 0.4, '#ffe0d0'); }
    g.fillStyle = '#171b26'; g.fillRect(-30, 46, 60, mood === 'gloat' ? 20 : 14);
    g.fillStyle = '#dbe6f4';
    for (let x = -28; x < 28; x += 10) g.fillRect(x, 47, 7, mood === 'hurt' ? 12 : 8);
    if (mood === 'gloat') for (let x = -28; x < 28; x += 10) g.fillRect(x, 59, 7, 6);
  },
  sauron(g, mood) {
    glow(g, 0, 0, 100, 'rgba(255,90,20,0.75)');
    for (const [size, color] of [[1, '#c42a08'], [0.8, '#ff6a2b'], [0.58, '#ffc23e']]) {
      g.fillStyle = color; g.beginPath();
      for (let i = 0; i <= 44; i++) {
        const a = i / 44 * TAU, spike = i % 2 ? 1 : 0.76 + 0.1 * Math.sin(i * 2.3);
        g.lineTo(Math.cos(a) * 98 * size * spike, Math.sin(a) * 62 * size * spike);
      }
      g.fill();
    }
    g.fillStyle = '#120402'; g.beginPath(); g.ellipse(0, 0, { calm: 9, gloat: 6, hurt: 18 }[mood], 44, 0, 0, TAU); g.fill();
    if (mood === 'hurt') disc(g, 22, 20, 7, '#7fb4ff');
  },
};

export const FACE_PX = 260;

// Paints one face on a dark screen in the AI's color. color is a CSS color.
export function paintFace(g, id, mood, color) {
  const mid = FACE_PX / 2, back = g.createRadialGradient(mid, mid, 10, mid, mid, mid * 1.3);
  back.addColorStop(0, '#242d42');
  back.addColorStop(1, '#090c13');
  g.fillStyle = back;
  g.fillRect(0, 0, FACE_PX, FACE_PX);
  g.save();
  g.translate(mid, mid);
  g.scale(1.14, 1.14);
  g.lineCap = g.lineJoin = 'round';
  FACES[id](g, mood, color);
  g.restore();
  g.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let y = 0; y < FACE_PX; y += 6) g.fillRect(0, y, FACE_PX, 2);
}

export const faceIds = Object.keys(FACES);
