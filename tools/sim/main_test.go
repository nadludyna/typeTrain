package main

// Learn's words, as the app builds them, must beat random open words, and
// the gain must come from targeting the weak letters.

import (
	"testing"

	"typetrain/internal/config"
	"typetrain/tools/sim/sim"
)

const (
	typists = 3
	minGain = 3 // random words need at least this many times the rounds to open every letter
)

func TestLearn_AppBeatsRandom(t *testing.T) {
	t.Parallel()
	cfg, p := config.Default(), sim.Default()
	for seed := int64(1); seed <= typists; seed++ {
		app, err := sim.RunUnlock(cfg, p, seed, sim.AppWords)
		if err != nil {
			t.Fatal(err)
		}
		if app.All == 0 {
			t.Errorf("typist %d: the app did not open every letter in %d rounds", seed, p.MaxRounds)
			continue
		}
		q := p
		q.MaxRounds = minGain * app.All
		random, err := sim.RunUnlock(cfg, q, seed, sim.RandomWords)
		if err != nil {
			t.Fatal(err)
		}
		t.Logf("typist %d: the app opened every letter in %d rounds, random words: %d (0 = not in %d)", seed, app.All, random.All, q.MaxRounds)
		if random.All != 0 {
			t.Errorf("typist %d: random words opened every letter in %d rounds, the app in %d: less than %d times more",
				seed, random.All, app.All, minGain)
		}
	}
}

func TestLearn_ControlLettersStayWeaker(t *testing.T) {
	t.Parallel()
	cfg, p := config.Default(), sim.Default()
	seen, hidden := 0.0, 0.0
	for seed := int64(1); seed <= typists; seed++ {
		c, err := sim.RunControl(cfg, p, seed, sim.AppWords)
		if err != nil {
			t.Fatal(err)
		}
		t.Logf("typist %d, %d rounds: seen %.3f, hidden %.3f", seed, c.Rounds, c.Seen, c.Hidden)
		seen, hidden = seen+c.Seen, hidden+c.Hidden
	}
	// One typist can have a common letter hidden, practised enough without
	// targeting; the claim is about the mean.
	if hidden < 2*seen {
		t.Errorf("the letters the trainer never saw (%.3f) are not twice as weak as those it saw (%.3f)", hidden/typists, seen/typists)
	}
}
