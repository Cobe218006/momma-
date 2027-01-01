#!/usr/bin/env python3
"""Makes short vertical videos (1080x1920) for social media from topics.json.
Free tools only: Python, Pillow and ffmpeg. No AI service, no accounts, no lead data."""
import json, os, subprocess, sys, textwrap, csv, datetime, shutil
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.environ.get("OUT_DIR", os.path.join(HERE, "out"))
W, H = 1080, 1920
TEAL, SAND, BROWN, SAGE, WHITE = (0x34, 0x5D, 0x65), (0xD6, 0xBC, 0xAF), (0x53, 0x36, 0x2B), (0x9D, 0xB4, 0xB6), (255, 255, 255)
SECONDS, FADE = 3.6, 0.5

FONT_DIRS = ["/usr/share/fonts/truetype/dejavu/", "/usr/share/fonts/dejavu/", "/System/Library/Fonts/Supplemental/",
             "/Library/Fonts/", "/System/Library/Fonts/", "C:\\Windows\\Fonts\\"]

def font(names, size):
    for n in names:
        for d in FONT_DIRS:
            p = os.path.join(d, n)
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default(size)

SERIF = lambda s: font(["DejaVuSerif-Bold.ttf", "Georgia Bold.ttf", "georgiab.ttf"], s)
SANS = lambda s: font(["DejaVuSans.ttf", "Arial.ttf", "arial.ttf"], s)
SANSB = lambda s: font(["DejaVuSans-Bold.ttf", "Arial Bold.ttf", "arialbd.ttf"], s)

def wrap(draw, text, fnt, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=fnt) <= width:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def logo_img():
    p = os.path.join(ROOT, "assets", "logo.png")
    if not os.path.exists(p): return None
    im = Image.open(p).convert("RGBA")
    r = 360 / im.width
    return im.resize((360, int(im.height * r)))

def slide(path, bg, fg, kicker, text, big, footer, logo, index, total):
    im = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 16], fill=SAGE if bg != SAGE else TEAL)
    y = 170
    if logo is not None:
        plate = Image.new("RGBA", (logo.width + 60, logo.height + 40), WHITE + (255,))
        plate.paste(logo, (30, 20), logo)
        im.paste(plate, (70, 90), plate)
        y = 90 + plate.height + 110
    if kicker:
        d.text((80, y), kicker.upper(), font=SANSB(38), fill=SAGE if bg == BROWN else BROWN if bg == SAND else SAND)
        y += 90
    fnt = SERIF(92 if big else 70)
    lh = int((92 if big else 70) * 1.3)
    lines = wrap(d, text, fnt, W - 160)
    y = max(y, (H - 260 - len(lines) * lh) // 2 + 120)
    for ln in lines:
        d.text((80, y), ln, font=fnt, fill=fg)
        y += lh
    d.text((80, H - 190), footer, font=SANS(36), fill=fg)
    # progress dots
    for i in range(total):
        cx = W // 2 - (total * 40) // 2 + i * 40 + 20
        d.ellipse([cx - 9, H - 90, cx + 9, H - 72], fill=fg if i == index else None, outline=fg, width=3)
    im.save(path)

def build(post, cfg, logo, tmp):
    frames = []
    slides = [("Quick question" if post.get("hook") else "", post["title"], True, TEAL, WHITE, "Momma Mindframe")]
    cols = [(SAND, BROWN), (BROWN, SAND), (SAGE, BROWN), (TEAL, WHITE)]
    for i, pt in enumerate(post["points"][:4]):
        bg, fg = cols[i % 4]
        slides.append((f"{i + 1} of {len(post['points'][:4])}", pt, False, bg, fg, "Momma Mindframe"))
    slides.append(("", cfg["cta"], True, BROWN, SAND, cfg["disclaimer"]))
    total = len(slides)
    for i, (k, t, big, bg, fg, ft) in enumerate(slides):
        p = os.path.join(tmp, f"{post['id']}-{i}.png")
        slide(p, bg, fg, k, t, big, ft, logo if i in (0, total - 1) else None, i, total)
        frames.append(p)
    out = os.path.join(OUT, post["id"] + ".mp4")
    cmd = ["ffmpeg", "-y", "-loglevel", "error"]
    for f in frames:
        cmd += ["-loop", "1", "-t", str(SECONDS), "-i", f]
    cmd += ["-f", "lavfi", "-t", str(SECONDS * total), "-i", "anullsrc=r=44100:cl=stereo"]
    fc, last = [], "0:v"
    for i in range(1, total):
        off = round(i * (SECONDS - FADE), 2)
        fc.append(f"[{last}][{i}:v]xfade=transition=fade:duration={FADE}:offset={off}[v{i}]")
        last = f"v{i}"
    cmd += ["-filter_complex", ";".join(fc), "-map", f"[{last}]", "-map", f"{total}:a", "-r", "30",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-shortest", "-movflags", "+faststart", out]
    subprocess.run(cmd, check=True)
    tags = " ".join("#" + t for t in post["tags"])
    with open(os.path.join(OUT, post["id"] + ".txt"), "w", encoding="utf-8") as fh:
        fh.write(f"{post['caption']}\n\n{cfg['cta'].rstrip('.')}.\n{cfg['disclaimer']}\n\n{tags}\n")
    return out

def main():
    cfg = json.load(open(os.path.join(HERE, "topics.json"), encoding="utf-8"))
    os.makedirs(OUT, exist_ok=True)
    tmp = os.path.join(OUT, "_frames"); os.makedirs(tmp, exist_ok=True)
    logo = logo_img()
    only = set(sys.argv[1:])
    rows, start = [], datetime.date.today() + datetime.timedelta(days=1)
    plats = ["Instagram Reels", "TikTok", "YouTube Shorts", "Facebook Reels"]
    posts = [p for p in cfg["posts"] if not only or p["id"] in only]
    for n, post in enumerate(posts):
        f = build(post, cfg, logo, tmp)
        day = start + datetime.timedelta(days=n)
        for pl in plats:
            rows.append([day.isoformat(), pl, os.path.basename(f), post["title"]])
        print("made", os.path.basename(f))
    with open(os.path.join(OUT, "posting-queue.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh); w.writerow(["Suggested date", "Platform", "Video file", "Topic"]); w.writerows(rows)
    shutil.rmtree(tmp, ignore_errors=True)

if __name__ == "__main__":
    main()
