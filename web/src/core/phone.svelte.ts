// A phone has no keys, and this page teaches typing on them: until a key is
// pressed, a phone shows what the page needs instead of a round. A keyboard
// connected to the phone is known by its first key press, which only brings
// the page: it is not typed into the round that comes.

import { MediaQuery } from "svelte/reactivity";
import { app } from "./state.svelte";

// the same window as the "phone" variant in app.css: a touch screen in a narrow window
const phone = new MediaQuery("(pointer: coarse) and (max-width: 767px)");

/** noKeys: this is a phone and no key was pressed on it in this visit. */
export const noKeys = () => phone.current && !app.hasKeys;

if (typeof window !== "undefined")
  window.addEventListener(
    "keydown",
    (e) => {
      // an on-screen keyboard writing into a field is not a keyboard to type on
      if (app.hasKeys || e.isComposing || e.key === "Unidentified") return;
      if (noKeys()) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      app.hasKeys = true;
    },
    // before the page's own keys (core/route.svelte.ts), which must not get this one
    true,
  );
