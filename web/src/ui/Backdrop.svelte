<script lang="ts" module>
  // The page's quiet backdrop, for cosiness: keys strewn down both sides of
  // the page, in the room left and right of the frame, small sparks and dots
  // at their tops and bottoms, and the same small things in the empty stretches
  // of the header and the footer (between the name and the modes; either side
  // of the footer's keys), where no button or word stands at any width. Thin lines in the accent, faint, laid out
  // once from a fixed seed (the same every visit), still; nothing stands
  // behind the text, and a window with no room at the sides has none of it.

  type Key = { x: number; y: number; w: number; tilt: number; o: number; label: string };
  type Bit = { x: number; y: number; kind: "dot" | "plus" | "key"; o: number; s: number };

  const W = 260; // a strip's drawing width; its height is 1000
  const LABELS = ["Q", "W", "E", "R", "T", "A", "Z", "X", "~", "?", "%", "&", "@", "#", "!", ";", "7", "tab", "ctrl", "alt", "shift", "enter", "caps", "esc", "fn"];

  function seeded(seed: number) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** strip lays out one side: keys down its middle, bits at its top and bottom. */
  function strip(seed: number) {
    const r = seeded(seed);
    const keys: Key[] = [];
    const ROWS = 8;
    for (let i = 0; i < ROWS; i++) {
      const label = LABELS[Math.floor(r() * LABELS.length)] ?? "Q";
      const w = label.length > 1 ? 44 + label.length * 4 : 36;
      const left = i % 2 === 0;
      keys.push({
        x: (left ? 22 : 110) + r() * 60,
        y: 150 + i * 88 + r() * 30,
        w,
        tilt: (r() - 0.5) * 36,
        o: 0.14 + r() * 0.14,
        label,
      });
    }
    const bits: Bit[] = [];
    for (const [from, to] of [
      [20, 125],
      [880, 985],
    ] as const) {
      for (let i = 0; i < 7; i++) {
        const k = r();
        bits.push({
          x: 16 + r() * (W - 32),
          y: from + r() * (to - from),
          kind: k < 0.55 ? "dot" : k < 0.85 ? "plus" : "key",
          o: 0.14 + r() * 0.16,
          s: 1 + r() * 1.4,
        });
      }
    }
    return { keys, bits };
  }

  type Speck = { x: number; y: number; kind: Bit["kind"]; o: number; s: number; tilt: number };

  /** band strews small things over stretches of a bar, given as shares of the width (%), y in px. */
  function band(seed: number, stretches: [number, number, number][], height: number) {
    const r = seeded(seed);
    const out: Speck[] = [];
    for (const [from, to, n] of stretches) {
      for (let i = 0; i < n; i++) {
        const k = r();
        out.push({
          x: from + ((i + 0.2 + r() * 0.6) / n) * (to - from),
          y: 10 + r() * (height - 20),
          kind: k < 0.45 ? "dot" : k < 0.75 ? "plus" : "key",
          o: 0.14 + r() * 0.16,
          s: 1 + r() * 1.3,
          tilt: (r() - 0.5) * 40,
        });
      }
    }
    return out;
  }

  // the empty stretches, the same at every width from 1200 px up (measured at 1280, 1366 and 1920)
  const TOP = band(11, [[25, 57, 9]], 74);
  const BOTTOM = band(19, [[26.5, 30.5, 1], [71, 93, 6]], 54);

  const SIDES = [
    { side: "left", ...strip(7) },
    { side: "right", ...strip(31) },
  ] as const;
</script>

<script lang="ts">
  import { app } from "../core/state.svelte";
</script>

{#snippet speck(b: Speck)}
  <svg
    class="absolute size-5 -translate-x-1/2 -translate-y-1/2"
    style:left="{b.x.toFixed(2)}%"
    style:top="{b.y.toFixed(0)}px"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
  >
    {#if b.kind === "dot"}
      <circle cx="10" cy="10" r={b.s} fill="currentColor" fill-opacity={b.o.toFixed(2)} stroke="none" />
    {:else if b.kind === "plus"}
      <path d="M{10 - 3 * b.s} 10h{6 * b.s}M10 {10 - 3 * b.s}v{6 * b.s}" stroke-opacity={b.o.toFixed(2)} stroke-width="1.3" />
    {:else}
      <rect x="3" y="3" width="14" height="14" rx="4" stroke-opacity={b.o.toFixed(2)} stroke-width="1.3" transform="rotate({b.tilt.toFixed(0)} 10 10)" />
    {/if}
  </svg>
{/snippet}

<div class="calm pointer-events-none fixed inset-0 -z-10 text-accent-text max-[1200px]:hidden {app.calm ? 'away' : ''}" aria-hidden="true">
  <!-- over the header's and the footer's empty stretches -->
  <div class="absolute inset-x-0 top-0 h-[74px]">{#each TOP as b, i (i)}{@render speck(b)}{/each}</div>
  <div class="absolute inset-x-0 bottom-0 h-[54px]">{#each BOTTOM as b, i (i)}{@render speck(b)}{/each}</div>
  <div class="absolute inset-x-0 top-24 bottom-20">
  {#each SIDES as s (s.side)}
    <svg
      class="absolute top-0 h-full w-[260px] text-accent-text {s.side === 'left' ? 'left-0' : 'right-0'}"
      viewBox="0 0 {W} 1000"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      {#each s.keys as k, i (i)}
        <!-- a key seen from above: its body, and the top it is pressed on -->
        <g transform="rotate({k.tilt.toFixed(1)} {k.x + k.w / 2} {k.y + 18})" stroke-opacity={k.o.toFixed(2)} stroke-width="1.5">
          <rect x={k.x} y={k.y} width={k.w} height="36" rx="8" />
          <rect x={k.x + 4} y={k.y + 3} width={k.w - 8} height="26" rx="5" stroke-opacity={(k.o * 0.7).toFixed(2)} />
          <text
            x={k.x + 9}
            y={k.y + 18}
            font-family="Geist Mono, monospace"
            font-size={k.label.length > 1 ? 9 : 12}
            font-weight="600"
            fill="currentColor"
            fill-opacity={k.o.toFixed(2)}
            stroke="none">{k.label}</text
          >
        </g>
      {/each}
      {#each s.bits as b, i (i)}
        {#if b.kind === "dot"}
          <circle cx={b.x} cy={b.y} r={b.s} fill="currentColor" fill-opacity={b.o.toFixed(2)} stroke="none" />
        {:else if b.kind === "plus"}
          <path d="M{b.x - 3 * b.s} {b.y}h{6 * b.s}M{b.x} {b.y - 3 * b.s}v{6 * b.s}" stroke-opacity={b.o.toFixed(2)} stroke-width="1.3" />
        {:else}
          <rect x={b.x} y={b.y} width="18" height="18" rx="4.5" stroke-opacity={b.o.toFixed(2)} stroke-width="1.3" />
        {/if}
      {/each}
    </svg>
  {/each}
  </div>
</div>
