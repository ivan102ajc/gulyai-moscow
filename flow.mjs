import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
try {
  const page = await b.newPage({ viewport: { width: 1360, height: 930 } });
  page.setDefaultTimeout(4000);
  page.on("pageerror", (e) => {
    throw e;
  });
  const url = process.argv[2] || "http://localhost:5173";
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: process.env.TMPDIR + "/city.png" });
  await page
    .locator("input")
    .first()
    .fill("Завтра бесплатно на ВДНХ на 5 часов");
  await click("Подобрать маршрут");
  await page.locator("input[type=time]").fill("12:00");
  await click("Показать места");
  await page.getByText("Добавить в маршрут", { exact: true }).first().click();
  await page.getByText("Добавить в маршрут", { exact: true }).first().click();
  await click("Открыть маршрут");
  await click("Сохранить");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await click("Избранное");
  await page.locator(".resume").first().click();
  assert.equal(await page.locator(".stop").count(), 2);
  await page.waitForSelector(".leaflet-marker-icon");
  assert.equal(await page.locator(".leaflet-marker-icon").count(), 3);
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await click("Поделиться");
  const link = await page.evaluate(() => navigator.clipboard.readText());
  assert(link.startsWith(new URL(url).origin + "/#"));
  const fresh = await b.newPage({ viewport: { width: 360, height: 800 } });
  await fresh.goto(link, { waitUntil: "domcontentloaded" });
  await fresh.waitForSelector(".stop");
  assert.equal(await fresh.locator(".stop").count(), 2);
  await fresh.close();
  await click("Я на месте");
  await page.reload();
  await click("Маршрут");
  await page.getByText("Следующая точка · 2 из 2").waitFor();
  await click("Я на месте");
  await page.getByText("Прогулка завершена!").waitFor();
  await click("Главная");
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: process.env.TMPDIR + "/mobile.png" });
  for (let i = 0; i < 4; i++) {
    await page.locator(".story").nth(i).click();
    await page.waitForSelector(".stop");
    assert.equal(await page.locator(".stop strong").count(), 0);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log(await page.locator("main h3").first().innerText());
    await click("Главная");
  }
} finally {
  await b.close();
}
