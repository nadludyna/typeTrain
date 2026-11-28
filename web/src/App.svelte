<script lang="ts">
  // The page: the header with the modes, and the screen of the one you are in.
  // ~ opens that mode's stats, alt+k shows or hides its keyboard, Esc the settings.
  import { onMount } from "svelte";
  import { get } from "./core/api";
  import type { Layout } from "./core/api-types";
  import { app, keep, type Mode } from "./core/state.svelte";
  import { T } from "./core/texts";
  import { refreshFreetype } from "./modes/freetype";
  import { refreshLearn } from "./modes/learn";
  import { refreshReinforce } from "./modes/reinforce";
  import ModeScreen from "./screens/ModeScreen.svelte";
  import Settings from "./screens/Settings.svelte";
  import Stats from "./screens/Stats.svelte";
  import Welcome from "./screens/Welcome.svelte";
  import Footer from "./ui/Footer.svelte";
  import Header from "./ui/Header.svelte";
  import Toasts from "./ui/Toasts.svelte";
  import { toast } from "./ui/messages.svelte";

  const mode = $derived<Mode | null>(app.screen === "welcome" ? null : app.screen);

  onMount(async () => {
    try {
      app.layout = await get<Layout>("/api/layout");
      await Promise.all([refreshLearn(), refreshReinforce(), refreshFreetype()]);
    } catch {
      toast(T.server);
    }
  });

  function onKey(e: KeyboardEvent) {
    if (app.settingsOpen) return;
    if (mode && e.altKey && e.code === "KeyK") {
      e.preventDefault();
      app.keyboard[mode] = !app.keyboard[mode];
      keep("keyboard", app.keyboard);
    } else if (mode && !app.statsOpen && e.code === "Backquote") {
      // the key left of 1, whatever the system layout prints on it (` or ё)
      e.preventDefault();
      app.statsOpen = true;
    } else if (e.key === "Escape" && !app.statsOpen) {
      e.preventDefault(); // else the same Escape closes the dialog it opens
      app.settingsOpen = true;
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="flex min-h-screen flex-col">
  <Header {mode} />

  <main class="flex flex-1 flex-col items-center gap-4 px-8 pt-1 pb-4 max-md:px-4">
    {#if app.screen === "welcome"}
      <Welcome />
    {:else}
      {#key app.screen}
        <div
          class="flex w-full flex-1 flex-col items-center justify-center gap-6 {app.statsOpen ? 'hidden' : ''} {mode &&
          !app.keyboard[mode]
            ? 'pb-[10vh]'
            : 'pb-2'}"
        >
          <ModeScreen mode={app.screen} />
        </div>
      {/key}
      {#if app.statsOpen && mode}<Stats {mode} />{/if}
    {/if}
  </main>
  <Footer {mode} />
</div>

{#if app.settingsOpen}
  <Settings {mode} close={() => (app.settingsOpen = false)} />
{/if}
<Toasts />
