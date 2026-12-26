"""Builds src/data/pins/*.json: every PIN code with its state, district, main town and place names, one file per first two digits.
Also builds src/data/places/*.json (names for the search box) and src/data/positions.json: PIN code, latitude and longitude (in thousandths of a degree) of the middle of its post offices.

Usage: python build_pins.py NEW.json.gz OLD.json
NEW is data/pincodes.json.gz from the npm package india-pincode (India Post directory, 2025).
OLD is pincodes.json from the npm package india-pincode-lookup (an earlier directory, which adds taluks and older district names).
"""
import collections, gzip, json, pathlib, re, statistics, sys

new, old = json.load(gzip.open(sys.argv[1])), json.load(open(sys.argv[2]))
STATES = {'THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU': 'Dadra and Nagar Haveli and Daman and Diu'}
def title(v): return ' '.join(w if w == 'and' else w.capitalize() for w in v.lower().split())
def clean(v):
    v = re.sub(r'\(.*?\)', ' ', v)
    v = re.sub(r'\s+(B\.?O|S\.?O|H\.?O|G\.?P\.?O|NDSO|MDG|Division|HQ|Taluk)\.?\s*$', '', v.strip(), flags=re.I)
    v = re.sub(r'\s+', ' ', v).strip(' .,')
    return '' if v.upper() in ('NA', 'N/A', 'NULL') else (title(v) if v.isupper() or v.islower() else v)

pins = collections.defaultdict(lambda: {'state': collections.Counter(), 'main': [], 'rest': [], 'big': [], 'taluk': [], 'at': []})
for r in new:
    p = pins[r['p']]
    if r['s'] and r['s'] != 'NA': p['state'][STATES.get(r['s'], title(r['s']))] += 1
    p['main'].append(clean(r['i']))
    if r['t'] != 'BO': p['big'].append((r['t'] != 'HO', clean(r['o'])))
    lat, lng = r.get('a'), r.get('n')
    if isinstance(lat, float) and isinstance(lng, float) and 6 < lat < 37.5 and 68 < lng < 97.5: p['at'].append((lat, lng))
    p['rest'] += [(r['t'] == 'BO', clean(r['o'])), (True, clean(r['v']))]
for r in old:
    p = pins[str(r['pincode'])]
    p['taluk'].append(clean(r['taluk']))
    p['rest'] += [(True, clean(r['taluk'])), (True, clean(r['districtName'])), (True, clean(r['officeName']))]

def key(v): return re.sub(r'[^a-z]', '', v.lower())
def town(p, district):
    # The office named after the district or taluk, then the head office, then the only sub office. Otherwise unknown.
    for wanted in ([district], p['taluk']):
        for _, n in sorted(p['big']):
            if n and key(n) in {key(w) for w in wanted if w}: return n
    if p['big'] and not sorted(p['big'])[0][0]: return sorted(p['big'])[0][1]
    return p['big'][0][1] if len(p['big']) == 1 else ''

files = collections.defaultdict(dict)
for pin, p in sorted(pins.items()):
    if not re.fullmatch(r'[1-9]\d{5}', pin): continue
    seen, names = set(), []
    # District first, then the larger offices, then the rest. The first names are shown as examples.
    for n in p['main'] + [n for _, n in sorted(p['rest'], key=lambda x: x[0])]:
        if n and n.lower() not in seen: seen.add(n.lower()); names.append(n)
    district = names[0] if names else ''
    files[pin[:2]][pin] = [p['state'].most_common(1)[0][0] if p['state'] else '', town(p, district)] + names
out = pathlib.Path(__file__).parent.parent / 'src/data/pins'
for k, v in files.items(): (out / f'{k}.json').write_text(json.dumps(v, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(files), 'files', sum(map(len, files.values())), 'PIN codes')
positions = []
for pin, p in sorted(pins.items()):
    if p['at']: positions += [int(pin), round(statistics.median(a for a, _ in p['at']) * 1000), round(statistics.median(b for _, b in p['at']) * 1000)]
(out.parent / 'positions.json').write_text(json.dumps(positions, separators=(',', ':')))
print(len(positions) // 3, 'positions')

# Place names for the search box, one file per first letter. Village post offices are included for the southern states only, to keep the files small.
SOUTH = ('Tamil Nadu', 'Puducherry', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana')
search = collections.defaultdict(lambda: {'d': [], 'n': []})
listed = set()
def add(name, pin, big):
    state, _, district = files[pin[:2]][pin][:3]
    letter = name[:1].lower()
    if not ('a' <= letter <= 'z') or (name.lower(), pin) in listed or (not big and state not in SOUTH): return
    listed.add((name.lower(), pin))
    s, where = search[letter], ', '.join(x for x in (district, state) if x)
    if where not in s['d']: s['d'].append(where)
    s['n'] += [name, int(pin), s['d'].index(where), int(big)]
for pin, p in sorted(pins.items()):
    if pin not in files.get(pin[:2], {}): continue
    main = files[pin[:2]][pin][1]
    if main: add(main, pin, True)
    for branch, n in sorted(p['rest'], key=lambda x: x[0]):
        if not branch and n: add(n, pin, True)
for r in new:
    n = clean(r['o'])
    if n and r['p'] in files.get(r['p'][:2], {}): add(n, r['p'], r['t'] != 'BO')
for k, v in search.items(): (out.parent / 'places' / f'{k}.json').write_text(json.dumps(v, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(listed), 'places')
