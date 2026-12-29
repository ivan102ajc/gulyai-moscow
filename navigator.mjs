import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const [engine, width, height] of [
  [chromium, 320, 640],
  [webkit, 390, 844],
  [chromium, 1280, 850],
]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      colorScheme: "dark",
      geolocation: { latitude: 55.752, longitude: 37.601 },
      permissions: ["geolocation"],
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const tap = (name) =>
      p.getByRole("button", { name, exact: true }).first().tap();
    const shot = async (n) => {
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
    await tap("Подобрать маршрут");
    await tap("Музей");
    await tap("Театр");
    await p.locator(".interests").evaluate((e) => e.scrollIntoView());
    await shot("interests");
    assert.equal(
      await p.locator(".interests [aria-pressed=true] svg").count(),
      2,
    );
    await tap("Очистить выбор");
    assert.equal(await p.locator(".interests [aria-pressed=true]").count(), 0);
    await tap("Главная");
    await p.locator(".story").nth(1).tap();
    await p.waitForSelector("path.active-road");
    assert(
      (await p.locator("path.active-road").first().getAttribute("d")).length >
        30,
    );
    await tap("Начать навигацию");
    await p.waitForSelector(".my-location");
    await p.waitForTimeout(1400);
    await shot("navigator");
    console.log(
      await p.locator(".navigator").innerText(),
      await p.locator(".map svg").first().boundingBox(),
    );
    await p.context().setGeolocation({ latitude: 55.754, longitude: 37.598 });
    await p.waitForTimeout(1300);
    console.log(await p.locator(".navigator").innerText());
    await p
      .getByText(/Перестроено/)
      .first()
      .waitFor();
    await tap("Завершить навигацию");
    await p.locator(".my-location").waitFor({ state: "detached" });
    console.log(width, "ok");
  } finally {
    await b.close();
  }
}
