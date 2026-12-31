"""One-off: turn the first game's sprite sheets into small, clean, transparent ones.

Usage: python3 tools/build_sprites.py <path to RogueRobots/assets/spritesheets>
Each output cell is CELL_W x CELL_H. Rows are walk, attack and die, 6 cells each.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

FRAME_W, FRAME_H, STEP, LEFT = 460, 416, 468, 8
ROWS = [(88, 6), (600, 5), (1119, 6)]
CELL_W, CELL_H = 160, 144
SCALE = CELL_W / FRAME_W * 0.98
SHEETS = {"punchbot": ("punchbot.png", 1), "bug": ("grunt.png", 1.55)}   # file, brightness

src = Path(sys.argv[1])
out = Path(__file__).parent.parent / "src" / "assets"

def clean(cell, bright):
    a = np.array(cell.convert("RGBA")).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    a[..., 3][(r - g > 35) & (b - g > 35)] = 0          # magenta and its fringe
    solid = a[..., 3] > 60
    labels, n = ndimage.label(ndimage.binary_dilation(solid, iterations=3))
    for i in range(1, n + 1):                            # the printed frame number
        ys, xs = np.where((labels == i) & solid)
        if len(xs) == 0 or (xs.max() < 60 and ys.min() > FRAME_H - 75) or len(xs) < 60:
            a[..., 3][labels == i] = 0
    a[..., 3][a[..., 3] < 60] = 0
    a[..., :3] = np.minimum(255, a[..., :3] * bright)    # tints darken, so enemies start lighter
    return Image.fromarray(a.astype("uint8"))

for name, (file, bright) in SHEETS.items():
    sheet = Image.open(src / file).convert("RGBA")
    result = Image.new("RGBA", (CELL_W * 6, CELL_H * 3))
    feet = None
    for row, (y, count) in enumerate(ROWS):
        for i in range(count):
            x = LEFT + i * STEP
            cell = clean(sheet.crop((x, y, min(x + FRAME_W, sheet.width), y + FRAME_H)), bright)
            box = cell.getbbox()
            alpha = np.array(cell)[..., 3] > 0
            cx = np.where(alpha)[1].mean() if row != 1 else feet
            if feet is None:
                feet = cx
            small = cell.resize((round(cell.width * SCALE), round(cell.height * SCALE)), Image.LANCZOS)
            result.paste(small, (round(i * CELL_W + CELL_W / 2 - cx * SCALE),
                                 round(row * CELL_H + CELL_H - 2 - box[3] * SCALE)), small)
    result.quantize(128, method=Image.FASTOCTREE).save(out / f"{name}.png", optimize=True)
    print(name, result.size, (out / f"{name}.png").stat().st_size)
