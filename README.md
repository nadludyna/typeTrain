<p align="center">
  <img src="web/public/favicon.svg" width="72" alt="">
</p>

<h1 align="center">typeTrainer</h1>

<p align="center">
  until only thought remains<br><br>
  <a href="https://nadludyna.github.io/typeTrainer/"><b>Start typing</b></a>
</p>

<p align="center">
  <a href="https://github.com/nadludyna/typeTrainer/actions/workflows/tests.yml"><img src="https://github.com/nadludyna/typeTrainer/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
  <a href="https://github.com/nadludyna/typeTrainer/actions/workflows/pages.yml"><img src="https://github.com/nadludyna/typeTrainer/actions/workflows/pages.yml/badge.svg" alt="Deploy"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="License: GPL-3.0"></a>
</p>

An adaptive touch-typing trainer on real words. A first lesson, then three modes, each with its own loop:

- **Basics** is the first lesson: home row, rhythm, the reach up, the first words, a hand on the keyboard showing each finger.
- **Learn** trains accuracy: letters open one at a time from the home row.
- **Reinforce** trains speed: common words, a speed goal that grows, a word level that moves by itself.
- **Freetype** trains rhythm: the letter pairs where your rhythm stumbles come more often.

The interface speaks English, Polish and Russian.

## Run it

Needs [Go](https://go.dev/dl/) 1.25+ and [Node](https://nodejs.org/) 24+.

```
cd web && npm ci && npm run build && cd ..
go run ./cmd/typetrainer
```

Open <http://localhost:3000>. Set `DATABASE_URL` to keep progress in PostgreSQL.

## Credits

- Word frequencies: [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave (OpenSubtitles 2018), CC BY-SA 4.0.
- Word list filters: the en_US Hunspell dictionary from [SCOWL](http://wordlist.aspell.net/) and [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words), CC BY 4.0.
- Fonts: [Space Grotesk](https://github.com/floriankarsten/space-grotesk), [Geist Mono](https://github.com/vercel/geist-font) and, for Cyrillic, [Manrope](https://github.com/sharanda/manrope), SIL OFL 1.1.

## License

[GPL-3.0](LICENSE)
