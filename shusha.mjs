import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const [engine, width, height] of [
  [chromium, 1360, 920],
  [webkit, 390, 844],
  [chromium, 320, 640],
]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      geolocation: { latitude: 55.752, longitude: 37.601 },
      permissions: ["geolocation"],
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(7500);
    const tap = (name) =>
      p.getByRole("button", { name, exact: true }).first().tap();
    const shot = async (n) => {
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({
        path: process.env.TMPDIR + "/" + width + n + ".png",
      });
      assert(
        (await p.evaluate(() => document.documentElement.scrollWidth)) <=
          width + 1,
      );
    };
    await p.goto(process.argv[2] || "http://localhost:5173", {
      waitUntil: "domcontentloaded",
    });
    await p.waitForSelector(".shusha");
    await shot("shusha");
    await tap("Погладить Шушу");
    await p.locator("[role=status]").first().waitFor();
    await tap("Рядом со мной");
    await p.waitForSelector("article");
    await shot("places");
    await p
      .getByPlaceholder("Название, район или метро")
      .fill("Художественный");
    await p
      .locator("article")
      .filter({ hasText: "Арбатская площадь" })
      .first()
      .waitFor();
    await tap("На карте");
    await p.waitForSelector(".leaflet-marker-icon");
    await tap("Списком");
    await p.getByText("Добавить в маршрут", { exact: true }).first().tap();
    await tap("Открыть маршрут");
    await tap("Сохранить");
    await tap("Я на месте");
    await tap("Шуша");
    await tap("Мятный");
    await p.reload();
    await p.waitForSelector(".shusha");
    assert((await p.locator('.shusha [fill="#67d8bd"]').count()) > 0);
    await tap("Избранное");
    await p.locator(".resume").first().tap();
    await p.getByText("Прогулка завершена!").waitFor();
    assert.deepEqual(errors, []);
    console.log(width, "ok");
  } finally {
    await b.close();
  }
}
