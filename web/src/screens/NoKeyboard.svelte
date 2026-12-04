<script lang="ts">
  // A phone with no keyboard: nothing here can be typed, so the page says what
  // it needs in place of a round. The stats stay a tap away in the header, and
  // a key pressed on a connected keyboard brings the round (core/phone.svelte.ts).
  import { T } from "../core/texts.svelte";
</script>

<section class="flex w-full flex-col items-center gap-4 rounded-xl bg-surface px-5 py-8 text-center">
  <svg
    width="40"
    height="40"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="text-accent-text"
    aria-hidden="true"
    ><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></svg
  >
  <p class="text-base font-medium text-ink">{T.phone}</p>
  <p class="text-sm text-sub">{T.phoneKey}</p>
</section>
