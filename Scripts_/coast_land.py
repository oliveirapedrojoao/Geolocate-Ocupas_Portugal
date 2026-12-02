import json, sys
from shapely.geometry import LineString, box, Polygon, MultiPolygon, Point
from shapely.ops import linemerge, unary_union, polygonize
def land_from_coast(path, bbox):
    d=json.load(open(path))
    lines=[]
    for e in d['elements']:
        if e['type']=='way' and 'geometry' in e:
            pts=[(g['lon'],g['lat']) for g in e['geometry'] if g]
            if len(pts)>1: lines.append(LineString(pts))
    merged=linemerge(lines)
    B=box(*bbox)
    merged=merged.intersection(B)
    # polygonize bbox boundary + coastline
    faces=list(polygonize(unary_union([B.boundary, merged])))
    # classify faces: land is on the LEFT of coastline direction
    segs=[]
    geoms=getattr(merged,'geoms',[merged])
    for g in geoms:
        cs=list(g.coords)
        for i in range(0,len(cs)-1, max(1,len(cs)//50)):
            (x0,y0),(x1,y1)=cs[i],cs[i+1]
            mx,my=(x0+x1)/2,(y0+y1)/2; dx,dy=x1-x0,y1-y0; L=(dx*dx+dy*dy)**.5 or 1
            segs.append((Point(mx-dy/L*1e-5,my+dx/L*1e-5),Point(mx+dy/L*1e-5,my-dx/L*1e-5)))
    land=[]
    for f in faces:
        l=sum(1 for a,b in segs if f.contains(a)); w=sum(1 for a,b in segs if f.contains(b))
        if l>w: land.append(f)
    return unary_union(land), len(faces), len(land)
if __name__=='__main__':
    L,nf,nl=land_from_coast(sys.argv[1], tuple(map(float,sys.argv[2].split(','))))
    print(nf,nl,L.geom_type, round(L.area,4), L.bounds)
