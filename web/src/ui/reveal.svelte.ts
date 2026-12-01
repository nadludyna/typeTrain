// Reveal types a hidden line out letter by letter and takes it back: the
// site's idea after the logo's name, for whoever points at the logo. With
// reduced motion it shows and hides at once.

const TYPE_MS = 20; // a letter typed, as the intro types the idea
const ERASE_MS = 10; // a letter taken back

export class Reveal {
  /** shown is how many letters are typed out. */
  shown = $state(0);
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private total: () => number) {}

  show() {
    this.run(1, TYPE_MS);
  }

  hide() {
    this.run(-1, ERASE_MS);
  }

  private run(dir: 1 | -1, ms: number) {
    clearInterval(this.timer);
    const end = dir > 0 ? this.total() : 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.shown = end;
      return;
    }
    this.timer = setInterval(() => {
      if (this.shown === end) {
        clearInterval(this.timer);
        return;
      }
      this.shown += dir;
    }, ms);
  }
}
