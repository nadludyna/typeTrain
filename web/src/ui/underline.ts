// underline puts a nav's bar ([data-bar]) under its open item
// ([aria-current="page"]), across the item's content: placed at once the
// first time, gliding after that (the bar's own transition). It moves when
// the key changes (the open item, the language) and when the nav resizes.
// Only translate and scale change, so the move stays on the compositor.

const PAD = 12; // the item's side padding: the bar runs under its content

export function underline(node: HTMLElement, _key: string) {
  const bar = node.querySelector<HTMLElement>("[data-bar]");
  let frame = 0;
  let first = true;
  const place = () => {
    frame = 0;
    const on = node.querySelector<HTMLElement>('[aria-current="page"]');
    if (!bar || !on) return;
    const w = Math.max(1, on.offsetWidth - 2 * PAD);
    if (first) bar.style.transition = "none";
    bar.style.translate = `${on.offsetLeft + PAD}px 0`;
    bar.style.scale = `${w} 1`;
    if (first) {
      void bar.offsetWidth; // the first place is taken without gliding to it
      bar.style.transition = "";
      first = false;
    }
  };
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(place);
  };
  const watch = new ResizeObserver(soon);
  watch.observe(node);
  place();
  return {
    update(_: string) {
      soon();
    },
    destroy() {
      watch.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
