<script lang="ts" module>
  export const NAME = "typeTrain";
</script>

<script lang="ts">
  import { T } from "../core/texts.svelte";

  const words = $derived(T.idea.split(" "));
</script>

<!-- The logo: the key mark, the name in the typing text's font, and under it the site's motto, small and quiet,
     its one bright word in ink. -->
<span
  aria-hidden="true"
  class="flex size-8 flex-none items-end justify-center rounded-[9px] bg-accent pb-2 shadow-[0_2px_0_var(--accent-edge)]"
  ><span class="h-[3px] w-4 rounded-full bg-on-accent"></span></span
>
<span class="flex flex-col gap-1 max-md:hidden">
  <span class="font-mono text-xl leading-none font-semibold tracking-[-0.04em] whitespace-nowrap text-ink">{NAME}</span>
  <span class="font-mono text-[11px] leading-none whitespace-nowrap text-sub"
    >{#each words as w, i (i)}{#if i}{" "}{/if}<span class={i === T.ideaBright ? "text-ink" : ""}>{w}</span>{/each}</span
  >
</span>
