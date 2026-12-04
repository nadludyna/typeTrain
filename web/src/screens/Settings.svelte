<script lang="ts">
  // The few things that concern the whole site: the progress data (export,
  // import, start Learn over, reset) and the first visit. A mode's own
  // settings are on its screen.
  import { get, post } from "../core/api";
  import type { Snippet } from "svelte";
  import type { File, Imported } from "../core/api-types";
  import { layer, Rank } from "../core/route.svelte";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import { refreshLearn } from "../modes/learn";
  import { refreshReinforce } from "../modes/reinforce";
  import { toast } from "../ui/messages.svelte";
  import { edge } from "../ui/fit";

  let { close }: { close: () => void } = $props();
  let dialog = $state<HTMLDialogElement>();
  let asking = $state<"learn" | "all" | "import" | null>(null);
  // a backup read and waiting for a yes: an import replaces every round you have
  let pending: unknown = null;
  // the rounds an import replaces: every kept round, whatever mode it was typed in, so counted from the export
  let mine = $state(0);

  // the dialog itself takes the focus, not its first button: a ringed Export looked chosen
  $effect(() => {
    dialog?.showModal();
    dialog?.focus();
  });
  // the page under the dialog takes no keys; Escape closes it (the dialog's own)
  layer(Rank.settings);
  // a click or tap on the dimmed page closes it too: a phone has no Escape
  function outside(e: MouseEvent) {
    const r = dialog?.getBoundingClientRect();
    if (r && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog?.close();
  }

  // the data changed under the page: every mode's stats again, and a new round from them
  async function refresh() {
    await Promise.all([refreshLearn(), refreshReinforce()]);
    app.replaced++;
  }

  async function exportFile() {
    const file = await get<File>("/api/export");
    const url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `typetrain-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importFile(e: Event) {
    const input = e.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const f = input.files?.[0];
    input.value = ""; // the same file can be picked again after a cancel
    if (!f) return;
    try {
      const data: unknown = JSON.parse(await f.text());
      mine = (await get<File>("/api/export")).rounds.length;
      if (mine > 0) {
        pending = data;
        asking = "import";
      } else await send(data);
    } catch {
      toast(T.settings.importFail);
    }
  }

  async function send(data: unknown) {
    try {
      const out = await post<Imported>("/api/import", data);
      await refresh();
      toast(T.settings.imported(out.rounds));
    } catch {
      toast(T.settings.importFail);
    }
  }

  async function confirm() {
    if (asking === "import") {
      const data = pending;
      asking = null;
      pending = null;
      await send(data);
      return;
    }
    await post(asking === "learn" ? "/api/learn/reset" : "/api/reset");
    // everything reset: today's clock starts from nothing too
    if (asking === "all") app.forgetGivenUp();
    asking = null;
    await refresh();
    close();
  }

</script>

<!-- a yes before anything that replaces or deletes data, said where it was asked for -->
{#snippet ask()}
  <div class="flex flex-col gap-3 rounded-xl bg-bad-soft p-4">
    <span>{asking === "learn" ? T.settings.confirmLearn : asking === "import" ? T.settings.confirmImport(mine) : T.settings.confirmReset}</span>
    <div class="flex gap-2">
      <button
        type="button"
        class="btn"
        onclick={() => {
          asking = null;
          pending = null;
        }}>{T.settings.cancel}</button
      >
      <button type="button" class="rounded-lg bg-bad px-3 py-2 text-paper" onclick={confirm}
        >{asking === "learn" ? T.settings.restartLearn : asking === "import" ? T.settings.import : T.settings.reset}</button
      >
    </div>
  </div>
{/snippet}

<dialog
  bind:this={dialog}
  use:edge
  tabindex="-1"
  class="pop m-auto w-[440px] max-w-[calc(100vw-2rem)] rounded-2xl outline-none backdrop:animate-[fade_160ms_var(--ease)_backwards] border border-line bg-surface p-6 text-ink shadow-[var(--rim-glow)] backdrop:bg-[rgb(0_0_0/.6)]"
  onclose={close}
  onclick={outside}
  aria-label={T.settings.title}
>
  <div class="flex flex-col">
    <div class="flex items-center justify-between pb-4">
      <h2 class="text-xl font-semibold">{T.settings.title}</h2>
      <button type="button" class="-mr-2 grid size-9 place-items-center rounded-lg text-dim hover:text-ink" aria-label={T.stats.back} onclick={() => dialog?.close()}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"
          ><path d="M6 6l12 12M18 6 6 18" /></svg
        >
      </button>
    </div>
    <!-- one row a group: its name on the left, what it does on the right -->
    {#snippet row(label: string, body: Snippet)}
      <div class="flex items-center justify-between gap-4 border-t border-line py-3.5 max-md:flex-col max-md:items-start max-md:gap-2.5">
        <span class="text-sm font-medium text-sub">{label}</span>
        <div class="flex gap-2">{@render body()}</div>
      </div>
    {/snippet}
    {#snippet data()}
      <button type="button" class="btn" onclick={exportFile}>{T.settings.export}</button>
      <label class="cursor-pointer btn">{T.settings.import}<input type="file" accept="application/json" class="hidden" onchange={importFile} /></label>
    {/snippet}
    {#snippet first()}
      <button type="button" class="btn" onclick={() => app.replay("logo")}>{T.settings.replayIntro}</button>
      <button type="button" class="btn" onclick={() => app.replay("guide")}>{T.settings.replayGuide}</button>
    {/snippet}
    {#snippet over()}
      <button type="button" class="btn" onclick={() => (asking = "learn")}>{T.settings.restartLearn}</button>
      <button type="button" class="btn text-bad" onclick={() => (asking = "all")}>{T.settings.reset}</button>
    {/snippet}
    {@render row(T.settings.data, data)}
    {#if asking === "import"}{@render ask()}{/if}
    {@render row(T.settings.first, first)}
    {#if asking === "learn" || asking === "all"}{@render ask()}{:else}{@render row(T.settings.over, over)}{/if}
  </div>
</dialog>
