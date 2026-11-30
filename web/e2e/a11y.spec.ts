// An automated accessibility scan (axe, WCAG 2.1 A and AA) of every screen
// and layer with a history in it, in both themes (contrast differs) and on a
// laptop and a phone.

import { execFileSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const SIZES = [
  { width: 1366, height: 768 },
  { width: 390, height: 844 },
];
const THEMES = ["dark", "light"];
const SCREENS: ("welcome" | "learn" | "reinforce" | "freetype")[] = ["welcome", "learn", "reinforce", "freetype"];

let demo = "";
test.beforeAll(() => {
  demo = execFileSync("go", ["-C", "..", "run", "./tools/demo"], { encoding: "utf8" });
});

/** scan lists what axe finds on the page as it is now, one line each. */
async function scan(page: Page, state: string) {
  await page.waitForTimeout(450); // the screen's entrance is over
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const found = violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id} (${v.impact}): ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1]?.trim()}`),
  );
  expect(found, state).toEqual([]);
}

for (const size of SIZES) {
  for (const theme of THEMES) {
    test(`accessibility at ${size.width}×${size.height}, ${theme}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.addInitScript(
        (kept) => {
          for (const [k, v] of Object.entries(kept)) localStorage.setItem(`tt.${k}`, JSON.stringify(v));
        },
        { introSeen: true, guideSeen: true, welcomed: true, theme },
      );
      await page.goto("/");
      await scan(page, "a new visitor's Basics");
      expect((await page.request.post("/api/import", { data: demo })).ok()).toBe(true);
      await page.evaluate(() => localStorage.setItem("tt.checkedIn", "true"));
      for (const screen of SCREENS) {
        await page.evaluate((s) => localStorage.setItem("tt.screen", JSON.stringify(s)), screen);
        await page.reload();
        await scan(page, screen);
        if (screen !== "welcome") {
          await page.keyboard.press("Backquote");
          await scan(page, `${screen}: stats`);
          await page.keyboard.press("Escape");
        }
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toBeVisible();
        await scan(page, `${screen}: settings`);
        await page.keyboard.press("Escape");
      }
    });
  }
}

for (const theme of THEMES) {
  test(`accessibility of the first visit's guide, ${theme}`, async ({ page }) => {
    await page.addInitScript((theme) => {
      localStorage.setItem("tt.introSeen", "true");
      localStorage.setItem("tt.theme", JSON.stringify(theme));
    }, theme);
    await page.goto("/");
    await expect(page.getByRole("dialog")).toBeVisible();
    for (let step = 1; (await page.getByRole("dialog").count()) > 0; step++) {
      await scan(page, `guide, step ${step}`);
      await page.keyboard.press("Enter");
    }
  });
}
