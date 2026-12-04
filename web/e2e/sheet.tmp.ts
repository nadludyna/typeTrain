// Throwaway: one contact sheet of the hand variants.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
const dir = resolve(process.argv[2] ?? "");
const img = (n: string) => `data:image/png;base64,${readFileSync(join(dir, n)).toString("base64")}`;
const NAMES = ["1 · как сейчас", "2 · рука меньше", "3 · рука прозрачная, палец плотный", "4 · меньше + большой палец выше на пробеле"];
const b = await chromium.launch({ executablePath: process.env.TT_CHROMIUM || undefined });
for (const theme of ["dark", "light"]) {
  const rows = ["f", "e", "d", "space"].map((k) => `<tr>${[1, 2, 3, 4].map((v) => `<td><img src="${img(`hand-${theme}-colors-${k}-v${v}.png`)}"></td>`).join("")}</tr>`).join("");
  const p = await b.newPage({ viewport: { width: 1800, height: 900 } });
  await p.setContent(`<style>body{margin:16px;background:${theme === "dark" ? "#0e0e11" : "#f6f4ef"};color:${theme === "dark" ? "#eee" : "#111"};font:600 20px sans-serif}img{width:430px;display:block}td{padding:6px}th{padding:8px;text-align:left}</style><table><tr>${NAMES.map((n) => `<th>${n}</th>`).join("")}</tr>${rows}</table>`);
  await p.locator("table").screenshot({ path: join(dir, `sheet-${theme}.png`) });
  await p.close();
}
await b.close();
