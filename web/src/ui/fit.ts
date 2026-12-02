// fit scales an element, whole, to the box of its parent: down until it fits,
// so the screen keeps its proportions at any window size and browser zoom
// instead of running off the page; up a little in a big window, so a wide
// screen at 100 % is not a small island in the middle.

const MAX = 1.35;

/** fit; scroll: below 768 px let the page scroll it instead of shrinking it to the window's height (the stats). */
export function fit(node: HTMLElement, scroll = false) {
  const parent = node.parentElement;
  if (!parent) return {};
  let frame = 0;
  let zoom = 1;
  const wide = window.matchMedia("(min-width: 768px)");
  const update = () => {
    frame = 0;
    // its size at full scale, from the size it has now: no reset, so no extra layout
    const box = node.getBoundingClientRect();
    const width = box.width / zoom;
    const height = box.height / zoom;
    if (!width || !height) return;
    if (scroll && !wide.matches) {
      if (zoom !== 1) node.style.zoom = "";
      zoom = 1;
      return;
    }
    // below 768 px the screen takes the full width and reflows instead, so only its height counts there
    const byWidth = wide.matches ? parent.clientWidth / width : 1;
    const z = Math.min(wide.matches ? MAX : 1, byWidth, parent.clientHeight / height);
    if (Math.abs(z - zoom) < 0.005) return; // the same size: nothing to lay out again
    zoom = z;
    node.style.zoom = z === 1 ? "" : z.toFixed(3);
  };
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  // the room changes with the window; the content changes when a card shows or a bar loads
  const watch = new ResizeObserver(soon);
  watch.observe(parent);
  watch.observe(node);
  update();
  return {
    destroy() {
      watch.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
