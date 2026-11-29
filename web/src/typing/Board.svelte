<script lang="ts">
  // The keyboard of a typing screen with the hand on it, at the bottom of the
  // frame, the same on every screen. In Basics the hand is the lesson and
  // always lies there; elsewhere the switch on the keyboard's case decides.
  // A phone has no keys to show where they are.
  import { app } from "../core/state.svelte";
  import HandsOnKeys from "../ui/HandsOnKeys.svelte";
  import Keyboard from "./Keyboard.svelte";

  let {
    next = "",
    open = null,
    waiting = "",
    target = next,
    lesson = false,
  }: { next?: string; open?: Set<string> | null; waiting?: string; target?: string; lesson?: boolean } = $props();

  let board = $state<HTMLElement>();
</script>

{#if app.layout}
  <div bind:this={board} class="relative mt-auto max-md:hidden">
    <Keyboard layout={app.layout} {next} {open} {waiting} hands={!lesson} />
    {#if lesson || app.hands}<HandsOnKeys {board} {target} />{/if}
  </div>
{/if}
