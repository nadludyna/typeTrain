package sim

import (
	"bytes"
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"net/http/httptest"
	"strings"

	"typetrain/internal/config"
	"typetrain/internal/engine"
	"typetrain/internal/modes/learn"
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
	RandomWords              // words of the open letters, drawn at random
)

func (w Words) String() string {
	if w == RandomWords {
		return "random words"
	}
	return "the app"
}

// App is Learn as one typist's browser sees it: the app's own handlers and
// settings, over a store in memory.
type App struct {
	h     http.Handler
	t     *trainer.Trainer
	words int // a round's words
	open  int
	sent  int
}

func NewApp(cfg config.Config, seed int64) (*App, error) {
	words, err := trainer.LoadWords(cfg, seed)
	if err != nil {
		return nil, err
	}
	t := trainer.New(cfg, storage.NewMemoryStore(), words)
	mux := http.NewServeMux()
	learn.Register(mux, t)
	return &App{h: mux, t: t, words: cfg.Engine.RoundPortions * cfg.Engine.PortionWords, open: words.Gen.Clamp(0)}, nil
}

// Letters is every letter in the order Learn opens them.
func (a *App) Letters() []string { return a.t.Words.Gen.Order() }

// Open is how many letters are open.
func (a *App) Open() int { return a.open }

// Round types one Learn round and sends it, as the page does.
func (a *App) Round(t *Typist, from Words, rng *rand.Rand) error {
	a.sent++
	id := fmt.Sprintf("sim-%d", a.sent)
	var keys []engine.Sample
	if from == RandomWords {
		keys = t.Type(strings.Join(pick(a.t.Words.Gen.Words(a.open), a.words, rng), " "))
	} else {
		var err error
		if keys, err = a.portions(t, id); err != nil {
			return err
		}
	}
	keys = t.Seen(keys)
	keys[0].Ms = 0
	res := trainer.Result{ID: id, Keys: keys, Chars: len(keys), Length: fmt.Sprintf("words-%d", a.words)}
	res.WPM, res.Accuracy = score(keys)
	var out learn.Result
	if err := a.post("/api/learn/results", res, &out); err != nil {
		return err
	}
	a.open = out.Unlocked
	return nil
}

// portions types the app's portions, asking for the next one after each
// typed, with the words typed with a mistake, until the round has its words.
func (a *App) portions(t *Typist, id string) ([]engine.Sample, error) {
	var got trainer.Portions
	if err := a.post("/api/learn/portion", trainer.PortionRequest{Round: id, Start: true}, &got); err != nil {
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
		req := trainer.PortionRequest{Round: id, Index: i + 1, Ack: received,
			Recent: loaded[max(0, len(loaded)-recentWords):], Retry: mistyped(pors[i].Words, t.Seen(typed))}
		got = trainer.Portions{}
		if err := a.post("/api/learn/portion", req, &got); err != nil {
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
	w := httptest.NewRecorder()
	a.h.ServeHTTP(w, httptest.NewRequest(http.MethodPost, path, bytes.NewReader(body)))
	if w.Code != http.StatusOK {
		return fmt.Errorf("%s: %d %s", path, w.Code, strings.TrimSpace(w.Body.String()))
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
