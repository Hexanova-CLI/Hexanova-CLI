"""Draws the README pictures: python assets/make.py (needs fonttools and brotli)."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

HERE = Path(__file__).parent
FONTS = HERE.parent / 'web' / 'app' / 'fonts'
BG, INK, LIME, MUTED = '#100b1f', '#f6f2ff', '#c6f53b', '#a79fc4'


def text(font, s, x, y, size, fill):
    """Text as outlines, so it looks the same on every computer."""
    f = TTFont(FONTS / font); glyphs, cmap, k = f.getGlyphSet(), f.getBestCmap(), size / f['head'].unitsPerEm
    pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
    for c in s:
        g = cmap[ord(c)]
        glyphs[g].draw(TransformPen(pen, (k, 0, 0, -k, x, y)))
        x += f['hmtx'][g][0] * k
    return f'<path fill="{fill}" d="{pen.getCommands()}"/>', x


big, small = 'dela-gothic-one.woff2', 'm-plus-rounded-800.woff2'
l1, _ = text(big, 'Close the lid.', 72, 208, 62, INK)
l2, _ = text(big, 'Your agent', 72, 282, 62, INK)
l3, end = text(big, 'keeps working.', 86, 358, 62, BG)
name, _ = text(big, 'HEXANOVA', 124, 98, 28, INK)
sub, _ = text(small, 'A sleep lock for laptops that run AI coding agents.', 72, 430, 23, MUTED)
dots = ''.join(f'<circle cx="{(i*197+61)%1240+20}" cy="{(i*89+31)%300+18}" r="{1+i%3*0.5}" opacity="{0.25+i%4*0.15:.2f}"/>' for i in range(46))
(HERE / 'banner.svg').write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 490" role="img" aria-labelledby="t">
<title id="t">HEXANOVA. Close the lid. Your agent keeps working.</title>
<style>.glow{{animation:g 3.2s ease-in-out infinite}}.eyes{{transform-box:fill-box;transform-origin:center;animation:b 5s infinite}}.run{{stroke-dasharray:26 300;animation:r 2.6s linear infinite}}
@keyframes g{{50%{{opacity:.45}}}}@keyframes b{{0%,93%,100%{{transform:none}}96%{{transform:scaleY(.1)}}}}@keyframes r{{to{{stroke-dashoffset:-326}}}}@media (prefers-reduced-motion:reduce){{*{{animation:none!important}}}}</style>
<defs><radialGradient id="a"><stop stop-color="{LIME}" stop-opacity=".5"/><stop offset="1" stop-color="{LIME}" stop-opacity="0"/></radialGradient>
<linearGradient id="m" x2="0" y2="1"><stop stop-color="#5b5080"/><stop offset="1" stop-color="#2f2750"/></linearGradient><clipPath id="c"><rect width="1280" height="490" rx="24"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="1280" height="490" fill="{BG}"/><g fill="#fff">{dots}</g>
<g transform="translate(72 64) scale(1.42)"><path d="M16 0 30 8v16l-14 8L2 24V8z" fill="{LIME}"/><g class="eyes"><path d="M9 14q3 3.500 6 0M17 14q3 3.500 6 0" fill="none" stroke="{BG}" stroke-width="2.4" stroke-linecap="round"/></g><path d="M14 21h4" stroke="{BG}" stroke-width="2.4" stroke-linecap="round"/></g>
{name}{l1}{l2}<path d="M74 302h{end-52:.0f}l-14 74H60z" fill="{LIME}"/>{l3}{sub}
<ellipse class="glow" cx="985" cy="352" rx="300" ry="104" fill="url(#a)"/>
<path d="M792 262h386l66 74H726z" fill="url(#m)"/><path d="M792 262h386l4 5H788z" fill="#9d92c6"/>
<path d="m985 280 15 8.500v14L985 311l-15-8.500v-14z" fill="{BG}" opacity=".7"/>
<path d="M726 336h518v8H726z" fill="{LIME}"/><path class="run" d="M726 340h518" stroke="#fff" stroke-width="5" fill="none"/>
<path d="M726 344h518l-9 17q-2 4-8 4H743q-6 0-8-4z" fill="#211a3b"/>
</g></svg>
''', encoding='utf8', newline='\n')

ROWS = [('$', 'hexanova setup claude-code'), ('', 'Claude Code hooks added. Restart open sessions to use them.'), None,
        ('$', 'hexanova run -- codex'), None, ('#', 'in another terminal'), ('$', 'hexanova status'), ('+', 'Awake. You can close the lid.'),
        ('', '  codex  working'), ('', 'Limits: release at 20% battery or after 8 h.'), None,
        ('#', 'when the task ends'), ('$', 'hexanova status'), ('', 'Not holding a lock. Your normal sleep settings apply.')]
y, out = 84, ''
for i, row in enumerate(ROWS):
    if row:
        kind, s = row
        body = f'<tspan fill="{LIME}">$ </tspan><tspan fill="{INK}">{s}</tspan>' if kind == '$' else f'<tspan fill="{ {"#": "#8b82ad", "+": LIME}.get(kind, "#cfc7e6") }">{"# " if kind == "#" else ""}{s}</tspan>'
        out += f'<text x="32" y="{y}" xml:space="preserve">{body}</text>'
    y += 27 if row else 14
(HERE / 'terminal.svg').write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 860 {y+8}" role="img" aria-labelledby="t">
<title id="t">Example session: set up the hooks, run an agent, and check the lock</title>
<rect x="1" y="1" width="858" height="{y+6}" rx="14" fill="{BG}" stroke="#3a3160" stroke-width="2"/><path d="M1 46h858" stroke="#3a3160" stroke-width="2"/>
<g fill="#4c4275"><circle cx="30" cy="24" r="6"/><circle cx="52" cy="24" r="6"/></g><circle cx="74" cy="24" r="6" fill="{LIME}"/>
<g font-family="ui-monospace,SFMono-Regular,Consolas,Menlo,monospace" font-size="17">{out}</g></svg>
''', encoding='utf8', newline='\n')
