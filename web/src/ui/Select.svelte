<script lang="ts" generics="T extends string | number">
  // A choice from many as a dropdown: the browser's own list, dressed as a chip.
  interface Option {
    value: T;
    label: string;
    group?: string;
  }
  let { label, options, value, pick }: { label: string; options: Option[]; value: T; pick: (v: T) => void } = $props();

  const groups = $derived([...new Set(options.map((o) => o.group ?? ""))]);
  // the options in the order the list shows them, grouped
  const ordered = $derived(groups.flatMap((g) => options.filter((o) => (o.group ?? "") === g)));
</script>

<span class="relative inline-flex">
  <select
    aria-label={label}
    class="h-[30px] cursor-pointer appearance-none rounded-lg bg-raised pr-7 pl-2.5 font-mono text-[13px] font-semibold text-ink hover:text-accent-text"
    onchange={(e) => {
      const o = ordered[(e.currentTarget as HTMLSelectElement).selectedIndex];
      if (o) pick(o.value);
    }}
  >
    {#each groups as g (g)}
      {#if g}
        <optgroup label={g}>
          {#each options.filter((o) => o.group === g) as o (o.value)}<option selected={o.value === value}>{o.label}</option>{/each}
        </optgroup>
      {:else}
        {#each options.filter((o) => !o.group) as o (o.value)}<option selected={o.value === value}>{o.label}</option>{/each}
      {/if}
    {/each}
  </select>
  <svg
    class="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-dim"
    width="10"
    height="10"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="3"
    stroke-linecap="round"
    aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg
  >
</span>
