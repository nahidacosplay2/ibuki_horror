"""Chroma-key sprites, build the Live2D face atlas, caption the crayon drawings."""
import json, os, random
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "art", "raw")
OUT = os.path.join(ROOT, "art", "game")
FONT = os.path.join(ROOT, "art", "fonts", "Yomogi.ttf")
os.makedirs(OUT, exist_ok=True)
manifest = {}

def rgb(name):
    return np.asarray(Image.open(os.path.join(RAW, name + ".png")).convert("RGB")).astype(np.float32)

def key(img):
    """Green screen -> RGBA with despill; colours bleed outward so filtering leaves no fringe."""
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    d = g - np.maximum(r, b)
    a = np.clip(1.0 - (d - 18.0) / 200.0, 0, 1)
    a = np.where(d > 190, 0.0, a)
    a = cv2.erode((a * 255).astype(np.uint8), np.ones((2, 2), np.uint8)).astype(np.float32) / 255.0
    out = img.copy()
    out[..., 1] = np.minimum(g, np.maximum(r, b) + 4)  # despill
    solid = (a > 0.97).astype(np.float32)
    col = out * solid[..., None]
    w = solid.copy()
    filled = out * solid[..., None]
    have = solid > 0
    for k in (3, 7, 15, 41):
        bc = cv2.blur(col, (k, k))
        bw = cv2.blur(w, (k, k))
        m = (~have) & (bw > 1e-4)
        filled[m] = bc[m] / bw[m][:, None]
        have |= m
    out = np.where((a < 0.97)[..., None], filled, out)
    return np.dstack([np.clip(out, 0, 255), a * 255]).astype(np.uint8)

def bbox_of(rgba, pad=6):
    ys, xs = np.where(rgba[..., 3] > 20)
    h, w = rgba.shape[:2]
    return (max(0, xs.min() - pad), max(0, ys.min() - pad), min(w, xs.max() + pad), min(h, ys.max() + pad))

def save(rgba, name, height=None, q=90):
    im = Image.fromarray(rgba, "RGBA")
    if height and im.height > height:
        im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    im.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=q, method=6, alpha_quality=95)
    manifest[name] = {"w": im.width, "h": im.height}
    return im

# --- main sprite + face atlas --------------------------------------------------
base = rgb("ibuki_main")
main = key(base)
x0, y0, x1, y1 = bbox_of(main)
save(main[y0:y1, x0:x1], "main")

FACE = (318, 165, 524, 335)  # face rectangle in source pixels

def ellipse_mask(shape, cx, cy, rx, ry, feather=7):
    m = np.zeros(shape[:2], np.float32)
    cv2.ellipse(m, (int(cx), int(cy)), (int(rx), int(ry)), 0, 0, 360, 1.0, -1)
    return cv2.GaussianBlur(m, (0, 0), feather / 2.0)

def blend(a, b, m):
    return a * (1 - m[..., None]) + b * m[..., None]

blink, talk, creepy = rgb("ibuki_blink"), rgb("ibuki_talk"), rgb("ibuki_creepy")
eyes = np.clip(ellipse_mask(base.shape, 370, 250, 36, 30) + ellipse_mask(base.shape, 471, 250, 36, 30), 0, 1)
mouth = ellipse_mask(base.shape, 421, 307, 34, 22)
face = ellipse_mask(base.shape, 421, 248, 96, 90, 10)
variants = [
    base,
    blend(base, blink, eyes),
    blend(base, talk, mouth),
    blend(blend(base, blink, eyes), talk, mouth),
    blend(base, creepy, face),
    blend(blend(base, creepy, face), talk, mouth),
]
alpha_face = main[FACE[1]:FACE[3], FACE[0]:FACE[2], 3]
tiles = []
for v in variants:
    crop = v[FACE[1]:FACE[3], FACE[0]:FACE[2]].copy()
    k = key(crop)
    k[..., 3] = alpha_face
    tiles.append(k)
save(np.concatenate(tiles, axis=1), "faces", q=92)
W, H = x1 - x0, y1 - y0
def nb(px, py):  # source px -> normalised sprite coords (origin top-left)
    return [(px - x0) / W, (py - y0) / H]
manifest["main"]["face"] = nb(FACE[0], FACE[1]) + nb(FACE[2], FACE[3])
manifest["main"]["eyes"] = [nb(370, 252), nb(471, 252)]
manifest["main"]["neck"] = nb(421, 345)[1]
manifest["main"]["halo"] = nb(421, 60)

# --- other sprites -------------------------------------------------------------
def simple(src, name, height):
    k = key(rgb(src))
    bx = bbox_of(k)
    save(k[bx[1]:bx[3], bx[0]:bx[2]], name, height)

simple("ibuki_pudding", "pudding", 1200)
simple("officer_tied", "tied", 1000)
simple("officer_back", "officer_back", 900)
face_k = key(rgb("ibuki_face"))
save(face_k, "closeup")

