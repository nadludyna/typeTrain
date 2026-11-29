// The page's keys go one way. A layer over the page (the intro, the guide, a
// card, the stats, the settings) takes every key while it is open, and only
// the top one does. With no layer open, the page's own handlers get the key,
// the newest first, until one says it took it. A component asks for keys
// while it is on the page: they are let go when it leaves. A key an element
// already took for itself (a focused picker's arrows) goes no further.

/** A handler says it took the key by returning true; a layer takes every key either way. */
type Handler = (e: KeyboardEvent) => unknown;

const layers: Handler[] = [];
const page: Handler[] = [];

function route(e: KeyboardEvent) {
  if (e.defaultPrevented) return;
  const top = layers.at(-1);
  if (top) {
    top(e);
    return;
  }
  for (let i = page.length - 1; i >= 0; i--) if (page[i]?.(e) === true) return;
}

if (typeof window !== "undefined") window.addEventListener("keydown", route);

function hold(list: Handler[], handler: Handler) {
  $effect(() => {
    list.push(handler);
    return () => {
      list.splice(list.indexOf(handler), 1);
    };
  });
}

/** keys gives the page's keys to a handler while its component is on the page and no layer is open. */
export const keys = (handler: Handler) => hold(page, handler);

/** layer takes every key while its component is open and on top. */
export const layer = (handler: Handler = () => {}) => hold(layers, handler);
