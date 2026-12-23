# Draws the HyMeta app icon, "Hex on gold" (approved by Jade on 2026-12-23), and saves every size the web and Apple need.
# Hex's head is cut from her approved waving pose (promo/hex/hex-wave.png), without the arm and coat (her left ear,
# hidden by the arm in the pose, is her right ear mirrored), given a thin
# night-blue edge so her green face stands off the gold, and set on the gold tile with its darker bottom band.
# Run through `node scripts/make-icons.js`, which also writes web/icon.svg and copies everything into the brand kit.
# Uses Pillow, as scripts/place-art.py does. Same input, same Pillow, same bytes out.
import base64, io, os
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
S = 1024
GOLD, GOLD_DEEP, NIGHT = (242, 185, 75), (224, 164, 49), (14, 18, 35)  # #f2b94b, #e0a431, #0e1223
BAND_Y = 860  # the darker band runs from here to the bottom, as on the earlier icon


UP = 2  # the cut is smoothed at twice the pose's size, so its edges come out round, not stair-stepped
FACE_X = 447  # the middle of Hex's face in the pose, the line the right ear is mirrored across
JAW = [(250, 470), (300, 497), (330, 512), (360, 530), (400, 548), (440, 552), (480, 544), (520, 530), (560, 512),
       (590, 497), (645, 470)]  # her jawline in the pose, measured; below it are her neck and coat


def curve(pts, steps=12):
    """A smooth line through the points (Catmull-Rom), so the cut along her jaw is round, not angular."""
    out, p = [], [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(p) - 2):
        for t in (j / steps for j in range(steps)):
            out.append(tuple(0.5 * (2 * p[i][k] + (-p[i - 1][k] + p[i + 1][k]) * t + (2 * p[i - 1][k] - 5 * p[i][k] + 4 * p[i + 1][k] - p[i + 2][k]) * t * t
                                    + (-p[i - 1][k] + 3 * p[i][k] - 3 * p[i + 1][k] + p[i + 2][k]) * t ** 3) for k in (0, 1)))
    return out + [pts[-1]]


def inside_face(x, y):
    return ((x - 447) / 191) ** 2 + ((y - 390.5) / 165.5) ** 2 <= 1  # the face ellipse below


def smooth(a, blur):
    """Rounds off a hard, stair-stepped edge: blur it, then sharpen it back to a thin, anti-aliased edge."""
    return a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: max(0, min(255, round((v - 128) * 3 + 128))))


def head():
    """Hex's head cut out of the waving pose: face, hair and right ear. The left ear is hidden behind her raised arm
    in the pose, so it is the right ear mirrored, set behind the head where the left ear sits."""
    src = Image.open(os.path.join(ROOT, "promo/hex/hex-wave.png")).convert("RGBA")
    m = Image.new("L", src.size, 0)
    d = ImageDraw.Draw(m)
    d.ellipse((256, 225, 638, 556), fill=255)
    d.polygon([(205, 215), (215, 150), (300, 60), (390, 30), (470, 25), (540, 0), (600, 40), (690, 110), (725, 190),
               (690, 300), (640, 340), (600, 470), (560, 470), (300, 330), (250, 320)], fill=255)
    d.polygon(curve(JAW) + [(645, 620), (250, 620)], fill=0)
    # Two leftovers the outline above still catches, removed by colour: the green tip of the real left ear peeking out
    # beside her hair (left of the face), and the pink-purple wisp of hair below her right ear (it has blue in it,
    # unlike her cheek's blush).
    px, mp = src.load(), m.load()
    for y in range(src.height):
        for x in range(src.width):
            r, g, b, _ = px[x, y]
            if mp[x, y] and ((x < 300 and y > 150 and g > r and not inside_face(x, y)) or (x > 560 and y > 400 and r > g + 30 and b > g + 10)):
                mp[x, y] = 0
    # The right ear alone: everything inside a loose outline round it that is not her pink hair. Its base runs under
    # the face, which hides the seam once the face is laid on top.
    ear = Image.new("L", src.size, 0)
    ImageDraw.Draw(ear).polygon([(560, 330), (660, 220), (814, 140), (814, 280), (720, 370), (650, 405), (560, 430)], fill=255)
    ep = ear.load()
    for y in range(src.height):
        for x in range(src.width):
            r, g, b, _ = px[x, y]
            if ep[x, y] and r > g + 30:
                ep[x, y] = 0
    a = src.getchannel("A")
    face = src.copy()
    face.putalpha(ImageChops.multiply(a, m))
    right = src.copy()
    right.putalpha(ImageChops.multiply(a, ear))
    left = right.transpose(Image.FLIP_LEFT_RIGHT)  # mirrored across the pose's middle, then moved to the face's middle
    out = Image.new("RGBA", (src.width + 400, src.height), (0, 0, 0, 0))
    out.alpha_composite(left, (200 + 2 * FACE_X - src.width, 0))
    out.alpha_composite(right, (200, 0))
    out.alpha_composite(face, (200, 0))
    big = out.convert("RGBa").resize((out.width * UP, out.height * UP), Image.LANCZOS).convert("RGBA")
    big.putalpha(smooth(big.getchannel("A"), 1.6 * UP))
    return big.crop(big.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox())


def edged(art, pad=24 * UP, width=10 * UP):
    """Adds room round the art, then a night-blue edge about `width` pixels wide behind it, rounded and anti-aliased."""
    c = Image.new("RGBA", (art.width + 2 * pad, art.height + 2 * pad), (0, 0, 0, 0))
    c.alpha_composite(art, (pad, pad))
    grown = c.getchannel("A").filter(ImageFilter.GaussianBlur(width * 0.6))
    ring = grown.point(lambda v: max(0, min(255, round((v - 12) * 14))))
    out = Image.new("RGBA", c.size, NIGHT + (0,))
    out.putalpha(ring)
    out.alpha_composite(c)
    return out


def icon():
    art = edged(head())
    # Fit the art in a box that leaves a gap above the darker band, so her chin never touches it.
    box_w, box_h, bottom = 880, 800, BAND_Y - 26
    k = min(box_w / art.width, box_h / art.height)
    w, h = round(art.width * k), round(art.height * k)
    art = art.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")
    tile = Image.new("RGBA", (S, S), GOLD + (255,))
    ImageDraw.Draw(tile).rectangle((0, BAND_Y, S, S), fill=GOLD_DEEP + (255,))
    tile.alpha_composite(art, (round(S / 2 - w / 2), bottom - h))
    return tile.convert("RGB")  # opaque: Apple refuses icons with transparency


if __name__ == "__main__":
    big = icon()
    big.save(os.path.join(ROOT, "store/app-icon-1024.png"), optimize=True)
    for f, n in [("web/icon-512.png", 512), ("web/icon-192.png", 192), ("web/apple-touch-icon.png", 180),
                 ("web/favicon-32.png", 32)]:
        big.resize((n, n), Image.LANCZOS).save(os.path.join(ROOT, f), optimize=True)
    # web/icon.svg, the browser tab icon: the same picture at 128 pixels inside an SVG, so every page's
    # <link rel="icon" href="/icon.svg"> keeps working. 128 is sharp in a tab even on a 3x screen.
    buf = io.BytesIO()
    big.resize((128, 128), Image.LANCZOS).save(buf, "PNG", optimize=True)
    data = base64.b64encode(buf.getvalue()).decode("ascii")
    with open(os.path.join(ROOT, "web/icon.svg"), "w") as f:
        f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">'
                '<image width="128" height="128" href="data:image/png;base64,' + data + '"/></svg>\n')
