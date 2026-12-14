#!/usr/bin/env python3
"""Builds the site's photos from the original phone photos and clips (not kept in the repo).

    python3 tools/make-photos.py <folder with the originals> <work folder of tools/make-media.sh>

Originals are found by the number in their file name (23508 -> IMG_23508.jpg). Every output is
re-encoded from pixels only, so no EXIF / GPS metadata from the phone reaches the site.
Writes WebP images (two widths each) and og-promix-lc.jpg to public/assets/media.
"""
import glob, os, subprocess, sys
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

SRC, WORK = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', 'media')
os.makedirs(OUT, exist_ok=True)


def find(num, ext):
    hits = sorted(glob.glob(os.path.join(SRC, f'*{num}*.{ext}')))
    if not hits:
        sys.exit(f'missing original {num}.{ext}')
    return hits[0]


def photo(num):
    return ImageOps.exif_transpose(Image.open(find(num, 'jpg'))).convert('RGB')


def frame(num, t):
    path = os.path.join(WORK, f'frame-{num}-{t}.png')
    if not os.path.exists(path):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', find(num, 'mp4'),
                        '-frames:v', '1', path], check=True)
    return Image.open(path).convert('RGB')


def grade(im, contrast=1.06, color=1.08, auto=True):
    if auto:
        im = ImageOps.autocontrast(im, cutoff=0.3, preserve_tone=True)
    im = ImageEnhance.Contrast(im).enhance(contrast)
    return ImageEnhance.Color(im).enhance(color)


def save(im, name, widths):
    for w in widths:
        h = round(im.height * w / im.width)
        out = im.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.1, percent=55, threshold=2))
        out.save(os.path.join(OUT, f'{name}-{w}.webp'), 'WEBP', quality=80, method=6)
        print(f'{name}-{w}.webp', out.size)


WIDE = (800, 1600)

# Machine section: the G6025X PRO cabin with the control station (bottom cropped: keyboard, stickers).
save(grade(photo('23508').crop((279, 0, 2212, 1450))), 'machine-front', (720, 1440))
# Gallery: tall tile with the control station (no stickers), plus four landscape shots.
save(grade(photo('23510').crop((880, 175, 1880, 1545))), 'gallery-control', (560, 1100))
save(grade(photo('23517').crop((0, 130, 2212, 1605))), 'gallery-exchange', WIDE)
save(grade(frame('23501', 7.0).crop((490, 0, 3730, 2160)), auto=False), 'gallery-cutting', WIDE)
save(grade(frame('23496', 3.0).crop((300, 0, 3540, 2160)), auto=False), 'gallery-cabin', WIDE)
save(grade(frame('23503', 10.0).crop((600, 0, 3840, 2160)), auto=False), 'gallery-sparks', WIDE)

# Social preview (1200x630).
og = grade(frame('23501', 7.0).crop((0, 72, 3840, 2088)), auto=False).resize((1200, 630), Image.LANCZOS)
og.save(os.path.join(OUT, 'og-promix-lc.jpg'), 'JPEG', quality=84, optimize=True, progressive=True)

# Video posters (frames written by tools/make-media.sh).
for name in ('hero', 'showreel'):
    p = os.path.join(WORK, f'{name}-poster.jpg')
    if os.path.exists(p):
        Image.open(p).convert('RGB').save(os.path.join(OUT, f'{name}-poster.webp'), 'WEBP', quality=72, method=6)
        print(f'{name}-poster.webp')
