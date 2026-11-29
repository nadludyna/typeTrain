<script lang="ts">
  // The hands of Basics (ui/Hands.svelte: the same fingers, palm and thumb),
  // laid on the keyboard whole, the middle fingers over D and K and the thumbs
  // by the space bar. The finger for the next
  // key moves onto it in full colour; the rest wait half seen. Key positions
  // are read from the board itself, so the hands follow any size.
  import { app } from "../core/state.svelte";

  let { board, target = "" }: { board: HTMLElement | undefined; target?: string } = $props();

  const FINGERS = ["lp", "lr", "lm", "li", "ri", "rm", "rr", "rp"];
  const COLOR = ["#cd90e0", "#5db2f7", "#04c5b5", "#69c27e", "#e9c85e", "#e99355", "#ed86a4", "#a39ef9"];
  // the left hand of Basics, pinky to index: where the round of each fingertip is drawn (turned as the finger is)
  const SHAPES = [{ tip: [17.95, 31.3] }, { tip: [34, 18.7] }, { tip: [50, 13.9] }, { tip: [67.3, 21.3] }] as const;
  // where each finger joins the palm (the drawing's own base, turned as the finger is), and its
  // half width there and at the tip: a finger is drawn from here to its tip, so it stays on the hand
  const BASES = [
    { base: [22.8, 66], half: 6.2, r: 5.1 },
    { base: [36.2, 60], half: 7, r: 5.7 },
    { base: [50.5, 57.5], half: 7.3, r: 5.9 },
    { base: [64.6, 60], half: 7, r: 5.7 },
  ] as const;
  /** finger draws a finger from its base on the palm to its tip, narrowing to a round tip. */
  function finger(i: number, tip: [number, number]) {
    const b = BASES[i] ?? BASES[2];
    const [bx, by] = b.base;
    const a = Math.atan2(by - tip[1], bx - tip[0]);
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    const p = (x: number, y: number) => `${f1(x)} ${f1(y)}`;
    return `M${p(bx + nx * b.half, by + ny * b.half)}L${p(tip[0] + nx * b.r, tip[1] + ny * b.r)}A${f1(b.r)} ${f1(b.r)} 0 0 1 ${p(tip[0] - nx * b.r, tip[1] - ny * b.r)}L${p(bx - nx * b.half, by - ny * b.half)}Z`;
  }
  const THUMB = "M63.5 82L64.8 45.1A6.1 6.1 0 0 1 77.2 45.1L78.5 82Z";
  const PALM =
    "M14.5 50C14.5 43 20 39.5 28 38.8C34 38.2 39.5 37.8 44.5 37.8C49.5 37.8 55 38.2 61 38.8C69 39.5 74.5 43 74.5 50C74.5 60 71 68 66 74L64 84H25L23 74C18 68 14.5 60 14.5 50Z";
  const TOP = -12; // the drawing's viewBox starts here
  const SCALE = 0.9; // the hands a little smaller than the keys would need, so they lie on the board whole

  const dark = $derived(app.theme === "dark");
  const skin = $derived(dark ? "#2e2e34" : "#dcdad3");
  const fingerOf = $derived(new Map(app.layout?.rows.flat().map((k) => [k.char, FINGERS.indexOf(k.finger)]) ?? []));
  const active = $derived(target ? (fingerOf.get(target) ?? -1) : -1);

  // key centres in the board's own pixels (the screen round it may be scaled)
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

  const f1 = (n: number) => n.toFixed(1);

  const hands = $derived.by(() => {
    const at = (c: string) => centres.get(c);
    return [0, 1].flatMap((hand) => {
      const keys = hand ? [";", "l", "k", "j"] : ["a", "s", "d", "f"]; // pinky to index
      const pinky = at(keys[0] ?? "");
      const middle = at(keys[2] ?? "");
      const index = at(keys[3] ?? "");
      if (!pinky || !middle || !index) return [];
      // pixels per drawing unit: the tips spread over the four home keys, a little narrower
      const s = (SCALE * Math.abs(index[0] - pinky[0])) / (SHAPES[3].tip[0] - SHAPES[0].tip[0]);
      const mid = SHAPES[2].tip;
      // the middle fingertip on its home key; the right hand is the left one mirrored
      const left = hand ? middle[0] - (100 - mid[0]) * s : middle[0] - mid[0] * s;
      const top = middle[1] - (mid[1] - TOP) * s;
      const unit = (p: [number, number]): [number, number] => [hand ? 100 - (p[0] - left) / s : (p[0] - left) / s, (p[1] - top) / s + TOP];
      const fingers = SHAPES.map((shape, i) => {
        const f = hand ? 7 - i : i;
        const goal = f === active && target ? at(target) : undefined;
        // at rest the tip is where the hand is drawn; reaching, it goes onto the key and the finger
        // stretches and turns from its base, never leaving the hand
        const tip: [number, number] = goal ? unit(goal) : [shape.tip[0], shape.tip[1]];
        return { f, path: finger(i, tip), on: f === active };
      });
      return [{ hand, left, top, width: 100 * s, height: 96 * s, fingers }];
    });
  });
</script>

<div aria-hidden="true" class="pointer-events-none absolute inset-0 z-10">
  {#each hands as h (h.hand)}
    <svg
      viewBox="0 {TOP} 100 96"
      class="absolute overflow-visible [mask-image:linear-gradient(to_bottom,#000_78%,transparent)]"
      style:left="{h.left}px"
      style:top="{h.top}px"
      style:width="{h.width}px"
      style:height="{h.height}px"
      style:scale={h.hand ? "-1 1" : undefined}
      style:filter="drop-shadow(0 6px 8px rgb(0 0 0/.55)) drop-shadow(0 1px 1px rgb(0 0 0/.4))"
    >
      {#each h.fingers as f (f.f)}
        <path
          d={f.path}
          style:d={`path("${f.path}")`}
          fill={COLOR[f.f]}
          opacity={active < 0 || f.on ? 0.92 : 0.45}
          class="transition-[d,opacity] duration-200 ease-out"
        />
      {/each}
      <path transform="translate(0 6) rotate(48 71 66)" d={THUMB} fill={target === " " ? "#e9e9ee" : skin} />
      <path transform="translate(0 6)" d={PALM} fill={dark ? "#242429" : "#cfcdc5"} />
    </svg>
  {/each}
</div>
