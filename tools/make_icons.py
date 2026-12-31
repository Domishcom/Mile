#!/usr/bin/env python3
"""Generuje ikony PNG dla Mile (bez zewnętrznych bibliotek).

Rysunek: ciemne tło z poświatą, gradientowy pierścień (fiolet -> błękit)
z małą przerwą u góry po prawej i biały znak ✓ w środku.
Uruchomienie: python3 tools/make_icons.py
"""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "icons")


def clamp(x, lo=0.0, hi=1.0):
    return lo if x < lo else hi if x > hi else x


def mix(c1, c2, t):
    t = clamp(t)
    return (
        c1[0] + (c2[0] - c1[0]) * t,
        c1[1] + (c2[1] - c1[1]) * t,
        c1[2] + (c2[2] - c1[2]) * t,
    )


def gradient3(stops, t):
    t = clamp(t)
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]
        p1, c1 = stops[i + 1]
        if t <= p1:
            return mix(c0, c1, (t - p0) / (p1 - p0) if p1 > p0 else 0.0)
    return stops[-1][1]


# --- geometria w przestrzeni 512 x 512 ---

CX, CY = 256.0, 256.0
RING_R = 148.0
RING_HALF = 23.0
ARC_START = math.radians(-20.0)
ARC_SWEEP = math.radians(310.0)

CHECK = [(186.0, 262.0), (236.0, 312.0), (330.0, 204.0)]
CHECK_HALF = 21.0

RING_STOPS = [
    (0.0, (155, 123, 255)),
    (0.45, (92, 132, 255)),
    (0.75, (52, 180, 250)),
    (1.0, (34, 211, 238)),
]


def seg_dist(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    t = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy))
    dx = wx - vx * t
    dy = wy - vy * t
    return math.hypot(dx, dy)


def ring_angle_and_dist(px, py):
    dx, dy = px - CX, py - CY
    dist = math.hypot(dx, dy)
    ang = math.atan2(dy, dx)
    delta = (ang - ARC_START) % (2.0 * math.pi)
    if delta <= ARC_SWEEP:
        return delta, abs(dist - RING_R)
    # najbliższy koniec łuku (zaokrąglone zakończenia)
    e0 = (CX + RING_R * math.cos(ARC_START), CY + RING_R * math.sin(ARC_START))
    a1 = ARC_START + ARC_SWEEP
    e1 = (CX + RING_R * math.cos(a1), CY + RING_R * math.sin(a1))
    d0 = math.hypot(px - e0[0], py - e0[1])
    d1 = math.hypot(px - e1[0], py - e1[1])
    if d0 <= d1:
        return 0.0, d0
    return ARC_SWEEP, d1


def pixel(x, y, scale):
    """Zwraca (r, g, b) dla punktu (x, y) w pikselach obrazu o danym rozmiarze."""
    # współrzędne w przestrzeni 512
    ux, uy = x / scale, y / scale

    # tło: ukośny gradient + delikatna poświata za pierścieniem
    tb = clamp((ux + uy) / 1024.0)
    bg = mix((27, 32, 70), (10, 12, 21), tb)
    glow_d = math.hypot(ux - 256.0, uy - 250.0) / 330.0
    glow = max(0.0, 1.0 - glow_d)
    glow = glow * glow * 0.30
    bg = mix(bg, (110, 92, 255), glow)
    # druga, chłodna poświata w prawym dolnym rogu
    glow2_d = math.hypot(ux - 430.0, uy - 440.0) / 300.0
    glow2 = max(0.0, 1.0 - glow2_d)
    glow2 = glow2 * glow2 * 0.14
    bg = mix(bg, (34, 211, 238), glow2)

    r, g, b = bg

    # pierścień
    delta, dist = ring_angle_and_dist(ux, uy)
    d_ring = dist - RING_HALF
    cov = clamp(0.5 - d_ring * scale)  # pokrycie piksela (antyaliasing)
    if cov > 0.0:
        c = gradient3(RING_STOPS, delta / ARC_SWEEP)
        r = r + (c[0] - r) * cov
        g = g + (c[1] - g) * cov
        b = b + (c[2] - b) * cov

    # znak ✓
    d = min(
        seg_dist(ux, uy, CHECK[0][0], CHECK[0][1], CHECK[1][0], CHECK[1][1]),
        seg_dist(ux, uy, CHECK[1][0], CHECK[1][1], CHECK[2][0], CHECK[2][1]),
    ) - CHECK_HALF
    cov = clamp(0.5 - d * scale)
    if cov > 0.0:
        c = (246.0, 247.0, 255.0)
        r = r + (c[0] - r) * cov
        g = g + (c[1] - g) * cov
        b = b + (c[2] - b) * cov

    return (int(round(clamp(r, 0, 255))), int(round(clamp(g, 0, 255))), int(round(clamp(b, 0, 255))))


def render(size):
    scale = size / 512.0
    rows = []
    for y in range(size):
        row = bytearray([0])  # filtr PNG: None
        for x in range(size):
            r, g, b = pixel(x + 0.5, y + 0.5, scale)
            row += bytes((r, g, b))
        rows.append(bytes(row))
    raw = b"".join(rows)
    return raw


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path, size):
    raw = render(size)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)  # 8 bitów, RGB
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", ihdr)
    png += chunk(b"IDAT", zlib.compress(raw, 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)
    print("zapisano", os.path.relpath(path, ROOT), size, "x", size)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for size, name in ((180, "icon-180.png"), (192, "icon-192.png"), (512, "icon-512.png")):
        write_png(os.path.join(OUT_DIR, name), size)


if __name__ == "__main__":
    main()
