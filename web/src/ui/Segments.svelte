<script lang="ts" generics="T extends string | number">
  // A row of buttons read as one switch: the chosen one is tinted with the
  // group's colour.
  interface Option {
    value: T;
    label: string;
    tip?: string;
    disabled?: boolean;
  }
  let {
    label,
    options,
    value,
    pick,
    color = "#e9c85e",
    mono = false,
  }: { label: string; options: Option[]; value: T; pick: (v: T) => void; color?: string; mono?: boolean } = $props();
</script>

<div class="flex flex-wrap gap-[3px]" role="group" aria-label={label}>
  {#each options as o (o.value)}
    {@const on = o.value === value}
    <button
      type="button"
      class="h-[30px] rounded-lg text-sm font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 disabled:opacity-40 {mono ? 'px-1.5 font-mono text-[13px]' : 'px-2'} {on
        ? ''
        : 'text-sub hover:text-ink'}"
      style:background={on ? `color-mix(in srgb, ${color} 14%, transparent)` : undefined}
      style:color={on ? color : undefined}
      style:box-shadow={on ? `inset 0 0 0 1px color-mix(in srgb, ${color} 34%, transparent)` : undefined}
      aria-pressed={on}
      title={o.tip}
      disabled={o.disabled}
      onclick={() => pick(o.value)}>{o.label}</button
    >
  {/each}
</div>
