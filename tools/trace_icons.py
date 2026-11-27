"""แปลงไอคอนสาขา (assets/icons/XXX.png ลายเส้นบนพื้นโปร่งใส) → เส้นทาง SVG ในกรอบ 24×24 → assets/js/icons.js

ใช้: python3 tools/trace_icons.py [รัศมีทำเส้นให้หนา px, ค่าเริ่มต้น 7]

- ตัดประกายดาวรอบไอคอนออก (เล็กเกินไปจะเห็นเป็นจุดรก ๆ ตอนไอคอนเล็ก) — ตำแหน่งอยู่ใน SPARKLES ด้านล่าง
- ทำเส้นให้หนาขึ้น (dilate) ให้ยังเห็นรูปทรงตอนไอคอนเล็กแค่ 12–16px
- ลากขอบเป็นรูปหลายเหลี่ยม (เฉพาะ M/L/Z) แล้วลดจุด (Ramer–Douglas–Peucker) — ใช้ fill-rule evenodd
ต้องการแค่ numpy + Pillow (ไม่ต้องติดตั้งอะไรเพิ่ม)
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets' / 'icons'
OUT = ROOT / 'assets' / 'js' / 'icons.js'
RADIUS = int(sys.argv[1]) if len(sys.argv) > 1 else 7
CODES = ['DGA', 'DGD', 'IGD', 'AFX', 'DEN']
# กึ่งกลางของประกายดาวรอบไอคอน (พิกัดในรูป 500×500) — ตัดออก
SPARKLES = {
    'AFX': [(371, 220), (176, 123)],
    'DEN': [(372, 276)],
    'DGA': [(169, 178), (308, 322)],
    'DGD': [(404, 251), (424, 324)],
    'IGD': [(204, 124), (436, 274)],
}


def components(m):
    H, W = m.shape
    lab = np.zeros((H, W), np.int32)
    n = 0
    out = []
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]:
            continue
        n += 1
        st = [(y, x)]
        lab[y, x] = n
        pts = []
        while st:
            cy, cx = st.pop()
            pts.append((cy, cx))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = cy + dy, cx + dx
                if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = n
                    st.append((ny, nx))
        out.append((n, pts))
    return lab, out


def clean(m, code):
    lab, comps = components(m)
    keep = np.zeros_like(m)
    for n, pts in comps:
        if len(pts) < 30:
            continue
        ys = [p[0] for p in pts]
        xs = [p[1] for p in pts]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        if any(abs(cx - sx) < 14 and abs(cy - sy) < 14 for sx, sy in SPARKLES.get(code, [])):
            continue
        keep[lab == n] = True
    return keep


def dilate(m, r):
    if r <= 0:
        return m
    H, W = m.shape
    p = np.pad(m, r)
    out = np.zeros_like(m)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r:
                out |= p[r + dy:r + dy + H, r + dx:r + dx + W]
    return out


def trace(m):
    """ขอบของพิกเซลที่อยู่ในรูป → วงปิด (ด้านในอยู่ทางขวาเสมอ: วงนอกตามเข็ม วงรูกลับด้าน)"""
    H, W = m.shape
    p = np.pad(m, 1)
    nxt = {}
    ys, xs = np.nonzero(m)
    for y, x in zip(ys.tolist(), xs.tolist()):
        py, px = y + 1, x + 1
        if not p[py - 1, px]:
            nxt.setdefault((x, y), []).append((x + 1, y))
        if not p[py, px + 1]:
            nxt.setdefault((x + 1, y), []).append((x + 1, y + 1))
        if not p[py + 1, px]:
            nxt.setdefault((x + 1, y + 1), []).append((x, y + 1))
        if not p[py, px - 1]:
            nxt.setdefault((x, y + 1), []).append((x, y))
    loops = []
    while nxt:
        start = next(iter(nxt))
        loop = [start]
        cur = start
        prev_dir = None
        while True:
            outs = nxt.get(cur)
            if not outs:
                break
            if len(outs) > 1 and prev_dir is not None:
                # มุมที่สองพื้นที่แตะกันแบบทแยง: เลี้ยวขวาก่อน (แยกเป็นสองชิ้น)
                def turn(o):
                    d = (o[0] - cur[0], o[1] - cur[1])
                    cross = prev_dir[0] * d[1] - prev_dir[1] * d[0]
                    return 0 if cross > 0 else 1 if cross == 0 else 2
                outs.sort(key=turn)
            o = outs.pop(0)
            if not outs:
                del nxt[cur]
            prev_dir = (o[0] - cur[0], o[1] - cur[1])
            cur = o
            if cur == start:
                break
            loop.append(cur)
        if len(loop) >= 4:
            loops.append(loop)
    return loops


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    a = np.array(pts, float)
    stack = [(0, len(a) - 1)]
    keep = np.zeros(len(a), bool)
    keep[0] = keep[-1] = True
    while stack:
        i, j = stack.pop()
        if j <= i + 1:
            continue
        seg = a[j] - a[i]
        L = np.hypot(*seg) or 1e-9
        r = a[i + 1:j] - a[i]
        d = np.abs(seg[0] * r[:, 1] - seg[1] * r[:, 0]) / L
        k = int(np.argmax(d))
        if d[k] > eps:
            keep[i + 1 + k] = True
            stack.append((i, i + 1 + k))
            stack.append((i + 1 + k, j))
    return [pts[i] for i in range(len(pts)) if keep[i]]


def closed_rdp(loop, eps):
    # แบ่งวงเป็นสองครึ่งที่จุดไกลสุด แล้วลดจุดแต่ละครึ่ง
    a = np.array(loop, float)
    far = int(np.argmax(np.hypot(*(a - a[0]).T)))
    first = rdp(loop[:far + 1], eps)
    second = rdp(loop[far:] + [loop[0]], eps)
    return first[:-1] + second[:-1]


def build(r, eps):
    icons = {}
    for code in CODES:
        rgba = np.array(Image.open(SRC / (code + '.png')).convert('RGBA'))
        m = rgba[:, :, 3] > 110
        m = dilate(clean(m, code), r)
        loops = [closed_rdp(l, eps) for l in trace(m)]
        loops = [l for l in loops if len(l) >= 3]
        xs = [p[0] for l in loops for p in l]
        ys = [p[1] for l in loops for p in l]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        s = 22.0 / max(x1 - x0, y1 - y0)
        ox = 12 - (x0 + x1) / 2 * s
        oy = 12 - (y0 + y1) / 2 * s
        f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')
        icons[code] = ''.join('M' + f(l[0][0] * s + ox) + ' ' + f(l[0][1] * s + oy) +
                              ''.join('L' + f(p[0] * s + ox) + ' ' + f(p[1] * s + oy) for p in l[1:]) + 'Z' for l in loops)
        print(code, 'r', r, len(loops), 'loops', len(icons[code]), 'chars')
    return icons


def main():
    bold = build(RADIUS, 1.4)
    fine = build(3, 0.9)
    OUT.write_text(
        '/*\n * Imagine City — ไอคอนของ 5 สาขา (ทีมออกแบบ 2026-11-21: AFX เปลวไฟ · DEN หมวกแม่มด · DGA คทา · DGD แผนที่สมบัติ · IGD จอยกับดาบ)\n'
        ' * สร้างอัตโนมัติจาก assets/icons/XXX.png ด้วย tools/trace_icons.py — ถ้าเปลี่ยนรูปไอคอน ให้วางไฟล์ใหม่ชื่อเดิม (PNG พื้นโปร่งใส) แล้วรัน:\n'
        ' *   python3 tools/trace_icons.py\n'
        ' * กรอบ 24×24 ใช้ fill-rule evenodd · bold = เส้นหนา (ไอคอนเล็ก: หยดสี บรรทัดตัวหนังสือ) · fine = เส้นละเอียด (ไอคอนใหญ่: การ์ด PNG ภาพบุคลิก)\n'
        ' * ใช้แทนรูปทรงสัญลักษณ์เดิม (วงกลม/สี่เหลี่ยม/สามเหลี่ยม/ข้าวหลามตัด/บวก) ทุกที่ที่สีของสาขามีความหมาย\n */\n'
        'window.IC_ICONS = ' + json.dumps({'bold': bold, 'fine': fine}, indent=1) + ';\n', encoding='utf-8')
    print('wrote', OUT)


if __name__ == '__main__':
    main()
