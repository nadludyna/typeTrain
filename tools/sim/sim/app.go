package sim

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"math/rand"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"

	"typetrain/internal/config"
	"typetrain/internal/engine"
	"typetrain/internal/modes/freetype"
	"typetrain/internal/modes/learn"
	"typetrain/internal/modes/reinforce"
	"typetrain/internal/storage"
	"typetrain/internal/trainer"
)

// recentWords is how many of the round's last words the page sends with a
// portion request (Round.recent in web/src/core/round.ts).
const recentWords = 40

// Words is where a round's words come from.
type Words int

const (
	AppWords    Words = iota // the app's portions, built from what it knows of the typist
	RandomWords              // words of the open letters or the word level, drawn at random
)

func (w Words) String() string {
	if w == RandomWords {
		return "random words"
	}
	return "the app"
}

// App is the three modes as one typist's browser sees them: the app's own
// handlers and settings, over a store in memory.
type App struct {
	h      http.Handler
	t      *trainer.Trainer
	corpus []string // every word, the most common first
	words  int      // a round's words
	open   int      // Learn's open letters
	level  int      // Reinforce's word level, 1..
	step   int      // Reinforce's speed goal step
	list   int      // Freetype's word list: the n most common words
	pairs  []string // Freetype's stumble pairs, as its stats name them
	weak   string   // the weak finger Reinforce's stats name
	slow   []string // the slow pairs Reinforce's stats name
	sent   int
}

func NewApp(cfg config.Config, seed int64) (*App, error) {
	words, err := trainer.LoadWords(cfg, seed)
	if err != nil {
		return nil, err
	}
	corpus, _, err := trainer.Corpus(cfg)
	if err != nil {
		return nil, err
	}
	// a simulated typist sends hundreds of rounds a second, far past what the
	// limits allow a person: they guard the server, not the trainer
	cfg.Limits = config.Limits{}
	t := trainer.New(cfg, storage.NewMemoryStore(), words)
	mux := http.NewServeMux()
	learn.Register(mux, t)
	reinforce.Register(mux, t)
	freetype.Register(mux, t)
	return &App{h: mux, t: t, corpus: corpus, words: cfg.Engine.RoundPortions * cfg.Engine.PortionWords,
		open: words.Gen.Clamp(0), level: cfg.Levels.LevelStart, list: cfg.Freetype.Lists[0]}, nil
}

// Fingers is the letters each finger presses, in the order Learn opens them.
func (a *App) Fingers() map[string][]string {
	out := map[string][]string{}
	for _, c := range a.Letters() {
		if at, ok := a.t.Words.Places[c]; ok {
			out[at.Finger] = append(out[at.Finger], c)
		}
	}
	return out
}

// WeakFinger is the weak finger Reinforce's stats named after the last round,
// "" for none.
func (a *App) WeakFinger() string { return a.weak }

// SlowPairs is the slow pairs Reinforce's stats named after the last round.
func (a *App) SlowPairs() []string { return a.slow }

// NextReinforce is the words the next Reinforce round starts with, and why
// each came ("" for a word that came by itself), as the app answers the
// round's first request.
func (a *App) NextReinforce() (words, why []string, err error) {
	var got trainer.Portions
	req := trainer.PortionRequest{Round: fmt.Sprintf("sim-%d", a.sent+1), Start: true, Level: a.level}
	if err := a.post("/api/reinforce/portion", req, &got); err != nil {
		return nil, nil, err
	}
	for _, p := range got.Portions {
		words = append(words, p.Words...)
		for i := range p.Words {
			w := ""
			if i < len(p.Why) {
				w = p.Why[i]
			}
			why = append(why, w)
		}
	}
	return words, why, nil
}

// Corpus is every word, the most common first.
func (a *App) Corpus() []string { return a.corpus }

// List is Freetype's word list: the n most common words.
func (a *App) List() int { return a.list }

// Stumbles is the pairs Freetype names as the typist's stumble pairs after
// the last round.
func (a *App) Stumbles() []string { return a.pairs }

// Letters is every letter in the order Learn opens them.
func (a *App) Letters() []string { return a.t.Words.Gen.Order() }

// Open is how many letters Learn has open.
func (a *App) Open() int { return a.open }

