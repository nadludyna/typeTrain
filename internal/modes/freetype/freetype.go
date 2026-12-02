// Package freetype is what is left of the Freetype mode, merged into
// Reinforce: the route that saves a Freetype round. The page makes no new
// ones, but a round a browser could not save before the merge is still sent
// here (the page's unsaved rounds keep their route), and must be kept.
package freetype

import (
	"net/http"
	"slices"

	"typetrain/internal/storage"
	"typetrain/internal/trainer"
)

type mode struct{ t *trainer.Trainer }

func Register(mux *http.ServeMux, t *trainer.Trainer) {
	m := mode{t}
	mux.HandleFunc("POST /api/freetype/results", t.Route(trainer.Limited(t.Cfg.Limits.Results, m.results)))
}

// lists is the word lists Freetype offered: those the word list is long enough for.
func (m mode) lists() []int {
	out := []int{}
	for _, n := range m.t.Cfg.Freetype.Lists {
		if n <= m.t.Words.Picker.Size() {
			out = append(out, n)
		}
	}
	return out
}

func (m mode) validList(n int) bool { return slices.Contains(m.lists(), n) }

// Result is the round's consistency, null for a round too short for one.
type Result struct {
	Consistency *float64 `json:"consistency"`
}

func (m mode) results(w http.ResponseWriter, r *http.Request, user string) {
	var res trainer.Result
	if !trainer.Read(w, r, m.t.Cfg.MaxBodyBytes, &res) {
		return
	}
	res.Samples = nil // Freetype never learns: its presses are only kept
	if msg := m.t.Check(&res); msg != "" {
		trainer.Bad(w, msg)
		return
	}
	if !m.validList(res.List) || res.Level != 0 {
		trainer.Bad(w, "list: not offered (or a level, which Freetype has not)")
		return
	}
	round := m.t.Round(res, storage.FreetypeMode(res.List))
	m.t.Write.Lock()
	defer m.t.Write.Unlock()
	if err := m.t.Store.Save(user, nil, &round); err != nil {
		trainer.Fail(w, err)
		return
	}
	trainer.JSON(w, Result{Consistency: round.Consistency})
}
