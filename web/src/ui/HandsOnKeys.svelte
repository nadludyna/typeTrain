<script lang="ts">
  // The hands laid on the keyboard, the same flat hands as in Basics: each
  // fingertip rests on its home key, and the finger for the target key
  // reaches to it, in full colour, while the others wait half seen. It reads
  // where the keys are from the board itself, so it follows any size.
  import { app } from "../core/state.svelte";

  let { board, target = "" }: { board: HTMLElement | undefined; target?: string } = $props();

  const FINGERS = ["lp", "lr", "lm", "li", "ri", "rm", "rr", "rp"];
  const COLOR = ["#cd90e0", "#5db2f7", "#04c5b5", "#69c27e", "#e9c85e", "#e99355", "#ed86a4", "#a39ef9"];
  const HOME = ["a", "s", "d", "f", "j", "k", "l", ";"];
  // the left hand's fingers, pinky to index, as people have them: the middle one longest, the pinky
  // shortest and thinnest. Length is tip to knuckle; the fingers fan out a little from their tips.
  const SHAPES = [
    { tip: [17.5, 9], len: 30, w: 9.6, angle: -8 },
    { tip: [34, 9], len: 39, w: 11, angle: -3 },
    { tip: [50, 9], len: 44, w: 11.6, angle: 0 },
    { tip: [67, 9], len: 38, w: 11, angle: 4 },
  ] as const;
  /** finger draws a finger from its tip down past its knuckle into the palm, a touch wider at the base. */
  function finger(x: number, y: number, len: number, w: number) {
    const r = w / 2;
    const bottom = y + len + 10;
    return `M${x - w * 0.56} ${bottom}L${x - r} ${y + r}A${r} ${r} 0 0 1 ${x + r} ${y + r}L${x + w * 0.56} ${bottom}Z`;
  }
  const THUMB = "M63.5 82L64.8 45.1A6.1 6.1 0 0 1 77.2 45.1L78.5 82Z";
  // the knuckles of fingertips that rest in one row curve away from it: furthest under the middle finger
  const PALM =
    "M13 47C19 43 27 46 35 49C42 52 48 54 54 53C62 52 70 48 78 48L78 60C78 70 73 77 68 81L66 92H25L23 82C17 76 13 67 13 57Z";
  const TOP = -12; // the drawing's viewBox starts here

  const dark = $derived(app.theme === "dark");
  const fingerOf = $derived(new Map(app.layout?.rows.flat().map((k) => [k.char, FINGERS.indexOf(k.finger)]) ?? []));
  const active = $derived(target ? (fingerOf.get(target) ?? -1) : -1);

  // key centres in the board's own pixels (the screen around it may be scaled)
  let centres = $state<Map<string, [number, number]>>(new Map());
  function read() {
    if (!board) return;
    const box = board.getBoundingClientRect();
    const k = box.width / (board.offsetWidth || 1);
    const map = new Map<string, [number, number]>();
    for (const el of board.querySelectorAll<HTMLElement>("[data-key]")) {
      const r = el.getBoundingClientRect();
      map.set(el.dataset.key ?? "", [(r.left + r.width / 2 - box.left) / k, (r.top + r.height / 2 - box.top) / k]);
    }
    centres = map;
  }
  $effect(() => {
    if (!board) return;
    read();
    const watch = new ResizeObserver(read);
    watch.observe(board);
    return () => watch.disconnect();
  });

  // Each hand: scaled so its fingertips span its four home keys; each finger moved so its tip sits on its key.
  const hands = $derived.by(() => {
    const at = (c: string) => centres.get(c);
    return [0, 1].map((hand) => {
      const keys = hand ? [";", "l", "k", "j"] : ["a", "s", "d", "f"]; // pinky to index
      const pinky = at(keys[0] ?? "");
      const index = at(keys[3] ?? "");
      const middle = at(keys[2] ?? "");
      if (!pinky || !index || !middle) return null;
      const s = Math.abs(index[0] - pinky[0]) / (SHAPES[3].tip[0] - SHAPES[0].tip[0]);
      const width = 100 * s;
      // the middle fingertip lands on the middle key; the rest follows from there
      const mid = SHAPES[2]?.tip ?? [50, 9];
      const left = hand ? middle[0] - (100 - mid[0]) * s : middle[0] - mid[0] * s;
      const top = middle[1] - (mid[1] - TOP) * s;
      // where a key is in the drawing's units (the right hand is the left one mirrored)
      const unit = (p: [number, number]) => [hand ? 100 - (p[0] - left) / s : (p[0] - left) / s, (p[1] - top) / s + TOP];
      const fingers = SHAPES.map((shape, i) => {
        const f = hand ? 7 - i : i;
        const homeKey = at(HOME[f] ?? "");
        const [hx, hy] = homeKey ? unit(homeKey) : shape.tip;
        const goalKey = f === active && target ? at(target) : undefined;
        const [gx, gy] = goalKey ? unit(goalKey) : [hx, hy];
        return {
          f,
          path: finger(hx ?? 0, hy ?? 0, shape.len, shape.w),
          rot: `rotate(${shape.angle} ${hx} ${hy})`,
          move: `translate(${((gx ?? 0) - (hx ?? 0)).toFixed(2)}px, ${((gy ?? 0) - (hy ?? 0)).toFixed(2)}px)`,
          fill: COLOR[f],
          on: f === active,
        };
      });
      return { left, top, width, height: 96 * s, fingers };
    });
  });
</script>

<!-- the hands stay within the keyboard's case, as if lying on it -->
<div aria-hidden="true" class="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[18px]">
  {#each hands as h, hand (hand)}
    {#if h}
      <svg
        viewBox="0 {TOP} 100 96"
        class="absolute overflow-visible [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]"
        style:left="{h.left}px"
        style:top="{h.top}px"
        style:width="{h.width}px"
        style:height="{h.height}px"
        style:scale={hand ? "-1 1" : undefined}
        style:filter="drop-shadow(0 6px 8px rgb(0 0 0/.5))"
      >
        {#each h.fingers as f (f.f)}
          <g
            style:transform={f.move}
            style:fill={f.fill}
            style:opacity={active < 0 || f.on ? 0.92 : 0.38}
            class="transition-[transform,opacity] duration-200 ease-out"><path transform={f.rot} d={f.path} /></g
          >
        {/each}
        <path transform="translate(2 10) rotate(48 71 66)" d={THUMB} fill={dark ? "#2e2e34" : "#dcdad3"} opacity="0.6" />
        <path d={PALM} fill={dark ? "#242429" : "#cfcdc5"} opacity="0.6" />
      </svg>
    {/if}
  {/each}
</div>
