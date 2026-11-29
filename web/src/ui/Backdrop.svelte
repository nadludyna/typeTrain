<script lang="ts" module>
  // The page's quiet backdrop, for cosiness: small things strewn over the
  // whole page, so the screen sits on a field rather than in a frame. Keys
  // with letters lie only out at the sides; over the middle, where the text
  // and the keyboard stand, there are only dots and sparks, at half strength,
  // so nothing competes with the text. The header and the footer get the same
  // small things in their empty stretches (between the name and the modes;
  // either side of the footer's keys), where no button or word stands at any
  // width. Thin lines in the accent, faint, laid out once from a fixed seed
  // (the same every visit), still; a window with no room at the sides has
  // none of it.

  type Kind = "dot" | "plus" | "cap" | "key";
  type Thing = { x: number; y: number; kind: Kind; o: number; s: number; tilt: number; label: string };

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

  function thing(r: () => number, x: number, y: number, kinds: [Kind, number][], strength: number): Thing {
    const k = r();
    let kind: Kind = "dot";
    for (const [name, upTo] of kinds) {
      if (k < upTo) {
        kind = name;
        break;
      }
    }
    return {
      x,
      y,
      kind,
      o: (0.14 + r() * 0.14) * strength,
      s: 1 + r() * 1.3,
      tilt: (r() - 0.5) * 40,
      label: LABELS[Math.floor(r() * LABELS.length)] ?? "Q",
    };
  }

  const WIDE = 2.1; // how much wider than tall the field is, so spacing looks even
  const SIDE = 34; // how far from the middle (in % of the width) letter keys may lie

  /** field strews things over the page (x, y in %), never two too close. */
  function field(seed: number, count: number, gap: number) {
    const r = seeded(seed);
    const out: Thing[] = [];
    for (let tries = 0; out.length < count && tries < 5000; tries++) {
      const x = 2 + r() * 96;
      const y = 3 + r() * 94;
      if (!out.every((o) => Math.hypot((o.x - x) * WIDE, o.y - y) > gap)) continue;
      const side = Math.abs(x - 50) > SIDE;
      out.push(
        side
          ? thing(r, x, y, [["key", 0.3], ["cap", 0.45], ["plus", 0.7], ["dot", 1]], 1)
          : thing(r, x, y, [["plus", 0.4], ["dot", 1]], 0.5),
      );
    }
    return out;
  }

  /** band strews small things over stretches of a bar, given as shares of the width (%), y in px. */
  function band(seed: number, stretches: [number, number, number][], height: number) {
    const r = seeded(seed);
    const out: Thing[] = [];
    for (const [from, to, n] of stretches) {
      for (let i = 0; i < n; i++) {
        const x = from + ((i + 0.2 + r() * 0.6) / n) * (to - from);
        const y = ((10 + r() * (height - 20)) / height) * 100;
        out.push(thing(r, x, y, [["dot", 0.45], ["plus", 0.75], ["cap", 1]], 1));
      }
    }
    return out;
  }

  // the empty stretches, the same at every width from 1200 px up (measured at 1280, 1366 and 1920)
  const TOP = band(11, [[25, 57, 9]], 74);
  const BOTTOM = band(19, [[26.5, 30.5, 1], [71, 93, 6]], 54);
  const FIELD = field(913, 46, 12); // a seed whose keys are spread top to bottom at each side, never in a column
</script>

<script lang="ts">
  import { app } from "../core/state.svelte";
</script>

{#snippet item(b: Thing)}
  {#if b.kind === "key"}
    {@const w = b.label.length > 1 ? 44 + b.label.length * 4 : 36}
    <!-- a key seen from above: its body, and the top it is pressed on -->
    <svg
      class="absolute -translate-x-1/2 -translate-y-1/2 overflow-visible"
      style:left="{b.x.toFixed(2)}%"
      style:top="{b.y.toFixed(2)}%"
      width={w}
      height="36"
      viewBox="0 0 {w} 36"
      fill="none"
      stroke="currentColor"
    >
      <g transform="rotate({b.tilt.toFixed(1)} {w / 2} 18)" stroke-opacity={b.o.toFixed(2)} stroke-width="1.5">
        <rect x="0.75" y="0.75" width={w - 1.5} height="34.5" rx="8" />
        <rect x="4.75" y="3.75" width={w - 9.5} height="25" rx="5" stroke-opacity={(b.o * 0.7).toFixed(2)} />
        <text
          x="10"
          y="19"
          font-family="Geist Mono, monospace"
          font-size={b.label.length > 1 ? 9 : 12}
          font-weight="600"
          fill="currentColor"
          fill-opacity={b.o.toFixed(2)}
          stroke="none">{b.label}</text
        >
      </g>
    </svg>
  {:else}
    <svg
      class="absolute size-5 -translate-x-1/2 -translate-y-1/2"
      style:left="{b.x.toFixed(2)}%"
      style:top="{b.y.toFixed(2)}%"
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
  {/if}
{/snippet}

<div class="calm pointer-events-none fixed inset-0 -z-10 text-accent-text contain-strict will-change-[opacity] max-[1200px]:hidden {app.calm ? 'away' : ''}" aria-hidden="true">
  <div class="absolute inset-x-0 top-0 h-[74px]">{#each TOP as b, i (i)}{@render item(b)}{/each}</div>
  <div class="absolute inset-x-0 top-24 bottom-20">{#each FIELD as b, i (i)}{@render item(b)}{/each}</div>
  <div class="absolute inset-x-0 bottom-0 h-[54px]">{#each BOTTOM as b, i (i)}{@render item(b)}{/each}</div>
</div>
