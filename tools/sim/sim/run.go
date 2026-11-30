package sim

import (
	"cmp"
	"math/rand"
	"slices"
	"strings"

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
		q.ErrMin, q.ErrMax, q.TimeMin, q.TimeMax = errMin, errMax, timeMin, timeMax
		q.LearnRate, q.PairRate = learn, learn
		return q
	}
	return []Kind{
		{"beginner", p},
		{"middle", kind(0.04, 0.08, 250, 450, p.LearnRate)},
		{"fast, steady", kind(0.02, 0.04, 120, 250, 0)},
	}
}

// SlowPairs is the fast, steady typist who still learns their stumble pairs,
// SlowPairRate per press: Freetype's extra row.
func SlowPairs(p Params) Kind {
	k := Kinds(p)[2]
	k.Name, k.P.PairRate = "fast, steady, learns pairs slowly", p.SlowPairRate
	return k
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
		t.Weaken(seen[i], p.ControlErr, 0, false)
		t.Weaken(hidden[i], p.ControlErr, 0, true)
	}
	out := Control{Before: p.ControlErr}
	for out.Rounds < p.MaxRounds && app.Open() < len(letters) {
		if err := app.Round(t, from, rng); err != nil {
			return out, err
		}
		out.Rounds++
	}
	out.Seen, out.Hidden, out.Others = mean(t.Err, seen), mean(t.Err, hidden), mean(t.Err, others(letters, seen, hidden))
	return out, nil
}

// Speed is where ReinforceRounds rounds of Reinforce leave a typist.
type Speed struct {
	First int     // rounds to master every letter at the first speed goal; 0 for not reached
	Step  int     // the speed goal step then, 0..
	Level int     // the word level then, 1..
	WPM   float64 // the typist's own speed then, from the mean time per letter
}

// RunSpeed types Reinforce rounds from the first one, every letter open.
func RunSpeed(cfg config.Config, p Params, seed int64, from Words) (Speed, error) {
	app, t, rng, err := start(cfg, p, seed)
	if err != nil {
		return Speed{}, err
	}
	out := Speed{}
	for r := 1; r <= p.ReinforceRounds; r++ {
		if err := app.ReinforceRound(t, from, rng); err != nil {
			return out, err
		}
		if out.First == 0 && app.Step() > 0 {
			out.First = r
		}
	}
	out.Step, out.Level = app.Step(), app.Level()
	out.WPM = 12000 / mean(t.Ms, app.Letters())
	return out, nil
}

// SpeedControl is the control group of Reinforce: ControlLetters slow
// letters whose presses the trainer gets at the round's mean time, and as
// many equally slow letters next to them that it sees as they are; the time
// per press of each group after ControlRounds rounds.
type SpeedControl struct {
	Seen, Hidden, Others float64
}

func RunSpeedControl(cfg config.Config, p Params, seed int64, from Words) (SpeedControl, error) {
	app, t, rng, err := start(cfg, p, seed)
	if err != nil {
		return SpeedControl{}, err
	}
	letters := app.Letters()
	seen, hidden := controlPairs(letters, 0, p.ControlLetters, rng)
	for i := range seen {
		t.Weaken(seen[i], t.Err(seen[i]), p.ControlMs, false)
		t.Weaken(hidden[i], t.Err(hidden[i]), p.ControlMs, true)
	}
	for range p.ControlRounds {
		if err := app.ReinforceRound(t, from, rng); err != nil {
			return SpeedControl{}, err
		}
	}
	return SpeedControl{Seen: mean(t.Ms, seen), Hidden: mean(t.Ms, hidden), Others: mean(t.Ms, others(letters, seen, hidden))}, nil
}

func others(letters []string, groups ...[]string) []string {
	in := map[string]bool{}
	for _, g := range groups {
		for _, c := range g {
			in[c] = true
		}
	}
	var out []string
	for _, c := range letters {
		if !in[c] {
			out = append(out, c)
		}
	}
	return out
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

func mean(of func(string) float64, letters []string) float64 {
	if len(letters) == 0 {
		return 0
	}
	sum := 0.0
	for _, c := range letters {
		sum += of(c)
	}
	return sum / float64(len(letters))
}

// Rhythm is where Freetype rounds leave a typist with stumble pairs.
type Rhythm struct {
	Start, End   float64 // the median consistency of the first and the last Window rounds, %
	List         int     // the word list at the end
	Top          int     // rounds to reach the last word list; 0 for not reached
	Named        int     // the pairs Freetype names after ControlRounds rounds
	Right        int     // how many of them the typist stumbles on
	Seen, Hidden float64 // the mean extra time left then on the pairs the trainer sees and on the hidden ones, ms
}

// RunRhythm types FreetypeRounds rounds of Freetype. The typist stumbles on
// StumblePairs pairs drawn among the most common of the first word list, in
// twos next to each other in frequency; with control, one pair of each two
// is hidden.
func RunRhythm(cfg config.Config, p Params, seed int64, from Words, control bool) (Rhythm, error) {
	app, t, rng, err := start(cfg, p, seed)
	if err != nil {
		return Rhythm{}, err
	}
	seen, hidden := controlPairs(commonPairs(app.Corpus()[:app.List()], p.CommonPairs), 0, p.StumblePairs/2, rng)
	for i := range seen {
		t.Stumble(seen[i], p.StumbleMs, false)
		t.Stumble(hidden[i], p.StumbleMs, control)
	}
	all := append(slices.Clone(seen), hidden...)
	out := Rhythm{}
	var cons []float64
	for r := 1; r <= p.FreetypeRounds; r++ {
		c, err := app.FreetypeRound(t, from, rng)
		if err != nil {
			return Rhythm{}, err
		}
		if c != nil {
			cons = append(cons, *c)
		}
		if out.Top == 0 && app.List() == cfg.Freetype.Lists[len(cfg.Freetype.Lists)-1] {
			out.Top = r
		}
		if r == p.ControlRounds {
			out.Named = len(app.Stumbles())
			for _, pr := range app.Stumbles() {
				if slices.Contains(all, pr) {
					out.Right++
				}
			}
			out.Seen, out.Hidden = mean(t.Delay, seen), mean(t.Delay, hidden)
			if !control {
				out.Seen = mean(t.Delay, all)
				out.Hidden = out.Seen
			}
		}
	}
	out.List = app.List()
	if w := min(p.Window, len(cons)); w > 0 {
		out.Start, out.End = medianOf(cons[:w]), medianOf(cons[len(cons)-w:])
	}
	return out, nil
}

// commonPairs is the n pairs of letters most common inside the words, the
// most common first.
func commonPairs(words []string, n int) []string {
	count := map[string]int{}
	for _, w := range words {
		r := []rune(w)
		for i := 1; i < len(r); i++ {
			count[string(r[i-1:i+1])]++
		}
	}
	pairs := make([]string, 0, len(count))
	for pr := range count {
		pairs = append(pairs, pr)
	}
	slices.SortFunc(pairs, func(a, b string) int { return cmp.Or(count[b]-count[a], strings.Compare(a, b)) })
	return pairs[:min(n, len(pairs))]
}

func medianOf(v []float64) float64 {
	v = slices.Clone(v)
	slices.Sort(v)
	if n := len(v); n%2 == 0 {
		return (v[n/2-1] + v[n/2]) / 2
	}
	return v[len(v)/2]
}
