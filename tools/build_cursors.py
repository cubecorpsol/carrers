"""Draws the Kannan cursor set and writes src/cursors.css. Run: python tools/build_cursors.py
Every shape is drawn twice: first as a wide navy edge, so that it shows on white, then in white and orange."""
import math, pathlib
NAVY, WHITE, ORANGE, YELLOW, GREY = '#0a2238', '#fff', '#ffa30f', '#fdc50c', '#7f8a94'

def line(d, color, width=2.2, fill='none'): return (d, color, width, fill)
def svg(parts):
    edge = ''.join(f"<path d='{d}' fill='{NAVY if f != 'none' else 'none'}' stroke='{NAVY}' stroke-width='{w + 2.4:g}'/>" for d, c, w, f in parts)
    top = ''.join(f"<path d='{d}' fill='{f}' stroke='{c}' stroke-width='{w:g}'/>" for d, c, w, f in parts)
    s = f"<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32' stroke-linecap='round' stroke-linejoin='round'>{edge}{top}</svg>"
    return 'url("data:image/svg+xml,' + s.replace('%', '%25').replace('#', '%23').replace('<', '%3C').replace('>', '%3E') + '")'
def dot(x, y, r): return f'M{x - r:.2f} {y:.2f}a{r} {r} 0 1 0 {2 * r} 0a{r} {r} 0 1 0 {-2 * r} 0z'
def arc(x, y, r, a, b):
    p = lambda t: f'{x + r * math.cos(math.radians(t)):.2f} {y + r * math.sin(math.radians(t)):.2f}'
    return f'M{p(a)}A{r} {r} 0 {int(b - a > 180)} 1 {p(b)}'

def arrow(k=1.0):
    p = lambda *pts: 'M' + 'L'.join(f'{3 + (x - 3) * k:.2f} {3 + (y - 3) * k:.2f}' for x, y in pts) + 'z'
    return [line(p((13.6, 21), (17, 20.6), (18, 28.6), (11, 24.6)), ORANGE, 1, ORANGE), line(p((3, 3), (22.5, 19), (12.9, 20.2), (7.6, 28.6)), WHITE, 2 if k == 1 else 1.7, NAVY)]
HAND = 'M10.500 19V7.500a2.100 2.100 0 0 1 4.200 0V14.500a1.950 1.950 0 0 1 3.900 0v.8a1.900 1.900 0 0 1 3.800.3v.9a1.900 1.900 0 0 1 3.800.2V23.500a6.300 6.300 0 0 1-6.300 6.300h-3.600a6 6 0 0 1-4.800-2.400l-5.600-7.200a2 2 0 0 1 3.100-2.500z'
heads = {'n': 'M12.500 6.500 16 3l3.500 3.500', 's': 'M12.500 25.500 16 29l3.500-3.500', 'w': 'M6.500 12.500 3 16l3.500 3.500', 'e': 'M25.500 12.500 29 16l-3.500 3.500'}
def working(i):
    out = arrow(.74)
    for n in range(8):
        a = math.radians(n * 45 - 90); age = (i - n) % 8
        color = ORANGE if age < 4 else WHITE if age < 6 else GREY
        out.append(line(dot(23.5 + 5.4 * math.cos(a), 23.5 + 5.4 * math.sin(a), 1), color, .5, color))
    return out
wait = lambda i: [line(arc(16, 16, 10.5, 0, 180) + arc(16, 16, 10.5, 180, 360), GREY, 3), line(arc(16, 16, 10.5, i * 45 - 90, i * 45), YELLOW, 3)]
SET = {
    'default': (arrow(), '3 3', 'default'), 'pointer': ([line(arc(12.6, 8.3, 5.8, 142, 398), ORANGE, 2), line(HAND, WHITE, 2, NAVY)], '12 5', 'pointer'),
    'text': ([line('M16 6v20', WHITE), line('M11.500 5h9M11.500 27h9', ORANGE)], '16 16', 'text'),
    'crosshair': ([line('M16 3v8M16 21v8M3 16h8M21 16h8', WHITE), line('M14.200 14.200h3.600v3.600h-3.600z', YELLOW, 1.2, YELLOW)], '16 16', 'crosshair'),
    'not-allowed': ([line(arc(16, 16, 10.5, 0, 180) + arc(16, 16, 10.5, 180, 360) + 'M8.600 8.600 23.400 23.400', ORANGE, 2.6)], '16 16', 'not-allowed'),
    'wait': (wait(0), '16 16', 'wait'), 'progress': (working(0), '3 3', 'progress'),
    'diagonal': ([line('M9 23 23 9', WHITE), line('M17.500 7.500h7v7M14.500 24.500h-7v-7', ORANGE)], '16 16', 'nesw-resize'),
    'horizontal': ([line('M5 16h22', WHITE), line(heads['w'] + heads['e'], ORANGE)], '16 16', 'ew-resize'),
    'vertical': ([line('M16 5v22', WHITE), line(heads['n'] + heads['s'], ORANGE)], '16 16', 'ns-resize'),
    'move': ([line('M5 16h22M16 5v22', WHITE), line(''.join(heads.values()), ORANGE)], '16 16', 'move'),
}
frames = lambda name, draw, spot, word: f'  @keyframes cursor-{name} {{\n' + ''.join(f'    {i * 12.5:g}% {{ cursor: {svg(draw(i))} {spot}, {word}; }}\n' for i in range(8)) + '  }\n'
css = '/* Made by tools/build_cursors.py. Edit that file, not this one. */\n@media (hover: hover) and (pointer: fine) {\n  :root {\n' + ''.join(f'    --cursor-{k}: {svg(p)} {spot}, {word};\n' for k, (p, spot, word) in SET.items()) + '''  }
  html { cursor: var(--cursor-default); }
  a, button, select, summary, label, input[type=checkbox], input[type=radio], input[type=file] { cursor: var(--cursor-pointer); }
  input:not([type=checkbox], [type=radio], [type=file]), textarea { cursor: var(--cursor-text); }
  .box > label { cursor: var(--cursor-text); }
  :disabled, [aria-disabled=true] { cursor: var(--cursor-not-allowed); }
  /* Ready for later use */
  .cursor-crosshair { cursor: var(--cursor-crosshair); }
  .cursor-diagonal { cursor: var(--cursor-diagonal); }
  .cursor-horizontal { cursor: var(--cursor-horizontal); }
  .cursor-vertical { cursor: var(--cursor-vertical); }
  .cursor-move { cursor: var(--cursor-move); }
  /* Working: only this button is busy. Loading: the application is being sent. */
  button[aria-busy=true] { cursor: var(--cursor-progress); animation: cursor-progress .9s step-end infinite; }
  form[aria-busy=true] * { cursor: inherit !important; }
  form[aria-busy=true] { cursor: var(--cursor-wait); animation: cursor-wait .9s step-end infinite; }
''' + frames('progress', working, '3 3', 'progress') + frames('wait', wait, '16 16', 'wait') + '''  @media (prefers-reduced-motion: reduce) { button[aria-busy=true], form[aria-busy=true] { animation: none; } }
}
'''
(pathlib.Path(__file__).parent.parent / 'src/cursors.css').write_text(css, encoding='utf-8')
