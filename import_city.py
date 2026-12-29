"""python import_city.py input.osm.pbf moscow.geojson output.json (osmium, shapely)"""
import sys,json,osmium as osm,shapely as geo,math
from shapely.geometry import shape

src,polygon,dest=sys.argv[1:]
border=shape(json.load(open(polygon)));geo.prepare(border)
stamp=osm.io.Reader(src).header().get('osmosis_replication_timestamp')[:10]
kinds={'amenity':{'cafe':'Кафе','restaurant':'Ресторан','fast_food':'Быстрая еда','food_court':'Фуд-корт','ice_cream':'Мороженое','pub':'Бар','bar':'Бар','biergarten':'Бар','nightclub':'Клуб','theatre':'Театр','cinema':'Кино','arts_centre':'Выставка','library':'Библиотека','community_centre':'Культурный центр','concert_hall':'Концерт','planetarium':'Планетарий','events_venue':'События','marketplace':'Рынок'},'tourism':{'museum':'Музей','gallery':'Галерея','zoo':'Зоопарк','aquarium':'Океанариум','theme_park':'Аттракционы','attraction':'Необычное','viewpoint':'Виды','artwork':'Арт-объект'},'leisure':{'park':'Парк','garden':'Сад','playground':'Детям','amusement_arcade':'Игры','ice_rink':'Каток','water_park':'Аквапарк','bowling_alley':'Боулинг','sports_centre':'Спорт','escape_game':'Квест','dance':'Танцы','beach_resort':'Пляж','trampoline_park':'Батуты','stadium':'Стадион','swimming_pool':'Бассейн'},'historic':{'monument':'Памятник','castle':'Архитектура','manor':'Усадьба','fort':'Архитектура'},'shop':{'books':'Книги','bakery':'Пекарня','mall':'Торговый центр','confectionery':'Кондитерская'},'railway':{'station':'Метро'},'place':{'square':'Площадь'}}
rows=[];metro={};seen=set();areas={};fac=osm.geom.WKBFactory()
for obj in osm.FileProcessor(src).with_locations().with_areas().with_filter(osm.filter.KeyFilter(*kinds,'admin_level')):
 t=obj.tags;name=t.get('name:ru') or t.get('name');
 if not name or t.get('access') in ('no','private','permit','members','military') or t.get('disused')=='yes' or t.get('construction') or t.get('abandoned')=='yes':continue
 kind=next((v[t.get(k)] for k,v in kinds.items() if t.get(k) in v),None)
 district=t.get('admin_level') in ('8','9','10') and t.get('boundary')=='administrative'
 if not kind and not district:continue
 if obj.is_node():
  x,y=obj.location.lon,obj.location.lat;oid=obj.id
 elif obj.is_area():
  try:
   loc=next(iter(next(iter(obj.outer_rings())))).location
   if not 36.3<loc.lon<38.6 or not 54.9<loc.lat<56.4:continue
   g=geo.from_wkb(fac.create_multipolygon(obj));pt=g.representative_point();x,y=pt.x,pt.y
   if district and geo.contains_xy(border,x,y):areas[name]=g;continue
   oid=(100000000000 if obj.from_way() else 200000000000)+obj.orig_id()
  except Exception:continue
 else:continue
 if not geo.contains_xy(border,x,y) or not kind:continue
 lat,lon=round(y,6),round(x,6)
 if kind=='Метро':
  if t.get('station')=='subway' or t.get('subway')=='yes':metro[name]=[name,lat,lon]
  continue
 key=(name.casefold(),round(y,4),round(x,4))
 if key in seen:continue
 seen.add(key)
 site=t.get('website') or t.get('contact:website') or ''
 if not site.startswith(('https://','http://')) or len(site)>350:site=''
 addr=', '.join(filter(None,[t.get('addr:street') or t.get('addr:place'),t.get('addr:housenumber')]))
 rows.append([oid,name,kind,lat,lon,addr,t.get('opening_hours',''),site,t.get('fee',''),t.get('wheelchair','')])
for g in areas.values():geo.prepare(g)
for r in rows:r.append('')
if rows:
 points=geo.points([[r[4],r[3]] for r in rows]);tree=geo.STRtree(points)
 for name,g in sorted(areas.items(),key=lambda i:-i[1].area):
  for i in tree.query(g,predicate='contains'):rows[i][-1]=name.replace('муниципальный округ ','').replace('район ','')
print(stamp,len(rows),len(metro),len(areas),sum(bool(r[-1]) for r in rows),sum(r[0]>1e11 for r in rows))
json.dump(dict(stamp=stamp,metro=sorted(metro.values()),rows=sorted(rows)),open(dest,'w'),ensure_ascii=False,separators=(',',':'))
