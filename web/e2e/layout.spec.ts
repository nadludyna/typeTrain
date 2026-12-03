// Every screen and layer with a history in it, mid-round and in a pause too,
// at every window size, in both themes and every language, must pass the
// layout check (layout.ts).

import { execFileSync } from "node:child_process";
import { expect, type Page, test } from "@playwright/test";
import { en, type Key } from "../src/core/texts/en.ts";
import { pl } from "../src/core/texts/pl.ts";
import { ru } from "../src/core/texts/ru.ts";
import { layoutProblems } from "./layout.ts";

// a laptop, a small laptop, a desktop, a phone (which shows the page but does not type)
const LAPTOP = { width: 1366, height: 768 };
const SIZES = [
  LAPTOP,
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 390, height: 844 },
  { width: 683, height: 384 }, // a laptop at 200 % zoom
];
// a phone has a touch screen, and the page reads it so (the "phone" variant in app.css)
const touch = (size: { width: number }) => size.width === 390;
const THEMES = ["dark", "light"];
const LANGS = { en, pl, ru };
const FONTS = ["Geist Mono", "Space Grotesk"];
const SCREENS: ("welcome" | "learn" | "reinforce")[] = ["welcome", "learn", "reinforce"];

let demo = "";
let clean = ""; // Reinforce ends on a clean round: its stats show a clean streak at its record
test.beforeAll(() => {
  demo = execFileSync("go", ["-C", "..", "run", "./tools/demo"], { encoding: "utf8" });
  clean = execFileSync("go", ["-C", "..", "run", "./tools/demo", "-clean"], { encoding: "utf8" });
});

/** settled waits until every animation that ends has ended. */
async function settled(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            // a looping animation (the key a screen waits for) never ends
            .filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations !== Infinity).length,
      ),
    )
    .toBe(0);
  // and the zoom each screen is scaled to its room by (ui/fit.ts) stays the same for a few frames: what changed size
  // is scaled in the frame after, and a screen that keeps scaling itself, frame after frame, is broken even in the
  // frames it looks right
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const zooms = () => [...document.querySelectorAll<HTMLElement>("[style*='zoom']")].map((el) => el.style.zoom);
          const first = zooms().join();
          for (let i = 0; i < 6; i++) {
            await new Promise((r) => requestAnimationFrame(r));
            if (zooms().join() !== first) return false;
          }
          return true;
        }),
      { message: "the zoom settles", timeout: 3000 },
    )
    .toBe(true);
}

async function check(page: Page, state: string) {
  await settled(page);
  // what the page looked like when it was off, should it not settle by itself: in the failure's message, which
  // every reporter prints (CI's github reporter shows no console output)
  let atFirst = "";
  const first = await page.evaluate(layoutProblems, FONTS);
  if (first.length) {
    const sizes = await page.evaluate(() => {
      const box = (el: Element | null) => el && JSON.stringify(el.getBoundingClientRect().toJSON());
      const region = document.querySelector("main section[aria-label]");
      return {
        zoom: region instanceof HTMLElement ? region.style.zoom : "",
        region: box(region),
        room: region?.parentElement?.clientHeight,
        footer: box(document.querySelector("footer")),
        fonts: [...document.fonts].filter((f) => f.status !== "loaded").map((f) => `${f.family} ${f.status}`),
      };
    });
    atFirst = `; at first ${JSON.stringify(first)}, ${JSON.stringify(sizes)}`;
  }
  // a screen scaled to its room settles within a few frames; one that stays off fails
  await expect
    .poll(() => page.evaluate(layoutProblems, FONTS), { message: `${state}${atFirst}`, timeout: 3000 })
    .toEqual([]);
}

for (const size of SIZES) {
  test.describe(`${size.width}×${size.height}`, () => {
    test.use({ viewport: size, isMobile: touch(size), hasTouch: touch(size) });
    for (const theme of THEMES) {
      for (const [lang, table] of Object.entries(LANGS)) {
        const t = (k: Key) => table[k] ?? en[k];
        test(`layout at ${size.width}×${size.height}, ${theme}, ${lang}`, async ({ page }) => {
          await page.addInitScript(
            (kept) => {
              for (const [k, v] of Object.entries(kept)) localStorage.setItem(`tt.${k}`, JSON.stringify(v));
            },
            { introSeen: true, guideSeen: true, welcomed: true, theme, lang },
          );
          await page.goto("/");
          await check(page, "a new visitor's Basics");
          await page.evaluate(() => localStorage.setItem("tt.screen", JSON.stringify("learn")));
          await page.reload();
          await check(page, "Learn's check-in");

          expect((await page.request.post("/api/import", { data: demo })).ok()).toBe(true);
          await page.evaluate(() => localStorage.setItem("tt.checkedIn", "true"));
          for (const screen of SCREENS) {
            await page.evaluate((s) => localStorage.setItem("tt.screen", JSON.stringify(s)), screen);
            await page.reload();
            await expect(page.getByRole("region", { name: /./ }).first()).toBeVisible();
            await check(page, screen);
            if (screen !== "welcome") {
              // mid-round and in a pause, where the row under the text changes its words
              const text = await page.$$eval("[data-text] > span[data-m]", (l) => l.map((e) => e.textContent).join(""));
              for (const ch of text.slice(0, 6)) await page.keyboard.press(ch === " " ? "Space" : ch);
              await check(page, `${screen}: typing`);
              await page.waitForTimeout(2600);
              await check(page, `${screen}: a pause`);
              await page.keyboard.press("Tab"); // the round starts again, as it was
              await page.keyboard.press("Backquote");
              const stats = page.getByRole("region", { name: `${t(`nav.${screen}`)} ${t("nav.stats")}` });
              await expect(stats).toBeVisible();
              await check(page, `${screen}: stats`);
              if (size.width >= LAPTOP.width && size.height >= LAPTOP.height) {
                // on a laptop the stats are one screen: nothing hides below, "esc back" included
                // read until the stats are scaled to the room (ui/fit.ts follows their height a frame later)
                const hidden = () =>
                  stats.evaluate((el) =>
                    el.parentElement ? el.parentElement.scrollHeight - el.parentElement.clientHeight : 0,
                  );
                await expect.poll(hidden, { message: `${screen}: stats scroll by` }).toBeLessThanOrEqual(1);
              }
              await page.keyboard.press("Escape");
            }
            await page.keyboard.press("Escape");
            await expect(page.getByRole("dialog")).toBeVisible();
            await check(page, `${screen}: settings`);
            await page.keyboard.press("Escape");
            await expect(page.getByRole("dialog")).toHaveCount(0);
          }

          // the stats at the longest words their tiles have: the demo's "none yet" above, here "personal best"
          expect((await page.request.post("/api/import", { data: clean })).ok()).toBe(true);
          await page.evaluate(() => localStorage.setItem("tt.screen", JSON.stringify("reinforce")));
          await page.reload();
          await expect(page.getByRole("region", { name: /./ }).first()).toBeVisible();
          await page.keyboard.press("Backquote");
          await expect(page.getByRole("region", { name: `${t("nav.reinforce")} ${t("nav.stats")}` })).toBeVisible();
          await check(page, "reinforce: stats of a clean streak at its record");
        });
      }
    }
  });
}
