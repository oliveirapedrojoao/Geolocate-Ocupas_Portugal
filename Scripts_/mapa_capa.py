"""Gera o desenho de Lisboa usado na figura da página inicial (constante MINI em app.js).

Uso: python scripts/mapa_capa.py   (depois de build_basemap.py)
Saída: build/minimap_path.txt — cole o conteúdo na constante MINI de app.js.
Nota: gera um desenho equivalente ao publicado; o traçado do litoral pode diferir
em pormenores mínimos, porque a versão publicada usou parâmetros de simplificação ligeiramente diferentes.
"""
import json, math, os
from shapely.geometry import shape, box, Polygon
from shapely.ops import unary_union
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pt = unary_union([shape(g) for g in json.load(open(os.path.join(ROOT, 'build', 'basemap', 'tmp', 'pt_s.geojson')))['geometries']])
B = (-9.33, 38.60, -8.93, 38.86)
land = pt.intersection(box(*B)).simplify(0.0010, preserve_topology=True)
k = math.cos(math.radians(38.73)); s = 600 / ((B[2] - B[0]) * k)
P = lambda x, y: ((x - B[0]) * k * s, (B[3] - y) * s)
ring = lambda cs: 'M' + 'L'.join('%.0f,%.0f' % P(x, y) for x, y in cs) + 'Z'
d = ''
for g in getattr(land, 'geoms', [land]):
    if g.area < 2e-5: continue
    d += ring(g.exterior.coords) + ''.join(ring(i.coords) for i in g.interiors if Polygon(i).area > 2e-5)
open(os.path.join(ROOT, 'build', 'minimap_path.txt'), 'w').write(d)
print(len(d), 'caracteres')
