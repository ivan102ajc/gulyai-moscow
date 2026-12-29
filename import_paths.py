"""Build walk tiles from the same OSM PBF and city boundary as import_city.py."""
import sys,osmium as osm,shapely as geo,json,gzip,pathlib,collections
from shapely.geometry import shape
src,polygon,dest=sys.argv[1:]
region=shape(json.load(open(polygon))).buffer(.006);geo.prepare(region)
folder=pathlib.Path(dest);folder.mkdir(parents=True,exist_ok=True)
roads={'pedestrian','footway','steps','living_street','residential','service','path','unclassified','tertiary','secondary','primary','track','cycleway'}
allowed={'yes','designated','permissive','official'}
blocked=set();tiles=collections.defaultdict(list)
for obj in osm.FileProcessor(src).with_locations().with_filter(osm.filter.KeyFilter('highway','barrier')):
 t=obj.tags;foot=t.get('foot');access=foot or t.get('access');kind=t.get('highway')
 if obj.is_node():
  if access and access not in allowed or t.get('barrier') in ('wall','fence','retaining_wall','block') and not foot:blocked.add(obj.id)
  continue
 if not obj.is_way() or kind not in roads or (access and access not in allowed) or t.get('area')=='yes' or t.get('indoor')=='yes' or t.get('construction') or t.get('sidewalk')=='no' and not foot:continue
 if kind in ('cycleway','primary','secondary','tertiary','track') and not foot and t.get('sidewalk') not in ('both','yes','left','right'):continue
 if t.get('sidewalk')=='separate' and not foot:continue
 nodes=obj.nodes
 if len(nodes)<2 or not nodes[0].location.valid():continue
 x,y=nodes[0].lon,nodes[0].lat
 if not 36.6<x<38.3 or not 55.1<y<56.25 or not geo.contains_xy(region,x,y):continue
 name=t.get('name:ru') or t.get('name') or {'steps':'Лестница','footway':'Пешеходная дорожка','path':'Тропа'}.get(kind,'')
 if t.get('footway')=='crossing':name='Переход'
 direction={'yes':1,'1':1,'-1':-1}.get(t.get('oneway:foot'),0)
 last=None;prev=None
 for n in nodes:
  if n.ref in blocked or not n.location.valid():last=None;prev=None;continue
  point=[n.ref,round(n.lat*1e6),round(n.lon*1e6)];key=(point[1]//20000,point[2]//40000)
  if prev:
   if last!=key:
    line=[name,direction,*prev];tiles[key].append(line);last=key
   line.extend(point)
  prev=point
for (y,x),lines in tiles.items():
 data=json.dumps(lines,ensure_ascii=False,separators=(',',':')).encode()
 (folder/f'{y}-{x}.bin').write_bytes(gzip.compress(data,compresslevel=5,mtime=0))
(folder/'index.json').write_text(json.dumps([f'{y}-{x}' for y,x in tiles]));print(len(tiles))
