# How typeTrain trains

Three modes, one line: **the layout, then accuracy, then speed.** Each mode trains one thing, shows one number for it, and has one rule for moving on.

| Mode | Trains | What it knows about you | What it picks | What you see | When you move on |
|---|---|---|---|---|---|
| **Basics** | where each key is and which finger presses it | nothing: only the key you press | keys by row and finger | the keyboard and the hand | every step is done |
| **Learn** | accuracy, letter by letter | each letter's last presses (right or wrong) | words of the open letters only, leaning on one letter | that letter's accuracy against the mark | the letter reaches the mark: the next one opens |
| **Reinforce** | speed on real words | each letter's mistakes and time, the slow letter pairs, the weak finger, the words you own, your speed goal | words of the N most common, the hard ones more often | your speed against the goal | rounds at the goal: more words, or a higher goal |

Every number below is in `internal/config/config.go`; the names in brackets are its fields.

## Basics

No model. A step shows keys of one row and finger; five lines of them finish the step. It ends in Learn.

## Learn: accuracy

**What it knows.** For each letter, whether each of its last 100 presses was right (`AccWindow`).

**The number.** A letter's accuracy is the right presses among those, with 3 imaginary misses added (`AccPrior`), so a letter typed a few times cannot read as perfect:

    accuracy = right / (presses + 3)

**The mark.** You pick it at the ring under the text: 85, 90 or 95 % (`Masteries`, 90 by default). The slip line is 5 points under it.

**Which letter the round leans on** (`FocusLetter`), in this order:

1. the letter you picked on Learn's line, while it is open;
2. an older letter that slipped under the slip line, the lowest first, until it is back at the mark;
3. the newest letter.

**Which words come.** Only words of the open letters. A round is 30 words, sent 6 at a time (`PortionWords`, `RoundPortions`), so each next portion already knows how the last one went.

- A word's weight grows with the mean difficulty of its letters, where a letter's difficulty is `1 − accuracy` (`Temperature` 0.1 sets how sharply).
- Words with the letter in focus are tried first.
- Common words first: the 200 most common at full weight, each 200 ranks further at half of it (`RankStart`, `RankStep`, `RankPenalty`).
- No word twice in a row; a word seen in the last 24 weighs 0.3 of itself per time seen, and comes at most twice (`RecentWords`, `RepeatPenalty`, `MaxRepeats`).
- Up to 2 words you mistyped come back in the next portion (`RetryWords`).
- Words with your weak pairs or on your weak finger weigh more, as in Reinforce (below).
- A letter not typed for 5 days comes back into the words (`Time.Forget`).

**When the next letter opens** (`NextUnlocked`): the newest letter is at the mark, and no open letter is under the slip line.

**What you get.** Open letters out of all, each with its accuracy; in the stats, the accuracy round by round against the minimum, each key's accuracy on the keyboard, and the letters opened, each with the rounds it took. With every letter open, Learn's last card offers Reinforce.

## Reinforce: speed

Every letter is open. The accuracy rules are off; a letter's difficulty is now mistakes and time together.

**What it knows.**

- Each letter's difficulty: 0.6 of its mistake rate (against 25 %) plus 0.4 of its time (from your goal's time per key up to 1000 ms), both as running averages (`ErrorWeight`, `SpeedWeight`, `MaxErrorRate`, `SlowMs`).
- Your 3 weak pairs: the letter pairs slower than your average pair over the last 20 rounds, with at least 15 presses each; a mistake counts as 1000 ms (`Levels.Weak*`).
- Your weak finger: one that does worse than your own average (`Profile`).
- The words you own: typed clean and no slower than your usual word in 3 different rounds (`Owned`).

**Which words come.** Words of the word level you are at: the 200, 500, 1000 … 25 000 most common (`WordLevels`). A word's weight is the mean difficulty of its letters, then:

| The word | Weighs |
|---|---|
| holds one of your weak pairs | × 9 for each (`PairBoost` 8) |
| has 30 % or more of its letters on your weak finger | × 3 (`FingerShare`, `FingerBoost`) |
| is one you own | × 0.3 (`OwnedPenalty`) |

**The round** is a choice of what its words are:

| Round | Words | Length |
|---|---|---|
| Standard | as above | 30 words |
| Weak spots | words with your weak pairs and weak finger, almost only them (× 51, `WeakBoost`) | 30 words |
| Sprint | words you own, almost only them (× 51) | 15, 30 or 60 seconds, picked under the text (`SprintSeconds`); each length keeps its own best |

**The difficulty** is a choice of its own, over any round: how hard a mistake is taken (`Difficulties`).

| Difficulty | The round ends |
|---|---|
| Normal | at its length |
| Expert | at the 3rd mistake |
| Master | at the first mistake |

A round its difficulty ended early is saved and counted in your time, but is no record and moves no level.

**The word level** follows your Standard rounds (`Levels`). A round passes at 96 % accuracy or more and at your speed goal or faster; it fails under 92 % or under 0.9 of the goal. 3 passes in a row move you up a level, 2 fails in a row move you down. The first round after a break of 6 hours can pass but cannot fail.

**The speed goal** starts at 30 wpm and steps by 10 up to 200 (`Engine.TargetWPM`, `Laps`). It steps up when your last 3 rounds at the current step each reach 0.9 of the next one. You can also set it by hand.

**What you get.** Your speed against the goal and the word level you are at; after each round, its speed word by word as a line, with the mistakes and the slowest words marked, and the weak pairs it typed, each with its time in the round against its time before; in the stats: the word levels as a line with yours marked, the words of the level you own, the speed round by round against the goal, each key's time on the keyboard against your usual one, and the slowest pairs.

## What time does

- A letter not typed for 5 days returns to the words (`Time.Forget`).
- Three rounds in one sitting, each less accurate than the one before, by 3 points or more in all: the result says you are tired (`Time.Tired*`).
