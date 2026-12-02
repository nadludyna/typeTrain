// The first visit: the logo, the guide, and that neither comes back.

import { expect, test } from "@playwright/test";

test("first visit: the logo types itself, a key skips it, the guide goes part by part, and neither comes back", async ({
  page,
}) => {
  await page.goto("/");
  const cover = page.getByTestId("intro");
  await expect(cover).toBeVisible();
  await page.keyboard.press("x"); // skips the logo; types nothing into the lesson
  const guide = page.getByRole("dialog", { name: "Modes" });
  await expect(guide).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Your space" })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(guide).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("main p[aria-label]")).toHaveAttribute("aria-label", "fj");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Index fingers on F and J" })).toBeVisible();
  await expect(cover).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // settings play the guide again
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Replay guide" }).click();
  await expect(guide).toBeVisible();
});
