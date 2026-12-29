# Гуляй Москва
React + TypeScript + Tailwind + Leaflet. Node 24+, `npm ci`, `npm run dev`. Сборка: `npm run build`. Vercel публикует main. Проверки: `npm run lint`, `node test.mjs`, `npx playwright install chromium`, затем при работающем Vite `node flow.mjs http://localhost:5173` (задайте TMPDIR для снимков).

- src/data.ts — 34 демонстрационных места; часы повторяются ежедневно, сеансы, цены и рейтинги условные. Фото — тематические иллюстрации, не виды конкретных заведений.
- src/planner.ts — разбор ключевых слов, ранжирование, расчёт пути по прямой с коэффициентом, учёт ожидания и стоимости для группы, декодирование ссылки. Это не навигация и не прогноз погоды.
- src/Preferences.tsx — параметры. src/Map.tsx — адаптер карты OSM. src/App.tsx — экраны, история, избранное и прогресс в localStorage. Ссылка содержит параметры и точки, но не отметки о посещении. Для пересылки используйте «Поделиться».
- Для реальных данных нужны интеграции с площадками и билетными операторами, геокодинг и маршрутизация, погода, при желании серверный ключ LLM. Секреты не помещать в клиент. Для демо ключи не требуются.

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
