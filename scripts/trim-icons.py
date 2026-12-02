"""Recorta a margem transparente dos ícones e centraliza num quadrado.
Uso: python scripts/trim-icons.py <pasta ou arquivos .webp...>"""
import sys, pathlib
from PIL import Image
targets = sys.argv[1:] or ['assets/maxroll']
files = [f for t in map(pathlib.Path, targets) for f in (t.glob('*.webp') if t.is_dir() else [t])]
for f in files:
    im = Image.open(f).convert('RGBA'); box = im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()
    if not box: continue
    im = im.crop(box); s = max(im.size); m = round(s * .05)
    c = Image.new('RGBA', (s + 2*m, s + 2*m), (0, 0, 0, 0)); c.paste(im, ((c.width-im.width)//2, (c.height-im.height)//2), im)
    c.save(f, 'WEBP', quality=92)
