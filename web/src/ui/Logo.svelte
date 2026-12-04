<script lang="ts" module>
  export const NAME = "typeTrain";
</script>

<script lang="ts">
  import { T } from "../core/texts.svelte";

  const words = $derived(T.idea.split(" "));

  // spread sets the motto's letters apart (or closer) so its line is exactly as wide as the name over it, in
  // every language: the two read as one block. Measured again when the motto changes and when the fonts are in.
  function spread(node: HTMLElement, _text: string) {
    const name = node.previousElementSibling;
    const fit = () => {
      node.style.letterSpacing = "0";
      const letters = (node.textContent ?? "").length;
      if (!(name instanceof HTMLElement) || letters < 2 || !node.offsetWidth) return;
      const by = (name.offsetWidth - node.offsetWidth) / (letters - 1);
      node.style.letterSpacing = `${by}px`;
      node.style.marginRight = `${-by}px`; // the gap after the last letter is not part of the line
    };
    fit();
    void document.fonts.ready.then(fit);
    return { update: () => queueMicrotask(fit) };
  }
</script>

<!-- The logo, one block: the key mark as tall as the two lines beside it, the name in the typing text's font, and
     under it the site's motto, as wide as the name, its one bright word in ink. -->
<span
  aria-hidden="true"
  class="flex size-[52px] flex-none items-end justify-center rounded-[14px] bg-accent pb-[13px] shadow-[0_3px_0_var(--accent-edge)] max-md:size-8 max-md:rounded-[9px] max-md:pb-2 max-md:shadow-[0_2px_0_var(--accent-edge)]"
  ><span class="h-[5px] w-[26px] rounded-full bg-on-accent max-md:h-[3px] max-md:w-4"></span></span
>
<span class="flex h-[52px] flex-col items-start justify-between max-md:hidden">
  <span class="font-mono text-[38px] leading-[30px] font-semibold tracking-[-0.04em] whitespace-nowrap text-ink">{NAME}</span>
  <span class="font-mono text-xs leading-none whitespace-nowrap text-sub" use:spread={T.idea}
    >{#each words as w, i (i)}{#if i}{" "}{/if}<span class={i === T.ideaBright ? "text-ink" : ""}>{w}</span>{/each}</span
  >
</span>
