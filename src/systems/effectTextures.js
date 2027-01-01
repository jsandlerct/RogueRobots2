// Small white shapes that the effects tint and scale.
export function makeEffectTextures(scene) {
  const draw = (key, w, h, paint) => {
    const g = scene.make.graphics({}, false);
    g.fillStyle(0xffffff);
    paint(g);
    g.generateTexture(key, w, h);
    g.destroy();
  };
  draw('dot', 16, 16, g => g.fillCircle(8, 8, 8));
  draw('puff', 32, 32, g => {
    for (let r = 16; r > 0; r -= 2) { g.fillStyle(0xffffff, 0.12); g.fillCircle(16, 16, r); }
  });
  draw('shard', 14, 10, g => g.fillPoints([{ x: 0, y: 3 }, { x: 9, y: 0 }, { x: 14, y: 6 }, { x: 4, y: 10 }], true));
  draw('bolt', 8, 8, g => { g.fillRect(0, 0, 8, 8); g.fillStyle(0x777777); g.fillRect(3, 3, 2, 2); });
  draw('streak', 32, 4, g => g.fillTriangle(0, 2, 32, 0, 32, 4));
  draw('arrow', 36, 36, g => g.fillPoints([
    { x: 0, y: 11 }, { x: 16, y: 11 }, { x: 16, y: 0 }, { x: 36, y: 18 }, { x: 16, y: 36 }, { x: 16, y: 25 }, { x: 0, y: 25 },
  ], true));
  draw('pointer', 30, 24, g => {
    g.fillStyle(0x0d1018).fillTriangle(0, 0, 30, 0, 15, 24);
    g.fillStyle(0xffffff).fillTriangle(6, 3.5, 24, 3.5, 15, 18);
  });
  draw('ring', 128, 128, g => { g.lineStyle(7, 0xffffff); g.strokeCircle(64, 64, 58); });
  draw('shadow', 48, 24, g => g.fillEllipse(24, 12, 46, 22));
  draw('scorch', 64, 48, g => {
    for (let i = 5; i > 0; i--) { g.fillStyle(0xffffff, 0.22); g.fillEllipse(32, 24, i * 12, i * 9); }
  });
  draw('star', 96, 96, g => {
    const points = [];
    for (let i = 0; i < 20; i++) {
      const r = i % 2 ? 16 : (i % 4 ? 30 : 47), a = i * Math.PI / 10;
      points.push({ x: 48 + Math.cos(a) * r, y: 48 + Math.sin(a) * r });
    }
    g.fillPoints(points, true);
  });
  draw('crack', 44, 44, g => {
    g.lineStyle(3, 0xffffff);
    for (const [a, r] of [[0.2, 20], [1.4, 15], [2.5, 21], [3.6, 13], [4.6, 20], [5.6, 14]]) {
      const mid = { x: 22 + Math.cos(a + 0.3) * r / 2, y: 22 + Math.sin(a + 0.3) * r / 2 };
      g.lineBetween(22, 22, mid.x, mid.y);
      g.lineBetween(mid.x, mid.y, 22 + Math.cos(a) * r, 22 + Math.sin(a) * r);
    }
  });
}
