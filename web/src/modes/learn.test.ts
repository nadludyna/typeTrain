import { describe, expect, it } from "vitest";
import type { Letter } from "../core/api-types";
import { learnFocus } from "./learn";

const letter = (char: string, open: boolean): Letter => ({ char, count: 0, level: 0, avgMs: 0, mastered: false, open });
const learn = (unlocked: number) => ({
  letters: ["s", "a", "l", "d", "f"].map((c, i) => letter(c, i < unlocked)),
  unlocked,
});

describe("learnFocus", () => {
  it("is the letter the server picked for the round when it is open", () => {
    expect(learnFocus(learn(4), "a")).toBe("a");
  });

  it("is the newest open letter before a round, or when the pick is not open", () => {
    expect(learnFocus(learn(4), "")).toBe("d");
    expect(learnFocus(learn(4), "f")).toBe("d");
  });

  it("is nothing without Learn's stats", () => {
    expect(learnFocus(null, "a")).toBe("");
  });
});
