#!/usr/bin/env python3
"""Bundle once, render 16 stills (12 shots + 4 transitions) with --gl=swangle --scale=0.35, and tile into a labeled 4x4 contact sheet."""
import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont

FRAMES = [
    (85, "S1 f85: Wood Office Hook"),
    (173, "TR f173: Dissolve S1->S2"),
    (265, "S2 f265: Tavern Argument"),
    (440, "S3 f440: Dark Sword Duel"),
    (575, "S4 f575: Bandaged Shock"),
    (636, "TR f636: Dissolve S4->S5"),
    (760, "S5 f760: Sunbeam Brass Nose"),
    (872, "TR f872: WhipPan S5->S6"),
    (960, "S6a f960: Mocked by Scholar"),
    (1120, "S6b f1120: King Gifts Island"),
    (1345, "S7 f1345: 3D Moose & Banquet"),
    (1690, "S8 f1690: Rooftop Quadrant"),
    (1882, "TR f1882: Dissolve S8->S9"),
    (2025, "S9 f2025: Cobalt Earth-Center"),
    (2240, "S10a f2240: Kepler Enters"),
    (2320, "S10b f2320: Golden Sun-Center"),
]

os.makedirs("work/stills", exist_ok=True)

print("Bundling Remotion project...")
subprocess.run(
    ["npx", "remotion", "bundle", "src/index.ts", "--out-dir", "work/bundle"],
    check=True,
)

for frame, label in FRAMES:
    out_img = f"work/stills/f_{frame:04d}.jpg"
    print(f"Rendering {label}...")
    subprocess.run(
        [
            "npx",
            "remotion",
            "still",
            "work/bundle",
            "TychoBraheShort",
            out_img,
            f"--frame={frame}",
            "--gl=swangle",
            "--scale=0.35",
        ],
        check=True,
    )

imgs = [Image.open(f"work/stills/f_{f:04d}.jpg") for f, _ in FRAMES]
cw, ch = imgs[0].size
cols, rows = 4, 4
pad = 12
banner_h = 34
sheet_w = cols * cw + (cols + 1) * pad
sheet_h = rows * (ch + banner_h) + (rows + 1) * pad

sheet = Image.new("RGB", (sheet_w, sheet_h), (20, 22, 34))
draw = ImageDraw.Draw(sheet)

try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
except Exception:
    font = ImageFont.load_default()

for idx, ((frame, label), im) in enumerate(zip(FRAMES, imgs)):
    r = idx // cols
    c = idx % cols
    x = pad + c * (cw + pad)
    y = pad + r * (ch + banner_h + pad)
    bg = (74, 42, 86) if label.startswith("TR ") else (38, 42, 66)
    draw.rectangle([x, y, x + cw, y + banner_h], fill=bg)
    draw.text((x + 8, y + 8), label, fill=(255, 235, 160), font=font)
    sheet.paste(im, (x, y + banner_h))

out_sheet = "work/contact_sheet.png"
sheet.save(out_sheet)
if len(sys.argv) > 1:
    sheet.save(sys.argv[1])
print(f"Saved {out_sheet} ({sheet_w}x{sheet_h})")
