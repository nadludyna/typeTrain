<script lang="ts">
  // One mode's screen: its bar, the text and, between rounds, a card (a new
  // letter, the finish, a result). Its source is built again whenever a
  // choice it reads (kind, level, list, length) changes, which starts a new round.
  import { app, type Mode } from "../core/state.svelte";
  import Checkin from "../modes/Checkin.svelte";
  import Finish from "../modes/Finish.svelte";
  import FreetypeBar from "../modes/FreetypeBar.svelte";
  import FreetypeResult from "../modes/FreetypeResult.svelte";
  import GoalDone from "../modes/GoalDone.svelte";
  import { freetypeSource } from "../modes/freetype";
  import LearnLetters from "../modes/LearnLetters.svelte";
  import LearnProgress from "../modes/LearnProgress.svelte";
  import { learnFocus } from "../modes/learn";
  import { learnSource } from "../modes/learn";
  import NewLetter from "../modes/NewLetter.svelte";
  import ReinforceBar from "../modes/ReinforceBar.svelte";
  import { reinforceSource } from "../modes/reinforce";
  import type { Card, Source } from "../modes/source";
  import Typing from "../typing/Typing.svelte";

  let { mode }: { mode: Mode } = $props();

  const make: Record<Mode, () => Source> = {
    learn: learnSource,
    reinforce: reinforceSource,
    freetype: freetypeSource,
  };
  const source = $derived.by(() => {
    // the choices each source reads, and the data under them, so a change makes a new one
    void [app.kind[mode], app.level, app.list, app.length, app.replaced];
    return make[mode]();
  });

  // a card, or Learn's finish after its last letter's card
  let card = $state<Card | { show: "finish" } | null>(null);
  let release = $state(() => {});

  function after(c: Card): Promise<void> {
    card = c;
    return new Promise((resolve) => {
      release = () => {
        card = null;
        resolve();
      };
    });
  }

  const waiting = $derived(mode === "learn" && app.learn ? (app.learn.letters[app.learn.unlocked]?.char ?? "") : "");
  // the letter Learn's words lean on this round (the newest, or one that slipped back): the text marks it wherever it comes
  const focus = $derived(mode === "learn" ? learnFocus() : "");
  const open = $derived(
    mode === "learn" && app.learn ? new Set(app.learn.letters.filter((l) => l.open).map((l) => l.char)) : null,
  );
</script>

{#if mode === "learn" && !app.checkedIn && app.learn && app.learn.history.count === 0}
  <Checkin />
{:else}
  <!-- the mode's line: the same room on every screen, so the text under it never moves (Learn's: its letters) -->
  <div class="calm flex h-[60px] w-full flex-none items-center max-md:h-auto {app.calm ? 'away' : ''}">
    {#if mode === "reinforce"}<ReinforceBar />{:else if mode === "freetype"}<FreetypeBar />{:else}<LearnLetters />{/if}
  </div>

  {#if app.goalReached && !card}
    <GoalDone done={() => (app.goalReached = false)} />
  {:else if card?.show === "result"}
    <FreetypeResult result={card.result} done={release} />
  {:else if card?.show === "letter"}
    <NewLetter
      letter={card.letter}
      done={() => {
        if (card?.show === "letter" && card.finish) card = { show: "finish" };
        else release();
      }}
    />
  {:else if card}
    <Finish done={release} />
  {/if}

  <div class={card || app.goalReached ? "hidden" : "contents"}>
    <Typing {source} {open} {waiting} {focus} {after}>
      {#snippet lead()}{#if mode === "learn"}<LearnProgress />{/if}{/snippet}
    </Typing>
  </div>
{/if}
