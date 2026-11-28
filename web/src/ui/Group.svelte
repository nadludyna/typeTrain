<script lang="ts">
  // A framed group of controls with its name on top, the way the bars over
  // the text gather their choices; aside sits on the name's line, at the right.
  import type { Snippet } from "svelte";

  let { label, children, aside }: { label: string; children: Snippet; aside?: Snippet } = $props();
</script>

<div class="flex flex-col gap-1.5 rounded-[10px] px-2 pt-1.5 pb-2 shadow-[inset_0_0_0_1px_var(--line)]">
  <span class="flex items-center justify-between gap-3">
    <span class="caption whitespace-nowrap text-dim">{label}</span>
    {#if aside}{@render aside()}{/if}
  </span>
  {@render children()}
</div>
