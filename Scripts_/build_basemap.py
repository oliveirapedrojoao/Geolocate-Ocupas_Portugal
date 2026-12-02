# Build a vector basemap (TopoJSON) for the map from Natural Earth + OSM extracts.
import json, os, subprocess, sys
import os as _os
_ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
def _p(*a): return _os.path.join(_ROOT, *a)
from shapely.geometry import shape, mapping, box, LineString, Polygon, MultiPolygon, Point
from shapely.ops import unary_union
sys.path.insert(0, _os.path.dirname(__file__))
from coast_land import land_from_coast

RAW = _p('build', 'basemap', 'raw') + os.sep; TMP = _p('build', 'basemap', 'tmp') + os.sep; os.makedirs(TMP, exist_ok=True)
MS = 'mapshaper'  # npm install -g mapshaper
OTG = 'osmtogeojson'
CLIP = box(-31.5, 30.0, 1.0, 44.2)
LXB = (-9.55, 38.38, -8.73, 39.00); POB = (-8.80, 40.95, -8.20, 41.45)

def fc(feats): return {'type': 'FeatureCollection', 'features': feats}
def save(name, feats):
    fn = TMP + name + '.geojson'
    if not feats:
        if os.path.exists(fn): os.remove(fn)
        return
    json.dump(fc(feats), open(fn, 'w'))
def F(geom, **p): return {'type': 'Feature', 'properties': p, 'geometry': mapping(geom)}

# ---------- countries
ne = json.load(open(RAW + 'ne10_admin0.geojson'))
pt = es = None
for f in ne['features']:
    a3 = f['properties'].get('ADM0_A3')
    if a3 == 'PRT': pt = shape(f['geometry']).intersection(CLIP)
    if a3 == 'ESP': es = shape(f['geometry']).intersection(box(-10, 35.5, 4.5, 44.2))
# detailed land in the two regions
detail = []
lx_land = land_from_coast(RAW + 'lx_coast.json', (-9.55, 38.38, -8.70, 39.00))[0].intersection(box(*LXB))
detail.append((box(*LXB), lx_land))
if os.path.exists(RAW + 'po_coast.json'):
    po_land = land_from_coast(RAW + 'po_coast.json', POB)[0]
    detail.append((box(*POB), po_land))
for b, land in detail:
    pt = pt.difference(b).union(land.intersection(b))
pt = pt.buffer(0)
save('pt', [F(pt)]); save('es', [F(es)])
# border Portugal–Spain
border = pt.buffer(0.002).intersection(es.buffer(0.002)).buffer(0)
bl = es.boundary.intersection(shape(next(f for f in ne['features'] if f['properties'].get('ADM0_A3') == 'PRT')['geometry']).buffer(0.01))
save('border', [F(bl)])

# ---------- districts (inner lines computed by mapshaper later)
a1 = json.load(open(RAW + 'ne10_admin1.geojson'))
dist = [F(shape(f['geometry']).buffer(0), n=f['properties'].get('name')) for f in a1['features'] if f['properties'].get('iso_a2') == 'PT' and shape(f['geometry']).bounds[0] > -10]
save('dist_poly', dist)

# ---------- rivers (Natural Earth, Iberia)
rv = json.load(open(RAW + 'ne10_rivers.geojson'))
rivers = []
for f in rv['features']:
    g = shape(f['geometry'])
    if g.intersects(box(-9.6, 36.8, -6.0, 42.2)) and (f['properties'].get('scalerank') or 9) <= 8:
        rivers.append(F(g.intersection(box(-9.6, 36.8, -5.5, 42.2)), n=f['properties'].get('name')))
save('rivers', rivers)

# ---------- OSM layers
def osm_lines(name, cls=None):
    p = RAW + name + '.json'
    if not os.path.exists(p): print('missing', name); return []
    out = []
    for e in json.load(open(p))['elements']:
        if e['type'] != 'way' or 'geometry' not in e: continue
        pts = [(g['lon'], g['lat']) for g in e['geometry'] if g]
        if len(pts) < 2: continue
        props = {}
        if cls: props['c'] = cls(e.get('tags', {}))
        out.append({'type': 'Feature', 'properties': props, 'geometry': {'type': 'LineString', 'coordinates': pts}})
    return out
RC = {'motorway': 1, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4}
LXC = (-9.32, 38.64, -9.04, 38.83); POC = (-8.70, 41.10, -8.54, 41.21)
def keep(f):
    c = f['properties']['c']
    if c is None: return False
    if c <= 2: return True
    x, y = f['geometry']['coordinates'][0]
    return any(b[0] <= x <= b[2] and b[1] <= y <= b[3] for b in (LXC, POC))
roads = [f for f in osm_lines('lx_roads', lambda t: RC.get(t.get('highway'))) + osm_lines('po_roads', lambda t: RC.get(t.get('highway'))) if keep(f)]
city = osm_lines('lx_city', lambda t: 4 if t.get('highway') in ('tertiary',) else 5)
roads += [f for f in city if f['properties']['c'] == 4]
minor = [f for f in city if f['properties']['c'] == 5]
for f in minor: f['properties'] = {}
save('roads', roads); save('minor', minor)
rail = osm_lines('lx_rail') + osm_lines('po_rail'); save('rail', rail)

def gj_polys(name, min_area=0):
    p = RAW + name + '.geojson'
    if not os.path.exists(p): print('missing', name); return []
    return [F(shape(f['geometry']).buffer(0)) for f in json.load(open(p))['features'] if shape(f['geometry']).area >= min_area]
