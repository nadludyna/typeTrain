package sim

import (
	"math/rand"

	"typetrain/internal/config"
)

// Kind is a kind of typist the tables are told for.
type Kind struct {
	Name string
	P    Params
}

// Kinds is a beginner who learns as they type, a middle typist, and a fast
// one who no longer gets better.
func Kinds(p Params) []Kind {
	kind := func(errMin, errMax, timeMin, timeMax, learn float64) Params {
		q := p
		q.ErrMin, q.ErrMax, q.TimeMin, q.TimeMax, q.LearnRate = errMin, errMax, timeMin, timeMax, learn
		return q
	}
	return []Kind{
		{"beginner", p},
		{"middle", kind(0.04, 0.08, 250, 450, p.LearnRate)},
		{"fast, steady", kind(0.02, 0.04, 120, 250, 0)},
	}
}

// Unlock is how many Learn rounds a typist needed to open half the letters
// and all of them; 0 for one not reached in MaxRounds.
type Unlock struct {
	Half, All int
}

// RunUnlock types Learn rounds until every letter is open.
func RunUnlock(cfg config.Config, p Params, seed int64, from Words) (Unlock, error) {
	app, t, rng, err := start(cfg, p, seed)
	if err != nil {
		return Unlock{}, err
	}
	n, out := len(app.Letters()), Unlock{}
	for r := 1; r <= p.MaxRounds && out.All == 0; r++ {
		if err := app.Round(t, from, rng); err != nil {
			return out, err
		}
		if out.Half == 0 && app.Open() >= (n+1)/2 {
			out.Half = r
		}
		if app.Open() == n {
			out.All = r
		}
	}
	return out, nil
}

// Control is the control group of one typist: ControlLetters weak letters
// whose mistakes the trainer never sees, and as many equally weak letters
// next to them in the order that it does see. Both are measured when every
// letter is open, or after MaxRounds.
type Control struct {
	Rounds         int
	Seen, Hidden   float64 // mean share of mistakes of each group then
	Others, Before float64 // of the other letters then, and of both groups at the start
}

func RunControl(cfg config.Config, p Params, seed int64, from Words) (Control, error) {
	app, t, rng, err := start(cfg, p, seed)
	if err != nil {
		return Control{}, err
	}
	letters := app.Letters()
	seen, hidden := controlPairs(letters, app.Open(), p.ControlLetters, rng)
	for i := range seen {
		t.Weaken(seen[i], p.ControlErr, false)
		t.Weaken(hidden[i], p.ControlErr, true)
	}
	out := Control{Before: p.ControlErr}
	for out.Rounds < p.MaxRounds && app.Open() < len(letters) {
		if err := app.Round(t, from, rng); err != nil {
			return out, err
		}
		out.Rounds++
	}
	group := map[string]bool{}
	for _, c := range append(seen, hidden...) {
		group[c] = true
	}
	var others []string
	for _, c := range letters {
		if !group[c] {
			others = append(others, c)
		}
	}
	out.Seen, out.Hidden, out.Others = meanErr(t, seen), meanErr(t, hidden), meanErr(t, others)
	return out, nil
}

func start(cfg config.Config, p Params, seed int64) (*App, *Typist, *rand.Rand, error) {
	app, err := NewApp(cfg, seed)
	if err != nil {
		return nil, nil, nil, err
	}
	return app, NewTypist(app.Letters(), p, rand.New(rand.NewSource(seed))), rand.New(rand.NewSource(seed + 1)), nil
}

// controlPairs draws n pairs of letters next to each other in the order,
// among those not open at the start, so each pair opens at about the same
// time and is about as common; a coin decides which one of a pair is hidden.
func controlPairs(letters []string, open, n int, rng *rand.Rand) (seen, hidden []string) {
	var firsts []int
	for i := open; i+1 < len(letters); i += 2 {
		firsts = append(firsts, i)
	}
	rng.Shuffle(len(firsts), func(i, j int) { firsts[i], firsts[j] = firsts[j], firsts[i] })
	for _, i := range firsts[:min(n, len(firsts))] {
		a, b := letters[i], letters[i+1]
		if rng.Intn(2) == 0 {
			a, b = b, a
		}
		seen, hidden = append(seen, a), append(hidden, b)
	}
	return seen, hidden
}

func meanErr(t *Typist, letters []string) float64 {
	if len(letters) == 0 {
		return 0
	}
	sum := 0.0
	for _, c := range letters {
		sum += t.Err(c)
	}
	return sum / float64(len(letters))
}
