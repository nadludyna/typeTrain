<script lang="ts">
  // A letter in a ring: the ring fills to how right the letter is, and a tick
  // stands where the next letter opens.
  import { T } from "../core/texts.svelte";

  let { letter, value, mark, color, size = 56 }: { letter: string; value: number; mark: number; color: string; size?: number } =
    $props();

  const R = 40;
  const C = 2 * Math.PI * R;
  const at = $derived((mark / 100) * 2 * Math.PI);
  const tick = $derived({ x1: 48 + 33 * Math.cos(at), y1: 48 + 33 * Math.sin(at), x2: 48 + 47 * Math.cos(at), y2: 48 + 47 * Math.sin(at) });
</script>

<div
  role="img"
  aria-label={T.name.gauge(letter, Math.round(value), mark)}
  class="relative flex-none [contain:strict]"
  style:width="{size}px"
  style:height="{size}px"
>
  <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" class="-rotate-90">
    <circle cx="48" cy="48" r={R} fill="none" stroke="var(--track)" stroke-width="8" />
    <circle
      cx="48"
      cy="48"
      r={R}
      fill="none"
      stroke={color}
      stroke-width="8"
      stroke-linecap="round"
      style:stroke-dasharray="{(Math.min(100, value) / 100) * C} {C}"
      style:transition="stroke-dasharray 250ms ease-out"
    />
    <line {...tick} stroke="var(--ink)" stroke-width="3" stroke-linecap="round" />
  </svg>
  <span class="absolute inset-0 flex flex-col items-center justify-center gap-0.5 leading-none">
    <b class="font-bold uppercase" style:font-size="{size * 0.27}px">{letter}</b>
    <span class="finger-text font-mono font-semibold [--finger-deep:45%]" style:font-size="{Math.max(11, size * 0.145)}px" style:--finger={color}>{Math.round(value)}%</span>
  </span>
</div>
