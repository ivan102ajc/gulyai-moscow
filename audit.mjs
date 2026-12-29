import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const url = process.argv[2] || "http://localhost:5173";
for (const [engine, width, height] of [
  [chromium, 320, 640],
  [webkit, 390, 844],
  [chromium, 1280, 900],
]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("Failed to load resource"))
        errors.push(m.text());
    });
    await p.clock.setFixedTime(new Date("2026-12-29T18:15:00Z"));
    await p.goto(url, { waitUntil: "domcontentloaded" });
    const btn = (name) => p.getByRole("button", { name, exact: true }).first(),
      tap = (name) => btn(name).tap(),
      shot = async (name) => {
        await p.evaluate(() => document.fonts.ready);
        await p.screenshot({
          path: process.env.TMPDIR + "/screenshots/" + width + name + ".png",
        });
        assert(
          (await p.evaluate(() => document.documentElement.scrollWidth)) <=
            width + 1,
        );
      };
    await btn("Подобрать маршрут").waitFor();
    await shot("home");
    let box = await btn("Подобрать маршрут").boundingBox();
    assert(
      box.y + box.height <
        (width < 841 ? (await p.locator("nav").boundingBox()).y : height),
    );
    await p
      .locator(".search input")
      .fill("Завтра с друзьями 4 человека на авто в 9:30 на 2 часа до 3 000 ₽");
    await tap("Подобрать маршрут");
    await shot("form");
    const values = await p
      .locator(".panel input")
      .evaluateAll((xs) => xs.map((x) => x.value));
    await tap("Шуша");
    await shot("events");
    const past = await p.getByText("Начать с события", { exact: true }).count();
    await tap("Места");
    const search = p.getByPlaceholder("Название, район или метро");
    await search.fill("несуществующее");
    await shot("empty");
    const auto = await p.getByText(/Автоподбор/).count();
    console.log(width, values, past, auto, errors);
    assert.deepEqual(values.slice(1, 5), ["09:30", "2", "3000", "4"]);
    assert.equal(past + auto, 0);
    await search.fill("Манежная площадь");
    await p.getByText(/Автоподбор/).tap();
    await p.waitForSelector(".stop");
    assert.equal(await p.locator(".stop").count(), 1);
    await tap("Сохранить");
    await tap("Я на месте");
    await tap("Назад");
    await p.reload();
    await tap("Маршрут");
    await btn("Я на месте").waitFor();
    await tap("Я на месте");
    await tap("Изменить маршрут");
    await p
      .getByPlaceholder("Название, район или метро")
      .fill("Красная площадь");
    await tap("Добавить в маршрут");
    await tap("Открыть маршрут");
    await p.getByText("Следующая точка · 2 из 2").waitFor();
    await shot("walk");
    const next = await btn("Я на месте").boundingBox();
    assert(
      next.y + next.height <
        (width < 841 ? (await p.locator("nav").boundingBox()).y : height),
    );
    await tap("Избранное");
    await btn("Удалить маршрут").tap();
    await tap("Отменить");
    await btn("Удалить маршрут").waitFor();
    await p.evaluate(() => {
      localStorage.setItem("walk:draft", "[null]");
      localStorage.setItem("walk:history", "[null]");
      localStorage.setItem("walk:progress", "[null]");
    });
    await p.reload();
    await tap("Избранное");
    await btn("Удалить маршрут").waitFor();
    assert.deepEqual(errors, []);
    console.log(width, "ok");
  } finally {
    await b.close();
  }
}