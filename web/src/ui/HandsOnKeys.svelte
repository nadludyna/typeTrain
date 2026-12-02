<script lang="ts">
  // A small hand pinned to the next key: the hand of Basics that types it,
  // each finger in its colour, the one for the key bright with its tip on it, the thumb on the
  // space bar. Key positions are read from the board itself, so the hand
  // follows any size. The drawing never changes shape: a key moves it whole,
  // one transform, so a press costs the browser next to nothing. The hand
  // stays inside the board and is see-through, so the key under a fingertip
  // and its letter show through it.
  import { app } from "../core/state.svelte";

  let { board, target = "" }: { board: HTMLElement | undefined; target?: string } = $props();

  const FINGERS = ["lp", "lr", "lm", "li", "ri", "rm", "rr", "rp"];
  const COLOR = ["#cd90e0", "#5db2f7", "#04c5b5", "#69c27e", "#e9c85e", "#e99355", "#ed86a4", "#a39ef9"];
  // the left hand, pinky to index: each finger's tip, where it joins the palm, and its half width
  // at the base and the tip. A finger is drawn from its base to its tip, so it stays on the hand.
  const SHAPE = [
    { tip: [17.95, 31.3], base: [22.8, 66], half: 6.2, r: 5.1 },
    { tip: [34, 18.7], base: [36.2, 60], half: 7, r: 5.7 },
    { tip: [50, 13.9], base: [50.5, 57.5], half: 7.3, r: 5.9 },
    { tip: [67.3, 21.3], base: [64.6, 60], half: 7, r: 5.7 },
  ] as const;
  const THUMB_TIP = [86.5, 58] as const; // the round of the thumb's tip, as the thumb is turned below
  const THUMB = "M63.5 82L64.8 45.1A6.1 6.1 0 0 1 77.2 45.1L78.5 82Z";
  const PALM =
    "M14.5 50C14.5 43 20 39.5 28 38.8C34 38.2 39.5 37.8 44.5 37.8C49.5 37.8 55 38.2 61 38.8C69 39.5 74.5 43 74.5 50C74.5 60 71 68 66 74L64 84H25L23 74C18 68 14.5 60 14.5 50Z";
  const TOP = -12; // the drawing's viewBox starts here
  const SIZE = 0.7; // the hand smaller than the home row would give it: it points, and is seen, without covering the row

  const f1 = (n: number) => n.toFixed(1);
  const p = (x: number, y: number) => `${f1(x)} ${f1(y)}`;
  // each finger drawn once: a band from its base on the palm to its round tip
  const PATHS = SHAPE.map(({ tip, base, half, r }) => {
    const a = Math.atan2(base[1] - tip[1], base[0] - tip[0]);
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    return `M${p(base[0] + nx * half, base[1] + ny * half)}L${p(tip[0] + nx * r, tip[1] + ny * r)}A${f1(r)} ${f1(r)} 0 0 1 ${p(tip[0] - nx * r, tip[1] - ny * r)}L${p(base[0] - nx * half, base[1] - ny * half)}Z`;
  });

  const dark = $derived(app.theme === "dark");
  // the palm and thumb darker than the keys in either theme, so the hand stands off the board;
  // a light edge round every part, so the hand's outline reads even where it is see-through
  const palm = $derived(dark ? "#141417" : "#4a4a52");
  const thumb = $derived(dark ? "#1c1c21" : "#5a5a63");
  const edge = $derived(dark ? "rgb(216 216 222/.55)" : "rgb(255 255 255/.5)");
  // how much each part covers: all see-through, so the keys and their letters show under the hand;
  // the finger in use the most solid, so it stands out. The light board's palm is the faintest,
  // as a dark palm on light keys reads as a blot.
  const see = $derived(dark ? { palm: 0.55, finger: 0.5, lit: 0.7 } : { palm: 0.35, finger: 0.45, lit: 0.65 });
  const id = $props.id();
  const fingerOf = $derived(new Map(app.layout?.rows.flat().map((k) => [k.char, FINGERS.indexOf(k.finger)]) ?? []));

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

  // pixels per drawing unit, from the spread of the home row
  const scale = $derived.by(() => {
    const a = centres.get("a");
    const f = centres.get("f");
    return a && f ? (SIZE * (f[0] - a[0])) / (SHAPE[3].tip[0] - SHAPE[0].tip[0]) : 0;
  });

  // which hand, which finger (0 pinky .. 3 index, 4 the thumb) and where the hand stands
  const hand = $derived.by(() => {
    const key = target ? centres.get(target) : undefined;
    if (!key || !scale) return undefined;
    const f = target === " " ? 7 : (fingerOf.get(target) ?? -1); // space: the right thumb
    if (f < 0) return undefined;
    const right = f > 3;
    const finger = target === " " ? 4 : right ? 7 - f : f;
    const [tx, ty] = finger === 4 ? THUMB_TIP : (SHAPE[finger] ?? SHAPE[2]).tip;
    // the tip on the key; the right hand is the left one mirrored
    const x = key[0] - (right ? 100 - tx : tx) * scale;
    const y = key[1] - (ty - TOP) * scale;
    return {
      right,
      finger,
      move: `translate(${f1(x)}px, ${f1(y)}px)${right ? " scale(-1, 1)" : ""}`,
    };
  });
</script>

<!-- One layer drawn once; a key only moves it and swaps which finger is lit. -->
<!-- clipped to the board, so the hand never runs into the footer under it -->
<div aria-hidden="true" class="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[18px]">
  {#if scale}
    <div
      class="absolute top-0 left-0 origin-center will-change-transform {hand ? '' : 'invisible'}"
      style:width="{100 * scale}px"
      style:height="{96 * scale}px"
      style:transform={hand?.move}
    >
      <!-- no drop shadow: under a see-through hand it would show through and muddy the keys -->
      <svg viewBox="0 {TOP} 100 96" class="size-full overflow-visible [mask-image:linear-gradient(to_bottom,#000_78%,transparent)]">
        <!-- the fingers and the thumb cut where the palm lies, so their bases never show through it -->
        <mask id="{id}-palm"><rect x="0" y={TOP} width="100" height="96" fill="#fff" /><path transform="translate(0 6)" d={PALM} /></mask>
        <g mask="url(#{id}-palm)">
          {#each PATHS as d, i (i)}
            <!-- an edge, so a finger never melts into a key of its colour -->
            <!-- only the finger in use in its full colour; the rest muted toward the palm -->
            <path
              {d}
              fill={hand?.finger === i ? COLOR[hand?.right ? 7 - i : i] : `color-mix(in srgb, ${COLOR[hand?.right ? 7 - i : i]} 45%, ${palm})`}
              fill-opacity={hand?.finger === i ? see.lit : see.finger}
              stroke={edge}
              stroke-width="1.4"
            />
          {/each}
          <path
            transform="translate(0 6) rotate(48 71 66)"
            d={THUMB}
            fill={hand?.finger === 4 ? "#e9e9ee" : thumb}
            fill-opacity={hand?.finger === 4 ? see.lit : see.palm}
            stroke={edge}
            stroke-width="1.4"
          />
        </g>
        <path transform="translate(0 6)" d={PALM} fill={palm} fill-opacity={see.palm} stroke={edge} stroke-width="1.4" />
      </svg>
    </div>
  {/if}
</div>
