<script lang="ts" module>
  export const NAME = "typeTrain";
</script>

<script lang="ts">
  // The logo: the key mark, and the name as if just typed in the trainer, in
  // the typing text's font, with the trainer's own caret after the last
  // letter typed. The site's idea is hidden after the name: pointing at the
  // logo types it out (the header's Reveal), the intro types it too. It
  // stands over the header, so typing it moves nothing.
  import { T } from "../core/texts.svelte";

  let { name = NAME.length, idea = 0 }: { name?: number; idea?: number } = $props();
  const typed = $derived(Math.min(idea, T.idea.length));
</script>

{#snippet caret()}<span aria-hidden="true" class="ml-[3px] h-[0.9em] w-[3px] flex-none rounded-sm bg-accent"></span>{/snippet}

<span
  aria-hidden="true"
  class="flex size-11 flex-none items-end justify-center rounded-xl bg-accent pb-[11px] shadow-[0_3px_0_var(--accent-edge)] [@media(max-height:800px)]:size-9 [@media(max-height:800px)]:rounded-[10px] [@media(max-height:800px)]:pb-2.5"
  ><span class="h-1 w-[22px] rounded-full bg-on-accent [@media(max-height:800px)]:w-[18px]"></span></span
>
<span class="relative flex items-center" data-name>
  <span class="flex items-center font-mono text-[26px] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap text-ink max-md:hidden"
    >{#if name <= 0}{@render caret()}{/if}{#each NAME as ch, i (i)}<span class={i < name ? "" : "opacity-0"}>{ch}</span
      >{#if typed === 0 && i === Math.min(name, NAME.length) - 1}{@render caret()}{/if}{/each}</span
  >
  {#if typed > 0}
    <span class="absolute left-full ml-3 flex items-center font-mono text-[15px] whitespace-nowrap text-sub max-md:hidden"
      >{T.idea.slice(0, typed)}{@render caret()}</span
    >
  {/if}
</span>
