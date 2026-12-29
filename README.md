# Шуша · Гуляй Москва
React + TypeScript + Tailwind + Leaflet. Node 24+, `npm ci`, `npm run dev`. Сборка `npm run build`. Vercel публикует main. Проверки: `npm run lint`, `node test.mjs` (совместимость старых ссылок), `node city.test.mjs`, `npx playwright install chromium webkit`, затем при работающем Vite `node flow.mjs`, `node audit.mjs`, `node shusha.mjs`. Задайте TMPDIR и создайте в нём screenshots. Скрипты принимают URL сайта как первый аргумент. Геопозиция в тестах имитируется.

## Данные
public/moscow.json — производная база данных © OpenStreetMap contributors, лицензия [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), [атрибуция](https://www.openstreetmap.org/copyright). Выгрузка 28.12.2026 из [Geofabrik](https://download.geofabrik.de/russia/central-fed-district.html), граница Москвы — отношение 102269. Для обновления скачайте PBF и GeoJSON границы (геометрия MultiPolygon), установите `osmium shapely` в отдельную Python-среду, выполните `python import_city.py region.osm.pbf city.geojson public/moscow.json`, проверьте `node city.test.mjs` и опубликуйте. Автообновления нет. Строка: id, имя, категория, широта, долгота, адрес, график, сайт, платность, коляска, район. ID way + 10¹¹, relation + 2×10¹¹. Включены именованные объекты выбранных категорий, некоторые заведения могут отсутствовать, дублироваться или закрыться. Проверяйте условия у площадок.

src/data.ts сохраняет точки авторских маршрутов для ранее созданных ссылок. src/planner.ts — ключевые слова, оценки расстояния, времени визита и бюджета по категории, opening_hours для расписания (не билеты и не расписание сеансов). src/Map.tsx — карта, навигация открывается отдельно. Открытие карты загружает тайлы OSM. Координаты пользователя используются локально только после разрешения для сортировки; ближайшее метро приблизительное. Погода по центру Москвы от Open-Meteo. src/Shusha.tsx — персонаж. Избранное, история, прогресс и оформление в localStorage. Ссылки не включают координаты устройства. Внешние сайты указаны участниками OSM и не проверены редакцией.

## Фото Unsplash

- 0: https://images.unsplash.com/photo-1513326738677-b964603b136d
- 1: https://images.unsplash.com/photo-1520106212299-d99c443e4568
- 3: https://images.unsplash.com/photo-1547448415-e9f5b28e570d
- 5: https://images.unsplash.com/photo-1561214115-f2f134cc4912
- 6: https://images.unsplash.com/photo-1495474472287-4d71bcdd2085
- 7: https://images.unsplash.com/photo-1489599849927-2ee91cede3ba
- 8: https://images.unsplash.com/photo-1511497584788-876760111969
- 9: https://images.unsplash.com/photo-1503095396549-807759245b35
- 10: https://images.unsplash.com/photo-1514525253161-7a46d19cd819
- 11: https://images.unsplash.com/photo-1517248135467-4c7edcad34c4
## Навигатор
`public/paths/` — пешеходная сеть © OpenStreetMap contributors (ODbL 1.0), та же выгрузка 28.12.2026. Команда для обновления в пустом каталоге: `python import_paths.py region.osm.pbf city.geojson public/paths`. Файлы `.bin` — gzip JSON, ключи клеток в index.json. Формат строки: улица, направление, тройки ID узла, широта и долгота в миллионных градуса.

`src/paths.worker.ts` и `src/walk.ts`: локальный поиск A* по загруженным клеткам. Загрузка карт и данных сети требует интернета и может раскрыть район просмотра; точные GPS-координаты не записываются и не входят в ссылку. Нужны HTTPS, поддержка DecompressionStream и разрешение геолокации для ведения. Повороты вычисляются геометрически. Только пешком, без проверки текущих перекрытий, всех ограничений прохода и доступности для колясок. При больших расстояниях (более 36 клеток), разрывах сети или отсутствии дороги у точки отображается предупреждение вместо вымышленного прохода. Расчёт времени приблизительный. Перестроение обновляет текущую подсказку и участок, не изменяя исходный план.

Тесты: `node navigation.test.mjs`, `node navigator.mjs [URL]` (GPS эмулируется), `node recovery.mjs [URL]` (запрет геопозиции и восстановление после ошибки сети).