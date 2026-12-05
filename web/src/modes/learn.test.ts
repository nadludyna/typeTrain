import { describe, expect, it } from "vitest";
import type { Letter } from "../core/api-types";
import { learnFocus, learnTarget } from "./learn";

const letter = (char: string, open: boolean): Letter => ({ char, count: 0, level: 0, avgMs: 0, mastered: false, open });
const learn = (unlocked: number, focus = "") => ({
  letters: ["s", "a", "l", "d", "f"].map((c, i) => letter(c, i < unlocked)),
  unlocked,
  focus,
  mastery: 90,
});

describe("learnFocus", () => {
  it("is the letter the server picked for the round when it is open", () => {
    expect(learnFocus(learn(4), "a")).toBe("a");
  });

  it("is the letter the stats name before a round has started", () => {
    expect(learnFocus(learn(4, "a"), "")).toBe("a");
    expect(learnFocus(learn(4, "a"), "l")).toBe("l");
  });

  it("is the newest open letter when neither names an open one", () => {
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

  it("is a slipped older letter, back to the mastery mark: the server keeps it in focus until then", () => {
    // "a" slipped: the rounds lean on it, not on "d", until it is at the mark again (being over the slip line is not enough)
    const t = learnTarget(learn(4), "a");
    expect([t?.letter.char, t?.line, t?.next?.char, t?.holding]).toEqual(["a", 90, "f", true]);
  });

  it("is the slipped letter the stats name before a round has started", () => {
    const t = learnTarget(learn(4, "a"), "");
    expect([t?.letter.char, t?.holding]).toEqual(["a", true]);
  });

  it("is nothing without Learn's stats", () => {
    expect(learnTarget(null, "a")).toBeNull();
  });
});
