import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const [engine, width, height] of [
  [webkit, 390, 844],
  [chromium, 320, 640],
  [chromium, 1360, 900],
]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      colorScheme: width === 320 ? "dark" : "light",
    });
    p.setDefaultTimeout(6000);
    p.on("pageerror", (e) => {
      throw e;
    });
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
    await tap("Места");
    await p.locator("article").first().waitFor();
    await shot("catalog");
    assert(
      (await p.locator("article h3").first().boundingBox()).y < height - 90,
    );
    await tap("Главная");
    await p.locator(".search input").fill("Завтра кофе и парк на Арбате");
    await tap("Подобрать маршрут");
    await p.waitForSelector(".proposal");
    await shot("preview");
    const names = () => p.locator(".stop h3").allTextContents();
    await tap("Открыть прогулку");
    await p.waitForSelector(".stop");
    await tap("Я на месте");
    const before = await names();
    assert(before.length >= 2);

    await tap("Заменить");
    await p.locator("dialog .alternative").first().tap();
    const after = await names();
    assert.equal(after[0], before[0]);
    assert.notEqual(after[1], before[1]);
    assert.deepEqual(after.slice(2), before.slice(2));
    await tap("Отменить замену");
    assert.deepEqual(await names(), before);
    await tap("Главная");
    await p.reload();
    await tap("Продолжить прогулку");
    await p.getByText(/Следующая точка · 2/).waitFor();
    console.log(width, "ok");
  } finally {
    await b.close();
  }
}
