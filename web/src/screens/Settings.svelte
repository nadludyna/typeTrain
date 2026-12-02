<script lang="ts">
  // The few things that concern the whole site: where Learn opens a letter, the
  // progress data (export, import, start Learn over, reset).
  import { get, post } from "../core/api";
  import type { File, Imported } from "../core/api-types";
  import { layer, Rank } from "../core/route.svelte";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import { refreshFreetype } from "../modes/freetype";
  import { refreshLearn, setMastery } from "../modes/learn";
  import { refreshReinforce } from "../modes/reinforce";
  import { toast } from "../ui/messages.svelte";
  import Segments from "../ui/Segments.svelte";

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
    await Promise.all([refreshLearn(), refreshReinforce(), refreshFreetype()]);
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
      <button type="button" class="rounded-lg bg-bad px-3 py-2 text-white" onclick={confirm}
        >{asking === "learn" ? T.settings.restartLearn : asking === "import" ? T.settings.import : T.settings.reset}</button
      >
    </div>
  </div>
{/snippet}

<dialog
  bind:this={dialog}
  tabindex="-1"
  class="pop m-auto w-96 rounded-2xl outline-none backdrop:animate-[fade_160ms_var(--ease)_backwards] border border-line bg-surface p-6 text-ink shadow-[var(--rim-glow)] backdrop:bg-[rgb(0_0_0/.6)]"
  onclose={close}
  onclick={outside}
  aria-label={T.settings.title}
>
  <div class="flex flex-col gap-5">
    <h2 class="text-xl font-semibold">{T.settings.title}</h2>
    {#if app.learn}
      <div class="flex flex-col gap-2">
        <span class="text-sm text-sub">{T.letter.mastery}</span>
        <Segments
          label={T.letter.mastery}
          mono
          value={app.learn.mastery}
          pick={setMastery}
          options={app.learn.masteries.map((m) => ({ value: m, label: `${m}%` }))}
        />
      </div>
    {/if}
    <div class="flex flex-col gap-2">
      <span class="text-sm text-sub">{T.settings.data}</span>
      <div class="flex gap-2">
        <button type="button" class="btn" onclick={exportFile}>{T.settings.export}</button>
        <label class="cursor-pointer btn"
          >{T.settings.import}<input type="file" accept="application/json" class="hidden" onchange={importFile} /></label
        >
      </div>
      {#if asking === "import"}{@render ask()}{/if}
    </div>
    <div class="flex flex-col gap-2">
      <span class="text-sm text-sub">{T.settings.first}</span>
      <div class="flex gap-2">
        <button type="button" class="btn" onclick={() => app.replay("logo")}>{T.settings.replayIntro}</button>
        <button type="button" class="btn" onclick={() => app.replay("guide")}>{T.settings.replayGuide}</button>
      </div>
    </div>
    <div class="flex flex-col gap-2">
      <span class="text-sm text-sub">{T.settings.over}</span>
      {#if asking === "learn" || asking === "all"}
        {@render ask()}
      {:else}
        <div class="flex gap-2">
          <button type="button" class="btn" onclick={() => (asking = "learn")}>{T.settings.restartLearn}</button>
          <button type="button" class="btn text-bad" onclick={() => (asking = "all")}>{T.settings.reset}</button>
        </div>
      {/if}
    </div>
    <span class="flex items-center justify-center gap-1.5 text-sm font-medium text-sub"><kbd class="kbd">esc</kbd>{T.stats.back}</span>
  </div>
</dialog>
