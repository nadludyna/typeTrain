<script lang="ts">
  // A new letter opened: the letter on a big cap, its finger, where the finger
  // goes for it, and the keyboard with the key ringed. A line runs out in a few
  // seconds before the next round; any key starts at once, Esc holds it.
  import { deep, fingerColor } from "../core/keys";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Keyboard from "../typing/Keyboard.svelte";
  import HandsOnKeys from "../ui/HandsOnKeys.svelte";

  let { letter, done }: { letter: string; done: () => void } = $props();

  const SHOWN_MS = 5000;
  const rows = $derived(app.layout?.rows ?? []);
  const key = $derived(rows.flat().find((k) => k.char === letter));
  const row = $derived(rows.findIndex((r) => r.some((k) => k.char === letter)));
  const home = $derived(rows[1]?.find((k) => k.finger === key?.finger && k.home)?.char ?? "");
  const color = $derived(fingerColor(letter));
  const open = $derived(new Set(app.learn?.letters.filter((l) => l.open).map((l) => l.char) ?? []));
  const where = $derived(
    row === 1
      ? T.letter.home(letter, letter === "f" || letter === "j")
      : T.letter.reach(row === 0 ? "up" : "down", home),
  );
  let held = $state(false);
  let board = $state<HTMLElement>();

  $effect(() => {
    if (held) return;
    const t = setTimeout(done, SHOWN_MS);
    return () => clearTimeout(t);
  });
</script>

<svelte:window
  onkeydowncapture={(e) => {
    if (e.key === "Escape") {
      // Esc holds the card here; it must not also open the settings
      e.preventDefault();
      e.stopImmediatePropagation();
      held = true;
    } else if (e.key.length === 1 || e.key === "Enter") {
      e.preventDefault();
      e.stopImmediatePropagation();
      done();
    }
  }}
/>

<!-- in the places of the typing screen: the letter where the text stands, the keyboard where it stands -->
<div class="flex w-full flex-1 flex-col gap-7" role="status" aria-label="{T.letter.newTitle}: {letter}">
  <div class="flex h-[140px] flex-none items-center gap-7">
    <span
      class="relative grid size-[92px] flex-none place-items-center rounded-[18px] text-[46px] font-semibold text-[#f5f5f7] uppercase [text-shadow:0_2px_2px_rgb(0_0_0/.35)]"
      style:background="linear-gradient(180deg, color-mix(in srgb, {deep(color)} 92%, #fff), {deep(color)} 45%, color-mix(in srgb, {deep(color)} 90%, #000))"
      style:box-shadow="0 0 0 1px rgb(0 0 0/.5), 0 6px 0 color-mix(in srgb, {color} 35%, #000), 0 12px 24px rgb(0 0 0/.4)"
      >{letter}{#if letter === "f" || letter === "j"}<span class="absolute bottom-4 h-1 w-5 rounded-full bg-white/60"></span>{/if}</span
    >
    <div class="flex flex-col gap-1.5">
      <span class="flex items-center gap-2.5">
        <span class="rounded-md bg-accent/15 px-2 py-0.5 text-sm font-semibold text-accent-text">{T.letter.newTitle}</span>
        <span class="font-mono text-sm text-sub">{T.letter.openOf(open.size, app.learn?.letters.length ?? 26)}</span>
      </span>
      <b class="text-[36px] leading-none font-bold" style:color>{key ? T.fingers[key.finger]?.replace(/^./, (c) => c.toUpperCase()) : ""}</b>
      <span class="text-[15px] font-medium text-sub">{where}</span>
    </div>
  </div>

  <div class="flex items-center gap-6 text-sm font-medium text-sub">
    <span class="flex items-center gap-3">
      <span class="h-1 w-40 overflow-hidden rounded-full bg-track">
        {#if !held}
          <span class="block h-1 rounded-full bg-accent" style:animation="tt-run {SHOWN_MS}ms linear forwards"></span>
        {/if}
      </span>
      {held ? T.letter.held : T.letter.soon}
    </span>
    <span class="ml-auto"></span>
    <span class="flex items-center gap-1.5"><kbd class="kbd">any key</kbd>{T.letter.start}</span>
    {#if !held}<span class="flex items-center gap-1.5"><kbd class="kbd">esc</kbd>{T.letter.hold}</span>{/if}
  </div>

  {#if app.layout}
    <div bind:this={board} class="relative mt-auto max-md:hidden">
      <Keyboard layout={app.layout} next={letter} {open} hands />
      {#if app.hands}<HandsOnKeys {board} target={letter} />{/if}
    </div>
  {/if}
</div>

<style>
  @keyframes -global-tt-run {
    from {
      width: 100%;
    }
    to {
      width: 0;
    }
  }
</style>
