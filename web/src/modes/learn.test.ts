import { describe, expect, it } from "vitest";
import type { Letter } from "../core/api-types";
import { learnFocus, learnTarget } from "./learn";

const letter = (char: string, open: boolean): Letter => ({ char, count: 0, level: 0, avgMs: 0, mastered: false, open });
const learn = (unlocked: number) => ({
  letters: ["s", "a", "l", "d", "f"].map((c, i) => letter(c, i < unlocked)),
  unlocked,
  mastery: 90,
  slip: 80,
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

describe("learnTarget", () => {
  it("is the newest letter, to the mastery mark, while nothing slipped", () => {
    const t = learnTarget(learn(4), "d");
    expect([t?.letter.char, t?.line, t?.next?.char, t?.holding]).toEqual(["d", 90, "f", false]);
  });

  it("is a slipped older letter, to the slip line, when it holds the next one back", () => {
    // the newest is over its mark, but "a" slipped: the next letter waits for "a", not for "d"
    const t = learnTarget(learn(4), "a");
    expect([t?.letter.char, t?.line, t?.next?.char, t?.holding]).toEqual(["a", 80, "f", true]);
  });

  it("is nothing without Learn's stats", () => {
    expect(learnTarget(null, "a")).toBeNull();
  });
});