# --- crayon captions -------------------------------------------------------------
def crayon_text(img, text, cx, cy, size, color, seed=1):
    rnd = random.Random(seed)
    font = ImageFont.truetype(FONT, size)
    widths = [font.getlength(ch) for ch in text]
    x = cx - sum(widths) / 2
    layer = Image.new("L", img.size, 0)
    for ch, w in zip(text, widths):
        tile = Image.new("L", (int(size * 1.6), int(size * 1.6)), 0)
        d = ImageDraw.Draw(tile)
        d.text((size * 0.3, size * 0.2), ch, font=font, fill=255, stroke_width=max(1, size // 40), stroke_fill=255)
        tile = tile.rotate(rnd.uniform(-9, 9), resample=Image.BICUBIC, center=(size * 0.8, size * 0.8))
        layer.paste(255, (int(x - size * 0.3), int(cy - size * 0.8 + rnd.uniform(-size, size) * 0.08)), tile)
        x += w
    m = np.asarray(layer).astype(np.float32) / 255.0
    noise = np.random.default_rng(seed).random(m.shape).astype(np.float32)
    noise = cv2.GaussianBlur(noise, (0, 0), 1.1)
    noise = (noise - noise.mean()) / (noise.std() + 1e-6)
    m = m * np.clip(0.86 + 0.22 * noise, 0, 1)  # waxy grain
    a = np.asarray(img).astype(np.float32)
    a = a * (1 - m[..., None]) + np.array(color, np.float32) * m[..., None]
    return Image.fromarray(a.astype(np.uint8))

d1 = Image.open(os.path.join(RAW, "drawing_friend.png")).convert("RGB")
W1 = d1.width
d1 = crayon_text(d1, "こんやの おともだち", W1 * 0.47, d1.height * 0.14, int(W1 * 0.072), (60, 45, 150), 3)
d1 = crayon_text(d1, "１２がつ２２にち", W1 * 0.52, d1.height * 0.27, int(W1 * 0.05), (200, 40, 60), 5)
d1.resize((900, round(900 * d1.height / d1.width)), Image.LANCZOS).save(os.path.join(OUT, "drawing1.jpg"), quality=86)

d2 = Image.open(os.path.join(RAW, "drawing_present.png")).convert("RGB")
W2 = d2.width
d2 = crayon_text(d2, "きょねんの プレゼント", W2 * 0.5, d2.height * 0.17, int(W2 * 0.07), (180, 30, 40), 11)
d2.resize((900, round(900 * d2.height / d2.width)), Image.LANCZOS).save(os.path.join(OUT, "drawing2.jpg"), quality=86)

# --- masking-tape name labels + the phone note ------------------------------------
def tape(text, seed):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (256, 72), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pts = [(6, 10 + rnd.randint(-4, 4))] + [(250, 8 + rnd.randint(-4, 4)), (246, 64 + rnd.randint(-4, 4)), (10, 62 + rnd.randint(-4, 4))]
    d.polygon(pts, fill=(226, 208, 164, 250))
    f = ImageFont.truetype(FONT, 34)
    d.text((128 - f.getlength(text) / 2, 12), text, font=f, fill=(40, 30, 30, 255))
    return im

labels = ["ゆうびんやさん", "ピザやさん", "７ばんさん", "しんぶんやさん", "７ばんさん", "でんきやさん"]
sheet = Image.new("RGBA", (256, 72 * len(labels)), (0, 0, 0, 0))
for i, t in enumerate(labels):
    sheet.paste(tape(t, i), (0, 72 * i))
sheet.save(os.path.join(OUT, "labels.webp"), "WEBP", quality=90)

note = Image.new("RGB", (512, 640), (247, 240, 214))
d = ImageDraw.Draw(note)
for i in range(120, 640, 64):
    d.line([(20, i), (492, i)], fill=(150, 180, 220), width=2)
note = crayon_text(note, "★ こまったとき ★", 256, 80, 46, (190, 30, 70), 21)
note = crayon_text(note, "パンデモニウムの", 256, 180, 44, (40, 40, 110), 22)
note = crayon_text(note, "せんぱいに でんわ！", 256, 250, 44, (40, 40, 110), 23)
note = crayon_text(note, "イロハせんぱい", 256, 370, 46, (60, 120, 60), 24)
note = crayon_text(note, "４１４－０７２２", 256, 450, 58, (20, 20, 20), 25)
note = crayon_text(note, "（すぐ きてくれるよ）", 256, 560, 34, (190, 30, 70), 26)
note.save(os.path.join(OUT, "note.jpg"), quality=88)

json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
print(json.dumps(manifest))

# --- basement door sign + party banner ---------------------------------------------
sign = Image.new("RGB", (512, 320), (246, 242, 232))
sign = crayon_text(sign, "ちかしつ", 256, 100, 80, (40, 40, 40), 31)
sign = crayon_text(sign, "はいっちゃ ダメ！", 256, 230, 54, (205, 30, 40), 32)
sign.save(os.path.join(OUT, "sign.jpg"), quality=88)

banner = Image.new("RGBA", (1600, 220), (0, 0, 0, 0))
bd = ImageDraw.Draw(banner)
bd.line([(0, 18), (800, 48), (1600, 18)], fill=(230, 230, 230, 255), width=4)
cols = [(214, 40, 52), (40, 140, 70), (236, 190, 40), (50, 90, 190), (220, 100, 170)]
text = "メリー★クリスマス"
f = ImageFont.truetype(FONT, 108)
for i, ch in enumerate(text):
    x = 60 + i * 168
    y = 30 + int(28 * np.sin(np.pi * (i + 0.5) / len(text)))
    bd.polygon([(x, y), (x + 150, y), (x + 140, y + 130), (x + 75, y + 176), (x + 10, y + 130)], fill=cols[i % 5] + (255,))
    bd.text((x + 75 - f.getlength(ch) / 2, y + 4), ch, font=f, fill=(255, 250, 235, 255), stroke_width=2, stroke_fill=(255, 250, 235, 255))
banner.save(os.path.join(OUT, "banner.webp"), "WEBP", quality=90)
