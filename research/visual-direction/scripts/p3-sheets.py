# P-3 study: pairs the two treatments side by side for each state (A left, B right), in colour and in greyscale.
# Greyscale is the colour-independence check: a state must still read from shape, position and text.
# Input: screenshots/p3/<state>-<width>-<style>.jpg (scripts/p3-study.mjs). Output: screenshots/p3/sheet-*.jpg.
import os
from PIL import Image, ImageDraw, ImageOps

DIR = os.path.join('screenshots', 'p3')
STATES = ['before', 'waiting', 'after', 'core', 'new', 'flat']
LABELS = {'strata': 'A  Waiting strata', 'held': 'B  Held apart'}


def sheet(state, width, grey):
    imgs = []
    for style in ('strata', 'held'):
        im = Image.open(os.path.join(DIR, f'{state}-{width}-{style}.jpg')).convert('RGB')
        if grey:
            im = ImageOps.grayscale(im).convert('RGB')
        imgs.append((style, im))
    w, h = imgs[0][1].size
    band = 34
    out = Image.new('RGB', (w * 2 + 16, h + band), 'white')
    d = ImageDraw.Draw(out)
    for i, (style, im) in enumerate(imgs):
        x = i * (w + 16)
        out.paste(im, (x, band))
        d.text((x + 8, 10), LABELS[style] + ('  (greyscale)' if grey else ''), fill='black')
    name = f'sheet-{state}-{width}{"-grey" if grey else ""}.jpg'
    if out.width > 2000:  # an overview: the single captures beside it keep full resolution
        out = out.resize((2000, round(out.height * 2000 / out.width)), Image.LANCZOS)
    out.save(os.path.join(DIR, name), quality=78)
    return name


for width in (1440, 375):
    for state in STATES:
        print(sheet(state, width, False))
        if width == 1440:
            print(sheet(state, width, True))
