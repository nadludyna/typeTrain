<p align="center">
  <img src="web/public/favicon.svg" width="112" alt="">
</p>

<h1 align="center">typeTrain</h1>

<p align="center">
  <b>A touch-typing trainer that builds the next words from your weak spots.</b><br><br>
  <a href="https://nadludyna.github.io/typeTrain/"><b>Start typing →</b></a>
</p>

<p align="center">
  <a href="https://github.com/nadludyna/typeTrain/actions/workflows/tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/nadludyna/typeTrain/tests.yml?style=flat-square&label=tests&labelColor=101510" alt="Tests"></a>
  <img src="https://img.shields.io/badge/GO_%C2%B7_SVELTE_%C2%B7_POSTGRESQL-101510?style=flat-square" alt="Go, Svelte, PostgreSQL">
  <img src="https://img.shields.io/badge/EN_%C2%B7_PL_%C2%B7_RU-101510?style=flat-square" alt="English, Polish, Russian">
  <a href="LICENSE"><img src="https://img.shields.io/badge/GPL--3.0-101510?style=flat-square" alt="License: GPL-3.0"></a>
</p>

An adaptive touch-typing trainer on real words. It notices which letters slow you down and builds the next words around them, so practice goes where it's needed. Made for my engineering thesis at LUT, because I type a lot.

> *until only thought remains*

<p align="center">
  <img src="docs/screenshot.png" width="640" alt="Learn mode mid-round: real words, 88 wpm at 100% accuracy, and the keyboard with a key per finger's colour and a hand on the next key">
</p>

---

### // Get started

1. Open [the site](https://nadludyna.github.io/typeTrain/): nothing to install, nothing to sign up for.
2. Take **Basics**, the first lesson: home row, rhythm, the reach up, the first words.
3. Then pick a mode to train in. Your progress stays in this browser.

---

### // What it does

- **Basics** is the first lesson, with a hand on the keyboard showing each finger.
- **Learn** trains accuracy: letters open one at a time from the home row.
- **Reinforce** trains speed: common words, a speed goal that grows, a word level that moves by itself.
- **Freetype** trains rhythm: the letter pairs where your rhythm stumbles come more often.
- **Real words only.** The 25,000 most common English words, no random letter soup.
- **Three languages.** The interface speaks English, Polish and Russian.

---

### // Good to know

- **Where progress lives.** On the site, the whole program runs in your browser (Go compiled to WebAssembly) and keeps your progress in the browser's storage: nothing is sent anywhere. Clearing the site's data starts you over.
- **Keyboard layout.** The words are English: switch the keyboard to English (US) while you type.

---

### // Run from source

Needs [Go](https://go.dev/dl/) 1.25+ and [Node](https://nodejs.org/) 24+.

```sh
cd web && npm ci && npm run build && cd ..
go run ./cmd/typetrain
```

Open <http://localhost:3000>. Set `DATABASE_URL` to keep progress in PostgreSQL, else it lives in memory. The rules and checks for changing the code are in `AGENTS.md`, how the interface looks and behaves in `DESIGN.md`.

| | |
|---|---|
| `cmd/typetrain` | the program: the server, or WebAssembly for the site |
| `internal/` | the trainer: modes, levels, history, storage, settings (`config`) |
| `web/` | the page (Svelte) |
| `data/` | the word list and the keyboard |
| `tools/` | the checks (`check`), the word-picking simulator (`sim`), word list builders |

---

### // How it was made

Built for my engineering thesis at LUT, with Claude as the coding agent.

- Word frequencies: [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave (OpenSubtitles 2018), CC BY-SA 4.0.
- Word list filters: the en_US Hunspell dictionary from [SCOWL](http://wordlist.aspell.net/) and [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words), CC BY 4.0.
- Fonts: [Space Grotesk](https://github.com/floriankarsten/space-grotesk), [Geist Mono](https://github.com/vercel/geist-font) and, for Cyrillic, [Manrope](https://github.com/sharanda/manrope), SIL OFL 1.1.

---

### // The name

**typeTrain**: you type, and you train. The yellow key in the logo has the little bump that F and J have, the keys your fingers find without looking.

---

<p align="center">
  <a href="https://github.com/nadludyna"><b>nadludyna</b></a> · <a href="LICENSE">GPL-3.0</a>
</p>
