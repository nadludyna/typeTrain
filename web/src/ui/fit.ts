// fit scales an element down so it fits both the width it is given and the
// window's height below its top, leaving room for the footer: the keyboard
// stays whole on a short or narrow screen instead of running off it.

const FOOTER = 64; // px kept free under it
// never smaller than this: below it the keys get too small to read, and the page scrolls instead
const SMALLEST = 0.85;

export function fit(node: HTMLElement) {
  let frame = 0;
  let zoom = 1;
  const update = () => {
    frame = 0;
    // its size at full scale, from the size it has now: no reset, so no extra layout
    const box = node.getBoundingClientRect();
    const width = box.width / zoom;
    const height = box.height / zoom;
    // the width it may take: the nearest box that has one (a display: contents wrapper has none)
    let outer = node.parentElement;
    while (outer && outer.clientWidth === 0) outer = outer.parentElement;
    const room = outer?.clientWidth ?? window.innerWidth;
    const z = Math.max(
      SMALLEST,
      Math.min(1, room / width, (window.innerHeight - box.top - window.scrollY - FOOTER) / height),
    );
    if (Math.abs(z - zoom) < 0.01) return; // the same size: nothing to repaint
    zoom = z;
    node.style.zoom = z.toFixed(3);
  };
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  // what is above it can change height (a bar loads, a card shows) while the
  // page keeps its height: so watch for parts added to the page
  const added = new MutationObserver(soon);
  added.observe(node.closest("main") ?? document.body, { childList: true, subtree: true });
  update();
  window.addEventListener("resize", soon);
  return {
    destroy() {
      added.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", soon);
    },
  };
}
