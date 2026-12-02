// The colours a key wears: its finger's colour, and the deep version of it
// that letter caps and chips use so a light legend reads on them.

import { app } from "./state.svelte";

const NONE = "#a3abb5";

/** fingerColor is the colour of the finger that types ch. */
export function fingerColor(ch: string): string {
  const key = app.layout?.rows.flat().find((k) => k.char === ch);
  return (key && app.layout?.fingers[key.finger]?.color) ?? NONE;
}

/** deep mixes a colour into the cap charcoal, deep enough for a light legend. */
export const deep = (c: string, share = 70) => `color-mix(in srgb, ${c} ${share}%, #2d2e33)`;

/** otherLayout tells a letter that is not a-z: the keyboard is set to another language (Caps Lock gives A-Z). */
export const otherLayout = (key: string) => /\p{L}/u.test(key) && !/^[a-z]$/i.test(key);
