package main

// The words of the modes, as the app builds them, must beat random words, and
// the gain must come from targeting the weak letters and stumble pairs.

import (
	"testing"

	"typetrain/internal/config"
	"typetrain/tools/sim/sim"
)

const (
	typists = 3
	minGain = 3 // random words need at least this many times the rounds to reach the goal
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

func TestReinforce_AppReachesTheFirstGoalFaster(t *testing.T) {
	t.Parallel()
	cfg, p := config.Default(), sim.Default()
	for seed := int64(1); seed <= typists; seed++ {
		q := p
		q.ReinforceRounds = p.ReinforceRounds / 3
		app, err := sim.RunSpeed(cfg, q, seed, sim.AppWords)
		if err != nil {
			t.Fatal(err)
		}
		if app.First == 0 {
			t.Errorf("typist %d: the app did not reach the first speed goal in %d rounds", seed, q.ReinforceRounds)
			continue
		}
		q.ReinforceRounds = minGain * app.First
		random, err := sim.RunSpeed(cfg, q, seed, sim.RandomWords)
		if err != nil {
			t.Fatal(err)
		}
		t.Logf("typist %d: the app reached the first goal in %d rounds, random words: %d (0 = not in %d)", seed, app.First, random.First, q.ReinforceRounds)
		if random.First != 0 {
			t.Errorf("typist %d: random words reached the first goal in %d rounds, the app in %d: less than %d times more",
				seed, random.First, app.First, minGain)
		}
	}
}

func TestReinforce_ControlLettersStaySlower(t *testing.T) {
	t.Parallel()
	cfg, p := config.Default(), sim.Default()
	seen, hidden := 0.0, 0.0
	for seed := int64(1); seed <= typists; seed++ {
		c, err := sim.RunSpeedControl(cfg, p, seed, sim.AppWords)
		if err != nil {
			t.Fatal(err)
		}
		t.Logf("typist %d: seen %.0f ms, hidden %.0f ms", seed, c.Seen, c.Hidden)
		seen, hidden = seen+c.Seen, hidden+c.Hidden
	}
	if hidden <= seen {
		t.Errorf("the letters the trainer never saw (%.0f ms) are no slower than those it saw (%.0f ms)", hidden/typists, seen/typists)
	}
}

func TestFreetype_NamesTheStumblePairs(t *testing.T) {
	t.Parallel()
	cfg, p := config.Default(), sim.Default()
	p.FreetypeRounds = p.ControlRounds
	middle := sim.Kinds(p)[1].P
	named, right := 0, 0
	for seed := int64(1); seed <= typists; seed++ {
		r, err := sim.RunRhythm(cfg, middle, seed, sim.AppWords, false)
		if err != nil {
			t.Fatal(err)
		}
		named, right = named+r.Named, right+r.Right
	}
	if named == 0 || right < named*9/10 {
		t.Errorf("Freetype named %d pairs, %d of them the typist's stumble pairs", named, right)
	}
}

func TestFreetype_ControlPairsStaySlower(t *testing.T) {
	t.Parallel()
	cfg, p := config.Default(), sim.Default()
	p.FreetypeRounds = p.ControlRounds
	seen, hidden := 0.0, 0.0
	for seed := int64(1); seed <= typists; seed++ {
		r, err := sim.RunRhythm(cfg, p, seed, sim.AppWords, true)
		if err != nil {
			t.Fatal(err)
		}
		t.Logf("typist %d: seen %.0f ms, hidden %.0f ms left", seed, r.Seen, r.Hidden)
		seen, hidden = seen+r.Seen, hidden+r.Hidden
	}
	if hidden <= seen {
		t.Errorf("the pairs the trainer never saw (%.0f ms) are no slower than those it saw (%.0f ms)", hidden/typists, seen/typists)
	}
}
