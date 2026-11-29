<script lang="ts" generics="T extends string | number">
  // A choice from many, in place: the value shown as a chip and stepped through
  // with the mouse wheel over it, the arrows beside it or the arrow keys. No list
  // drops open over the page. With children it shows them instead of the
  // label chip (Learn's ring), keeping the arrows beside them.
  import type { Snippet } from "svelte";
  import { T } from "../core/texts.svelte";

  interface Option {
    value: T;
    label: string;
  }
  let {
    label,
    options,
    value,
    pick,
    children,
  }: { label: string; options: Option[]; value: T; pick: (v: T) => void; children?: Snippet } = $props();

  const at = $derived(Math.max(0, options.findIndex((o) => o.value === value)));

  function step(by: number) {
    const o = options[Math.min(options.length - 1, Math.max(0, at + by))];
    if (o && o.value !== value) pick(o.value);
  }

  // The wheel: up is the next option, down the one before. A trackpad sends many small moves,
  // so they add up to a step.
  function wheel(node: HTMLElement) {
    let sum = 0;
    const on = (e: WheelEvent) => {
      e.preventDefault();
      sum += e.deltaY;
      if (Math.abs(sum) < 40) return;
      step(sum < 0 ? 1 : -1);
      sum = 0;
    };
    node.addEventListener("wheel", on, { passive: false });
    return { destroy: () => node.removeEventListener("wheel", on) };
  }

  const arrow = "grid h-[13px] w-4 place-items-center text-dim hover:text-ink disabled:opacity-30";
</script>

<span
  use:wheel
  role="spinbutton"
  tabindex="0"
  aria-label={label}
  aria-valuenow={at}
  aria-valuemin={0}
  aria-valuemax={options.length - 1}
  aria-valuetext={options[at]?.label}
  title="{label}: {T.picker.hint}"
  class="inline-flex cursor-ns-resize items-center gap-1 {children
    ? ''
    : 'h-[30px] rounded-lg bg-raised pr-1 pl-2.5 font-mono text-[13px] font-semibold whitespace-nowrap text-ink hover:text-accent-text'}"
  onkeydown={(e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowDown" || e.key === "ArrowLeft") step(-1);
    else return;
    e.preventDefault();
  }}
>
  {#if children}{@render children()}{:else}{#key at}<span class="tick">{options[at]?.label}</span>{/key}{/if}
  <span class="flex flex-col">
    <button type="button" tabindex="-1" aria-label="next" class={arrow} disabled={at >= options.length - 1} onclick={() => step(1)}
      ><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"
        ><path d="M6 15l6-6 6 6" /></svg
      ></button
    >
    <button type="button" tabindex="-1" aria-label="previous" class={arrow} disabled={at <= 0} onclick={() => step(-1)}
      ><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"
        ><path d="M6 9l6 6 6-6" /></svg
      ></button
    >
  </span>
</span>
