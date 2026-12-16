# Builds the locked-page thumbnails for /issue-01/ (Issue 01 is for subscribers; the public site shows a preview).
# Each locked page becomes a 160 px wide WebP, heavily blurred and darkened BEFORE it is saved, so the file itself
# holds no readable text. Never ship the full-size page images with a CSS blur instead.
# Usage (from the repo root):  python3 tools/issue01/make_locks.py /path/to/PULSE_Issue01_Jan2027.pdf
# The source PDF is kept outside the repo (it is no longer deployed). Needs poppler-utils (pdftoppm) and Pillow.
import os, subprocess, sys, tempfile
from PIL import Image, ImageEnhance, ImageFilter

PREVIEW_PAGES = 4          # pages 1 to 4 stay readable: cover, inside page, contents, First Word
LAST_PAGE = 24
WIDTH = 160
BLUR = 7
DARKEN = 0.42
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "issue-01", "locked")

pdf = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["pdftoppm", "-r", "40", "-png", pdf, os.path.join(tmp, "src")], check=True)
    for n in range(PREVIEW_PAGES + 1, LAST_PAGE + 1):
        im = Image.open(os.path.join(tmp, f"src-{n:02d}.png")).convert("RGB")
        im = im.resize((WIDTH, round(WIDTH * im.size[1] / im.size[0])), Image.LANCZOS)
        im = im.filter(ImageFilter.GaussianBlur(BLUR))
        im = ImageEnhance.Brightness(im).enhance(DARKEN)
        im.save(os.path.join(OUT, f"lock-p{n:02d}.webp"), quality=50, method=6)
print("wrote locked thumbnails", PREVIEW_PAGES + 1, "to", LAST_PAGE)
