import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
try {
  for (const offline of [false, true]) {
    const p = await b.newPage({
      permissions: [],
      viewport: { width: 390, height: 844 },
    });
    p.setDefaultTimeout(12000);
    if (offline) await p.route("**/paths/**", (r) => r.abort());
    await p.goto(process.argv[2] || "http://localhost:5173", {
      waitUntil: "domcontentloaded",
    });
    await p.locator(".story").first().click();
    await p.locator(".navigator").scrollIntoViewIfNeeded();
    const tap = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    if (offline) {
      await p.getByText(/Для части пути/).waitFor();
      assert.equal(await p.locator(".active-road").count(), 0);
      await p.unroute("**/paths/**");
      await tap("Повторить расчёт");
      await p.waitForSelector("path.active-road");
    } else {
      await tap("Начать навигацию");
      await p.getByText(/Разрешите геопозицию/).waitFor();
      assert.equal(await p.locator(".immersive").count(), 0);
      await p.waitForSelector("path.active-road");
      assert((await p.locator(".map svg").first().boundingBox()).width > 250);
      await p.waitForTimeout(1000);
      await p.screenshot({ path: process.env.TMPDIR + "/route-check.png" });
    }
    console.log(offline ? "retry ok" : "denied ok");
    await p.close();
  }
} finally {
  await b.close();
}
