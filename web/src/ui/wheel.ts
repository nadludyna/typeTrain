// wheel steps a choice with the mouse wheel over it: up is the next option,
// down the one before. A trackpad sends many small moves, so they add up to
// a step. Every switch of the page takes it: pickers, segments, steppers.

const STEP = 40; // wheel delta that makes one step

export function wheel(node: HTMLElement, step: (by: 1 | -1) => void) {
  let sum = 0;
  let current = step;
  const on = (e: WheelEvent) => {
    e.preventDefault();
    sum += e.deltaY;
    if (Math.abs(sum) < STEP) return;
    current(sum < 0 ? 1 : -1);
    sum = 0;
  };
  node.addEventListener("wheel", on, { passive: false });
  return {
    update(next: (by: 1 | -1) => void) {
      current = next;
    },
    destroy() {
      node.removeEventListener("wheel", on);
    },
  };
}
