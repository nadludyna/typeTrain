import { describe, expect, it } from "vitest";
import { AWAY_AFTER_MS, pauseAfter, QUIET_AFTER_MS } from "./pause";

describe("pauseAfter", () => {
  it("is typing, then a quiet pause, then away", () => {
    expect(pauseAfter(0)).toBe("");
    expect(pauseAfter(QUIET_AFTER_MS - 1)).toBe("");
    expect(pauseAfter(QUIET_AFTER_MS)).toBe("quiet");
    expect(pauseAfter(AWAY_AFTER_MS - 1)).toBe("quiet");
    expect(pauseAfter(AWAY_AFTER_MS)).toBe("away");
  });
});
