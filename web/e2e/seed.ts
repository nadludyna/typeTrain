// A returning visitor: the first visit's intro and guide are behind them,
// so the page takes keys at once. For the browser checks and the latency script.

import type { BrowserContext, Page } from "@playwright/test";

export const returning = (at: Page | BrowserContext) =>
  at.addInitScript(() => {
    localStorage.setItem("tt.introSeen", "true");
    localStorage.setItem("tt.guideSeen", "true");
  });
