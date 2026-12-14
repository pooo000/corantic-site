"""The demo's cursor: a rounded arrowhead in corantic teal with a white rim and a soft shadow, drawn with cairo."""
import cairocffi as cairo, numpy as np, cv2

PTS = [(2.0, 2.0), (4.2, 21.5), (9.0, 16.0), (16.5, 16.8)]   # tip, left foot, notch, right wing (24-unit box)

def sprite(px=24 * 8, pad=12):
    """RGBA (premultiplied off) cursor at px per 24 units, with room for the shadow. Returns (img, tip_xy)."""
    k = px / 24
    W = H = int(px + 2 * pad * k / 4 + 4)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)
    ox, oy = pad * k / 8, pad * k / 8
    def path(dx=0, dy=0):
        ctx.new_path()
        ctx.move_to(ox + (PTS[0][0] + dx) * k, oy + (PTS[0][1] + dy) * k)
        for x, y in PTS[1:]:
            ctx.line_to(ox + (x + dx) * k, oy + (y + dy) * k)
        ctx.close_path()
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    # shadow: drawn, then blurred below
    path(0, 1.1)
    ctx.set_source_rgba(0, 0, 0, 0.34)
    ctx.set_line_width(2.6 * k)
    ctx.fill_preserve(); ctx.stroke()
    shadow = np.frombuffer(surf.get_data(), np.uint8).reshape(H, W, 4).copy()
    shadow = cv2.GaussianBlur(shadow, (0, 0), 1.6 * k)
    surf2 = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    c2 = cairo.Context(surf2)
    ctx = c2
    path()
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.set_source_rgba(1, 1, 1, 1)
    ctx.set_line_width(2.6 * k)
    ctx.stroke_preserve()
    g = cairo.LinearGradient(ox + 2 * k, oy + 2 * k, ox + 16 * k, oy + 20 * k)
    g.add_color_stop_rgb(0, 0x38 / 255, 0xB6 / 255, 0xD6 / 255)
    g.add_color_stop_rgb(1, 0x14 / 255, 0x6F / 255, 0x8C / 255)
    ctx.set_source(g)
    ctx.fill()
    top = np.frombuffer(surf2.get_data(), np.uint8).reshape(H, W, 4).copy()
    # composite top over shadow (both premultiplied BGRA)
    a = top[..., 3:4].astype(np.float32) / 255
    out = top.astype(np.float32) + shadow.astype(np.float32) * (1 - a)
    out = np.clip(out, 0, 255).astype(np.uint8)
    tip = (ox + PTS[0][0] * k, oy + PTS[0][1] * k)
    return out, tip   # premultiplied BGRA

def paste(frame, spr, tip, x, y, scale):
    """Composite the premultiplied BGRA sprite so its tip lands on (x, y) in frame, at scale (sprite px -> frame px)."""
    h, w = spr.shape[:2]
    sw, sh = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
    s = cv2.resize(spr, (sw, sh), interpolation=cv2.INTER_AREA)
    tx, ty = tip[0] * scale, tip[1] * scale
    x0, y0 = int(round(x - tx)), int(round(y - ty))
    H, W = frame.shape[:2]
    fx0, fy0, fx1, fy1 = max(0, x0), max(0, y0), min(W, x0 + sw), min(H, y0 + sh)
    if fx0 >= fx1 or fy0 >= fy1:
        return
    sub = s[fy0 - y0:fy1 - y0, fx0 - x0:fx1 - x0].astype(np.float32)
    a = sub[..., 3:4] / 255
    roi = frame[fy0:fy1, fx0:fx1].astype(np.float32)
    frame[fy0:fy1, fx0:fx1] = np.clip(sub[..., :3] + roi * (1 - a), 0, 255).astype(np.uint8)
