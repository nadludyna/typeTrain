<script lang="ts">
  // The footer: how much you typed today against your daily goal (the ring
  // fills as you type), the keys of the page, the switches for the keyboard
  // and the hand on it, and the layout the trainer expects. In a narrow window
  // only the first key stays.
  import { app, keep, type Mode } from "../core/state.svelte";
  import { clock, saved } from "../core/today";
  import Picker from "./Picker.svelte";
  import { T } from "../core/texts";

  let { mode }: { mode: Mode | null } = $props();

  const day = $derived(saved());
  const seconds = $derived(day.seconds + app.roundSeconds);
  const share = $derived(app.goal ? Math.min(1, seconds / (app.goal * 60)) : 0);
  const C = 2 * Math.PI * 9;
  const GOALS = [0, 5, 10, 15, 20, 30, 45, 60];
  function toggleKeyboard() {
    if (!mode) return;
    app.keyboard[mode] = !app.keyboard[mode];
    keep("keyboard", app.keyboard);
  }
  function toggleHands() {
    app.hands = !app.hands;
    keep("hands", app.hands);
  }
  // a switch: lit when on
  const toggle = (on: boolean) =>
    `flex h-7 items-center gap-1.5 rounded-lg px-2 whitespace-nowrap ${on ? "bg-raised text-ink" : "hover:text-ink"}`;

  function setGoal(n: number) {
    app.goal = n;
    keep("goal", n);
  }

  // A key of the page as a button: a click does what the key does. The button
  // lets go of the focus at once, so the next Space or Enter goes to the text.
  interface Hint {
    keys: string[];
    label: string;
    shortcut: string;
    run: () => void;
  }
  const settings: Hint = { keys: ["esc"], label: T.nav.settings, shortcut: "Escape", run: () => (app.settingsOpen = true) };
  const hints: Hint[] = $derived(
    mode
      ? [
          { keys: ["tab"], label: T.footer.newRound, shortcut: "Tab", run: () => app.again++ },
          settings,
          { keys: ["~"], label: T.nav.stats, shortcut: "`", run: () => (app.statsOpen = !app.statsOpen) },
        ]
      : [settings],
  );
  const press = (run: () => void) => (e: MouseEvent) => {
    run();
    (e.currentTarget as HTMLElement).blur();
  };
</script>

<footer class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-6 px-8 py-3 [@media(max-height:620px)]:py-1.5 text-[13px] text-dim max-md:grid-cols-[1fr_auto] max-md:gap-4 max-md:px-4">
  <div class="flex items-center gap-4 whitespace-nowrap">
    <span class="flex items-center gap-2" title={T.footer.todayTip}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" class="-rotate-90">
        <circle cx="12" cy="12" r="9" fill="none" stroke="var(--track)" stroke-width="3" />
        {#if app.goal}<circle
            cx="12"
            cy="12"
            r="9"
            fill="none"
            stroke={share >= 1 ? "var(--good)" : "#e9c85e"}
            stroke-width="3"
            stroke-linecap="round"
            stroke-dasharray="{share * C} {C}"
          />{/if}
      </svg>
      <b class="font-mono font-semibold text-ink tabular-nums">{clock(seconds)}</b>{#if app.goal}<span class="font-mono">/ {app.goal}:00</span>{:else}{T.footer.today}{/if}
    </span>
    <Picker
      label={T.footer.goal}
      value={app.goal}
      pick={setGoal}
      options={GOALS.map((n) => ({ value: n, label: n ? T.footer.goalMin(n) : T.footer.goalOff }))}
    />
    <span class="flex items-center gap-1.5"><b class="font-mono font-semibold text-ink">{day.rounds}</b>{T.footer.rounds(day.rounds)}</span>
  </div>

  <div class="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 max-md:hidden">
    {#each hints as h, i (h.label)}
      <button type="button" class="{toggle(false)} {i > 0 ? 'max-lg:hidden' : ''}" aria-keyshortcuts={h.shortcut} onclick={press(h.run)}>
        {#each h.keys as k (k)}<kbd class="kbd">{k}</kbd>{/each}{h.label}
      </button>
    {/each}
    {#if mode}
      <button type="button" class="{toggle(app.keyboard[mode])} max-lg:hidden" aria-pressed={app.keyboard[mode]} aria-keyshortcuts="Alt+K" onclick={press(toggleKeyboard)}>
        <kbd class="kbd">alt</kbd><kbd class="kbd">k</kbd>{T.footer.keyboard}
      </button>
      {#if app.keyboard[mode]}
        <button type="button" class="{toggle(app.hands)} max-lg:hidden" aria-pressed={app.hands} onclick={press(toggleHands)}>{T.footer.hands}</button>
      {/if}
    {/if}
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
