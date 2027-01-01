#!/usr/bin/env python3
"""Makes short vertical videos (1080x1920) for social media from topics.json.
Free tools only: Python, Pillow and ffmpeg. No AI service, no accounts, no lead data.
Every slide has the logo at the top, and the call to action, phone, email and link at the bottom.
Pictures come from the photos you put in the media folder."""
import json, os, subprocess, sys, csv, datetime, shutil, glob
from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.environ.get("OUT_DIR", os.path.join(HERE, "out"))
def find_ffmpeg():
    """Use ffmpeg from the PATH, else the copy bundled with the imageio-ffmpeg package."""
    p = shutil.which("ffmpeg")
    if p:
        return p
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None

FFMPEG = find_ffmpeg()
W, H = 1080, 1920
TEAL, SAND, BROWN, SAGE, WHITE = (0x34, 0x5D, 0x65), (0xD6, 0xBC, 0xAF), (0x53, 0x36, 0x2B), (0x9D, 0xB4, 0xB6), (255, 255, 255)
SECONDS, FADE = 3.6, 0.5
BAND_Y = 1540            # bottom contact band starts here
PHOTO = (80, 950, 1000, 1470)   # x0, y0, x1, y1 of the picture frame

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

def fit(draw, text, make_font, size, width):
    while size > 20 and draw.textlength(text, font=make_font(size)) > width:
        size -= 2
    return make_font(size)

def logo_img():
    p = os.path.join(ROOT, "assets", "logo.png")
    if not os.path.exists(p): return None
    im = Image.open(p).convert("RGBA")
    return im.resize((300, int(im.height * 300 / im.width)))

def stills(tmp):
    """Photos the owner drops in ./media (jpg, png or webp). No photos means no pictures."""
    return [f for f in sorted(glob.glob(os.path.join(HERE, "media", "*"))) if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))]

def picture(path):
    x0, y0, x1, y1 = PHOTO
    im = ImageOps.fit(Image.open(path).convert("RGB"), (x1 - x0, y1 - y0), Image.LANCZOS, centering=(0.5, 0.4))
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width, im.height], 36, fill=255)
    return im, mask

