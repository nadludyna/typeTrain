<script lang="ts">
  // The guide: a light moves over the page from part to part, the rest
  // dimmed, with a short card beside it. Enter or → goes on, ← back, Esc ends
  // it; while it is open no key reaches the page. A part not on the screen
  // (the keyboard hidden, a narrow window) is left out.
  import { onMount } from "svelte";
  import { app, keep } from "../core/state.svelte";
  import { T } from "../core/texts";

  const PAD = 8; // the light reaches this far round its part
  const PARTS = [
    { key: "modes", at: "nav[aria-label='Modes']" },
    { key: "top", at: "[data-guide='top']" },
    { key: "keyboard", at: "section[aria-label='Keyboard']" },
    { key: "day", at: "[data-guide='day']" },
    { key: "keys", at: "[data-guide='keys']" },
  ] as const;

  type Box = { left: number; top: number; width: number; height: number };
  let parts = $state<{ key: (typeof PARTS)[number]["key"]; box: Box }[]>([]);
  let at = $state(0);
  let cardH = $state(160);

  function measure() {
    parts = PARTS.flatMap((p) => {
      const r = document.querySelector(p.at)?.getBoundingClientRect();
      if (!r || !r.width || !r.height) return [];
      return [{ key: p.key, box: { left: r.left - PAD, top: r.top - PAD, width: r.width + 2 * PAD, height: r.height + 2 * PAD } }];
    });
  }

  onMount(() => {
    measure();
    if (!parts.length) close();
  });

  const part = $derived(parts[at]);
  const step = $derived(part ? T.guide[part.key] : null);
  // the card under its part, or over it where there is no room under; never off the window
  const cardAt = $derived.by(() => {
    if (!part) return { left: 0, top: 0 };
    const b = part.box;
    const below = b.top + b.height + 12;
    const top = below + cardH < innerHeight - 8 ? below : Math.max(8, b.top - 12 - cardH);
    const left = Math.min(Math.max(8, b.left), innerWidth - 360 - 8);
    return { left, top };
  });

  function close() {
    app.guideSeen = true;
    keep("guideSeen", true);
    app.intro = null;
  }

  function go(by: number) {
    const n = at + by;
    if (n >= parts.length) close();
    else if (n >= 0) at = n;
  }
</script>

<svelte:window
  onresize={measure}
  onkeydowncapture={(e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.key === "Escape") close();
    else if (e.key === "Enter" || e.key === "ArrowRight" || e.key === " ") go(1);
    else if (e.key === "ArrowLeft") go(-1);
  }}
/>

{#if part && step}
  <!-- the page under it takes no clicks while the guide is open -->
  <div class="fixed inset-0 z-40" role="presentation"></div>
  <div
    aria-hidden="true"
    class="pointer-events-none fixed z-40 rounded-2xl shadow-[0_0_0_9999px_rgb(0_0_0/.62)] ring-2 ring-accent/70 transition-all duration-300 ease-out"
    style:left="{part.box.left}px"
    style:top="{part.box.top}px"
    style:width="{part.box.width}px"
    style:height="{part.box.height}px"
  ></div>
  <div
    bind:clientHeight={cardH}
    role="dialog"
    aria-label={step.title}
    class="card fixed z-50 flex w-[360px] flex-col gap-3 p-5 transition-all duration-300 ease-out"
    style:left="{cardAt.left}px"
    style:top="{cardAt.top}px"
  >
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-bold">{step.title}</h2>
      <span class="flex gap-1.5" aria-label="{at + 1} / {parts.length}" role="img">
        {#each parts as _, i (i)}<span class="size-2 rounded-full {i === at ? 'bg-accent' : i < at ? 'bg-sub' : 'bg-track'}"></span>{/each}
      </span>
    </div>
    <p class="text-[15px] leading-snug text-sub">{step.text}</p>
    <div class="flex items-center justify-between text-[13px] text-dim">
      <button type="button" class="flex h-7 items-center gap-1.5 rounded-lg px-2 hover:text-ink" onclick={close}
        ><kbd class="kbd">esc</kbd>{T.guide.skip}</button
      >
      <span class="flex items-center gap-1">
        {#if at > 0}
          <button type="button" class="flex h-7 items-center gap-1.5 rounded-lg px-2 hover:text-ink" onclick={() => go(-1)}
            ><kbd class="kbd">←</kbd>{T.guide.back}</button
          >
        {/if}
        <button type="button" class="flex h-7 items-center gap-1.5 rounded-lg px-2 font-semibold text-ink hover:text-accent-text" onclick={() => go(1)}
          >{at + 1 < parts.length ? T.guide.next : T.guide.done}<kbd class="kbd">enter</kbd></button
        >
      </span>
    </div>
  </div>
{/if}
