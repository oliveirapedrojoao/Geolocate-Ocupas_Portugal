import json, time, urllib.request, urllib.parse, os, sys
import os as _os
_ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
def _p(*a): return _os.path.join(_ROOT, *a)
CACHE=_p('build', 'work_geocache.json')
cache=json.load(open(CACHE)) if os.path.exists(CACHE) else {}
UA='MemoriasAutogestaoMap/1.0 (historical research map)'
def nom(q):
    if q in cache: return cache[q]
    url='https://nominatim.openstreetmap.org/search?'+urllib.parse.urlencode({'q':q,'format':'jsonv2','limit':3,'countrycodes':'pt','addressdetails':0})
    req=urllib.request.Request(url,headers={'User-Agent':UA,'Accept-Language':'pt'})
    r=json.load(urllib.request.urlopen(req,timeout=30)); time.sleep(1.2)
    cache[q]=[{'lat':float(x['lat']),'lon':float(x['lon']),'name':x.get('display_name','')[:120],'type':x.get('type'),'cat':x.get('category')} for x in r]
    json.dump(cache,open(CACHE,'w'),ensure_ascii=False,indent=0)
    return cache[q]
if __name__=='__main__':
    sys.path.insert(0, _os.path.dirname(__file__)); import cases_def as C
    qs=[v[2][1] for v in C.CASES.values() if v[2] and v[2][0]=='nom']+[f['nom'] for f in C.CSV_FIX.values() if 'nom' in f]
    for q in qs:
        r=nom(q); print(q,'=>',[(round(x['lat'],5),round(x['lon'],5),x['type'],x['name'][:70]) for x in r[:2]])
