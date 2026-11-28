<script lang="ts">
  // The footer: how much you typed today, the keys of the page, and the
  // layout the trainer expects. In a narrow window only the first key stays.
  import type { Round } from "../core/api-types";
  import { app, type Mode } from "../core/state.svelte";
  import { T } from "../core/texts";

  let { mode }: { mode: Mode | null } = $props();

  const today = $derived.by(() => {
    const day = new Date().toDateString();
    const rounds: Round[] = [app.learn, app.reinforce, app.freetype].flatMap((s) => s?.history.rounds ?? []);
    const mine = rounds.filter((r) => new Date(r.finishedAt).toDateString() === day);
    // a round's time from its speed: chars / 5 per word, words / wpm minutes
    const seconds = mine.reduce((s, r) => s + (r.wpm > 0 ? (r.chars / 5 / r.wpm) * 60 : 0), 0);
    const m = Math.floor(seconds / 60);
    return { rounds: mine.length, time: `${m}:${String(Math.round(seconds - m * 60)).padStart(2, "0")}` };
  });

  const hints = $derived(
    mode
      ? [
          { keys: ["tab"], label: T.footer.newRound },
          { keys: ["esc"], label: T.nav.settings },
          { keys: ["~"], label: T.nav.stats },
          { keys: ["alt", "k"], label: T.footer.keyboard },
        ]
      : [{ keys: ["esc"], label: T.nav.settings }],
  );
</script>

<footer class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-6 px-8 pt-4 pb-5 text-[13px] text-dim max-md:grid-cols-[1fr_auto] max-md:gap-4 max-md:px-4">
  <div class="flex items-center gap-4 whitespace-nowrap">
    <span class="flex items-center gap-2" title={T.footer.todayTip}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"
        ><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg
      >
      <b class="font-mono font-semibold text-ink">{today.time}</b>{T.footer.today}
    </span>
    <span class="flex items-center gap-1.5"><b class="font-mono font-semibold text-ink">{today.rounds}</b>{T.footer.rounds(today.rounds)}</span>
  </div>

  <div class="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 max-md:hidden">
    {#each hints as h, i (h.label)}
      <span class="flex items-center gap-1.5 whitespace-nowrap {i > 0 ? 'max-lg:hidden' : ''}">
        {#each h.keys as k (k)}<kbd class="kbd">{k}</kbd>{/each}
        <span>{h.label}</span>
      </span>
    {/each}
  </div>

  <div class="flex items-center gap-3 justify-self-end">
    {#if app.layout}
      <span class="flex h-7 items-center gap-2 rounded-lg bg-surface px-2.5" title={T.footer.layoutTip}>
        <span class="size-2 rounded-full bg-good"></span>
        <span class="font-mono text-xs font-semibold whitespace-nowrap text-ink">QWERTY · EN</span>
      </span>
    {/if}
    <a
      href="https://github.com/nadludyna/typeTrainer"
      target="_blank"
      rel="noreferrer"
      aria-label={T.footer.github}
      title={T.footer.github}
      class="grid size-7 place-items-center rounded-lg hover:text-ink"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"
        ><path
          d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2z"
        /></svg
      >
    </a>
  </div>
</footer>
