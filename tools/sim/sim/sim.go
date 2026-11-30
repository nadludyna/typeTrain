// Package sim simulates typists of known skill to measure how fast the
// modes, as the app builds them, teach them.
package sim

import (
	"math/rand"

	"typetrain/internal/engine"
)

// Default is the simulated typists the results are told for.
func Default() Params {
	return Params{
		ErrMin: 0.03, ErrMax: 0.30,
		TimeMin: 350, TimeMax: 900,
		ErrFloor:  0.01,
		TimeFloor: 200,
		LearnRate: 0.02,
		TimeNoise: 0.25,
		SpaceMs:   250,

		Runs:      20,
		MaxRounds: 1000,

		ControlLetters: 3,
		ControlErr:     0.30,
	}
}

// Params is a kind of typist and how long they are simulated. Each letter
// starts with a share of mistakes and a time per press drawn between the
// bounds, and moves toward the floor by LearnRate with every press of it.
type Params struct {
	ErrMin, ErrMax   float64
	TimeMin, TimeMax float64
	ErrFloor         float64
	TimeFloor        float64
	LearnRate        float64
	TimeNoise        float64 // a press takes the letter's time ± this share
	SpaceMs          float64

	Runs      int // typists per table row
	MaxRounds int // a typist who has not reached the goal by then is stuck

	ControlLetters int     // weak letters the trainer never sees, and as many it does
	ControlErr     float64 // their share of mistakes at the start
}

type Typist struct {
	err    map[string]float64
	time   map[string]float64
	hidden map[string]bool
	rng    *rand.Rand
	p      Params
}

func NewTypist(letters []string, p Params, rng *rand.Rand) *Typist {
	t := &Typist{err: map[string]float64{}, time: map[string]float64{}, hidden: map[string]bool{}, rng: rng, p: p}
	for _, c := range letters {
		t.err[c] = p.ErrMin + rng.Float64()*(p.ErrMax-p.ErrMin)
		t.time[c] = p.TimeMin + rng.Float64()*(p.TimeMax-p.TimeMin)
	}
	return t
}

// Err is the letter's share of mistakes now.
func (t *Typist) Err(c string) float64 { return t.err[c] }

// Weaken sets the letter's share of mistakes; hidden, its mistakes never
// reach the trainer, so it never targets the letter, but the typist still
// learns it whenever it comes in a word.
func (t *Typist) Weaken(c string, err float64, hidden bool) {
	t.err[c] = err
	t.hidden[c] = hidden
}

// Type is the presses of a text, as the browser sends them: spaces included.
func (t *Typist) Type(text string) []engine.Sample {
	var out []engine.Sample
	for _, r := range text {
		c := string(r)
		smp := engine.Sample{Char: c}
		if r == ' ' {
			smp.Ms = t.p.SpaceMs
		} else {
			if t.rng.Float64() < t.err[c] {
				smp.Errors = 1
			}
			smp.Ms = t.time[c] * (1 + t.p.TimeNoise*(2*t.rng.Float64()-1))
			t.err[c] = t.p.ErrFloor + (t.err[c]-t.p.ErrFloor)*(1-t.p.LearnRate)
			t.time[c] = t.p.TimeFloor + (t.time[c]-t.p.TimeFloor)*(1-t.p.LearnRate)
		}
		out = append(out, smp)
	}
	return out
}

// Seen is the presses as the trainer gets them: a hidden letter's mistakes
// are gone.
func (t *Typist) Seen(samples []engine.Sample) []engine.Sample {
	out := make([]engine.Sample, len(samples))
	for i, s := range samples {
		if t.hidden[s.Char] {
			s.Errors, s.Typed = 0, ""
		}
		out[i] = s
	}
	return out
}
