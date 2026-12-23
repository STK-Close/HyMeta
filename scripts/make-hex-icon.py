# Draws the HyMeta app icon, "Hex on gold" (approved by Jade on 2026-12-23), and saves every size the web and Apple need.
# Hex's head is cut from her approved waving pose (promo/hex/hex-wave.png), without the arm and coat, given a thin
# night-blue edge so her green face stands off the gold, and set on the gold tile with its darker bottom band.
# Run through `node scripts/make-icons.js`, which also writes web/icon.svg and copies everything into the brand kit.
# Uses Pillow, as scripts/place-art.py does. Same input, same Pillow, same bytes out.
import base64, io, os
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
S = 1024
GOLD, GOLD_DEEP, NIGHT = (242, 185, 75), (224, 164, 49), (14, 18, 35)  # #f2b94b, #e0a431, #0e1223
BAND_Y = 860  # the darker band runs from here to the bottom, as on the earlier icon


def head():
    """Hex's head and ears, cut out of the waving pose: the face, the hair, the right ear and a wisp of hair."""
    src = Image.open(os.path.join(ROOT, "promo/hex/hex-wave.png")).convert("RGBA")
    m = Image.new("L", src.size, 0)
    d = ImageDraw.Draw(m)
    d.ellipse((256, 225, 638, 556), fill=255)
    d.polygon([(205, 215), (215, 150), (300, 60), (390, 30), (470, 25), (540, 0), (600, 40), (690, 110), (725, 190),
               (690, 300), (640, 340), (600, 470), (560, 470), (300, 330), (250, 320)], fill=255)
    d.polygon([(600, 330), (700, 250), (812, 185), (790, 250), (720, 360), (660, 420), (615, 440)], fill=255)
    d.polygon([(600, 420), (650, 410), (660, 520), (600, 520)], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(1.5))
    a = ImageChops.multiply(src.getchannel("A"), m).filter(ImageFilter.MinFilter(3))  # trims the cut's soft halo
    out = src.copy()
    out.putalpha(a)
    return out.crop(a.point(lambda v: 255 if v > 20 else 0).getbbox())


def edged(art, pad=24, width=10):
    """Adds room round the art, then a night-blue edge of `width` pixels behind it."""
    c = Image.new("RGBA", (art.width + 2 * pad, art.height + 2 * pad), (0, 0, 0, 0))
    c.alpha_composite(art, (pad, pad))
    a = c.getchannel("A").point(lambda v: 255 if v > 60 else 0)
    ring = a.filter(ImageFilter.MaxFilter(width * 2 + 1)).filter(ImageFilter.GaussianBlur(1))
    out = Image.new("RGBA", c.size, NIGHT + (0,))
    out.putalpha(ring)
    out.alpha_composite(c)
    return out


def icon():
    art = edged(head())
    w = 870
    h = round(art.height * w / art.width)
    art = art.resize((w, h), Image.LANCZOS)
    tile = Image.new("RGBA", (S, S), GOLD + (255,))
    ImageDraw.Draw(tile).rectangle((0, BAND_Y, S, S), fill=GOLD_DEEP + (255,))
    tile.alpha_composite(art, (round(S * 0.52 - w / 2), round(S * 0.49 - h / 2)))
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
