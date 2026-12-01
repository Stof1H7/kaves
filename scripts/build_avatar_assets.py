#!/usr/bin/env python3
"""Vytvoří průhledné a pohyblivé assety avatara z fotek v Media/Avatar."""

from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "Media" / "Avatar"
OUT = ROOT / "Media" / "Avatar"

CANVAS = (800, 960)
FINAL = (480, 576)
CENTERS = {
    "sleep": (417, 653),
    "super-happy": (382, 592),
    "happy": (511, 511),
    "crazy": (382, 592),
}
EYES = {
    # (střed x, střed y, poloměr x, poloměr y, tloušťka zamčeného očního víčka)
    "happy": [(336, 481, 101, 102, 9), (686, 481, 101, 102, 9)],
    "crazy": [(274, 520, 82, 80, 7), (490, 520, 76, 74, 7)],
}
DARK = (51, 9, 26)


def transparent_source(path: Path) -> Image.Image:
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()

    def is_bg(x: int, y: int) -> bool:
        r, g, b = px[x, y]
        return max(r, g, b) - min(r, g, b) < 20 and min(r, g, b) > 185

    mask = [[False] * w for _ in range(h)]
    queue = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg(x, y) and not mask[y][x]:
                mask[y][x] = True
                queue.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg(x, y) and not mask[y][x]:
                mask[y][x] = True
                queue.append((x, y))
    while queue:
        x, y = queue.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not mask[ny][nx] and is_bg(nx, ny):
                mask[ny][nx] = True
                queue.append((nx, ny))

    alpha = Image.new("L", (w, h), 255)
    ap = alpha.load()
    for y in range(h):
        for x in range(w):
            if mask[y][x]:
                ap[x, y] = 0
    alpha = alpha.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.7))

    rgba = im.convert("RGBA")
    rgba.putalpha(alpha)
    return rgba


def to_canvas(im: Image.Image, center: tuple[int, int]) -> Image.Image:
    x0, y0 = center[0] - CANVAS[0] // 2, center[1] - CANVAS[1] // 2
    canvas = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    canvas.paste(im, (-x0, -y0))
    return canvas


def save(im: Image.Image, name: str) -> None:
    im.resize(FINAL, Image.Resampling.LANCZOS).save(OUT / name, "WEBP", quality=92, method=6)


def save_part(im: Image.Image, name: str) -> None:
    size = (round(im.width * FINAL[0] / CANVAS[0]), round(im.height * FINAL[1] / CANVAS[1]))
    im.resize(size, Image.Resampling.LANCZOS).save(OUT / name, "WEBP", quality=94, method=6)


def fill_eyes(im: Image.Image, eyes: list[tuple[int, int, int, int, int]]) -> Image.Image:
    rgb = im.convert("RGB")
    px = rgb.load()
    w, h = rgb.size

    for cx, cy, rx, ry, _ in eyes:
        for y in range(max(0, int(cy - ry - 14)), min(h, int(cy + ry + 14))):
            left = max(0, int(cx - rx - 16))
            right = min(w - 1, int(cx + rx + 16))
            lc = px[left, y]
            rc = px[right, y]
            for x in range(left, right + 1):
                d = ((x - cx) / (rx + 8)) ** 2 + ((y - cy) / (ry + 8)) ** 2
                if d < 1.18:
                    t = (x - left) / max(1, right - left)
                    px[x, y] = tuple(round(lc[i] * (1 - t) + rc[i] * t) for i in range(3))

    draw = ImageDraw.Draw(rgb)
    for cx, cy, rx, ry, width in eyes:
        box = (cx - rx * 0.72, cy - ry * 0.56, cx + rx * 0.72, cy + ry * 0.72)
        draw.arc(box, start=195, end=345, fill=DARK, width=width)
    return rgb.convert("RGBA")


def eye_overlay(
    im: Image.Image, eye: tuple[int, int, int, int, int], center: tuple[int, int]
) -> tuple[Image.Image, tuple[int, int]]:
    cx, cy, rx, ry, _ = eye
    x0, y0 = center[0] - CANVAS[0] // 2, center[1] - CANVAS[1] // 2
    pad = 6
    left, top = cx - rx - pad - x0, cy - ry - pad - y0
    right, bottom = cx + rx + pad - x0, cy + ry + pad - y0
    crop = im.crop((left, top, right, bottom))

    mask = Image.new("L", crop.size, 0)
    md = ImageDraw.Draw(mask)
    md.ellipse((pad, pad, crop.width - pad, crop.height - pad), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(1.1))
    crop.putalpha(mask)
    return crop, (left, top)


def main() -> None:
    plain = {
        "sleep": ("sleep.jpeg", None),
        "super-happy": ("suepr_happy.jpeg", None),
        "happy": ("happy.jpeg", "happy"),
        "crazy": ("crazy.jpeg", "crazy"),
    }

    for name, (source, key) in plain.items():
        full = to_canvas(transparent_source(SRC / source), CENTERS[name])
        save(full, f"avatar-{name}.webp")
        if not key:
            continue

        eyes = EYES[key]
        base = to_canvas(fill_eyes(transparent_source(SRC / source), eyes), CENTERS[key])
        # Ponechat stejnou průhlednost jako u celého obrázku.
        base.putalpha(full.getchannel("A"))
        save(base, f"avatar-{name}-body.webp")
        for side, eye in zip(("left", "right"), eyes):
            overlay, _ = eye_overlay(full, eye, CENTERS[key])
            save_part(overlay, f"avatar-{name}-eye-{side}.webp")

    print("Hotovo:", ", ".join(sorted(p.name for p in OUT.glob("avatar-*.webp"))))


if __name__ == "__main__":
    main()
