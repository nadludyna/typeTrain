# Simulation

`tools/sim` measures how fast the modes teach: simulated typists of known skill type rounds through the app's own handlers and settings, and the tables compare the app's words with random words.

Run it again with one command from the repository root (a few minutes on 4 cores):

```bash
go run ./tools/sim
```

`-runs N` sets the number of typists per row (default 20). The output is the Markdown tables below. `go run ./tools/sim -svg docs/simulation.svg` draws the picture at the end instead. `go test ./tools/sim/...` checks the same claims on 3 typists.

## How it works

- **The app, not a copy of it.** Each typist gets their own app: `trainer.New` with `config.Default()`, a memory store and the HTTP handlers of the three modes. A round is sent the way the page sends it: the first portion request, one request after each typed portion with the words typed with a mistake, then the result with every press. The model learns once per round. In Reinforce and Freetype the word level or list follows the stats' standing after each round, as the page does.
- **Random words** are the baseline: 30 words drawn from the words of the open letters (Learn), of the word level (Reinforce) or of the word list (Freetype), sent as the same result, so letters open, the speed goal steps and the level or list moves by the same rules.
- **The typist.** Each letter starts with a share of mistakes and a time per press drawn between two bounds; every press of a letter moves both 2 % closer to the floor (1 % mistakes, 200 ms). Three kinds of typist:

  | kind | mistakes per letter | ms per press | learns |
  |---|--:|--:|---|
  | beginner | 3–30 % | 350–900 | yes |
  | middle | 4–8 % | 250–450 | yes |
  | fast, steady | 2–4 % | 120–250 | no |

  In Freetype the typist also stumbles on 6 of the 30 most common letter pairs of the first word list: the pair's second letter takes 400 ms longer, and the delay shrinks by the same 2 % with every press of the pair.

- **The control group.** A beginner gets 3 pairs of letters next to each other in the order (so about as common and opened at about the same time), both letters equally weak: 30 % mistakes in Learn, 900 ms per press in Reinforce. The app receives the presses of one letter of each pair as clean and at the round's mean time: it never targets that letter, but the typist still learns it whenever it comes in a word. In Freetype the same is done with the stumble pairs: of each two pairs next to each other in frequency, one reaches the app at the round's mean time.

The numbers of the typists are in `sim.Default` and `sim.Kinds`; the app's numbers come from `internal/config`.

## Learn

### Rounds to open the letters

Median of 20 typists; stuck: did not open every letter in 1000 rounds.

| typist | words | half the letters | all 26 | stuck |
|---|---|--:|--:|--:|
| beginner | the app | 69 | 113 | 0 |
| beginner | random words | 257 | 754 | 0 |
| middle | the app | 36 | 60 | 0 |
| middle | random words | 102 | 408 | 0 |
| fast, steady | the app | 30 | 52 | 0 |
| fast, steady | random words | 104 | 346 | 0 |

The app opens every letter 6–7 times faster than random words for every kind of typist, and no typist gets stuck. The gap is largest for the last letters: random words rarely contain a newly opened rare letter, so it takes long to collect enough presses of it.

### The control group

Mean share of mistakes of 20 beginners when every letter is open.

| words | rounds | seen | hidden | the other letters |
|---|--:|--:|--:|--:|
| the app | 108 | 2.0 % | 6.8 % | 2.1 % |
| random words | 774 | 1.6 % | 2.4 % | 1.8 % |

With the app, the weak letters it never saw are three times as weak as those it saw, which are as good as the rest: the gain comes from targeting the weak letters. With random words both groups end up close. The small gap that remains comes from the order of opening: when the seen letter of a pair opens first, the next letter waits until it is mastered, so it gets more rounds of practice. For one typist the hidden letters can end up as good as the seen ones when they are common letters, so the claim holds for the mean, not for every typist.

## Reinforce

Every letter is open from the first round; the store is empty, as for a typist who starts with Reinforce. With every letter open the model does not use the accuracy rules: a letter is mastered at 40 presses and level 80, where the level mixes its mistakes (weight 0.6) and its time against the goal (weight 0.4). The speed goal starts at 30 wpm and steps up by 10 wpm, to 200, when every letter is mastered at it and the last 3 rounds at the goal were each at least 90 % of the next goal.

### The speed goal

20 typists of each kind type 300 rounds. First goal: the median of rounds until every letter is mastered at 30 wpm; stuck: not in 300 rounds. The other columns are medians after 300 rounds; own wpm is the typist's real speed, from their mean time per letter.

