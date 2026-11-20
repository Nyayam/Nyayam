# How src/landing/img/sarnath-lion-capital*.webp were made from the Commons photograph (IMAGE_PROVENANCE.md,
# `sarnath-lion-capital`). A one-off developer tool, kept as the record; not part of the build or the runtime.
#
#   python lion_capital_cutout.py Sarnath_capital.jpg OUT_DIR [INSET=1.0]   (needs numpy, scipy, pillow)
#
# A shaped crop along the object's outline, and nothing else: 1) a hand-traced outline (in 560x1000 units),
# 2) snapped to the photograph's own edges by a graph cut in a narrow band, 3) refined again at twice that size,
# 4) an alpha edge inset by INSET pixels with a short ramp, so no wall shows at the rim, 5) cropped to the object,
# its base flat where the lotus meets its plinth, resized and written as RGBA WebP. Pixels inside the outline are
# the photograph's own: nothing is retouched, recoloured or painted in.
import os
import sys
import time

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import breadth_first_order, maximum_flow

src, out = sys.argv[1], sys.argv[2]
OUTLINE = [(222,22),(250,15),(280,15),(308,18),(330,26),(344,45),(349,72),(352,96),(380,87),(402,77),(418,70),(430,70),
 (445,80),(465,100),(477,117),(487,133),(497,148),(500,162),(493,172),(480,177),(468,182),(455,188),(437,200),(431,222),
 (434,250),(440,300),(435,318),(425,345),(412,358),(410,380),(408,420),(405,450),(410,480),(415,500),(440,515),(452,530),
 (465,545),(470,570),(470,600),(470,640),(465,660),(458,675),(440,690),(400,700),(397,720),(405,742),(426,757),(433,785),
 (435,800),(430,830),(425,850),(420,880),(425,900),(440,915),(445,925),(437,940),(425,952),(125,952),(115,945),(102,930),
 (107,915),(125,900),(135,880),(127,850),(119,825),(118,800),(120,770),(135,752),(166,735),(166,712),(117,700),(115,684),
 (100,672),(85,660),(80,640),(80,600),(82,560),(90,545),(102,535),(107,518),(125,505),(140,500),(148,480),(145,440),
 (141,400),(139,360),(135,340),(122,325),(118,300),(113,270),(116,250),(121,230),(118,212),(110,204),(95,206),(78,197),
 (66,190),(57,177),(62,166),(52,160),(50,150),(57,142),(70,130),(75,115),(87,107),(100,95),(107,75),(115,65),(124,61),
 (145,70),(170,82),(190,92),(205,100),(208,70),(210,45),(215,30)]
# The drum's carved left side: the deep shadows between its ridges are stone, not background.
DRUM_LEFT = [(100,546),(88,552),(82,560),(81,600),(76,608),(74,620),(73,650),(76,656),(88,662),(92,676),(110,682),(115,546)]
BASE = 946  # the lotus rim meets its plinth here (560x1000 units)


def poly(points, W, H, k):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in points], fill=255)
    return np.asarray(m) > 0


def snap(a, hard_fg, hard_bg, lam, S=30.0):
    """Graph cut over the unknown pixels only; fixed pixels enter as neighbours."""
    H, W = hard_fg.shape
    unk = ~(hard_fg | hard_bg)

    def local_mean(mask, sigma):
        w = ndi.gaussian_filter(mask.astype(np.float32), sigma)
        mu = np.stack([ndi.gaussian_filter(a[..., c] * mask, sigma) for c in range(3)], -1)
        return mu / np.maximum(w, 1e-6)[..., None]

    ring = ndi.binary_dilation(unk, iterations=10)
    sig = 6 * W / 560
    mu_f = local_mean(hard_fg & ring, sig)
    mu_b = local_mean(hard_bg & ring, sig)
    df = ((a - mu_f) ** 2).sum(-1)
    db = ((a - mu_b) ** 2).sum(-1)
    pf = 0.15 + 0.7 * db / np.maximum(df + db, 1e-6)
    cfg = -np.log(pf) * S       # paid if the pixel is the object
    cbg = -np.log(1 - pf) * S   # paid if it is the wall
    node = -np.ones((H, W), np.int64)
    n = int(unk.sum())
    node[unk] = np.arange(n)
    s, t = n, n + 1
    rows, cols, caps = [], [], []
    add_bg = np.zeros((H, W))
    add_fg = np.zeros((H, W))
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        ys, yd = slice(0, H - dy), slice(dy, H)
        xs, xd = (slice(0, W - dx), slice(dx, W)) if dx >= 0 else (slice(-dx, W), slice(0, W + dx))
        dd = ((a[ys, xs] - a[yd, xd]) ** 2).sum(2)
        w = lam * np.exp(-dd / (2 * np.mean(dd) + 1e-9)) / np.hypot(dy, dx)
        u, v = node[ys, xs], node[yd, xd]
        uu, vu = unk[ys, xs], unk[yd, xd]
        both = uu & vu
        rows += [u[both], v[both]]
        cols += [v[both], u[both]]
        caps += [w[both], w[both]]
        # an unknown pixel beside a fixed one pays w if it takes the other label
        fu = uu & ~vu
        add_bg[ys, xs] += np.where(hard_fg[yd, xd] & fu, w, 0)
        add_fg[ys, xs] += np.where(hard_bg[yd, xd] & fu, w, 0)
        fv = vu & ~uu
        add_bg[yd, xd] += np.where(hard_fg[ys, xs] & fv, w, 0)
        add_fg[yd, xd] += np.where(hard_bg[ys, xs] & fv, w, 0)
    cbg = cbg + add_bg
    cfg = cfg + add_fg
    idx = node[unk]
    rows += [np.full(n, s), idx]
    cols += [idx, np.full(n, t)]
    caps += [cbg[unk], cfg[unk]]
    cap = np.round(np.concatenate(caps) * 10).astype(np.int32)
    G = csr_matrix((cap, (np.concatenate(rows), np.concatenate(cols))), shape=(n + 2, n + 2))
    t0 = time.time()
    res = maximum_flow(G, s, t, method='dinic')
    Rz = (G - res.flow).tocsr()
    Rz.data[Rz.data < 0] = 0
    Rz.eliminate_zeros()
    reach = np.zeros(n + 2, bool)
    reach[breadth_first_order(Rz, s, directed=True, return_predecessors=False)] = True
    fg = hard_fg.copy()
    fg[unk] = reach[:n]
    print(f'  cut {W}x{H}: {n} unknown px, {time.time() - t0:.1f}s')
    return fg


