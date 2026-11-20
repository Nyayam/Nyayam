# Turn the downloaded originals (raw/<key>/...) into the homepage's images. Only resizing, cropping and (for the
# photographs) conversion to greyscale; no retouching. Writes WebP files to the output directory given.
#   python -I process.py <out_dir> [preview]
import glob, os, sys
from PIL import Image, ImageOps

out = sys.argv[1]
preview = len(sys.argv) > 2
os.makedirs(out, exist_ok=True)

def src(key):
    return sorted(glob.glob(f'raw/{key}/*'))[0]

def save(im, name, width=None, q=78):
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = os.path.join(out, f'{name}.webp')
    im.save(path, 'WEBP', quality=q, method=6)
    print(f'{name}.webp {im.width}x{im.height} {os.path.getsize(path) // 1024} KB')

PHOTOS = {
    # key: (widths, crop box in the original's pixels or None)
    'dandi-1930': ([1400, 720], None),
    'ambedkar-portrait': ([1000, 640], None),
    'assembly-1946': ([1600, 800], None),
    'nehru-1946': ([640], None),
    'pledge-1947': ([597], None),
    'drafting-committee': ([800], None),
    'aizaz-rasul-1938': ([530], None),
    'ammu-swaminathan-1945': ([416], None),
    'committee-1949': ([606], None),
    'signing-1950': ([597], None),
}
for key, (widths, box) in PHOTOS.items():
    im = Image.open(src(key))
    im = ImageOps.exif_transpose(im).convert('L')  # all are black-and-white prints; some scans carry a colour cast
    if box:
        im = im.crop(box)
    for i, w in enumerate(widths):
        save(im, key if i == 0 else f'{key}-{w}', w)

# The calligraphed Constitution (World Digital Library scan, via Wikimedia Commons), pages rendered at 1920 px.
# Crops keep the illuminated frame and drop the book's edges; colour kept (the manuscript's own gold and ink).
MANUSCRIPT = {
    'manuscript-preamble': ('raw/manuscript-preamble/page7.jpg', (262, 288, 1598, 2088), [1336, 720]),
    'manuscript-signatures': ('raw/manuscript-signatures/page451.jpg', (408, 420, 1458, 1906), [1050, 600]),
    'manuscript-signatures-detail': ('raw/manuscript-signatures/page451.jpg', (590, 1290, 1340, 1880), [750]),
    'manuscript-colophon': ('raw/manuscript-colophon/page469.jpg', (600, 1335, 1450, 1605), [850]),
}
for name, (path, box, widths) in MANUSCRIPT.items():
    im = Image.open(path).convert('RGB').crop(box)
    for i, w in enumerate(widths):
        save(im, name if i == 0 else f'{name}-{w}', w, q=80)

# The Gazette of India Extraordinary, 26 February 1948 (the Draft Constitution; Government of India e-Gazette, the same
# file as on Wikimedia Commons). Its page images are 1-bit scans at about 300 dpi, extracted from the PDF unchanged
# (raw/gazette-1948/page<n>.png, n = PDF page index); cropped to the printed area, kept black and white.
GAZETTE = {
    'gazette-1948-title': ('page0', (130, 110, 1860, 2800), [1000, 600]),       # Gazette p. 127: the notice, the letter's opening
    'gazette-1948-signed': ('page9', (520, 1823, 1800, 2420), [900]),          # p. 136: para. 23 and "B. R. AMBEDKAR."
    'gazette-1948-preamble': ('page10', (180, 320, 1900, 2370), [1000, 600]),  # p. 137: the Draft's Preamble
    'gazette-1948-blank': ('page10', (470, 1730, 1830, 2100), [1000]),         # p. 137: the date left blank
}
for name, (page, box, widths) in GAZETTE.items():
    im = Image.open(f'raw/gazette-1948/{page}.png').convert('L').crop(box)
    for i, w in enumerate(widths):
        save(im, name if i == 0 else f'{name}-{w}', w, q=72)
