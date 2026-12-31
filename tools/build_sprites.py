"""One-off: turn the first game's sprite sheets into small, clean, transparent ones.

Usage: python3 tools/build_sprites.py <path to RogueRobots/assets/spritesheets>
Each output cell is CELL_W x CELL_H. Rows are walk and attack, 6 cells each.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

def grid(w, h, step, left, rows):                        # frame boxes: (x, y, width, height)
    return [[(left + i * step, y, w, h) for i in range(n)] for y, n in rows]

LARGE = grid(460, 416, 468, 8, [(88, 6), (600, 5)])
SMALL = grid(167, 151, 170, 3, [(32, 6), (218, 5)])
EDGES = [2, 390, 777, 1108, 1493, 1879, 2345]            # the Floatbot's walk cells are uneven
FLOAT = [[(a + 8, 88, b - a - 14, 362) for a, b in zip(EDGES, EDGES[1:])], grid(456, 416, 469, 8, [(600, 4)])[0]]
CELL_W, CELL_H = 160, 144
def spans(edges, y, h, s=1):                             # uneven cells, from their left and right edges
    return [(round(a * s), round(y * s), round((b - a) * s), round(h * s)) for a, b in edges]

EGG = [spans([(5 + 145.3 * i, 146 + 145.3 * i) for i in range(6)], 26, 148),
       spans([(8, 150), (158, 300), (308, 490)], 203, 160)]
TANK = [spans([(18, 183), (185, 349), (350, 510), (511, 669), (670, 832), (835, 999)], 36, 145, 2.75),
        spans([(40, 226), (302, 464), (575, 760), (814, 990)], 216, 142, 2.75)]
SHEETS = {                                               # file, grid, brightness
    "punchbot": ("punchbot.png", LARGE, 1),
    "hostile": ("punchbot.png", LARGE, 1),               # the same robot with blue turned to orange
    "soldier": ("punchbot.png", LARGE, 1.3),             # grey, to be tinted in the game
    "zapbot": ("zapbot.png", LARGE, 1),
    "gunner": ("zapbot.png", LARGE, 1),                  # grey too
    "tankbot": ("tankbot.png", SMALL, 1.5),
    "spawnbot": ("spawnbot spritesheet.png", EGG, 1.2),
    "cannonbot": ("cannonbot spritesheet.png", TANK, 1.4),
    "bug": ("grunt.png", LARGE, 1.55),
    "floatbot": ("floatbot.png", FLOAT, 1.3),
    "boombot": ("boombot spritesheet.png", SMALL, 1.3),
    "scavenger": ("scavenger.png", SMALL, 1.3),
}

src = Path(sys.argv[1])
out = Path(__file__).parent.parent / "src" / "assets"

def clean(cell, bright):
    k = cell.height / 416                                 # small sheets hold the same art, scaled down
    a = np.array(cell.convert("RGBA")).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    a[..., 3][(r - g > 35) & (b - g > 35)] = 0          # magenta and its fringe
    solid = a[..., 3] > 60
    labels, n = ndimage.label(ndimage.binary_dilation(solid, iterations=max(1, round(3 * k))))
    for i in range(1, n + 1):                            # the printed frame number
        ys, xs = np.where((labels == i) & solid)
        if len(xs) == 0 or (xs.max() < 60 * k and ys.min() > cell.height - 75 * k) or len(xs) < 60 * k * k:
            a[..., 3][labels == i] = 0
    a[..., 3][a[..., 3] < 60] = 0
    a[..., :3] = np.minimum(255, a[..., :3] * bright)    # tints darken, so enemies start lighter
    return Image.fromarray(a.astype("uint8"))

for name, (file, rows, bright) in SHEETS.items():
    sheet = Image.open(src / file).convert("RGBA")
    result = Image.new("RGBA", (CELL_W * 6, CELL_H * 2))
    scale = CELL_W / max(box[2] for box in rows[1]) * 0.98
    feet = None
    for row, boxes in enumerate(rows):
        for i, (x, y, w, h) in enumerate(boxes):
            cell = clean(sheet.crop((x, y, min(x + w, sheet.width), y + h)), bright)
            box = cell.getbbox()
            alpha = np.array(cell)[..., 3] > 0
            cx = np.where(alpha)[1].mean() if row == 0 or name in ("floatbot", "spawnbot", "cannonbot") else feet
            if feet is None:
                feet = cx
            small = cell.resize((round(cell.width * scale), round(cell.height * scale)), Image.LANCZOS)
            layer = Image.new("RGBA", (CELL_W, CELL_H))      # keeps wide art inside its own cell
            layer.paste(small, (round(CELL_W / 2 - cx * scale), round(CELL_H - 2 - box[3] * scale)), small)
            result.paste(layer, (i * CELL_W, row * CELL_H))
    if name == "hostile":
        r, g, b, a = result.split()
        result = Image.merge("RGBA", (b, g, r, a))
    if name in ("soldier", "gunner"):
        a = np.array(result)
        a[..., :3] = a[..., :3].max(axis=2, keepdims=True)
        result = Image.fromarray(a)
    result.quantize(128, method=Image.FASTOCTREE).save(out / f"{name}.png", optimize=True)
    print(name, result.size, (out / f"{name}.png").stat().st_size)
