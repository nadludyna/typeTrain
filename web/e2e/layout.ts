// The layout check: run in the page (page.evaluate), it returns what looks
// broken on the screen as it is now, one line each; an empty list is a clean
// screen. Everything it needs is inside the function: it runs in the browser.

/** layoutProblems: text cut by its box, boxes sticking out of the window,
 * controls overlapping, a button's label off its centre, and text in a font
 * other than the two of the theme. */
export function layoutProblems(fonts: string[]): string[] {
  const out: string[] = [];
  const shown = (el: Element) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return (
      s.visibility !== "hidden" &&
      Number(s.opacity) > 0 &&
      r.width > 0 &&
      r.height > 0 &&
      !el.closest("[aria-hidden='true'], [inert]")
    );
  };
  const name = (el: Element) => {
    const label = el.getAttribute("aria-label");
    return `${el.tagName.toLowerCase()}${label ? `[${label}]` : ""} "${(el.textContent ?? "").trim().slice(0, 30)}"`;
  };
  // under a modal dialog the page is inert (showModal): only the dialog counts
  const top = document.querySelector("dialog:modal") ?? document.body;
  const all = [...top.querySelectorAll("*")].filter(shown);
  for (const el of all) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (s.position !== "fixed" && (r.left < -0.5 || r.right > innerWidth + 0.5)) {
      out.push(`sticks out: ${name(el)} at ${Math.round(r.left)}..${Math.round(r.right)} of ${innerWidth}`);
    }
    // the text window shows its lines and hides the rest on purpose
    const textWindow = el.querySelector(":scope > [data-text]") !== null;
    const clips = /hidden|clip/.test(s.overflowX + s.overflowY);
    const over = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
    if (clips && over && !textWindow && s.textOverflow !== "ellipsis" && (el.textContent ?? "").trim()) {
      out.push(`cut: ${name(el)}, ${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight}`);
    }
    const ownText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim());
    const font = s.fontFamily.split(",")[0]?.replaceAll('"', "").trim() ?? "";
    if (ownText && !fonts.includes(font)) out.push(`font ${font}: ${name(el)}`);
  }
  const controls = all.filter((el) =>
    el.matches("button, a[href], input, select, textarea, [role=spinbutton], [role=radio], [role=tab]"),
  );
  for (const [i, a] of controls.entries()) {
    for (const b of controls.slice(i + 1)) {
      if (a.contains(b) || b.contains(a)) continue;
      const x = a.getBoundingClientRect();
      const y = b.getBoundingClientRect();
      const w = Math.min(x.right, y.right) - Math.max(x.left, y.left);
      const h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
      if (w > 1 && h > 1) out.push(`overlap: ${name(a)} and ${name(b)}`);
    }
  }
  // the page's parts keep to their places: no labelled section runs into the header or the footer
  for (const frame of document.querySelectorAll("body > * header, body > * footer")) {
    const f = frame.getBoundingClientRect();
    for (const part of all.filter((el) => el.matches("section[aria-label]") && !frame.contains(el))) {
      const r = part.getBoundingClientRect();
      const h = Math.min(r.bottom, f.bottom) - Math.max(r.top, f.top);
      const w = Math.min(r.right, f.right) - Math.max(r.left, f.left);
      if (h > 1 && w > 1)
        out.push(`runs into the ${frame.tagName.toLowerCase()} by ${Math.round(h)} px: ${name(part)}`);
    }
  }
  for (const b of controls.filter((el) => el.tagName === "BUTTON")) {
    const parts = [...b.childNodes].filter((n) => n.nodeType !== Node.TEXT_NODE || (n.textContent ?? "").trim());
    const [only] = parts;
    if (parts.length !== 1 || only?.nodeType !== Node.TEXT_NODE) continue;
    const range = document.createRange();
    range.selectNodeContents(only);
    const t = range.getBoundingClientRect();
    const r = b.getBoundingClientRect();
    const dx = (t.left + t.right - r.left - r.right) / 2;
    const dy = (t.top + t.bottom - r.top - r.bottom) / 2;
    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5)
      out.push(`off centre by ${dx.toFixed(1)}, ${dy.toFixed(1)}: ${name(b)}`);
  }
  return [...new Set(out)];
}
