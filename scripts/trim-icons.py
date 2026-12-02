"""Recorta a margem transparente dos ícones e centraliza num quadrado (uso: python scripts/trim-icons.py assets/maxroll)."""
import sys, pathlib
from PIL import Image
for f in pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'assets/maxroll').glob('*.webp'):
    im = Image.open(f).convert('RGBA'); box = im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()
    if not box: continue
    im = im.crop(box); s = max(im.size); m = round(s * .05)
    if im.width == im.height and abs(box[2]-box[0]) == Image.open(f).width: continue
    c = Image.new('RGBA', (s + 2*m, s + 2*m), (0, 0, 0, 0)); c.paste(im, ((c.width-im.width)//2, (c.height-im.height)//2), im)
    c.save(f, 'WEBP', quality=92)
