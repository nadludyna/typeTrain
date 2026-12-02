// Short messages that float under the header and never push the page.

interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

const SHOWN_MS = 5000;
let next = 0;

export const toasts = $state<Toast[]>([]);

const timers = new Map<number, ReturnType<typeof setTimeout>>();

/** toast shows a message; one already shown is kept longer instead of shown twice (a key pressed again and again). */
export function toast(text: string, action?: Toast["action"]) {
  const shown = toasts.find((t) => t.text === text);
  const id = shown?.id ?? next++;
  if (!shown) toasts.push({ id, text, action });
  clearTimeout(timers.get(id));
  timers.set(
    id,
    setTimeout(() => drop(id), action ? SHOWN_MS * 2 : SHOWN_MS),
  );
}

export function drop(id: number) {
  const i = toasts.findIndex((t) => t.id === id);
  if (i >= 0) toasts.splice(i, 1);
  clearTimeout(timers.get(id));
  timers.delete(id);
}
