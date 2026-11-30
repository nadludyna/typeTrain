<script lang="ts" module>
  export const NAME = "typeTrain";
</script>

<script lang="ts">
  // The logo: the key mark, the name, and under it the site's idea in the
  // typing text's font, typeTrain until only thought remains. The words are
  // quiet and one is bright ("thought", in each language its own). The intro
  // types it: name and idea show their first letters only, the rest keeps its
  // room so nothing moves.
  import { T } from "../core/texts.svelte";

  const SPLIT = 4; // "type", then "Train" in the accent
  // how much of the ink each word of the idea keeps: the bright one all of it, the first and the ones after it a little, the rest less
  const shade = (i: number) => (i === T.ideaBright ? 100 : i === 0 || i > T.ideaBright ? 42 : 26);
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
  class="flex size-11 flex-none items-end justify-center rounded-xl bg-accent pb-[11px] shadow-[0_3px_0_var(--accent-edge)] [@media(max-height:800px)]:size-8 [@media(max-height:800px)]:rounded-lg [@media(max-height:800px)]:pb-2"
  ><span class="h-1 w-[22px] rounded-full bg-on-accent [@media(max-height:800px)]:w-4"></span></span
>
<span class="flex flex-col gap-[7px] max-md:hidden" data-name>
  <span class="text-[27px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap"
    >{#each NAME as ch, i (i)}<span class="{i >= SPLIT ? 'text-accent-text' : ''} {i < name ? '' : 'opacity-0'}">{ch}</span>{/each}</span
  >
  <span class="font-mono text-xs leading-none tracking-[0.02em] whitespace-nowrap [@media(max-height:800px)]:hidden"
    >{#each words as { w, at }, wi (wi)}{#if wi > 0}{" "}{/if}<span style:color="color-mix(in srgb, var(--ink) {shade(wi)}%, transparent)"
        >{#each w as ch, i (i)}<span class={at + i < idea ? "" : "opacity-0"}>{ch}</span>{/each}</span
      >{/each}</span
  >
</span>
