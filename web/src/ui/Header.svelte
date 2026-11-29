<script lang="ts">
  // The header: the logo with the site's idea after the name on the left;
  // on the right the modes as one row of icons (the open one shows its name,
  // opening as the one you leave closes)
  // and the page's own buttons: language, stats, theme, settings.
  import { app, type Mode, type Screen } from "../core/state.svelte";
  import { LANGS, T } from "../core/texts.svelte";
  import Logo from "./Logo.svelte";
  import { swap } from "./swap";

  let { mode }: { mode: Mode | null } = $props();

  // Each mode has its own colour: the icon always, the tab's tint when it is open.
  // light: a deeper shade of each, so it reads on paper
  const TABS: { id: Screen; color: string; light: string; icon: string }[] = [
    { id: "welcome", color: "#e9c85e", light: "#84702c", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" },
    { id: "learn", color: "#69c27e", light: "#2f9a44", icon: "M22 9L12 4 2 9l10 5 10-5zM6 11v5c3 2.5 9 2.5 12 0v-5" },
    { id: "reinforce", color: "#e99355", light: "#d46a0c", icon: "M3 17l6-6 4 4 8-8M15 7h6v6" },
    { id: "freetype", color: "#5db2f7", light: "#1f6fd6", icon: "M20 4c-6 0-11 5-12 12l-4 4M8 16c4 0 8-3 9-8" },
  ];
  const MOON = "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z";
  const SUN =
    "M12 3v2M12 19v2M5 5l1.4 1.4M17.6 17.6 19 19M3 12h2M19 12h2M5 19l1.4-1.4M17.6 6.4 19 5M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z";
  const GLOBE = "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9M12 3C9.5 5.5 8.2 8.5 8.2 12s1.3 6.5 3.8 9";
  // the language goes round: en, pl, ru, en
  const nextLang = $derived(LANGS[(LANGS.indexOf(app.lang) + 1) % LANGS.length] ?? "en");
  // the open tab is as wide as the longest name, so switching never moves the row; measured in the language in use
  let names = $state<number[]>([]);
  const widest = $derived(Math.max(0, ...names));
  const icon = "grid size-10 place-items-center rounded-[10px] text-dim hover:text-ink";
</script>

<!-- the modes drop to a line of their own only on a narrow phone; a short screen keeps one slim line -->
<header class="grid grid-cols-[1fr_auto] items-center gap-6 px-8 py-3 [@media(max-height:960px)]:py-2.5 [@media(max-height:620px)]:py-1.5 max-md:gap-3 max-md:px-4 max-[560px]:grid-cols-[auto_1fr]">
  <a href="/" data-logo class="flex items-center gap-3.5 justify-self-start {app.intro === 'logo' ? 'invisible' : ''}" aria-label="typeTrain">
    <Logo />
  </a>

  <div class="flex items-center gap-4 justify-self-end max-[560px]:contents">
  <nav aria-label="Modes" class="relative flex gap-1 rounded-2xl border border-line bg-surface p-1 max-[560px]:order-last max-[560px]:col-span-full">
    {#each TABS as t (t.id)}
      {@const on = app.screen === t.id}
      {@const color = app.theme === "light" ? t.light : t.color}
      <button
        type="button"
        class="flex h-10 items-center justify-center rounded-xl px-3 transition-[background-color,box-shadow,color] duration-200 ease-out max-[560px]:flex-auto {on
          ? ''
          : 'text-dim hover:text-ink'}"
        style:background={on ? `color-mix(in srgb, ${t.color} 18%, transparent)` : "transparent"}
        style:box-shadow={on ? `inset 0 0 0 1px color-mix(in srgb, ${color} 55%, #000)` : "inset 0 0 0 1px transparent"}
        style:color={on ? color : undefined}
        aria-current={on ? "page" : undefined}
        aria-label={T.nav[t.id]}
        title={t.id === "welcome" ? undefined : T.what[t.id]}
        onclick={() => app.go(t.id)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          class="flex-none"
          style:color={color}><path d={t.icon} /></svg
        >
        <!-- the name opens on the tab you go to and closes on the one you leave: the row keeps its place -->
        <span
          class="grid overflow-hidden transition-[grid-template-columns,opacity] duration-200 ease-out {on
            ? 'grid-cols-[minmax(0,1fr)] opacity-100'
            : 'grid-cols-[minmax(0,0fr)] opacity-0'}"
          aria-hidden="true"
          ><span class="overflow-hidden pl-2 text-center text-[15px] font-semibold whitespace-nowrap" style:width={widest ? `${widest}px` : undefined}
            >{T.nav[t.id]}</span
          ></span
        >
      </button>
    {/each}
    <!-- every name once, unseen, to measure the widest -->
    <span aria-hidden="true" class="invisible absolute flex text-[15px] font-semibold whitespace-nowrap">
      {#each TABS as t, i (t.id)}<span class="pl-2" bind:offsetWidth={names[i]}>{T.nav[t.id]}</span>{/each}
    </span>
  </nav>

  <div class="flex items-center gap-1 justify-self-end" data-guide="top">
    <button
      type="button"
      class="flex h-10 items-center gap-1.5 rounded-[10px] px-2.5 font-mono text-[13px] font-semibold text-dim uppercase hover:text-ink"
      aria-label={T.nav.language}
      title={T.nav.language}
      onclick={() => swap(() => app.setLang(nextLang))}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d={GLOBE} /></svg>
      {app.lang}
    </button>
    <!-- Basics has no stats: the button keeps its place unseen, so nothing beside it moves; on a phone, where the row has room to spare, it goes -->
    <button
        type="button"
        class="{icon} {app.statsOpen ? 'bg-raised text-ink' : ''} {mode ? '' : 'invisible max-md:hidden'}"
        disabled={!mode}
        aria-label={T.nav.stats}
        aria-pressed={app.statsOpen}
        aria-keyshortcuts="`"
        title={T.nav.stats}
        onclick={() => (app.statsOpen = !app.statsOpen)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"
          ><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg
        >
      </button>
    <button
      type="button"
      class={icon}
      aria-label={T.nav.theme}
      title={T.nav.theme}
      onclick={(e) => swap(() => app.setTheme(app.theme === "dark" ? "light" : "dark"), e.currentTarget)}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
        ><path d={app.theme === "dark" ? MOON : SUN} /></svg
      >
    </button>
    <button
      type="button"
      class={icon}
      aria-label={T.nav.settings}
      aria-keyshortcuts="Escape"
      title={T.nav.settings}
      onclick={() => (app.settingsOpen = true)}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
        ><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" /><circle cx="15" cy="6" r="2" /><circle cx="9" cy="12" r="2" /><circle
          cx="17"
          cy="18"
          r="2"
        /></svg
      >
    </button>
  </div>
  </div>
</header>
