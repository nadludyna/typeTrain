// The choices kept in the browser, under "tt.": storage may be blocked (a
// private window), and then nothing is kept and the defaults stand. A choice
// may have been kept by an older page, with a value this one no longer has,
// so a choice from a fixed set is read only as one of the set.

/** kept reads a choice kept in the browser, else def. */
export function kept<T>(key: string, def: T): T {
  try {
    const v = localStorage.getItem(`tt.${key}`);
    return v === null ? def : (JSON.parse(v) as T);
  } catch {
    return def;
  }
}

/** keptOneOf reads a choice kept in the browser that must be one of options, else def. */
export function keptOneOf<T>(key: string, options: readonly T[], def: T): T {
  const v = kept<unknown>(key, def);
  return options.find((o) => o === v) ?? def;
}

/**
 * keptRecord reads a map kept in the browser with def's keys: a key def lacks
 * is dropped; a missing key, or a value not of def's type (given options: not
 * one of them), takes def's value.
 */
export function keptRecord<K extends string, V>(key: string, def: Record<K, V>, options?: readonly V[]): Record<K, V> {
  const v = kept<unknown>(key, null);
  const out = { ...def };
  if (typeof v !== "object" || v === null) return out;
  const stored = new Map<string, unknown>(Object.entries(v));
  for (const k in def) {
    const x = stored.get(k);
    const found = options ? options.find((o) => o === x) : typeof x === typeof def[k] ? (x as V) : undefined;
    if (found !== undefined) out[k] = found;
  }
  return out;
}

export function keep(key: string, value: unknown) {
  try {
    localStorage.setItem(`tt.${key}`, JSON.stringify(value));
  } catch {}
}
