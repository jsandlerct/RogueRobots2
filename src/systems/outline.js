// Makes a sheet of white outlines from a sprite sheet. Each cell grows by the outline's thickness on every side.
export function outlined(img, { frameWidth: w, frameHeight: h }, thick) {
  const cols = img.width / w, rows = img.height / h, outW = w + thick * 2, outH = h + thick * 2, steps = 24;
  const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const sheet = canvas(cols * outW, rows * outH), all = sheet.getContext('2d');
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const cell = canvas(outW, outH), g = cell.getContext('2d');
    const stamp = (dx, dy) => g.drawImage(img, col * w, row * h, w, h, thick + dx, thick + dy, w, h);
    for (let i = 0; i < steps; i++) { const a = i * Math.PI * 2 / steps; stamp(Math.cos(a) * thick, Math.sin(a) * thick); }
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, outW, outH);
    g.globalCompositeOperation = 'destination-out';            // leave only the rim
    stamp(0, 0);
    all.drawImage(cell, col * outW, row * outH);
  }
  return sheet;
}
