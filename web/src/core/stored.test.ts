import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keptOneOf, keptRecord } from "./stored";

// Values an older page may have kept: a screen or a mode this page no longer has.
let items: Map<string, string>;

beforeEach(() => {
  items = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => items.set(k, v),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("keptOneOf", () => {
  const screens = ["welcome", "learn", "reinforce"];

  it("is the kept value when it is one of the options", () => {
    items.set("tt.screen", '"learn"');
    expect(keptOneOf("screen", screens, "welcome")).toBe("learn");
  });

  it("is the default for an unknown, broken or missing value", () => {
    items.set("tt.screen", '"climb"');
    expect(keptOneOf("screen", screens, "welcome")).toBe("welcome");
    items.set("tt.screen", "{not json");
    expect(keptOneOf("screen", screens, "welcome")).toBe("welcome");
    items.delete("tt.screen");
    expect(keptOneOf("screen", screens, "welcome")).toBe("welcome");
  });
});

describe("keptRecord", () => {
  const def = { learn: true, reinforce: false };

  it("drops a key the default lacks and fills a missing one", () => {
    items.set("tt.keyboard", JSON.stringify({ reinforce: true, climb: true }));
    expect(keptRecord("keyboard", def)).toEqual({ learn: true, reinforce: true });
  });

  it("takes the default for a value of another type or not one of the options", () => {
    items.set("tt.keyboard", JSON.stringify({ learn: "no", reinforce: true }));
    expect(keptRecord("keyboard", def)).toEqual({ learn: true, reinforce: true });
    items.set("tt.kind", JSON.stringify({ learn: "", reinforce: "climb" }));
    expect(keptRecord("kind", { learn: "", reinforce: "" }, ["", "sprint"])).toEqual({ learn: "", reinforce: "" });
    items.set("tt.kind", JSON.stringify({ learn: "", reinforce: "sprint" }));
    expect(keptRecord("kind", { learn: "", reinforce: "" }, ["", "sprint"])).toEqual({
      learn: "",
      reinforce: "sprint",
    });
  });

  it("is the default when what is kept is not a map", () => {
    for (const bad of ["[true]", "true", "null", '"learn"']) {
      items.set("tt.keyboard", bad);
      expect(keptRecord("keyboard", def)).toEqual(def);
    }
  });
});
