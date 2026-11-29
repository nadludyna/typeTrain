// The choices kept in the browser, under "tt.": storage may be blocked (a
// private window), and then nothing is kept and the defaults stand.

/** kept reads a choice kept in the browser, else def. */
export function kept<T>(key: string, def: T): T {
  try {
    const v = localStorage.getItem(`tt.${key}`);
    return v === null ? def : (JSON.parse(v) as T);
  } catch {
    return def;
  }
}

export function keep(key: string, value: unknown) {
  try {
    localStorage.setItem(`tt.${key}`, JSON.stringify(value));
  } catch {}
}