// Level is Reinforce's word level, 1..
func (a *App) Level() int { return a.level }

// Step is Reinforce's speed goal step, 0..
func (a *App) Step() int { return a.step }

// Round types one Learn round and sends it, as the page does.
func (a *App) Round(t *Typist, from Words, rng *rand.Rand) error {
	res, err := a.typeRound(t, from, rng, "learn", a.t.Words.Gen.Words(a.open))
	if err != nil {
		return err
	}
	var out learn.Result
	if err := a.post("/api/learn/results", res, &out); err != nil {
		return err
	}
	a.open = out.Unlocked
	return nil
}

// ReinforceRound types one usual Reinforce round at the word level and sends
// it; then the word level follows the rounds, as on the page.
func (a *App) ReinforceRound(t *Typist, from Words, rng *rand.Rand) error {
	res, err := a.typeRound(t, from, rng, "reinforce", a.t.Words.Levels[a.level-1].Words(len(a.Letters())))
	if err != nil {
		return err
	}
	res.Level = a.level
	var out reinforce.Result
	if err := a.post("/api/reinforce/results", res, &out); err != nil {
		return err
	}
	if out.NewGoal > 0 {
		a.step++
	}
	var st reinforce.Stats
	if err := a.get("/api/reinforce/stats", &st); err != nil {
		return err
	}
	if st.Standing.Moved != 0 {
		a.level = st.Standing.Level
	}
	a.weak, a.slow = st.Profile.Weak, a.slow[:0]
	for _, x := range st.Pairs {
		a.slow = append(a.slow, x.Pair)
	}
	return nil
}

// FreetypeRound types one usual Freetype round of the word list and sends it,
// with the presses in each full second; then the word list follows the
// rounds, as on the page. It is the round's consistency, nil for none.
func (a *App) FreetypeRound(t *Typist, from Words, rng *rand.Rand) (*float64, error) {
	a.sent++
	id := fmt.Sprintf("sim-%d", a.sent)
	var words []string
	if from == RandomWords {
		words = pick(a.corpus[:min(a.list, len(a.corpus))], a.words, rng)
	} else {
		var got freetype.Portions
		req := freetype.PortionRequest{Start: true, Words: a.words, List: a.list}
		if err := a.post("/api/freetype/portion", req, &got); err != nil {
			return nil, err
		}
		for _, p := range got.Portions {
			words = append(words, p.Words...)
		}
	}
	keys := t.Seen(t.Type(strings.Join(words, " ")))
	keys[0].Ms = 0
	res := trainer.Result{ID: id, Keys: keys, Chars: len(keys), Length: fmt.Sprintf("words-%d", a.words),
		List: a.list, PerSecond: perSecond(keys)}
	res.WPM, res.Accuracy = score(keys)
	var out freetype.Result
	if err := a.post("/api/freetype/results", res, &out); err != nil {
		return nil, err
	}
	var st freetype.Stats
	if err := a.get("/api/freetype/stats?list="+strconv.Itoa(a.list), &st); err != nil {
		return nil, err
	}
	if st.Standing.Moved != 0 {
		a.list = st.Lists[st.Standing.Level-1]
	}
	a.pairs = a.pairs[:0]
	for _, x := range st.Rhythm.Pairs {
		a.pairs = append(a.pairs, x.Pair)
	}
	return out.Consistency, nil
}

// perSecond is the presses in each full second from the first press, as the
// page counts them (Round.seconds in web/src/core/round.ts).
func perSecond(keys []engine.Sample) []int {
	at := make([]float64, len(keys))
	sum := 0.0
	for i, k := range keys {
		sum += k.Ms
		at[i] = sum
	}
	out := make([]int, int(sum/1000))
	for _, ms := range at {
		if s := int(ms / 1000); s < len(out) {
			out[s]++
		}
	}
	return out
}

