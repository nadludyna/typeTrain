package sim

import (
	"math/rand"
	"slices"
	"strings"
	"testing"

	"typetrain/internal/config"
	"typetrain/internal/engine"
)

func typist(letters ...string) *Typist {
	return NewTypist(letters, Default(), rand.New(rand.NewSource(1)))
}

func TestTypist_TypesSpacesAndTimesEveryPress(t *testing.T) {
	s := typist("a", "b").Type("ab ba")
	if len(s) != 5 || s[2].Char != " " {
		t.Fatalf("want the 5 presses with the space, got %+v", s)
	}
	for _, smp := range s {
		if smp.Ms <= 0 {
			t.Errorf("every press is timed: %+v", smp)
		}
	}
}

func TestTypist_PracticeLowersMistakes(t *testing.T) {
	ty := typist("a", "b")
	a, b := ty.Err("a"), ty.Err("b")
	ty.Type(strings.Repeat("a", 200))
	if ty.Err("a") >= a/2 || ty.Err("b") != b {
		t.Errorf("200 presses of a: a %.3f → %.3f, b %.3f → %.3f", a, ty.Err("a"), b, ty.Err("b"))
	}
}

func TestTypist_SeenHidesTheHiddenLettersMistakes(t *testing.T) {
	ty := typist("a", "b")
	ty.Weaken("a", 1, 0, true)
	ty.Weaken("b", 1, 0, false)
	in := []engine.Sample{{Char: "a", Errors: 1, Typed: "s"}, {Char: "b", Errors: 1, Typed: "v"}}
	got := ty.Seen(in)
	if got[0].Errors != 0 || got[0].Typed != "" || got[1].Errors != 1 {
		t.Errorf("want a clean and b as typed, got %+v", got)
	}
	if in[0].Errors != 1 {
		t.Error("Seen must not change its input")
	}
}

func TestMistyped_SkipsTheLeadingSpace(t *testing.T) {
	presses := []engine.Sample{{Char: " "}, {Char: "a"}, {Char: "b", Errors: 1}, {Char: " "}, {Char: "c"}, {Char: " "}, {Char: "d", Errors: 2}}
	if got := mistyped([]string{"ab", "c", "d"}, presses); !slices.Equal(got, []string{"ab", "d"}) {
		t.Errorf("got %v", got)
	}
	if got := mistyped([]string{"ab"}, nil); got != nil {
		t.Errorf("no presses, got %v", got)
	}
}

func TestControlPairs_NextToEachOtherAfterTheOpenLetters(t *testing.T) {
	letters := strings.Split("abcdefghij", "")
	seen, hidden := controlPairs(letters, 4, 2, rand.New(rand.NewSource(1)))
	if len(seen) != 2 || len(hidden) != 2 {
		t.Fatalf("want 2 pairs, got %v %v", seen, hidden)
	}
	used := map[string]bool{}
	for i := range seen {
		a, b := slices.Index(letters, seen[i]), slices.Index(letters, hidden[i])
		if a < 4 || b < 4 || a-b != 1 && b-a != 1 {
			t.Errorf("pair %s %s: not next to each other after the open letters", seen[i], hidden[i])
		}
		if used[seen[i]] || used[hidden[i]] {
			t.Errorf("letter used twice: %v %v", seen, hidden)
		}
		used[seen[i]], used[hidden[i]] = true, true
	}
	if s, h := controlPairs(letters, 9, 3, rand.New(rand.NewSource(1))); len(s) != 0 || len(h) != 0 {
		t.Errorf("no pair fits after 9 open letters, got %v %v", s, h)
	}
}

func TestApp_RoundsOpenLetters(t *testing.T) {
	for _, from := range []Words{AppWords, RandomWords} {
		t.Run(from.String(), func(t *testing.T) {
			p := Default()
			p.ErrMin, p.ErrMax, p.LearnRate = 0.01, 0.02, 0
			app, ty, rng, err := start(config.Default(), p, 1)
			if err != nil {
				t.Fatal(err)
			}
			before := app.Open()
			for range 5 {
				if err := app.Round(ty, from, rng); err != nil {
					t.Fatal(err)
				}
			}
			if app.Open() <= before {
				t.Errorf("a typist at 99%% opened nothing in 5 rounds: %d letters", app.Open())
			}
		})
	}
}

func TestApp_ReinforceRoundsRaiseTheWordLevel(t *testing.T) {
	for _, from := range []Words{AppWords, RandomWords} {
		t.Run(from.String(), func(t *testing.T) {
			p := Default()
			p.ErrMin, p.ErrMax, p.TimeMin, p.TimeMax, p.LearnRate = 0.01, 0.02, 150, 200, 0
			app, ty, rng, err := start(config.Default(), p, 1)
			if err != nil {
				t.Fatal(err)
			}
			for range 10 {
				if err := app.ReinforceRound(ty, from, rng); err != nil {
					t.Fatal(err)
				}
			}
			if app.Level() <= config.Default().Levels.LevelStart {
				t.Errorf("a typist at 99%% and 60+ wpm stayed at word level %d after 10 rounds", app.Level())
			}
		})
	}
}
