#!/usr/bin/env python3
"""Generate OPSTOP favicon + PWA icons: black canvas, red rounded OP mark."""
from __future__ import annotations

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RED = (224, 32, 32)  # #E02020
BLACK = (18, 18, 18)  # #121212
WHITE = (255, 255, 255)
ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
FONT_CANDIDATES = [
    Path("/tmp/Orbitron-Bold.ttf"),
    Path.home() / "Library/Fonts/Orbitron-Bold.ttf",
    Path("/Library/Fonts/Arial Black.ttf"),
    Path("/System/Library/Fonts/Supplemental/Arial Black.ttf"),
]


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for p in FONT_CANDIDATES:
        if p.is_file():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


def make_icon(size: int, path: Path, maskable: bool = False) -> None:
    img = Image.new("RGBA", (size, size), BLACK + (255,))
    draw = ImageDraw.Draw(img)
    pad = int(size * (0.18 if maskable else 0.12))
    box = [pad, pad, size - pad, size - pad]
    radius = int(size * 0.18)
    draw.rounded_rectangle(box, radius=radius, fill=RED)
    box_w = box[2] - box[0]
    box_h = box[3] - box[1]
    font = load_font(int(box_h * 0.55))
    text = "OP"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x = box[0] + (box_w - tw) / 2 - bbox[0]
    y = box[1] + (box_h - th) / 2 - bbox[1] - int(size * 0.02)
    draw.text((x, y), text, font=font, fill=WHITE)
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "PNG")
    print(f"wrote {path} ({size})")


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)
    for s in (72, 96, 128, 144, 152, 192, 384, 512):
        make_icon(s, PUBLIC / f"icon-{s}x{s}.png")
    make_icon(192, PUBLIC / "icon-192x192-maskable.png", maskable=True)
    make_icon(512, PUBLIC / "icon-512x512-maskable.png", maskable=True)

    (PUBLIC / "favicon.svg").write_text(
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#121212"/>
  <rect x="12" y="12" width="76" height="76" rx="16" fill="#E02020"/>
  <text x="50" y="66" text-anchor="middle" font-family="Orbitron, Arial Black, sans-serif" font-size="36" font-weight="800" fill="#FFFFFF">OP</text>
</svg>
""",
        encoding="utf-8",
    )

    icos = []
    for s in (16, 32, 48):
        im = Image.new("RGBA", (s, s), BLACK + (255,))
        d = ImageDraw.Draw(im)
        pad = max(1, int(s * 0.12))
        d.rounded_rectangle(
            [pad, pad, s - pad, s - pad],
            radius=max(2, int(s * 0.18)),
            fill=RED,
        )
        font = load_font(max(8, int(s * 0.42)))
        bbox = d.textbbox((0, 0), "OP", font=font)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        x = (s - tw) / 2 - bbox[0]
        y = (s - th) / 2 - bbox[1] - max(0, int(s * 0.02))
        d.text((x, y), "OP", font=font, fill=WHITE)
        icos.append(im)
    icos[-1].save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
        append_images=icos[:-1],
    )
    print("favicon done")


if __name__ == "__main__":
    main()