def tidy(fg, base_row):
    fg = ndi.binary_fill_holes(fg)
    fg[base_row:] = False
    lb, n = ndi.label(fg)
    sizes = ndi.sum(fg, lb, range(1, n + 1))
    return lb == (1 + int(np.argmax(sizes)))


full = Image.open(src).convert('RGB')
# level 1
W1, H1 = 560, 1000
a1 = np.asarray(full.resize((W1, H1), Image.LANCZOS)).astype(np.float32) / 255
inside = poly(OUTLINE, W1, H1, 1)
sd = np.where(inside, -ndi.distance_transform_edt(inside), ndi.distance_transform_edt(~inside))
dl1 = poly(DRUM_LEFT, W1, H1, 1)
fg1 = tidy(snap(a1, (sd < -9) | dl1, (sd > 9) & ~dl1, 80), BASE)
np.save(f'{out}/fg_level1.npy', fg1)
# level 2 (twice the size), in a band around the first answer
K = 2
W2, H2 = W1 * K, H1 * K
a2 = np.asarray(full.resize((W2, H2), Image.LANCZOS)).astype(np.float32) / 255
up = np.asarray(Image.fromarray(fg1.astype(np.uint8) * 255).resize((W2, H2), Image.BILINEAR)) > 127
sd2 = np.where(up, -ndi.distance_transform_edt(up), ndi.distance_transform_edt(~up))
dl2 = poly(DRUM_LEFT, W2, H2, K)
fg2 = tidy(snap(a2, (sd2 < -5) | dl2, (sd2 > 5) & ~dl2, 80), BASE * K)
np.save(f'{out}/fg_final.npy', fg2)

# A shaped crop only: the alpha follows the outline, inset a little so no wall shows at the rim, with a short ramp.
# The photograph's pixels are not changed.
INSET = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
d_in = ndi.distance_transform_edt(fg2)
d_out = ndi.distance_transform_edt(~fg2)
sdist = np.where(fg2, d_in - 0.5, -(d_out - 0.5)) - INSET  # > 0 inside
alpha = np.clip(0.5 + sdist / 1.4, 0, 1)
rgb = a2
ys, xs = np.nonzero(alpha > 0.02)
x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
print('object box (2x units):', x0, y0, x1, y1, 'size', x1 - x0, y1 - y0)
rgba = np.dstack([rgb, alpha])[y0:y1, x0:x1].astype(np.float32)


def write(height, name, q):
    hh, ww = rgba.shape[:2]
    width = round(ww * height / hh)
    pm = rgba.copy()
    pm[..., :3] *= pm[..., 3:4]
    ch = [np.asarray(Image.fromarray(pm[..., c], 'F').resize((width, height), Image.LANCZOS)) for c in range(4)]
    A = np.clip(ch[3], 0, 1)
    rgb_ = np.stack([np.clip(ch[c] / np.maximum(A, 1e-6), 0, 1) for c in range(3)], -1)
    rgb_[A < 1e-3] = 0
    img = Image.fromarray(np.dstack([rgb_ * 255, A * 255]).round().astype(np.uint8), 'RGBA')
    img.save(f'{out}/{name}', 'WEBP', quality=q, alpha_quality=90, method=6)
    print(name, width, 'x', height, os.path.getsize(f'{out}/{name}'), 'bytes')
    return img


big = write(1400, 'sarnath-lion-capital.webp', 84)
write(760, 'sarnath-lion-capital-760.webp', 82)
for label, bg in (('on-white', (255, 255, 255)), ('on-paper', (245, 242, 234))):
    canvas = Image.new('RGB', big.size, bg)
    canvas.paste(big, (0, 0), big)
    canvas.resize((big.width // 2, big.height // 2), Image.LANCZOS).save(f'{out}/preview-{label}.png')
    canvas.crop((0, 0, big.width, 700)).save(f'{out}/preview-{label}-top.png')
    canvas.crop((0, 700, big.width, 1400)).save(f'{out}/preview-{label}-bottom.png')
