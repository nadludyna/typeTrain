<script lang="ts">
  // The page: the header with the modes, and the screen of the one you are in.
  // ~ opens that mode's stats, alt+k shows or hides its keyboard, Esc the settings.
  import { onMount } from "svelte";
  import { get } from "./core/api";
  import type { Layout } from "./core/api-types";
  import { app, keep, type Mode } from "./core/state.svelte";
  import { T } from "./core/texts";
  import { saved, todayKey } from "./core/today";
  import { refreshFreetype } from "./modes/freetype";
  import { refreshLearn } from "./modes/learn";
  import { refreshReinforce } from "./modes/reinforce";
  import ModeScreen from "./screens/ModeScreen.svelte";
  import Settings from "./screens/Settings.svelte";
  import Stats from "./screens/Stats.svelte";
  import Welcome from "./screens/Welcome.svelte";
  import Footer from "./ui/Footer.svelte";
  import { fit } from "./ui/fit";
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

  // The daily goal, reached: once a day, between rounds (rounds are saved, so this follows a round)
  $effect(() => {
    const day = todayKey();
    if (app.goal > 0 && app.goalDay !== day && saved().seconds >= app.goal * 60) {
      app.goalDay = day;
      keep("goalDay", day);
      app.goalReached = true;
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

<!-- One screen: the page is as tall as the window and never scrolls; a
     screen too big for its room is scaled down whole (ui/fit.ts). -->
<div class="flex h-dvh flex-col overflow-hidden">
  <Header {mode} />

  <main class="flex min-h-0 flex-1 flex-col items-center gap-4 px-8 pt-1 pb-3 max-md:px-4">
    {#if app.screen === "welcome"}
      <div class="flex min-h-0 w-full flex-1 items-center justify-center">
        <div use:fit class="flex w-[1008px] flex-col items-center max-md:w-full"><Welcome /></div>
      </div>
    {:else}
      {#key app.screen}
        <div class="flex min-h-0 w-full flex-1 items-center justify-center {app.statsOpen ? 'hidden' : ''}">
          <div use:fit class="flex w-[1008px] flex-col items-center gap-6 max-md:w-full">
            <ModeScreen mode={app.screen} />
          </div>
        </div>
      {/key}
      {#if app.statsOpen && mode}<div class="flex min-h-0 w-full flex-1 justify-center overflow-y-auto"><Stats {mode} /></div>{/if}
    {/if}
  </main>
  <Footer {mode} />
</div>

{#if app.settingsOpen}
  <Settings {mode} close={() => (app.settingsOpen = false)} />
{/if}
<Toasts />
