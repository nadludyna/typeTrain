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

<!-- The logo, one block: a steam engine whose cab is a key (the home row's bump on it), as tall as the two lines
     beside it; the name in the typing text's font; under it the site's motto, called out like a platform
     announcement, as wide as the name, its one bright word in ink. -->
<svg aria-hidden="true" viewBox="0 0 62 52" class="h-[52px] w-[62px] flex-none overflow-visible max-md:h-8 max-md:w-[38px]">
  <g fill="var(--color-sub)"><circle cx="46" cy="-2" r="4" opacity=".7" /><circle cx="38.5" cy="-3.5" r="2.5" opacity=".4" /></g>
  <g fill="var(--accent-edge)">
    <rect x="44" y="6" width="9" height="11" rx="2.5" /><rect x="42" y="4" width="13" height="4" rx="2" />
    <rect x="30" y="16" width="28" height="24" rx="7" /><path d="M56 34h4l2 7h-6z" />
    <circle cx="11" cy="44" r="6.5" /><circle cx="30" cy="44" r="6.5" /><circle cx="49" cy="44" r="6.5" />
  </g>
  <g fill="var(--color-paper)"><circle cx="11" cy="44" r="2.4" /><circle cx="30" cy="44" r="2.4" /><circle cx="49" cy="44" r="2.4" /></g>
  <g fill="var(--color-accent)">
    <circle cx="58" cy="24" r="2.6" /><rect x="9" y="42.75" width="42" height="2.5" rx="1.25" /><rect y="1" width="40" height="39" rx="11" />
  </g>
  <rect x="9" y="25" width="22" height="4.5" rx="2.25" fill="var(--color-on-accent)" />
</svg>
<span class="flex h-[52px] flex-col items-start justify-between max-md:hidden">
  <span class="font-mono text-[38px] leading-[30px] font-semibold tracking-[-0.04em] whitespace-nowrap text-ink">{NAME}</span>
  <span class="font-mono text-[11px] leading-none whitespace-nowrap text-sub uppercase" use:spread={T.idea}
    >{#each words as w, i (i)}{#if i}{" "}{/if}<span class={i === T.ideaBright ? "text-ink" : ""}>{w}</span>{/each}</span
  >
</span>
