"""python tools/sheet.py <folder of jpgs> <out.jpg> [columns] [width]: contact sheet with the file names"""
import pathlib, sys
from PIL import Image, ImageDraw
d, o = pathlib.Path(sys.argv[1]), sys.argv[2]; c = int(sys.argv[3]) if len(sys.argv) > 3 else 6; w = int(sys.argv[4]) if len(sys.argv) > 4 else 300
f = sorted(d.glob('*.jpg')); h = w*16//9; s = Image.new('RGB', (min(c, len(f))*w, -(-len(f)//c)*h)); q = ImageDraw.Draw(s)
for i, p in enumerate(f):
    x, y = i % c*w, i//c*h; s.paste(Image.open(p).resize((w, h), Image.LANCZOS), (x, y)); q.rectangle((x, y, x+w-1, y+15), fill=(0, 0, 0)); q.text((x+4, y+2), p.stem, fill=(255, 220, 60))
s.save(o, quality=90)
