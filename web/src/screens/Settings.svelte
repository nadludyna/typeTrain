<script lang="ts">
  // The few things that concern the whole site: the progress data (export,
  // import, start Learn over, reset).
  import { get, post } from "../core/api";
  import type { File, Imported } from "../core/api-types";
  import { layer, Rank } from "../core/route.svelte";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import { refreshFreetype } from "../modes/freetype";
  import { refreshLearn } from "../modes/learn";
  import { refreshReinforce } from "../modes/reinforce";
  import { toast } from "../ui/messages.svelte";

  let { close }: { close: () => void } = $props();
  let dialog = $state<HTMLDialogElement>();
  let asking = $state<"learn" | "all" | null>(null);

  // the dialog itself takes the focus, not its first button: a ringed Export looked chosen
  $effect(() => {
    dialog?.showModal();
    dialog?.focus();
  });
  // the page under the dialog takes no keys; Escape closes it (the dialog's own)
  layer(Rank.settings);

  const refresh = () => Promise.all([refreshLearn(), refreshReinforce(), refreshFreetype()]);

  async function exportFile() {
    const file = await get<File>("/api/export");
    const url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `typetrain-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importFile(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try {
      const out = await post<Imported>("/api/import", JSON.parse(await f.text()));
      await refresh();
      toast(T.settings.imported(out.rounds));
    } catch {
      toast(T.settings.importFail);
    }
  }

  async function confirm() {
    await post(asking === "learn" ? "/api/learn/reset" : "/api/reset");
    asking = null;
    await refresh();
    close();
  }

</script>

<dialog
  bind:this={dialog}
  tabindex="-1"
  class="pop m-auto w-96 rounded-2xl outline-none backdrop:animate-[fade_200ms_var(--ease)_backwards] border border-line bg-surface p-6 text-ink shadow-[var(--rim-glow)] backdrop:bg-black/60"
  onclose={close}
  aria-label={T.settings.title}
>
  <div class="flex flex-col gap-5">
    <h2 class="text-xl font-semibold">{T.settings.title}</h2>
    <div class="flex flex-col gap-2">
      <span class="text-sm text-sub">{T.settings.data}</span>
      <div class="flex gap-2">
        <button type="button" class="btn" onclick={exportFile}>{T.settings.export}</button>
        <label class="cursor-pointer btn"
          >{T.settings.import}<input type="file" accept="application/json" class="hidden" onchange={importFile} /></label
        >
      </div>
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
      {#if asking}
        <div class="flex flex-col gap-3 rounded-xl bg-bad-soft p-4">
          <span>{asking === "learn" ? T.settings.confirmLearn : T.settings.confirmReset}</span>
          <div class="flex gap-2">
            <button type="button" class="btn" onclick={() => (asking = null)}>{T.settings.cancel}</button>
            <button type="button" class="rounded-lg bg-bad px-3 py-2 text-white" onclick={confirm}
              >{asking === "learn" ? T.settings.restartLearn : T.settings.reset}</button
            >
          </div>
        </div>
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