| typist | words | first goal | stuck | goal then, wpm | word level then | own wpm then |
|---|---|--:|--:|--:|--:|--:|
| beginner | the app | 32 | 0 | 60 | 10 (25000 words) | 60 |
| beginner | random words | 259 | 4 | 60 | 10 (25000 words) | 58 |
| middle | the app | 21 | 0 | 60 | 9 (15000 words) | 60 |
| middle | random words | 137 | 0 | 60 | 10 (25000 words) | 59 |
| fast, steady | the app | 23 | 0 | 60 | 10 (25000 words) | 64 |
| fast, steady | random words | 139 | 2 | 60 | 10 (25000 words) | 64 |

The app reaches the first goal 6–8 times faster than random words. After that the goal follows the typist and stops at 60 wpm, where their rounds are (their floor is 200 ms per letter), and the word level climbs to the last levels.

**Why the rounds decide too.** Mastered letters alone are not enough to step the goal up. A letter's time leaves out reading a word and the spaces, and its time part is scaled between the goal and a fixed `SlowMs` (1000 ms): at a 200 wpm goal (60 ms per letter) a letter at 200 ms and 1 % mistakes still has level 92. With letters alone the goal climbed to 200 wpm while the rounds stayed at about 57; every round was then slower than 90 % of the goal and failed, and the word level fell to the first one, 200 words, for every kind of typist. Asking the rounds to reach only the current goal is not enough either: a typist who stops improving at 60 steps up to 70 by chance, and at 59 wpm every round fails the 70 wpm goal for good. Measuring the letters' time against the goal instead of `SlowMs` (slow = 2.5 × the goal's time) was tried as well: alone it stops the goal at 90 wpm, still out of reach; with the rounds' rule it changes nothing in this table.

### The control group

Mean time per press of 20 beginners after 30 rounds; later every letter reaches the typist's floor and the groups cannot differ.

| words | seen | hidden | the other letters |
|---|--:|--:|--:|
| the app | 253 ms | 322 ms | 240 ms |
| random words | 319 ms | 333 ms | 292 ms |

With the app the slow letters it saw catch up with the rest, while those it never saw stay 69 ms slower; with random words both groups stay slow. The gain comes from targeting the slow letters.

## Freetype

Freetype never updates the letter model. It reads the stumble pairs from the last 20 rounds (`freetype.ReadRhythm`: a pair whose presses are slower than the typist's usual rhythm far more often than the rest), brings words with up to 3 of them more often, and moves the word list (200 to 25 000 words) by consistency: a round passes at 80 % consistency and 96 % accuracy.

### Consistency, the word list and the stumble pairs

20 typists of each kind type 100 rounds. Medians: consistency of the first and the last 10 rounds; rounds to reach the last list (25 000 words); after 30 rounds, the pairs Freetype names (in brackets, how many of them the typist really stumbles on) and the extra time left on the typist's pairs.

| typist | words | consistency at the start | at the end | last list | pairs named (right) | pair delay left |
|---|---|--:|--:|--:|--:|--:|
| beginner | the app | 72 | 89 | 31 | 3.0 (2.4) | 145 ms |
| beginner | random words | 72 | 89 | 31 | 3.0 (2.7) | 195 ms |
| middle | the app | 79 | 90 | 18 | 3.0 (3.0) | 127 ms |
| middle | random words | 80 | 89 | 19 | 3.0 (3.0) | 185 ms |
| fast, steady | the app | 78 | 75 | stuck | 3.0 (3.0) | 400 ms |
| fast, steady | random words | 79 | 80 | 35 | 3.0 (3.0) | 400 ms |
| fast, steady, learns pairs slowly | the app | 78 | 83 | 51 | 3.0 (3.0) | 353 ms |
| fast, steady, learns pairs slowly | random words | 79 | 83 | 30 | 3.0 (3.0) | 367 ms |

Freetype finds the stumble pairs: for the middle and the fast typist every pair it names is a real one; for beginners some are not, because their letters differ a lot in speed. Bringing those pairs more often removes their delay faster: 127–145 ms left against 185–195 ms with random words. Two more results:

- **Consistency does not show the gain.** It grows from 72–80 to about 90 with or without targeting, because it follows the letters getting faster, not the pairs.
- **Targeting holds a typist who does not improve at the first lists.** The fast, steady typist does not learn, so the pairs Freetype brings more often stay slow, consistency falls to 75, rounds fail, and the list never reaches 25 000; with random words the same typist gets there in 35 rounds. For typists who learn, the list reaches 25 000 in 18–31 rounds either way. The last two rows give the same typist pairs that get 0.2 % faster with every press, ten times slower than the others learn: the list then reaches 25 000 in 51 rounds against 30 with random words, and the pairs keep less delay. So Freetype trades a slower climb for practice on the pairs only for a typist who barely learns them, and never holds one who learns at all. Freetype is left as it is.

### The control group

Mean extra time left on the stumble pairs of 20 beginners after 30 rounds.

| words | seen | hidden |
|---|--:|--:|
| the app | 120 ms | 180 ms |
| random words | 179 ms | 187 ms |

With the app the pairs it saw lose two thirds of their delay and those it never saw lose half, the same as with random words: the gain comes from targeting the stumble pairs.

## The levels switched off one at a time

The typist's profile has five levels (letter, pair, finger, word, time). The simulator measures three of them; the word level (owned words) and the time level (forgetting over days, the cold first round) need a typist who remembers words and an app clock that moves, and are not simulated.

Each level is switched off with the app's own setting, everything else unchanged:

- **letters**: `Engine.Temperature` set so high that every word weighs the same whatever the difficulty of its letters (Learn's focus letter, chosen by a fixed rule, stays);
- **pairs**: `Engine.PairBoost` = 0 (slow pairs from the last rounds);
- **finger**: `Engine.FingerBoost` = 0 (the weak finger of the profile).

20 beginners who also stumble on 6 common pairs (+400 ms) and have a weak finger (+10 % mistakes on each of its letters) type Learn until every letter is open and, from a new start, Reinforce until the first speed goal. Medians of the rounds; after 10 Reinforce rounds (later the finger is at the typist's floor), how many weak fingers the stats named and their mean mistakes; after 30, the mean delay left on the pairs.

| words | Learn: all letters | Reinforce: first goal | finger named | finger mistakes | pair delay left |
|---|--:|--:|--:|--:|--:|
| the app | 111 | 34 | 7 of 20 | 10.4 % | 169 ms |
| without the letters | 117 | 80 | 8 of 20 | 11.6 % | 121 ms |
| without the pairs | 115 | 35 | 5 of 20 | 10.9 % | 216 ms |
| without the finger | 119 | 33 | 7 of 20 | 10.4 % | 165 ms |
| random words | 779 | 264 | 10 of 20 | 13.2 % | 187 ms |

- **Letters** carry most of the gain in Reinforce: without them the first goal takes 80 rounds instead of 34. In Learn they change little (117 against 111), because Learn's focus letter and the opening rule do the work there.
- **Pairs** leave 169 ms of delay against 216 ms without them and 187 ms with random words. The letter level still pulls the words toward weak letters and away from the pairs: without it the pairs improve fastest (121 ms). A word with a slow pair weighs `Engine.PairBoost` + 1 times more; at 2 (3 times) the app was no better on the pairs than random words (191 against 187 ms), so it is 8 (9 times) now. 4 gave 180 ms and 16 gave 158 ms, but at 16 opening every letter in Learn moved more; at 8 the first goal and opening the letters stay where they were (34 and 111 rounds against 35 and 114).
- **The finger** gives nothing measurable on its own. The profile names the weak finger for only 7 of 20 typists in the first 10 rounds, and its letters are already among the weak letters, so the letter level targets them anyway. It stays: it costs nothing measurable either, and the stats show the typist which finger is weak.

## The picture: one trainer, two typists

![Two typists with different weak spots get different words from the same trainer](../../docs/simulation.svg)

Two typists with the same letters and different weak spots: A has a weak left pinky (+10 % mistakes on a, z, q) and stumbles on th and er; B has a weak right index finger and stumbles on in and ou (+400 ms). They do not learn, so the weak spots are still there after 20 Reinforce rounds of the same app. The picture shows what the app's stats found then, and the first words of the next round, each coloured by the reason the app gives for it (`trainer.Spots.Why`), the letters behind the reason underlined.

The same trainer gives A words with er, as and us and words for the left pinky (am, say, are), and B words with ou, in and as and with the letters in focus s, w and t. It found A's weak finger but not B's, found both of B's pairs, and missed A's pair th; it also names pairs that were not planted (as, us), made slow by the letters both typists share. The picture is the same on every run: every random source has a fixed seed.
