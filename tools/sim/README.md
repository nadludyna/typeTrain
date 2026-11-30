# Simulation

`tools/sim` measures how fast the modes teach: simulated typists of known skill type rounds through the app's own handlers and settings, and the tables compare the app's words with random words.

Run it again with one command from the repository root (about a minute on 4 cores):

```bash
go run ./tools/sim
```

`-runs N` sets the number of typists per row (default 20). The output is the Markdown tables below. `go test ./tools/sim/...` checks the same claims on 3 typists.

## How it works

- **The app, not a copy of it.** Each typist gets their own app: `trainer.New` with `config.Default()`, a memory store and Learn's HTTP handlers. A round is sent the way the page sends it: the first portion request, one request after each typed portion with the words typed with a mistake, then the result with every press. The model learns once per round, with the accuracy rules (the last 100 presses, the next letter opens at 90 %).
- **Random words** are the baseline: 30 words drawn from the words of the open letters, sent as the same result, so letters open by the same rules.
- **The typist.** Each letter starts with a share of mistakes and a time per press drawn between two bounds; every press of a letter moves both 2 % closer to the floor (1 % mistakes, 200 ms). Three kinds of typist:

  | kind | mistakes per letter | ms per press | learns |
  |---|--:|--:|---|
  | beginner | 3–30 % | 350–900 | yes |
  | middle | 4–8 % | 250–450 | yes |
  | fast, steady | 2–4 % | 120–250 | no |

- **The control group.** A beginner gets 3 pairs of letters next to each other in the order (so about as common and opened at about the same time), both letters at 30 % mistakes. The mistakes of one letter of each pair are removed from what the app receives: the app never targets it, but the typist still learns it whenever it comes in a word.

The numbers of the typists are in `sim.Default` and `sim.Kinds`; the app's numbers come from `internal/config`.

## Learn

### Rounds to open the letters

Median of 20 typists; stuck: did not open every letter in 1000 rounds.

| typist | words | half the letters | all 26 | stuck |
|---|---|--:|--:|--:|
| beginner | the app | 64 | 106 | 0 |
| beginner | random words | 257 | 754 | 0 |
| middle | the app | 36 | 63 | 0 |
| middle | random words | 102 | 408 | 0 |
| fast, steady | the app | 29 | 52 | 0 |
| fast, steady | random words | 104 | 346 | 0 |

The app opens every letter 6–7 times faster than random words for every kind of typist, and no typist gets stuck. The gap is largest for the last letters: random words rarely contain a newly opened rare letter, so it takes long to collect enough presses of it.

### The control group

Mean share of mistakes of 20 beginners when every letter is open.

| words | rounds | seen | hidden | the other letters |
|---|--:|--:|--:|--:|
| the app | 118 | 2.0 % | 6.7 % | 2.1 % |
| random words | 774 | 1.6 % | 2.4 % | 1.8 % |

With the app, the weak letters it never saw are three times as weak as those it saw, which are as good as the rest: the gain comes from targeting the weak letters. With random words both groups end up close. The small gap that remains comes from the order of opening: when the seen letter of a pair opens first, the next letter waits until it is mastered, so it gets more rounds of practice. For one typist the hidden letters can end up as good as the seen ones when they are common letters, so the claim holds for the mean, not for every typist.
