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
		ControlMs:      900,

		ReinforceRounds: 300,
		ControlRounds:   30,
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
	ControlErr     float64 // their share of mistakes at the start, in Learn
	ControlMs      float64 // their time per press at the start, in Reinforce

	ReinforceRounds int // Reinforce rounds each typist types
	ControlRounds   int // Reinforce rounds of the control group: later every letter is at the floor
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

// Weaken sets the letter's share of mistakes and, if ms > 0, its time per
// press; hidden, its presses never reach the trainer as they are, so it never
// targets the letter, but the typist still learns it whenever it comes in a
// word.
func (t *Typist) Weaken(c string, err, ms float64, hidden bool) {
	t.err[c] = err
	if ms > 0 {
		t.time[c] = ms
	}
	t.hidden[c] = hidden
}

// Ms is the letter's time per press now.
func (t *Typist) Ms(c string) float64 { return t.time[c] }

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

// Seen is the presses as the trainer gets them: a hidden letter's press is
// clean and takes the mean time of the other letters' presses.
func (t *Typist) Seen(samples []engine.Sample) []engine.Sample {
	ms, n := 0.0, 0
	for _, s := range samples {
		if s.Char != " " && !t.hidden[s.Char] {
			ms, n = ms+s.Ms, n+1
		}
	}
	if n > 0 {
		ms /= float64(n)
	}
	out := make([]engine.Sample, len(samples))
	for i, s := range samples {
		if t.hidden[s.Char] {
			s.Errors, s.Typed, s.Ms = 0, "", ms
		}
		out[i] = s
	}
	return out
}
