<script lang="ts">
  // Two flat hands seen from above, each finger in its colour once it is
  // shown; the finger to use now lifts along its own line. A soft shadow lays
  // them over the page. thumbs lights both thumbs: they press space.
  import { app } from "../core/state.svelte";

  let {
    now = -1,
    done = 8,
    scale = 1,
    thumbs = false,
  }: { now?: number; done?: number; scale?: number; thumbs?: boolean } = $props();

  const COLOR = ["#cd90e0", "#5db2f7", "#04c5b5", "#69c27e", "#e9c85e", "#e99355", "#ed86a4", "#a39ef9"];
  // finger shapes, pinky to index, and the thumb: [rotation, path]
  const FINGERS: [string, string][] = [
    ["rotate(-8 21 47)", "M14.8 60L15.9 25.1A5.1 5.1 0 0 1 26.1 25.1L27.2 60Z"],
    ["rotate(-3 35.5 41)", "M28.5 54L29.8 12.7A5.7 5.7 0 0 1 41.2 12.7L42.5 54Z"],
    ["", "M43.2 51.5L44.6 7.9A5.9 5.9 0 0 1 56.4 7.9L57.8 51.5Z"],
    ["rotate(4 65.5 41)", "M58.5 54L59.8 15.2A5.7 5.7 0 0 1 71.2 15.2L72.5 54Z"],
  ];
  const THUMB = "M63.5 82L64.8 45.1A6.1 6.1 0 0 1 77.2 45.1L78.5 82Z";
  const PALM =
    "M14.5 50C14.5 43 20 39.5 28 38.8C34 38.2 39.5 37.8 44.5 37.8C49.5 37.8 55 38.2 61 38.8C69 39.5 74.5 43 74.5 50C74.5 60 71 68 66 74L64 84H25L23 74C18 68 14.5 60 14.5 50Z";
  // which way each finger points, so the one to press lifts along its own line
  const DIR = [[0.139, 0.99], [0.052, 0.999], [0, 1], [-0.07, 0.998]];
  const LIFT = 9;

  const dark = $derived(app.theme === "dark");
  const skin = $derived(dark ? "#2e2e34" : "#dcdad3");

  // i: 0..7 from the left pinky; shape: the left hand's finger it mirrors
  function finger(i: number) {
    const shape = i < 4 ? i : 7 - i;
    const [dx = 0, dy = 1] = DIR[shape] ?? [];
    const isNow = i === now;
    const isDone = i < done;
    return {
      fill: isNow || isDone ? COLOR[i] : skin,
      opacity: isDone && !isNow && now >= 0 ? 0.5 : 1, // fingers already toured dim, so the one now stands out
      move: isNow ? `translate(${-dx * LIFT}px, ${-dy * LIFT}px)` : "none",
    };
  }
</script>

<div class="flex items-end" style:gap="{40 * scale}px" role="img" aria-label="Hands">
  {#each [0, 1] as hand (hand)}
    <svg
      viewBox="0 -12 100 96"
      width={180 * scale}
      height={172.8 * scale}
      class="overflow-visible [mask-image:linear-gradient(to_bottom,#000_78%,transparent)]"
      style:scale={hand ? "-1 1" : undefined}
      style:filter="drop-shadow(0 {6 * scale}px {8 * scale}px rgb(0 0 0/.55)) drop-shadow(0 {scale}px {scale}px rgb(0 0 0/.4))"
    >
      {#each FINGERS as [rot, path], s (s)}
        {@const f = finger(hand ? 7 - s : s)}
        <g style:transform={f.move} style:fill={f.fill} style:opacity={f.opacity} class="transition-transform duration-200"
          ><path transform="translate(0 6) {rot}" d={path} /></g
        >
      {/each}
      <path transform="translate(0 6) rotate(48 71 66)" d={THUMB} fill={thumbs ? "#a3abb5" : skin} />
      <path transform="translate(0 6)" d={PALM} fill={dark ? "#242429" : "#cfcdc5"} />
    </svg>
  {/each}
</div>
