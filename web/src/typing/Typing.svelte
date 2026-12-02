<script lang="ts">
  // The typing screen every mode shares: the text, the caret, the live
  // numbers and the keyboard. Its words come from a Source (modes/); the
  // rules of a press are in core/round.ts.
  import { type Snippet, tick, untrack } from "svelte";
  import { fingerColor } from "../core/keys";
  import { EASE } from "../core/motion";
  import { type Pause, pauseAfter } from "../core/pause";
  import { ApiError } from "../core/api";
  import { Mark, Round } from "../core/round";
  import { app } from "../core/state.svelte";
  import { keys } from "../core/route.svelte";
  import { T } from "../core/texts.svelte";
  import type { RoundResult } from "../modes/result";
  import ResultStrip from "../modes/ResultStrip.svelte";
  import type { Card, Piece, Source } from "../modes/source";
  import { toast } from "../ui/messages.svelte";
  import Board from "./Board.svelte";

  let {
    source,
    open = null,
    waiting = "",
    focus = "",
    after,
    lead,
  }: {
    source: Source;
    open?: Set<string> | null;
    waiting?: string;
    /** focus: a letter the text marks wherever it comes (Learn's newest) */
    focus?: string;
    after: (c: Card) => Promise<void>;
    /** lead: what stands before the live numbers (Learn's ring) */
    lead?: Snippet;
  } = $props();

  // lines shown: two over the keyboard, three when the text has the room to itself
  const lines = $derived(app.keyboard[source.mode] ? 2 : 3);
  const SAVING_MS = 400; // a round's save that takes longer says "saving": on a fast connection nothing flickers
  const AHEAD = 6; // words shown past the one being typed, one at a time, for each line shown

  let round: Round;
  let chars = $state<string[]>([]);
  let marks = $state<Mark[]>([]);
  let extras = $state<Record<number, string[]>>({});
  let wordOf: number[] = [];
  let why: string[] = [];
  let pos = $state(0);
  let endAt = $state(-1); // the position after the round's last letter, -1 until it is loaded
  let typed = $state(0);
  let started = $state(false);
  let pause = $state<Pause>("");
  let busy = $state(false);
  let saving = $state(false); // a round's end on its way to the server, for longer than SAVING_MS
  // the last round's result where the text stands (Learn, Reinforce), and the card that follows it
  let shown = $state<RoundResult | null>(null);
  let following: Card | null = null;
  let live = $state({ wpm: 0, acc: 100 });
  let left = $state(0); // a time round's seconds left
  let queue: Promise<void> = Promise.resolve();
  let generation = 0;

  let box = $state<HTMLDivElement>();
  let textEl = $state<HTMLDivElement>();
  let spans: HTMLSpanElement[] = $state([]);
  let caret = $state({ x: 0, y: 0, h: 0, scroll: 0 });
  // the text's line height and font size: read once, not on every key
  let metrics: { lineH: number; fs: number } | null = null;

  const length = $derived(source.length());
  const shownUpTo = $derived(source.oneAtATime ? typed + AHEAD * lines : Number.POSITIVE_INFINITY);
  const next = $derived(chars[pos] ?? "");
  const progress = $derived(
    length.kind === "words" ? Math.min(1, typed / length.n) : started ? 1 - left / length.n : 0,
  );

  function add(pieces: Piece[]) {
    const from = round.text.length;
    round.append(pieces.map((p) => p.words));
    let word = wordOf.length ? (wordOf[wordOf.length - 1] ?? 0) + 1 : 0;
    for (let i = from; i < round.text.length; i++) {
      wordOf.push(word);
      if (round.text[i] === " ") word++;
    }
    for (const p of pieces) why.push(...p.words.map((_, i) => p.why?.[i] ?? ""));
    chars.push(...round.text.slice(from));
    marks.push(...round.marks.slice(from));
    endAt = round.endAt;
  }

  export async function load() {
    const id = ++generation;
    busy = true;
    const l = source.length();
    round = new Round(
      {
        mark: (i, m) => {
          marks[i] = m;
        },
        extras: (at, letters) => {
          extras[at] = letters;
        },
      },
      l.kind === "words" ? l.n : 0,
    );
    wordOf = [];
    why = [];
    try {
      const first = await source.start();
      if (id !== generation) return;
      chars = [];
      marks = [];
      extras = {};
      endAt = -1;
      add(first);
      pos = typed = 0;
      app.roundSeconds = 0;
      app.liveLetters = {};
      started = false;
      pause = "";
      app.focus = false;
      hit = null;
      live = { wpm: 0, acc: 100 };
      left = l.kind === "time" ? l.n : 0;
      queue = Promise.resolve();
    } catch {
      toast(T.server);
    } finally {
      if (id === generation) busy = false;
    }
    await tick();
    textEl?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: EASE }); // a new round fades in
    place();
  }

  // place puts the caret before the letter to type and scrolls the text so
  // its line is the first of the two, the next one under it: only the caret
  // and the scroll move.
  function place() {
    requestAnimationFrame(() => {
      const s = spans[Math.min(pos, spans.length - 1)];
      if (!s) return;
      const end = pos >= spans.length;
      if (!metrics) {
        const cs = getComputedStyle(s);
        const fs = parseFloat(cs.fontSize);
        metrics = { lineH: parseFloat(cs.lineHeight) || s.offsetHeight, fs };
      }
      const { lineH, fs } = metrics;
      const line = Math.round(s.offsetTop / lineH);
      // a letter's box runs from the font's ascent to its descent; the caret
      // stands on the letters instead: from just over the capitals to just under the baseline
      caret = { x: s.offsetLeft + (end ? s.offsetWidth : 0), y: s.offsetTop + fs * 0.24, h: fs * 0.87, scroll: Math.max(0, line - (lines - 2)) * lineH };
      // the letter just typed flashes where it stands: green right, red wrong; one of two boxes moves and fades
      const h = hit;
      hit = null;
      const t = h && spans[h.i];
      const ring = h?.ok ? good : bad;
      if (!t || !ring) return;
      ring.style.width = `${t.offsetWidth}px`;
      ring.style.height = `${lineH}px`;
      ring.animate(
        [
          { translate: `${t.offsetLeft}px ${t.offsetTop}px`, opacity: 0.9 },
          { translate: `${t.offsetLeft}px ${t.offsetTop}px`, opacity: 0 },
        ],
        { duration: 240, easing: EASE },
      );
    });
  }
  let good = $state<HTMLElement>();
  let bad = $state<HTMLElement>();
  let hit: { i: number; ok: boolean } | null = null;

  function press(ch: string, now: number) {
    if (busy || round.done) return;
    if (length.kind === "time" && round.startTime !== null && now - round.startTime >= length.n * 1000) {
      finish();
      return;
    }
    const at = pos;
    const want = chars[at] ?? "";
    const out = round.type(ch, now);
    started = round.startTime !== null;
    pause = "";
    if (!app.focus) app.focus = true; // typing: the page around the text steps back
    pos = round.pos;
    if (out.wordDone) typed = round.wordsTyped;
    // the numbers move with every key; speed waits for a few, before that it is noise
    live = { wpm: round.pos >= 5 ? Math.round(round.wpm()) : live.wpm, acc: Math.round(round.accuracy()) };
    if (want !== " " && want !== "") {
      const ok = marks[at] === Mark.Right;
      const [right = 0, all = 0] = app.liveLetters[want] ?? [];
      app.liveLetters[want] = [right + (ok ? 1 : 0), all + 1]; // only what reads this letter redraws
      hit = { i: at, ok };
    }
    if (out.portionDone >= 0) more(out.portionDone);
    if (out.roundDone || (source.maxMistakes && round.mistakes >= source.maxMistakes)) finish();
    else place();
  }

  function more(k: number) {
    const id = generation;
    queue = queue.then(async () => {
      if (id !== generation) return;
      try {
        const pieces = await source.next(k, round);
        if (id === generation && pieces.length) add(pieces);
      } catch {
        toast(T.server);
      }
    });
  }

  async function finish() {
    if (busy) return;
    app.focus = false;
    busy = true;
    const id = generation;
    live = { wpm: Math.round(round.wpm()), acc: Math.round(round.accuracy()) };
    try {
      await queue;
      if (id !== generation) return;
      if (!round.typedSamples().length) {
        busy = false;
        await load();
        return;
      }
      const slow = setTimeout(() => (saving = true), SAVING_MS);
      const a = await source.finish(round, why).finally(() => {
        clearTimeout(slow);
        saving = false;
      });
      // saved, the round is in today's history: its running time stops counting, else a card shown before the next round (Freetype's result) counts it twice
      app.roundSeconds = 0;
      if (a.show === "strip") {
        shown = a.result;
        following = a.next;
      } else await after(a);
    } catch (err) {
      toast(err instanceof ApiError && !err.retryable ? err.message : T.save.failed);
    }
    busy = false;
    if (id === generation) await load();
  }

  // The result in the text's place goes on any key that starts typing: the card
  // that follows it, if any, or the next round, already loaded under it, with
  // this key as its first letter.
  function leave(e: KeyboardEvent) {
    if (busy || e.repeat || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key !== "Enter" && e.key !== "Tab" && e.key !== " " && !/^[a-z]$/.test(e.key)) return;
    e.preventDefault();
    shown = null;
    const card = following;
    following = null;
    if (card) after(card).then(place, place);
    else if (/^[a-z]$/.test(e.key)) press(e.key, e.timeStamp || performance.now());
  }

  keys(onKey);
  function onKey(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.code === "Backquote") return;
    if (shown) {
      leave(e);
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      if (!busy) load();
      return;
    }
    if (e.altKey || e.metaKey || (e.ctrlKey && e.key !== "Backspace")) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      if (busy) return;
      round.backspace(e.ctrlKey, e.timeStamp || performance.now());
      pause = "";
      pos = round.pos;
      typed = round.wordsTyped;
      place();
      return;
    }
    if (e.key.length !== 1 || e.repeat) return;
    if (e.key === " " || (e.target instanceof HTMLButtonElement && e.key === "Enter")) e.preventDefault();
    if (e.getModifierState?.("CapsLock")) {
      toast(T.warn.caps);
      return;
    }
    const ch = e.key;
    if (ch !== " " && !/^[a-z]$/.test(ch)) {
      if (/\p{L}/u.test(ch)) toast(T.warn.layout);
      return;
    }
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    press(ch, e.timeStamp || performance.now());
  }

  /** showClock sets the round's clocks to the time at. */
  function showClock(at: number) {
    if (round.startTime === null) return;
    // today's clock in the footer moves with the round, a second at a time
    const run = Math.floor((at - round.startTime) / 1000);
    if (run !== app.roundSeconds) app.roundSeconds = run;
    if (length.kind === "time") left = Math.max(0, Math.ceil(length.n - (at - round.startTime) / 1000));
  }

  // The clock: a time round ends when its time is up. A still moment pauses
  // the round from its last key and takes that time out (core/pause.ts); the
  // page around the text comes back only once the typist is away, or leaves the page.
  $effect(() => {
    const timer = setInterval(() => {
      if (!round || round.startTime === null || round.lastKey === null || busy) return;
      const now = performance.now();
      const p = pause === "away" ? pause : pauseAfter(now - round.lastKey);
      if (p) {
        if (!round.paused) {
          round.pause(round.lastKey);
          showClock(round.lastKey);
        }
        if (p !== pause) pause = p;
        if (p === "away") app.focus = false;
        return;
      }
      showClock(now);
      if (length.kind === "time" && left === 0) finish();
    }, 250);
    const away = () => {
      if (round && round.startTime !== null && !busy) {
        round.pause(performance.now());
        pause = "away";
        app.focus = false;
      }
    };
    window.addEventListener("blur", away);
    return () => {
      clearInterval(timer);
      window.removeEventListener("blur", away);
    };
  });

  // A new source (another mode, kind, level or list) starts a new round, without the last one's result.
  $effect(() => {
    source;
    untrack(() => {
      shown = null;
      following = null;
      load();
    });
  });


  // The keyboard comes and goes (alt+k): it slides and fades, and the text glides to its new
  // place (under the mode's line with the keyboard, in the middle of the room without it).
  // Both move on the compositor: the text by a transform from where it stood, the keyboard by
  // opacity and a transform. A leaving keyboard is out of the flow at once, so the text moves
  // with it, and stays on the page until it has faded.
  const MOVE_MS = 180;
  const kbShown = $derived(app.keyboard[source.mode]);
  let kbMounted = $state(untrack(() => app.keyboard[source.mode]));
  let section = $state<HTMLElement>();
  let kbEl = $state<HTMLElement>();
  let kbAnim: Animation | undefined;
  let stoodAt = -1;
  $effect.pre(() => {
    const show = kbShown;
    untrack(() => {
      if (section) stoodAt = section.offsetTop;
      if (show) kbMounted = true;
    });
  });
  $effect(() => {
    const show = kbShown;
    untrack(() => {
      const el = section;
      if (!el || stoodAt < 0) return; // the first drawing: nothing moves
      const dy = stoodAt - el.offsetTop;
      if (Math.abs(dy) > 1) el.animate([{ translate: `0 ${dy}px` }, { translate: "0 0" }], { duration: MOVE_MS, easing: EASE });
      place(); // the text shows more lines without the keyboard: the caret's line scrolls again
      const k = kbEl;
      if (!k) return;
      kbAnim?.cancel();
      const away = { opacity: 0, translate: "0 16px" };
      const here = { opacity: 1, translate: "0 0" };
      kbAnim = k.animate(show ? [away, here] : [here, away], { duration: show ? MOVE_MS : MOVE_MS * 0.75, easing: EASE, fill: show ? "none" : "forwards" });
      if (!show)
        kbAnim.finished.then(
          () => {
            if (!app.keyboard[source.mode]) kbMounted = false;
          },
          () => {},
        );
    });
  });

  // leaving the screen ends the focus too
  $effect(() => () => {
    app.focus = false;
  });

  $effect(() => {
    const onResize = () => {
      metrics = null; // the font size changes on a phone
      place();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  });

  function cls(i: number, m: Mark) {
    if ((wordOf[i] ?? 0) >= shownUpTo || (endAt >= 0 && i >= endAt)) return "invisible";
    switch (m) {
      case Mark.Right:
        return "text-ink";
      case Mark.Wrong:
        return chars[i] === " " ? "bg-bad-soft" : "text-bad bg-bad-soft rounded-sm";
      case Mark.Skipped:
        return "text-muted underline decoration-bad decoration-2 underline-offset-4";
      default:
        return chars[i] === focus ? "text-muted focus" : "text-muted";
    }
  }
</script>


<!-- The text on the page, no box round it, in the keyboard's column: the
     words are what the eye is for. Under it a thin line for the round and
     the live numbers. -->
{#if !kbShown}<div class="flex-[2]"></div>{/if}
<section bind:this={section} class="flex w-full flex-col gap-2.5" aria-label="Text to type" aria-busy={busy}>
  <div
    bind:this={box}
    class="relative overflow-hidden font-mono text-[30px] leading-[1.55] tracking-[0.01em] will-change-transform [contain:layout_paint] max-md:text-[24px] {pause
      ? 'opacity-60 transition-opacity duration-160'
      : ''}"
    style:height="{lines * 1.55}em"
    style:--focus={focus ? fingerColor(focus) : undefined}
  >
    <div bind:this={textEl} class="relative transition-transform duration-120" style:translate="0 {-caret.scroll}px" data-text>
      {#each chars as ch, i (i)}{#if extras[i]?.length}<span class="text-bad bg-bad-soft">{extras[i]?.join("")}</span
          >{/if}<span
          bind:this={spans[i]}
          class={cls(i, marks[i] ?? Mark.Untyped)}
          data-m={marks[i]}>{ch}</span
        >{/each}
      <span
        aria-hidden="true"
        class="absolute top-0 left-0 w-[3px] rounded-sm bg-accent will-change-transform {started
          ? 'transition-[translate] duration-[90ms] ease-(--ease)'
          : 'animate-pulse'}"
        style:height="{caret.h}px"
        style:translate="{caret.x - 1.5}px {caret.y}px"
      ></span>
      <span bind:this={good} aria-hidden="true" class="flash bg-good/30 shadow-[0_0_12px_rgb(105_194_126/.5)]"></span>
      <span bind:this={bad} aria-hidden="true" class="flash bg-bad/30 shadow-[0_0_12px_rgb(242_136_133/.5)]"></span>
    </div>
    {#if shown}<div class="absolute inset-0 bg-paper"><ResultStrip result={shown} /></div>{/if}
  </div>

  <div class="h-[3px] rounded-full bg-track {shown ? 'invisible' : ''}" role="img" aria-label="{Math.round(progress * 100)}% of the round">
    <!-- scaled, not widened: the bar moves on the compositor, nothing else is painted again -->
    <div class="h-[3px] origin-left rounded-full bg-accent transition-[scale] duration-200" style:scale="{progress} 1"></div>
  </div>
  <!-- on a phone the row wraps, and the live numbers, which a phone cannot move, leave room for the rest -->
  <div class="flex items-center justify-between gap-5 font-mono text-base text-dim max-md:flex-wrap max-md:gap-y-2 {shown ? 'invisible' : ''}" aria-live="off">
    <!-- a pause or the save takes the place of what stands still meanwhile, the lead and
         the live numbers: one cell for both, so they never overlap and nothing moves -->
    <span class="grid min-w-0 items-center">
      <span class="flex items-center gap-5 transition-opacity [grid-area:1/1] max-md:flex-wrap max-md:gap-y-2 {saving || pause ? 'opacity-0' : ''}">
        {@render lead?.()}
        <span class="flex items-baseline gap-5 tabular-nums transition-opacity max-md:hidden {started ? 'opacity-100' : 'opacity-0'}">
          <span><b class="text-lg font-semibold text-ink">{live.wpm}</b> {T.live.wpm}</span>
          <span><b class="text-lg font-semibold text-ink">{live.acc}%</b> {T.live.acc}</span>
        </span>
      </span>
      <span class="pointer-events-none min-w-0 font-ui text-sub [grid-area:1/1]" aria-live="polite">
        {#if saving}<span class="tick block truncate">{T.save.saving}</span
          >{:else}{#key pause}{#if pause}<span class="tick block truncate">{T.pause[pause]}</span>{/if}{/key}{/if}
      </span>
    </span>
    <span class="shrink-0 tabular-nums">
      {#if length.kind === "time"}{started ? left : length.n} s{:else}{typed} / {length.n}{/if}
    </span>
  </div>
</section>

{#if !kbShown}<div class="flex-[3]"></div>{/if}
{#if kbMounted}<div bind:this={kbEl} class={kbShown ? "mt-auto" : "pointer-events-none absolute inset-x-0 bottom-0"}>
    <Board {next} {open} {waiting} />
  </div>{/if}

<style>
  /* the letter in focus, wherever it comes: a line in its finger's colour */
  .focus {
    box-shadow: inset 0 -2px 0 color-mix(in srgb, var(--focus) 60%, transparent);
  }
  /* the box that flashes over a letter just typed */
  .flash {
    position: absolute;
    top: 0;
    left: 0;
    border-radius: 5px;
    opacity: 0;
    pointer-events: none;
    will-change: translate, opacity;
  }
</style>
