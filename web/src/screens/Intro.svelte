<script lang="ts">
  // The first visit's opening: in the middle of an empty page the name types
  // itself, flies up to its place in the header, the idea types after it,
  // and the page rises in under it. Any key or click jumps to the end. With
  // reduced motion the page only fades in.
  import { browserKey, layer, Rank } from "../core/route.svelte";
  import { onMount } from "svelte";
  import { EASE } from "../core/motion";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import Logo, { NAME } from "../ui/Logo.svelte";

  const NAME_MS = 55; // a letter of the name
  const IDEA_MS = 20; // a letter of the idea
  const HOLD_MS = 180; // the typed name rests before it flies
  const FLY_MS = 480;
  const OPEN_MS = 300; // the page comes in
  const SCALE = 1.7; // the name in the middle, against its size in the header

  let name = $state(0);
  let idea = $state(0);
  let place = $state<{ left: number; top: number } | null>(null);
  let logo = $state<HTMLElement>();
  let cover = $state<HTMLElement>();
  let fly: Animation | undefined;
  let ended = false;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const wait = (ms: number) => new Promise<void>((go) => timers.push(setTimeout(go, ms)));

  /** finish puts everything in its last place, shows the page and hands over to the guide. */
  function finish() {
    if (ended) return;
    ended = true;
    for (const t of timers) clearTimeout(t);
    fly?.finish();
    if (logo) logo.style.transform = ""; // skipped before it flew: it is already in its place
    name = NAME.length;
    idea = T.idea.length;
    app.shown = true;
    cover?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: OPEN_MS, easing: EASE, fill: "forwards" }).finished.then(end, end);
  }

  const end = () => app.see("logo");

  onMount(() => {
    const target = document.querySelector<HTMLElement>("[data-logo]");
    const r = target?.getBoundingClientRect();
    place = r ? { left: r.left, top: r.top } : { left: 32, top: 16 };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    run();
    return () => {
      for (const t of timers) clearTimeout(t);
    };
  });

  async function run() {
    await wait(0);
    if (!logo) return finish();
    // the mark and the name, centred in the window and bigger; the idea keeps its room after them
    const named = logo.querySelector<HTMLElement>("[data-name] > span");
    const box = logo.getBoundingClientRect();
    const right = named ? named.getBoundingClientRect().right : box.right;
    const cx = (box.left + right) / 2;
    const cy = box.top + box.height / 2;
    logo.style.transformOrigin = `${cx - box.left}px ${cy - box.top}px`;
    const middle = `translate(${innerWidth / 2 - cx}px, ${innerHeight / 2 - cy}px) scale(${SCALE})`;
    logo.style.transform = middle;
    await wait(300);
    for (let i = 1; i <= NAME.length && !ended; i++) {
      name = i;
      await wait(NAME_MS);
    }
    await wait(HOLD_MS);
    if (ended) return;
    logo.style.transform = "";
    fly = logo.animate([{ transform: middle }, { transform: "none" }], { duration: FLY_MS, easing: EASE });
    await fly.finished.catch(() => {});
    for (let i = 1; i <= T.idea.length && !ended; i++) {
      idea = i;
      await wait(IDEA_MS);
    }
    await wait(150);
    finish();
  }
  layer(Rank.first, (e) => {
    if (browserKey(e)) return;
    e.preventDefault();
    finish();
  });
</script>


<!-- the cover fades, the logo over it stays: it is already where the header's own one stands -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<div class="fixed inset-0 z-50" role="presentation" data-testid="intro" onclick={finish}>
  <div bind:this={cover} class="absolute inset-0 bg-paper"></div>
  {#if place}
    <div
      bind:this={logo}
      class="fixed flex items-center gap-3.5 will-change-transform"
      style:left="{place.left}px"
      style:top="{place.top}px"
    >
      <Logo {name} {idea} />
    </div>
  {/if}
</div>
