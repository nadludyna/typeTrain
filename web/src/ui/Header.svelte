<script lang="ts">
  // The header: the logo on the left; on the right the modes, each by its icon and name, the open one tinted
  // with its colour as a chosen option is (ui/Segments.svelte). The page's own buttons (language, theme)
  // stand in the footer's corner; on a phone, which has no ~ key, no Escape and no room in its footer, they,
  // the settings and the stats stand here.
  import { app, SCREENS, type Screen } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import Logo, { NAME } from "./Logo.svelte";
  import PageControls from "./PageControls.svelte";

  // Each mode has its own colour: the icon always, the tab's tint when it is open.
  // Each icon is what the screen trains: Basics a key with its home bump, Learn
  // accuracy (a target hit), Reinforce speed (a gauge).
  // light: a deeper shade of each, so it reads on paper
  const TABS: { id: Screen; color: string; light: string; icon: string }[] = [
    { id: "welcome", color: "#e9c85e", light: "#84702c", icon: "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM10 16h4" },
    { id: "learn", color: "#69c27e", light: "#2f9a44", icon: "M12 4a8 8 0 1 0 8 8M12 8a4 4 0 1 0 4 4M12 12l8-8M16 4h4v4" },
    { id: "reinforce", color: "#e99355", light: "#d46a0c", icon: "M5.6 18.4a9 9 0 1 1 12.8 0M12 13l4-5" },
  ];
  const BARS = "M5 20v-8M12 20V5M19 20v-5";
  const icon = "grid size-10 place-items-center rounded-[10px] text-dim hover:text-ink";
  import { tip } from "./tip";
</script>

<!-- under 768 px the modes drop to a line of their own (their names do not fit beside the logo in every language), and on a narrow phone show only their icons; a short screen keeps one slim line -->
<header class="grid grid-cols-[1fr_auto] items-center gap-6 px-8 py-3 [@media(max-height:960px)]:py-2.5 [@media(max-height:800px)]:py-1.5 max-md:grid-cols-[auto_1fr] max-md:gap-3 max-md:px-4">
  <!-- the site's own address, not the host's root: on GitHub Pages the site lives under /typeTrain/; a click goes home (Basics) without a reload -->
  <a
    href={import.meta.env.BASE_URL}
    data-logo
    class="flex items-center gap-3.5 justify-self-start max-md:gap-3 {app.intro === 'logo' ? 'invisible' : ''}"
    aria-label="{NAME} {T.idea}"
    onclick={(e) => {
      e.preventDefault();
      app.go("welcome");
    }}
  >
    <Logo />
  </a>

  <div class="flex items-center gap-4 justify-self-end max-md:contents">
  <nav aria-label={T.footer.modes} class="flex items-center gap-1 max-md:order-last max-md:col-span-full">
    {#each TABS as t (t.id)}
      {@const on = app.screen === t.id}
      {@const color = app.theme === "light" ? t.light : t.color}
      <button
        type="button"
        class="flex h-12 items-center gap-2.5 rounded-xl px-4 text-[17px] font-semibold whitespace-nowrap max-md:h-10 max-md:gap-2 max-md:rounded-[10px] max-md:px-3 max-md:text-[15px] transition-[background-color,color,box-shadow] duration-120 max-md:flex-auto max-md:justify-center {on
          ? 'text-ink'
          : 'text-dim hover:text-ink'}"
        style:background={on ? `color-mix(in srgb, ${color} 14%, transparent)` : undefined}
        style:box-shadow={on ? `inset 0 0 0 1px color-mix(in srgb, ${color} 34%, transparent)` : undefined}
        aria-current={on ? "page" : undefined}
        aria-keyshortcuts="Alt+{SCREENS.indexOf(t.id) + 1}"
        aria-label={T.nav[t.id]}
        use:tip={t.id === "welcome" ? undefined : T.what[t.id]}
        onclick={() => app.go(t.id)}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          class="size-[21px] flex-none max-md:size-[18px]"
          style:color={color}><path d={t.icon} /></svg
        >
        <span class="max-[560px]:hidden" aria-hidden="true">{T.nav[t.id]}</span>
      </button>
    {/each}
  </nav>

  <!-- a phone has no ~ key, and its footer no room: the stats and the page's buttons stand here -->
  <div class="flex items-center justify-self-end md:hidden">
    {#if app.screen !== "welcome"}
      <button type="button" class={icon} aria-label={T.nav.stats} onclick={() => (app.statsOpen = true)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"
          ><path d={BARS} /></svg
        >
      </button>
    {/if}
    <PageControls settings />
  </div>
  </div>
</header>
