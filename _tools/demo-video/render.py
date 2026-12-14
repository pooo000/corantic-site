"""Renders the home page's demo (README: Media and icons): python3 render.py <work folder> [peek] [--width=N] [--crf=N].
The short demo: the console as filmed, full frame (no camera moves), with the custom cursor and click rings.
--width sets the frame, 16:10: 1920 by default (demo.mp4, from the 2x take), 3456 for demo-2160p.mp4 (from the 2.7x
take, so every pixel is filmed, none stretched). The cursor and its rings keep the same size on screen at any width.
peek draws a few full-size frames to look at first."""
import json, math, os, subprocess, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cursor import sprite, paste

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
OPTS = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
W = int(OPTS.get('width', 1920))
H = W * 10 // 16
FPS, CRF = 30, int(OPTS.get('crf', 23))
K = W / 1280                      # output px per CSS px
S = W / 1920                      # the cursor and rings were drawn for 1920 wide
CUR_SCALE = 0.32 * S
RING = (196, 163, 43)             # BGR of #2BA3C4
WORK = ARGS[0] if ARGS else '/tmp/corantic-demo'
EV = json.load(open(os.path.join(WORK, 'events.json')))
SPR, TIP = sprite()
OUT = WORK
NAME = 'demo' if W == 1920 else f'demo-{H}p'

def ease(u):
    u = min(1.0, max(0.0, u))
    return 4 * u ** 3 if u < .5 else 1 - (-2 * u + 2) ** 3 / 2

def pointer(sc, t):
    x, y = sc['start']
    for t0, t1, xa, ya, xb, yb in sc['moves']:
        if t < t0:
            return x, y
        if t <= t1:
            u = ease((t - t0) / (t1 - t0))
            dx, dy = xb - xa, yb - ya
            mx, my = (xa + xb) / 2 - dy * 0.07, (ya + yb) / 2 + dx * 0.07
            return ((1 - u) ** 2 * xa + 2 * (1 - u) * u * mx + u ** 2 * xb,
                    (1 - u) ** 2 * ya + 2 * (1 - u) * u * my + u ** 2 * yb)
        x, y = xb, yb
    return x, y

class Stills:
    def __init__(self, stills):
        self.stills, self.cache = stills, {}
    def at(self, t):
        path = self.stills[0][1]
        for ts, p in self.stills:
            if ts <= t + 1e-6:
                path = p
        if path not in self.cache:
            im = cv2.imread(path)
            if im.shape[:2] != (H, W):
                im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
            self.cache = {path: im}
        return self.cache[path]

def frame(sc, st, t):
    out = st.at(t).copy()
    px, py = [v * K for v in pointer(sc, t)]
    press = 1.0
    for tc in sc['clicks']:
        d = t - tc
        if 0 <= d <= 0.5:
            u = d / 0.5
            ov = out.copy()
            r = (7 + 32 * ease(u)) * S        # 4 fractional bits: the ring stays centred on the tip at any width
            cv2.circle(ov, (int(round(px * 16)), int(round(py * 16))), int(round(r * 16)), RING, max(1, round(3 * S)), cv2.LINE_AA, 4)
            a = 0.55 * (1 - u) ** 1.6
            cv2.addWeighted(ov, a, out, 1 - a, 0, out)
        if -0.06 <= d <= 0.16:
            press = min(press, 1 - 0.16 * math.sin(math.pi * (d + 0.06) / 0.22))
    paste(out, SPR, TIP, px, py, CUR_SCALE * press)
    return out

def encode(path, frames):
    tmp = path[:-4] + '.part.mp4'
    level = ['-level:v', '5.1'] if W > 1920 else []    # 3456 x 2160 at 30 fps fits High 5.1, which every decoder plays
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS),
                           '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(CRF), *level, '-pix_fmt', 'yuv420p',
                           '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
    n = 0
    for f in frames:
        ff.stdin.write(f.tobytes()); n += 1
    ff.stdin.close()
    if ff.wait() != 0:
        raise SystemExit('ffmpeg failed: ' + path)
    os.replace(tmp, path)
    return n

if __name__ == '__main__':
    A, B = EV['scenes']
    sA, sB = Stills(A['stills']), Stills(B['stills'])
    if ARGS[1:2] == ['peek']:
        for name, sc, st, t in [('A', A, sA, 2.2), ('A', A, sA, 4.4), ('B', B, sB, B['clicks'][1] + 0.2),
                                ('B', B, sB, B['clicks'][4] + 0.1), ('B', B, sB, B['clicks'][5] - 0.5), ('B', B, sB, B['length'] - 0.6)]:
            cv2.imwrite(f'{WORK}/peek-{W}-{name}-{t:.1f}.jpg', frame(sc, st, t), [cv2.IMWRITE_JPEG_QUALITY, 92])
        raise SystemExit
    LA, LB = A['length'], B['length']
    XIN, XOUT = 0.3, 0.4
    first_A, last_A = frame(A, sA, 0.0), frame(A, sA, LA)
    def scene_A():
        for i in range(int(round(LA * FPS))):
            yield frame(A, sA, i / FPS)
    def scene_B():
        for i in range(int(round(LB * FPS))):
            t = i / FPS
            f = frame(B, sB, t)
            if t < XIN:
                u = ease(t / XIN); f = cv2.addWeighted(f, u, last_A, 1 - u, 0)
            if t > LB - XOUT:
                u = ease((t - (LB - XOUT)) / XOUT); f = cv2.addWeighted(first_A, u, f, 1 - u, 0)
            yield f
    os.makedirs(OUT, exist_ok=True)
    na = encode(f'{OUT}/{NAME}-sceneA.mp4', scene_A())
    nb = encode(f'{OUT}/{NAME}-sceneB.mp4', scene_B())
    open(f'{OUT}/{NAME}-list.txt', 'w').write(f"file '{OUT}/{NAME}-sceneA.mp4'\nfile '{OUT}/{NAME}-sceneB.mp4'\n")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{OUT}/{NAME}-list.txt', '-c', 'copy',
                    '-movflags', '+faststart', f'{OUT}/{NAME}.part.mp4'], check=True)
    os.replace(f'{OUT}/{NAME}.part.mp4', f'{OUT}/{NAME}.mp4')
    print('frames', na, nb, 'seconds', round((na + nb) / FPS, 2), 'bytes', os.path.getsize(f'{OUT}/{NAME}.mp4'), f'{W}x{H}')
