import osmium, json, sys
import os as _os
_ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
def _p(*a): return _os.path.join(_ROOT, *a)
from shapely.geometry import shape
from shapely import wkb
src, prefix, city = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv)>3 else None
CITY = tuple(map(float, city.split(','))) if city else None   # minlon,minlat,maxlon,maxlat
RAW=_p('build', 'basemap', 'raw') + _os.sep
MAJOR={'motorway','trunk','primary','secondary','motorway_link','trunk_link','primary_link','secondary_link'}
MINOR={'tertiary','residential','unclassified','living_street','pedestrian','tertiary_link'}
fab=osmium.geom.WKBFactory()
def inb(lon,lat,b): return b[0]<=lon<=b[2] and b[1]<=lat<=b[3]
class H(osmium.SimpleHandler):
    def __init__(s):
        super().__init__(); s.o={k:[] for k in ['coast','roads','city','rail','places']}; s.green=[]; s.water=[]
    def node(s,n):
        p=n.tags.get('place')
        if p in ('city','town','suburb','quarter','neighbourhood') and n.tags.get('name'):
            s.o['places'].append({'type':'node','id':n.id,'lat':n.location.lat,'lon':n.location.lon,'tags':{'place':p,'name':n.tags.get('name')}})
    def way(s,w):
        t=w.tags; hw=t.get('highway'); k=None
        if t.get('natural')=='coastline': k='coast'
        elif hw in MAJOR: k='roads'
        elif hw in MINOR and CITY: k='city'
        elif t.get('railway')=='rail' and not t.get('service'): k='rail'
        if not k: return
        try: g=[{'lon':nd.location.lon,'lat':nd.location.lat} for nd in w.nodes]
        except osmium.InvalidLocationError: return
        if k=='city' and not any(inb(p['lon'],p['lat'],CITY) for p in g): return
        s.o[k].append({'type':'way','id':w.id,'tags':{'highway':hw} if hw else {},'geometry':g})
    def area(s,a):
        t=a.tags
        green = t.get('leisure')=='park' or t.get('landuse')=='forest' or t.get('natural')=='wood'
        water = t.get('natural')=='water' and t.get('water') in ('river','reservoir','lake','basin') or t.get('waterway')=='riverbank'
        if not (green or water): return
        try: g=wkb.loads(fab.create_multipolygon(a),hex=True)
        except Exception: return
        if green:
            if CITY and not g.intersects(__import__('shapely.geometry',fromlist=['box']).box(*CITY)): return
            if g.area<2e-6: return
            s.green.append(g)
        else:
            if g.area<3e-6: return
            s.water.append(g)
h=H(); h.apply_file(src, locations=True, idx='flex_mem')
for k,v in h.o.items():
    json.dump({'elements':v},open(RAW+f'{prefix}_{k}.json','w'))
    print(prefix,k,len(v))
from shapely.geometry import mapping
for k,v in (('green',h.green),('water',h.water)):
    json.dump({'type':'FeatureCollection','features':[{'type':'Feature','properties':{},'geometry':mapping(g)} for g in v]},open(RAW+f'{prefix}_{k}.geojson','w'))
    print(prefix,k,len(v))
