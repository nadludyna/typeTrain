<script lang="ts">
  // The header: the logo on the left (pointing at it types the site's idea);
  // on the right the modes, each by its icon and name, the open one tinted
  // with its colour as a chosen option is (ui/Segments.svelte), and the page's
  // own buttons: language and theme. Stats and settings are in the footer,
  // with their keys; a phone's footer hides the keys, so there they stand
  // here too, as icons.
  import { app, SCREENS, type Screen } from "../core/state.svelte";
  import { LANGS, T } from "../core/texts.svelte";
  import Logo from "./Logo.svelte";
  import { Reveal } from "./reveal.svelte";
  import { swap } from "./swap";

  const reveal = new Reveal(() => T.idea.length);

  // Each mode has its own colour: the icon always, the tab's tint when it is open.
  // Each icon is what the screen trains: Basics a key with its home bump, Learn
  // accuracy (a target hit), Reinforce speed (a gauge), Freetype rhythm (a metronome).
  // light: a deeper shade of each, so it reads on paper
  const TABS: { id: Screen; color: string; light: string; icon: string }[] = [
    { id: "welcome", color: "#e9c85e", light: "#84702c", icon: "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM10 16h4" },
    { id: "learn", color: "#69c27e", light: "#2f9a44", icon: "M12 4a8 8 0 1 0 8 8M12 8a4 4 0 1 0 4 4M12 12l8-8M16 4h4v4" },
    { id: "reinforce", color: "#e99355", light: "#d46a0c", icon: "M5.6 18.4a9 9 0 1 1 12.8 0M12 13l4-5" },
    { id: "freetype", color: "#5db2f7", light: "#1f6fd6", icon: "M9 3h6l4 18H5zM12 16l5.5-10M7 16h10" },
  ];
  const MOON = "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z";
  const SUN =
    "M12 3v2M12 19v2M5 5l1.4 1.4M17.6 17.6 19 19M3 12h2M19 12h2M5 19l1.4-1.4M17.6 6.4 19 5M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z";
  // a phone's way to the stats and the settings (the footer hides their keys there)
  const BARS = "M5 20v-8M12 20V5M19 20v-5";
  const SLIDERS = "M4 7h9M17 7h3M15 5v4M4 12h3M11 12h9M9 10v4M4 17h11M19 17h1M17 15v4";
  const GLOBE = "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9M12 3C9.5 5.5 8.2 8.5 8.2 12s1.3 6.5 3.8 9";
  // the language goes round: en, pl, ru, en
  const nextLang = $derived(LANGS[(LANGS.indexOf(app.lang) + 1) % LANGS.length] ?? "en");
  const icon = "grid size-10 place-items-center rounded-[10px] text-dim hover:text-ink";
</script>

<!-- under 768 px the modes drop to a line of their own (their names do not fit beside the logo in every language), and on a narrow phone show only their icons; a short screen keeps one slim line -->
<header class="grid grid-cols-[1fr_auto] items-center gap-6 px-8 py-3 [@media(max-height:960px)]:py-2.5 [@media(max-height:800px)]:py-1.5 max-md:grid-cols-[auto_1fr] max-md:gap-3 max-md:px-4">
  <!-- pointing at the logo types the site's idea after the name: a small reward for the curious -->
  <a
    href="/"
    data-logo
    class="flex items-center gap-3.5 justify-self-start {app.intro === 'logo' ? 'invisible' : ''}"
    aria-label="typeTrain"
    title={T.idea}
    onmouseenter={() => reveal.show()}
    onmouseleave={() => reveal.hide()}
    onfocus={() => reveal.show()}
    onblur={() => reveal.hide()}
  >
    <Logo idea={reveal.shown} />
  </a>

  <div class="flex items-center gap-4 justify-self-end max-md:contents">
  <nav aria-label="Modes" class="flex items-center gap-1 max-md:order-last max-md:col-span-full">
    {#each TABS as t (t.id)}
      {@const on = app.screen === t.id}
      {@const color = app.theme === "light" ? t.light : t.color}
      <button
        type="button"
        class="flex h-10 items-center gap-2 rounded-[10px] px-3 text-[15px] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-120 max-md:flex-auto max-md:justify-center {on
          ? 'text-ink'
          : 'text-dim hover:text-ink'}"
        style:background={on ? `color-mix(in srgb, ${color} 14%, transparent)` : undefined}
        style:box-shadow={on ? `inset 0 0 0 1px color-mix(in srgb, ${color} 34%, transparent)` : undefined}
        aria-current={on ? "page" : undefined}
        aria-keyshortcuts="Alt+{SCREENS.indexOf(t.id) + 1}"
        aria-label={T.nav[t.id]}
        title={t.id === "welcome" ? undefined : T.what[t.id]}
        onclick={() => app.go(t.id)}
      >
        <svg
          width="18"
          height="18"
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
        <span class="max-[560px]:hidden" aria-hidden="true">{T.nav[t.id]}</span>
      </button>
    {/each}
  </nav>

  <div class="flex items-center gap-1 justify-self-end" data-guide="top">
    {#if app.screen !== "welcome"}
      <button type="button" class="{icon} md:hidden" aria-label={T.nav.stats} title={T.nav.stats} onclick={() => (app.statsOpen = true)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"
          ><path d={BARS} /></svg
        >
      </button>
    {/if}
    <button type="button" class="{icon} md:hidden" aria-label={T.nav.settings} title={T.nav.settings} onclick={() => (app.settingsOpen = true)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"
        ><path d={SLIDERS} /></svg
      >
    </button>
    <button
      type="button"
      class="flex h-10 items-center gap-1.5 rounded-[10px] px-2.5 font-mono text-[13px] font-semibold text-dim uppercase hover:text-ink"
      aria-label="{app.lang} {T.nav.language}"
      title={T.nav.language}
      onclick={() => swap(() => app.setLang(nextLang))}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d={GLOBE} /></svg>
      {app.lang}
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
  </div>
  </div>
</header>