def slide(path, bg, fg, kicker, text, big, cfg, logo, pic, index, total):
    im = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(im)
    band = BROWN if bg != BROWN else TEAL
    bfg = SAND if band == BROWN else WHITE
    d.rectangle([0, 0, W, 16], fill=SAGE if bg != SAGE else TEAL)
    # top: logo on every slide
    y = 70
    if logo is not None:
        plate = Image.new("RGBA", (logo.width + 50, logo.height + 34), WHITE + (255,))
        plate.paste(logo, (25, 17), logo)
        im.paste(plate, (70, y), plate)
        y += plate.height
    text_top = y + 60
    text_bottom = (PHOTO[1] - 40) if pic else (BAND_Y - 90)
    if kicker:
        d.text((80, text_top), kicker.upper(), font=SANSB(38), fill=SAGE if bg == BROWN else BROWN if bg == SAND else SAND)
        text_top += 80
    size = 92 if big else 70
    fnt = SERIF(size)
    lines = wrap(d, text, fnt, W - 160)
    while len(lines) * int(size * 1.3) > text_bottom - text_top and size > 44:
        size -= 6; fnt = SERIF(size); lines = wrap(d, text, fnt, W - 160)
    lh = int(size * 1.3)
    ty = text_top + max(0, (text_bottom - text_top - len(lines) * lh) // 2)
    for ln in lines:
        d.text((80, ty), ln, font=fnt, fill=fg); ty += lh
    if pic:
        pim, mask = picture(pic)
        im.paste(pim, (PHOTO[0], PHOTO[1]), mask)
        d.rounded_rectangle([PHOTO[0], PHOTO[1], PHOTO[2], PHOTO[3]], 36, outline=fg, width=4)
    # progress dots
    for i in range(total):
        cx = W // 2 - (total * 36) // 2 + i * 36 + 18
        d.ellipse([cx - 8, BAND_Y - 50, cx + 8, BAND_Y - 34], fill=fg if i == index else None, outline=fg, width=3)
    # bottom: call to action, phone, email, link
    d.rectangle([0, BAND_Y, W, H], fill=band)
    c = cfg.get("contact", {})
    y = BAND_Y + 30
    d.text((80, y), cfg["cta"], font=fit(d, cfg["cta"], SANSB, 46, W - 160), fill=bfg); y += 70
    for label, val in (("Call or text", c.get("phone")), ("Email", c.get("email")), ("Web", c.get("link"))):
        if val:
            t = label + ": " + val
            d.text((80, y), t, font=fit(d, t, SANS, 38, W - 160), fill=bfg); y += 52
    soc = "  ".join(f"{n}: {c[k]}" for k, n in (("instagram", "IG"), ("facebook", "FB"), ("linkedin", "LinkedIn")) if c.get(k))
    if soc:
        d.text((80, y), soc, font=fit(d, soc, SANS, 36, W - 160), fill=bfg)
    d.text((80, H - 58), cfg["disclaimer"], font=SANS(28), fill=bfg)
    im.save(path)

def build(post, cfg, logo, pool, start, tmp):
    frames = []
    slides = [("Quick question" if post.get("hook") else "", post["title"], True, TEAL, WHITE)]
    cols = [(SAND, BROWN), (BROWN, SAND), (SAGE, BROWN), (TEAL, WHITE)]
    for i, pt in enumerate(post["points"][:4]):
        bg, fg = cols[i % 4]
        slides.append((f"{i + 1} of {len(post['points'][:4])}", pt, False, bg, fg))
    slides.append(("", cfg["cta_title"], True, BROWN, SAND))
    total = len(slides)
    for i, (k, t, big, bg, fg) in enumerate(slides):
        p = os.path.join(tmp, f"{post['id']}-{i}.png")
        pic = pool[(start + i) % len(pool)] if pool else None
        slide(p, bg, fg, k, t, big, cfg, logo, pic, i, total)
        frames.append(p)
    out = os.path.join(OUT, post["id"] + ".mp4")
    cmd = [FFMPEG, "-y", "-loglevel", "error"]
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
    c = cfg.get("contact", {})
    reach = " | ".join(x for x in (c.get("phone"), c.get("email"), c.get("link"), c.get("instagram"), c.get("facebook"), c.get("linkedin")) if x)
    tags = " ".join("#" + t for t in post["tags"])
    with open(os.path.join(OUT, post["id"] + ".txt"), "w", encoding="utf-8") as fh:
        fh.write(f"{post['caption']}\n\n{cfg['cta']}\n{reach}\n{cfg['disclaimer']}\n\n{tags}\n")
    return out

def main():
    cfg = json.load(open(os.path.join(HERE, "topics.json"), encoding="utf-8"))
    cfg.setdefault("cta_title", "Fill out the contact form")
    c = cfg.get("contact", {})
    if not any(c.get(k) for k in ("phone", "email", "link")):
        print("NOTE: add phone, email and link under 'contact' in topics.json so they appear on every slide.")
    os.makedirs(OUT, exist_ok=True)
    tmp = os.path.join(OUT, "_frames"); os.makedirs(tmp, exist_ok=True)
    logo = logo_img()
    pool = stills(tmp)
    print("pictures available:", len(pool))
    only = set(sys.argv[1:])
    rows, start = [], datetime.date.today() + datetime.timedelta(days=1)
    plats = ["Instagram Reels", "TikTok", "YouTube Shorts", "Facebook Reels"]
    posts = [p for p in cfg["posts"] if not only or p["id"] in only]
    made, errors = [], []
    if not FFMPEG:
        print("ERROR: ffmpeg was not found. Install ffmpeg, or run: pip install imageio-ffmpeg")
        errors.append({"id": "(all)", "error": "ffmpeg not found"})
        posts = []
    for n, post in enumerate(posts):
        try:
            f = build(post, cfg, logo, pool, n * 3, tmp)
        except Exception as e:  # keep going, report at the end
            print("FAILED", post["id"], e)
            errors.append({"id": post["id"], "error": str(e)[:300]})
            continue
        day = start + datetime.timedelta(days=n)
        for pl in plats:
            rows.append([day.isoformat(), pl, os.path.basename(f), post["title"]])
        made.append({"id": post["id"], "file": os.path.basename(f), "title": post["title"]})
        print("made", os.path.basename(f))
    with open(os.path.join(OUT, "posting-queue.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh); w.writerow(["Suggested date", "Platform", "Video file", "Topic"]); w.writerows(rows)
    shutil.rmtree(tmp, ignore_errors=True)
    # status.json says what really happened. Every video starts as "needs approval".
    status = {"generated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
              "made": len(made), "failed": len(errors), "videos": made, "errors": errors,
              "approval": "Nothing here is approved or posted. Antoinnette reviews every video first."}
    with open(os.path.join(OUT, "status.json"), "w", encoding="utf-8") as fh:
        json.dump(status, fh, indent=2)
    print(f"Done: {len(made)} made, {len(errors)} failed. Output: {OUT}")
    if errors:
        sys.exit(1)

if __name__ == "__main__":
    main()
