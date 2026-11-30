# Simulation

`tools/sim` measures how fast the modes teach: simulated typists of known skill type rounds through the app's own handlers and settings, and the tables compare the app's words with random words.

Run it again with one command from the repository root (about 3 minutes on 4 cores):

```bash
go run ./tools/sim
```

`-runs N` sets the number of typists per row (default 20). The output is the Markdown tables below. `go test ./tools/sim/...` checks the same claims on 3 typists.

## How it works

- **The app, not a copy of it.** Each typist gets their own app: `trainer.New` with `config.Default()`, a memory store and the HTTP handlers of Learn and Reinforce. A round is sent the way the page sends it: the first portion request, one request after each typed portion with the words typed with a mistake, then the result with every press. The model learns once per round. In Reinforce the word level follows the stats' standing after each round, as the page does.
- **Random words** are the baseline: 30 words drawn from the words of the open letters (Learn) or of the word level (Reinforce), sent as the same result, so letters open, the speed goal steps and the word level moves by the same rules.
- **The typist.** Each letter starts with a share of mistakes and a time per press drawn between two bounds; every press of a letter moves both 2 % closer to the floor (1 % mistakes, 200 ms). Three kinds of typist:

  | kind | mistakes per letter | ms per press | learns |
  |---|--:|--:|---|
  | beginner | 3–30 % | 350–900 | yes |
  | middle | 4–8 % | 250–450 | yes |
  | fast, steady | 2–4 % | 120–250 | no |

- **The control group.** A beginner gets 3 pairs of letters next to each other in the order (so about as common and opened at about the same time), both letters equally weak: 30 % mistakes in Learn, 900 ms per press in Reinforce. The app receives the presses of one letter of each pair as clean and at the round's mean time: it never targets that letter, but the typist still learns it whenever it comes in a word.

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
| the app | 114 | 2.1 % | 6.8 % | 2.1 % |
| random words | 774 | 1.6 % | 2.4 % | 1.8 % |

With the app, the weak letters it never saw are three times as weak as those it saw, which are as good as the rest: the gain comes from targeting the weak letters. With random words both groups end up close. The small gap that remains comes from the order of opening: when the seen letter of a pair opens first, the next letter waits until it is mastered, so it gets more rounds of practice. For one typist the hidden letters can end up as good as the seen ones when they are common letters, so the claim holds for the mean, not for every typist.

## Reinforce

Every letter is open from the first round; the store is empty, as for a typist who starts with Reinforce. With every letter open the model does not use the accuracy rules: a letter is mastered at 40 presses and level 80, where the level mixes its mistakes (weight 0.6) and its time against the goal (weight 0.4). The speed goal starts at 30 wpm and steps up by 10 wpm, to 200, when every letter is mastered at it.

### The speed goal

20 typists of each kind type 300 rounds. First goal: the median of rounds until every letter is mastered at 30 wpm; stuck: not in 300 rounds. The other columns are medians after 300 rounds; own wpm is the typist's real speed, from their mean time per letter.

| typist | words | first goal | stuck | goal then, wpm | word level then | own wpm then |
|---|---|--:|--:|--:|--:|--:|
| beginner | the app | 33 | 0 | 200 | 1 (200 words) | 59 |
| beginner | random words | 259 | 4 | 70 | 6 (5000 words) | 58 |
| middle | the app | 21 | 0 | 200 | 1 (200 words) | 59 |
| middle | random words | 137 | 0 | 140 | 1 (200 words) | 59 |
| fast, steady | the app | 22 | 0 | 200 | 1 (200 words) | 64 |
| fast, steady | random words | 139 | 2 | 140 | 1 (200 words) | 64 |

The app reaches the first goal 6–8 times faster than random words. After that the speed goal does not follow the typist: it climbs to 200 wpm while the typists type at about 60 (their floor is 200 ms per letter). At a 200 wpm goal (60 ms per letter) a letter at 200 ms and 1 % mistakes still has level 92, because the time part is scaled by `SlowMs` (1000 ms). Every round is then slower than 90 % of the goal and fails, so the word level falls to the first one, 200 words. This is input for task 15.

### The control group

Mean time per press of 20 beginners after 30 rounds; later every letter reaches the typist's floor and the groups cannot differ.

| words | seen | hidden | the other letters |
|---|--:|--:|--:|
| the app | 254 ms | 321 ms | 241 ms |
| random words | 319 ms | 333 ms | 292 ms |

With the app the slow letters it saw catch up with the rest, while those it never saw stay 67 ms slower; with random words both groups stay slow. The gain comes from targeting the slow letters.
