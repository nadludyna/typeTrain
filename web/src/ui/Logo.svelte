<script lang="ts">
  // The logo: the key mark, the name and the site's idea read as one line,
  // typeTrain until just thoughts remain. The intro types it: name and idea
  // show their first letters only, the rest keeps its room so nothing moves.
  import { T } from "../core/texts";

  const NAME = ["type", "Train"];
  let { name = 9, idea = Infinity }: { name?: number; idea?: number } = $props();
  const typing = $derived(name < 9 || idea < T.idea.length);
</script>

<span
  aria-hidden="true"
  class="flex size-10 flex-none items-end justify-center rounded-xl bg-accent pb-2.5 shadow-[0_3px_0_var(--accent-edge)] max-md:size-10 max-md:rounded-[10px] max-md:pb-2.5 [@media(max-height:620px)]:size-8 [@media(max-height:620px)]:rounded-lg [@media(max-height:620px)]:pb-2"
  ><span class="h-1 w-5 rounded-full bg-on-accent max-md:w-4"></span></span
>
<span class="flex items-baseline gap-3 max-md:hidden" data-name>
  <span class="text-[28px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap"
    >{#if typing}{#each `${NAME[0]}${NAME[1]}` as ch, i (i)}<span
          class="{i >= 4 ? 'text-accent-text' : ''} {i < name ? '' : 'opacity-0'}">{ch}</span
        >{/each}{:else}{NAME[0]}<span class="text-accent-text">{NAME[1]}</span>{/if}</span
  >
  <span class="text-[28px] leading-none font-medium tracking-[-0.03em] whitespace-nowrap text-muted max-xl:hidden"
    >{#if typing}{#each T.idea as ch, i (i)}<span class={i < idea ? "" : "opacity-0"}>{ch}</span>{/each}{:else}{T.idea}{/if}</span
  >
</span>
