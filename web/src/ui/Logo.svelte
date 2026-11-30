<script lang="ts" module>
  export const NAME = "typeTrain";
</script>

<script lang="ts">
  // The logo: the name as if just typed in the trainer, in the typing text's
  // font, with the trainer's own caret after it; under it, on a tall window,
  // the site's idea in one quiet line. The intro types both: name and idea
  // show their first letters only, the rest keeps its room so nothing moves,
  // and the caret stands after the last letter typed.
  import { T } from "../core/texts.svelte";

  let { name = NAME.length, idea = Infinity }: { name?: number; idea?: number } = $props();
</script>

<span class="flex flex-col gap-1.5" data-name>
  <span class="flex items-center font-mono text-[26px] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap text-ink"
    >{#if name <= 0}<span aria-hidden="true" class="ml-[3px] h-[0.9em] w-[3px] rounded-sm bg-accent"></span>{/if}{#each NAME as ch, i (i)}<span class={i < name ? "" : "opacity-0"}>{ch}</span>{#if i === Math.min(name, NAME.length) - 1}<span
          aria-hidden="true"
          class="ml-[3px] h-[0.9em] w-[3px] rounded-sm bg-accent"
        ></span>{/if}{/each}</span
  >
  <span class="font-mono text-xs leading-none whitespace-nowrap text-dim [@media(max-height:800px)]:hidden"
    >{#each T.idea as ch, i (i)}<span class={i < idea ? "" : "opacity-0"}>{ch}</span>{/each}</span
  >
</span>
