"""Generate tasteful placeholder product images for demo seeding.

Self-contained (no network): draws a bento-style card in the Araz palette with
the product's initial and name, using Pillow. Returns a Django ContentFile
ready to hand to ``ImageField.save``.
"""
from io import BytesIO

from django.core.files.base import ContentFile
from PIL import Image, ImageDraw, ImageFont

# (background, foreground) pairs from the Araz design tokens.
PALETTE = [
    ('#2E4540', '#F4F5FA'),  # pine  / mist
    ('#408175', '#FFFFFF'),  # teal  / white
    ('#B5B9F0', '#0B0909'),  # peri  / ink
    ('#0B0909', '#B5B9F0'),  # ink   / peri
]

_FONT_PATHS = [
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
]


def _font(size):
    for path in _FONT_PATHS:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


def _wrap(draw, text, font, max_width):
    words = text.split()
    lines, line = [], ''
    for w in words:
        trial = f'{line} {w}'.strip()
        if draw.textlength(trial, font=font) <= max_width:
            line = trial
        else:
            if line:
                lines.append(line)
            line = w
    if line:
        lines.append(line)
    return lines


def make_product_image(name, vendor_name, idx, size=800):
    bg, fg = PALETTE[idx % len(PALETTE)]
    img = Image.new('RGB', (size, size), bg)
    draw = ImageDraw.Draw(img)

    # Soft accent panel behind the initial.
    margin = 70
    draw.rounded_rectangle(
        [margin, margin, size - margin, size - margin],
        radius=48, outline=fg, width=3,
    )

    # Vendor label, top-left.
    vfont = _font(30)
    draw.text((margin + 34, margin + 30), vendor_name.upper(), font=vfont, fill=fg)

    # Big product initial, centred.
    initial = (name.strip()[:1] or '?').upper()
    ifont = _font(340)
    ibox = draw.textbbox((0, 0), initial, font=ifont)
    iw, ih = ibox[2] - ibox[0], ibox[3] - ibox[1]
    draw.text(
        ((size - iw) / 2 - ibox[0], (size - ih) / 2 - ibox[1] - 40),
        initial, font=ifont, fill=fg,
    )

    # Product name, wrapped near the bottom.
    nfont = _font(46)
    lines = _wrap(draw, name, nfont, size - 2 * margin - 68)[:2]
    y = size - margin - 60 - (len(lines) - 1) * 54
    for ln in lines:
        draw.text((margin + 34, y), ln, font=nfont, fill=fg)
        y += 54

    buf = BytesIO()
    img.save(buf, format='PNG')
    return ContentFile(buf.getvalue())
