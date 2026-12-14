"""Renders the home page's demo (README: Media and icons): python3 render.py <work folder> [peek].
The short demo: the console as filmed, full frame (no camera moves), with the custom cursor and click rings."""
import json, math, os, subprocess, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cursor import sprite, paste

W, H, FPS = 1920, 1200, 30
K = W / 1280                      # output px per CSS px
CUR_SCALE = 0.32
RING = (196, 163, 43)             # BGR of #2BA3C4
WORK = sys.argv[1] if len(sys.argv) > 1 else '/tmp/corantic-demo'
EV = json.load(open(os.path.join(WORK, 'events.json')))
SPR, TIP = sprite()
OUT = WORK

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
            self.cache = {path: cv2.resize(cv2.imread(path), (W, H), interpolation=cv2.INTER_AREA)}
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
            cv2.circle(ov, (int(round(px)), int(round(py))), int(round(7 + 32 * ease(u))), RING, 3, cv2.LINE_AA)
            a = 0.55 * (1 - u) ** 1.6
            cv2.addWeighted(ov, a, out, 1 - a, 0, out)
        if -0.06 <= d <= 0.16:
            press = min(press, 1 - 0.16 * math.sin(math.pi * (d + 0.06) / 0.22))
    paste(out, SPR, TIP, px, py, CUR_SCALE * press)
    return out

def encode(path, frames):
    tmp = path[:-4] + '.part.mp4'
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS),
                           '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p',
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
    if sys.argv[2:3] == ['peek']:
        for name, sc, st, t in [('A', A, sA, 2.2), ('A', A, sA, 4.4), ('B', B, sB, B['clicks'][1] + 0.2),
                                ('B', B, sB, B['clicks'][4] + 0.1), ('B', B, sB, B['clicks'][5] - 0.5), ('B', B, sB, B['length'] - 0.6)]:
            cv2.imwrite(f'{WORK}/peek-{name}-{t:.1f}.jpg', cv2.resize(frame(sc, st, t), (960, 600), interpolation=cv2.INTER_AREA))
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
    na = encode(f'{OUT}/sceneA.mp4', scene_A())
    nb = encode(f'{OUT}/sceneB.mp4', scene_B())
    open(f'{OUT}/list.txt', 'w').write(f"file '{OUT}/sceneA.mp4'\nfile '{OUT}/sceneB.mp4'\n")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{OUT}/list.txt', '-c', 'copy',
                    '-movflags', '+faststart', f'{OUT}/demo.part.mp4'], check=True)
    os.replace(f'{OUT}/demo.part.mp4', f'{OUT}/demo.mp4')
    print('frames', na, nb, 'seconds', round((na + nb) / FPS, 2), 'bytes', os.path.getsize(f'{OUT}/demo.mp4'))