green = gj_polys('lx_green', 2e-6)
water = gj_polys('lx_water', 3e-6) + gj_polys('po_water', 3e-6)
# water only where it is on land (inside pt) to avoid double drawing at sea
save('green', green); save('water', water)

# ---------- labels
places = []
gn = {}
for line in open(_p('build', 'geo', 'PT.txt'), encoding='utf-8'):
    f = line.rstrip('\n').split('\t')
    lat, lon = float(f[4]), float(f[5])
    if f[7] in ('PPLC', 'PPLA') and lon > -10: places.append({'type': 'Feature', 'properties': {'n': {'Lisbon': 'Lisboa'}.get(f[1], f[1]), 'k': 1}, 'geometry': {'type': 'Point', 'coordinates': [lon, lat]}})
    elif f[7] == 'PPLA2' and (LXB[0] <= lon <= LXB[2] and LXB[1] <= lat <= LXB[3] or POB[0] <= lon <= POB[2] and POB[1] <= lat <= POB[3]):
        places.append({'type': 'Feature', 'properties': {'n': f[1], 'k': 2}, 'geometry': {'type': 'Point', 'coordinates': [lon, lat]}})
for gid in (2269594, 2271772, 2262957):
    pass
EXTRA = {'Cascais': (38.6968, -9.4215), 'Amadora': (38.7538, -9.2308), 'Sesimbra': (38.4445, -9.1015), 'Loures': (38.8309, -9.1685), 'Odivelas': (38.7927, -9.1838)}
for n, (lat, lon) in EXTRA.items(): places.append({'type': 'Feature', 'properties': {'n': n, 'k': 2}, 'geometry': {'type': 'Point', 'coordinates': [lon, lat]}})
seen = {p['properties']['n'] for p in places}
def osm_nodes(name, kmap):
    p = RAW + name + '.json'
    if not os.path.exists(p): return []
    out = []
    for e in json.load(open(p))['elements']:
        if e['type'] != 'node': continue
        t = e.get('tags', {}); n = t.get('name'); k = kmap(t.get('place'), e['lon'], e['lat'])
        if not n or k is None or n in seen: continue
        seen.add(n); out.append({'type': 'Feature', 'properties': {'n': n, 'k': k}, 'geometry': {'type': 'Point', 'coordinates': [e['lon'], e['lat']]}})
    return out
CITYB = (-9.235, 38.685, -9.085, 38.800)
places += osm_nodes('lx_places', lambda p, x, y: 5 if p in ('city', 'town') else 3 if (p in ('suburb', 'quarter') and CITYB[0] <= x <= CITYB[2] and CITYB[1] <= y <= CITYB[3]) else None)
places += osm_nodes('po_places', lambda p, x, y: 5 if p in ('city', 'town') else 3 if (p in ('suburb', 'quarter') and -8.69 <= x <= -8.55 and 41.13 <= y <= 41.19) else None)
for n, lon, lat in [('Rio Tejo', -9.04, 38.80), ('Oceano Atlântico', -9.62, 38.62), ('Rio Sado', -8.80, 38.47), ('Rio Douro', -8.56, 41.135), ('Mar da Palha', -9.03, 38.71)]:
    places.append({'type': 'Feature', 'properties': {'n': n, 'k': 4}, 'geometry': {'type': 'Point', 'coordinates': [lon, lat]}})
save('places', places)
print({k: len(v) for k, v in dict(roads=roads, minor=minor, rail=rail, green=green, water=water, places=places, rivers=rivers, dist=dist).items()})

# ---------- mapshaper: simplify per layer, combine into TopoJSON
def ms(*args): r = subprocess.run([MS, *args], capture_output=True, text=True); print(r.stderr.strip()[-300:]) if r.returncode else None
S = {'pt': 25, 'es': 400, 'border': 150, 'rivers': 150, 'roads': 14, 'minor': 7, 'rail': 14, 'green': 12, 'water': 10}
for k, iv in S.items():
    if not os.path.exists(TMP + k + '.geojson'):
        if os.path.exists(TMP + k + '_s.geojson'): os.remove(TMP + k + '_s.geojson')
        continue
    extra = ['-dissolve', 'c'] if k == 'roads' else (['-dissolve'] if k in ('minor', 'rail') else [])
    ms('-i', TMP + k + '.geojson', 'snap', '-simplify', 'dp', f'interval={iv}', 'keep-shapes', '-filter-slivers', *extra, '-o', 'precision=0.00001', TMP + k + '_s.geojson', 'force')
ms('-i', TMP + 'dist_poly.geojson', '-simplify', 'dp', 'interval=300', '-innerlines', '-o', TMP + 'dist_s.geojson', 'force')
import shutil; shutil.copy(TMP + 'places.geojson', TMP + 'places_s.geojson')
order = ['es', 'pt', 'water', 'green', 'rivers', 'dist', 'border', 'roads', 'rail', 'minor', 'places']
files = [TMP + k + '_s.geojson' for k in order if os.path.exists(TMP + k + '_s.geojson')]
# rename layers by file name stem
ms('-i', *files, 'combine-files', '-each', 'void 0', '-o', 'format=topojson', 'quantization=100000', _p('data', 'basemap.json'), 'force')
t = json.load(open(_p('data', 'basemap.json')))
t['objects'] = {k.replace('_s', ''): v for k, v in t['objects'].items()}
json.dump(t, open(_p('data', 'basemap.json'), 'w'), separators=(',', ':'))
print('objects', list(t['objects']), os.path.getsize(_p('data', 'basemap.json')))