// typeRound types a round, from the app's portions of mode or random words
// of cands, and is the result as the page sends it.
func (a *App) typeRound(t *Typist, from Words, rng *rand.Rand, mode string, cands []string) (trainer.Result, error) {
	a.sent++
	id := fmt.Sprintf("sim-%d", a.sent)
	var keys []engine.Sample
	if from == RandomWords {
		keys = t.Type(strings.Join(pick(cands, a.words, rng), " "))
	} else {
		var err error
		if keys, err = a.portions(t, id, mode); err != nil {
			return trainer.Result{}, err
		}
	}
	keys = t.Seen(keys)
	keys[0].Ms = 0
	res := trainer.Result{ID: id, Keys: keys, Chars: len(keys), Length: fmt.Sprintf("words-%d", a.words)}
	res.WPM, res.Accuracy = score(keys)
	return res, nil
}

// portions types the app's portions, asking for the next one after each
// typed, with the words typed with a mistake, until the round has its words.
func (a *App) portions(t *Typist, id, mode string) ([]engine.Sample, error) {
	path := "/api/" + mode + "/portion"
	level := 0
	if mode == "reinforce" {
		level = a.level
	}
	var got trainer.Portions
	if err := a.post(path, trainer.PortionRequest{Round: id, Start: true, Level: level}, &got); err != nil {
		return nil, err
	}
	pors, received := got.Portions, len(got.Portions)
	var loaded []string
	for _, p := range pors {
		loaded = append(loaded, p.Words...)
	}
	var keys []engine.Sample
	for i := 0; i < len(pors); i++ {
		text := strings.Join(pors[i].Words, " ")
		if i > 0 {
			text = " " + text
		}
		typed := t.Type(text)
		keys = append(keys, typed...)
		if len(loaded) >= a.words {
			continue
		}
		req := trainer.PortionRequest{Round: id, Index: i + 1, Ack: received, Level: level,
			Recent: loaded[max(0, len(loaded)-recentWords):], Retry: mistyped(pors[i].Words, t.Seen(typed))}
		got = trainer.Portions{}
		if err := a.post(path, req, &got); err != nil {
			return nil, err
		}
		pors, received = append(pors, got.Portions...), received+len(got.Portions)
		for _, p := range got.Portions {
			loaded = append(loaded, p.Words...)
		}
	}
	return keys, nil
}

func (a *App) post(path string, in, out any) error {
	body, err := json.Marshal(in)
	if err != nil {
		return err
	}
	return a.do(httptest.NewRequest(http.MethodPost, path, bytes.NewReader(body)), out)
}

func (a *App) get(path string, out any) error {
	return a.do(httptest.NewRequest(http.MethodGet, path, nil), out)
}

func (a *App) do(r *http.Request, out any) error {
	w := httptest.NewRecorder()
	a.h.ServeHTTP(w, r)
	if w.Code != http.StatusOK {
		body, _ := io.ReadAll(w.Body)
		return fmt.Errorf("%s %s: %d %s", r.Method, r.URL.Path, w.Code, strings.TrimSpace(string(body)))
	}
	return json.Unmarshal(w.Body.Bytes(), out)
}

// mistyped is the words with a mistake in their presses; the presses may
// start with the space before the first word.
func mistyped(words []string, presses []engine.Sample) []string {
	if len(presses) > 0 && presses[0].Char == " " {
		presses = presses[1:]
	}
	var out []string
	i := 0
	for _, w := range words {
		n := len([]rune(w))
		for _, s := range presses[min(i, len(presses)):min(i+n, len(presses))] {
			if s.Errors > 0 {
				out = append(out, w)
				break
			}
		}
		i += n + 1
	}
	return out
}

// score is the round's speed in words per minute and its accuracy in %.
func score(keys []engine.Sample) (wpm, accuracy float64) {
	ms, clean := 0.0, 0
	for _, k := range keys {
		ms += k.Ms
		if k.Errors == 0 {
			clean++
		}
	}
	if ms > 0 {
		wpm = min(float64(clean)/5/(ms/60000), 400)
	}
	return wpm, 100 * float64(clean) / float64(len(keys))
}

// pick is n words drawn at random, never the same one twice in a row.
func pick(cands []string, n int, rng *rand.Rand) []string {
	out := make([]string, 0, n)
	for len(out) < n {
		w := cands[rng.Intn(len(cands))]
		if len(out) > 0 && w == out[len(out)-1] && len(cands) > 1 {
			continue
		}
		out = append(out, w)
	}
	return out
}
