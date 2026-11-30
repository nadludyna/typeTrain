// The theme and language kept in the browser, set before the first paint so a
// light page never flashes dark. Not a module: it runs before the page's own.
try {
  if (JSON.parse(localStorage.getItem("tt.theme")) === "light") document.documentElement.dataset.theme = "light";
  const lang = JSON.parse(localStorage.getItem("tt.lang"));
  if (lang) document.documentElement.lang = lang;
} catch {}
