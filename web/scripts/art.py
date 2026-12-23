"""Turns the original illustrations in web/art into the sizes the page uses.
   Run `python scripts/art.py` after changing a picture. Needs Pillow."""
import json, pathlib
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'public' / 'art'
out.mkdir(parents=True, exist_ok=True)
sizes = {}
for file in sorted((root / 'art').glob('*.png')):
    image = Image.open(file)
    cut = image.mode == 'RGBA' and image.getchannel('A').getextrema()[0] < 250
    image = image.convert('RGBA' if cut else 'RGB')
    widths = [w for w in ((480, 720, 960) if cut or image.width == image.height else (768, 1280, 1672)) if w <= image.width]
    sizes[file.stem] = {'w': image.width, 'h': image.height, 'at': widths}
    for w in widths:
        small = image.resize((w, round(image.height * w / image.width)), Image.LANCZOS)
        small.save(out / f'{file.stem}-{w}.webp', quality=80, alpha_quality=85, method=6)
(root / 'lib' / 'art.json').write_text(json.dumps(sizes, indent=1) + '\n', encoding='utf8')
