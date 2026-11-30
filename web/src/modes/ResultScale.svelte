<script lang="ts">
  // A measure on its own scale: a bar filled to the round's value and a notch
  // at the mode's mark. Green when the round reached the mark, the measure's
  // own colour when it did not: the scale says how it went, no words needed.
  // Percent measures run 0–100; speed runs to a little past the larger of the
  // round and the goal, so both always fit.
  import type { Measure } from "./result";

  let { m, color }: { m: Measure; color: string } = $props();

  const top = $derived(m.kind === "speed" ? Math.max(m.value, m.mark ?? 0) * 1.15 || 1 : 100);
  const reached = $derived(m.mark !== undefined && m.value >= m.mark);
  const at = (v: number) => Math.min(1, Math.max(0, v / top));
</script>

<span class="relative block h-3 w-full rounded-full bg-track" role="img" aria-label="{Math.round(m.value)} / {m.mark ?? 100}">
  <span
    class="absolute inset-0 origin-left rounded-full"
    style:background={reached ? "var(--color-good)" : color}
    style:scale="{at(m.value)} 1"
  ></span>
  {#if m.mark !== undefined}
    <span class="absolute -inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-ink" style:left="{at(m.mark) * 100}%"></span>
    <span class="absolute top-5 -translate-x-1/2 font-mono text-xs text-sub tabular-nums" style:left="{at(m.mark) * 100}%">{m.mark}</span>
  {/if}
</span>
