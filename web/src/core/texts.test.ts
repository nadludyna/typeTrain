import { describe, expect, it } from "vitest";
import { en } from "./texts/en";
import { pl } from "./texts/pl";
import { ru } from "./texts/ru";
import { T, useLang } from "./texts.svelte";

describe("texts", () => {
  it("has every English text in Polish and Russian", () => {
    for (const table of [pl, ru]) expect(Object.keys(table).sort()).toEqual(Object.keys(en).sort());
  });

  it("picks the form for a number by the language's rules", () => {
    useLang("en");
    expect([1, 2, 5].map(T.footer.rounds)).toEqual(["round", "rounds", "rounds"]);
    useLang("pl");
    expect([1, 2, 5, 22].map(T.footer.rounds)).toEqual(["runda", "rundy", "rund", "rundy"]);
    useLang("ru");
    expect([1, 3, 5, 21].map(T.footer.rounds)).toEqual(["раунд", "раунда", "раундов", "раунд"]);
    expect(T.len("words-30")).toBe("30 слов");
    expect(T.len("time-15")).toBe("15 с");
    expect([1, 2, 5].map(T.stats.restarts)).toEqual(["сброшено 1 раз", "сброшено 2 раза", "сброшено 5 раз"]);
    useLang("en");
    expect([1, 3].map(T.stats.finished)).toEqual(["finished once", "finished 3 times"]);
  });

  it("fills the gaps, with letters in capitals", () => {
    useLang("en");
    expect(T.stats.bring("e", 90, "k")).toBe("Hit 90% on E to unlock K");
    expect(T.letter.home("f", true)).toBe(
      "F is a home key — rest your finger right here. Feel the bump without looking.",
    );
    expect(T.letter.reach("up", "d")).toBe("Reach up from D, then snap back home.");
  });

  it("gives the letters apart from the words, so each can stand in a tile", () => {
    useLang("en");
    expect(T.stats.tiled.bring("o", 90, "c")).toEqual([
      { text: "Hit 90% on ", letter: false },
      { text: "O", letter: true },
      { text: " to unlock ", letter: false },
      { text: "C", letter: true },
    ]);
    useLang("pl"); // the letter first, and a word starting with the same capital
    expect(T.stats.tiled.isNext("n")).toEqual([
      { text: "Następna będzie ", letter: false },
      { text: "N", letter: true },
    ]);
    useLang("en");
  });

  it("puts every count in its own form, the rounds of Learn's finish too", () => {
    useLang("en");
    expect(T.finish.took(26, 1, 1)).toBe("All 26 letters in 1 day · 1 round");
    expect(T.stats.slips("j", 1)).toBe("slip reaching for J");
    expect(T.stats.slips("j", 3)).toBe("slips reaching for J");
    expect(T.result.against(1)).toBe("vs. your last round");
    useLang("ru");
    expect(T.finish.took(26, 21, 21)).toBe("Все 26 букв за 21 день · 21 раунд");
    expect(T.finish.took(26, 3, 22)).toBe("Все 26 букв за 3 дня · 22 раунда");
    expect(T.stats.slips("j", 5)).toBe("промахов мимо J");
    useLang("pl");
    expect(T.finish.took(26, 5, 22)).toBe("Wszystkie 26 liter w 5 dni · 22 rundy");
    useLang("en");
  });

  it("names a round's reasons in words: the finger by its name, a letter in capitals", () => {
    useLang("en");
    expect(T.result.why.finger?.("lp")).toBe("your left pinky");
    expect(T.result.why.focus?.("f")).toBe("letter F");
    expect(T.result.why.back?.("q")).toBe("Q — untouched for days");
  });

  it("knows the idea's bright word in every language", () => {
    for (const [lang, word] of [
      ["en", "thought"],
      ["pl", "myśl"],
      ["ru", "мысль"],
    ] as const) {
      useLang(lang);
      expect(T.idea.split(" ")[T.ideaBright]).toBe(word);
      expect(T.idea).not.toContain("*");
    }
  });
});
