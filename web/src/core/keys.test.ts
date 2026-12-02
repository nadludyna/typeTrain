import { describe, expect, it } from "vitest";
import qwerty from "../../../data/qwerty.json";
import type { Key } from "./api-types";
import { homeKey } from "./keys";

const rows: Key[][] = qwerty.rows;

describe("homeKey", () => {
  it("is the home-row key of the finger that types a letter, for every finger", () => {
    expect(homeKey(rows, "c")).toBe("d"); // left middle
    expect(homeKey(rows, "q")).toBe("a"); // left pinky
    expect(homeKey(rows, "o")).toBe("l"); // right ring
    expect(homeKey(rows, "p")).toBe(";"); // right pinky
  });
  it("is the bumped key for an index finger, though it has two on the home row", () => {
    expect(homeKey(rows, "t")).toBe("f");
    expect(homeKey(rows, "n")).toBe("j");
  });
});
