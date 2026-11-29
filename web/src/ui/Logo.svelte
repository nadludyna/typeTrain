<script lang="ts" module>
  export const NAME = "typeTrain";
</script>

<script lang="ts">
  // The logo: the key mark, the name, and under it the site's idea in the
  // typing text's font, typeTrain until just thoughts remain. The idea fades
  // word by word as the keys stop mattering; "thoughts" stays bright and the
  // last word dissolves into the page. The intro types it: name and idea show
  // their first letters only, the rest keeps its room so nothing moves.
  import { T } from "../core/texts.svelte";

  const SPLIT = 4; // "type", then "Train" in the accent
  // how much of the ink each word of the idea keeps; the last one fades out along itself
  const FADE = [42, 26, 100];
  let { name = NAME.length, idea = Infinity }: { name?: number; idea?: number } = $props();

  // the idea's words, each with where its letters start, so the intro types across them
  const words = $derived.by(() => {
    let at = 0;
    return T.idea.split(" ").map((w) => {
      const out = { w, at };
      at += w.length + 1;
      return out;
    });
  });
</script>

<span
  aria-hidden="true"
  class="flex size-11 flex-none items-end justify-center rounded-xl bg-accent pb-[11px] shadow-[0_3px_0_var(--accent-edge)] [@media(max-height:620px)]:size-8 [@media(max-height:620px)]:rounded-lg [@media(max-height:620px)]:pb-2"
  ><span class="h-1 w-[22px] rounded-full bg-on-accent [@media(max-height:620px)]:w-4"></span></span
>
<span class="flex flex-col gap-[7px] max-md:hidden" data-name>
  <span class="text-[27px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap"
    >{#each NAME as ch, i (i)}<span class="{i >= SPLIT ? 'text-accent-text' : ''} {i < name ? '' : 'opacity-0'}">{ch}</span>{/each}</span
  >
  <span class="font-mono text-xs leading-none tracking-[0.02em] whitespace-nowrap [@media(max-height:620px)]:hidden"
    >{#each words as { w, at }, wi (wi)}{#if wi > 0}{" "}{/if}<span
        class={wi === words.length - 1 && at + w.length <= idea ? "fade-out" : ""}
        style:color="color-mix(in srgb, var(--ink) {FADE[wi] ?? 32}%, transparent)"
        >{#each w as ch, i (i)}<span class={at + i < idea ? "" : "opacity-0"}>{ch}</span>{/each}</span
      >{/each}</span
  >
</span>

<style>
  /* the last word of the idea runs out into the page, once it is typed (the clip would show letters not typed yet) */
  .fade-out {
    background: linear-gradient(90deg, color-mix(in srgb, var(--ink) 32%, transparent), transparent);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent !important;
    padding-right: 2px;
  }
</style>
