// Command sim types simulated typists through the modes as the app builds
// them, with the app's own settings, and prints the tables of
// tools/sim/README.md.
package main

import (
	"flag"
	"fmt"
	"os"
	"runtime"
	"slices"
	"sync"

	"typetrain/internal/config"
	"typetrain/tools/sim/sim"
)

func main() {
	p := sim.Default()
	flag.IntVar(&p.Runs, "runs", p.Runs, "typists per table row")
	flag.Parse()
	cfg := config.Default()
	if err := learn(cfg, p); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

var sources = []sim.Words{sim.AppWords, sim.RandomWords}

func learn(cfg config.Config, p sim.Params) error {
	letters := len(cfg.Alphabet)
	fmt.Printf("### Learn: rounds to open the letters\n\n")
	fmt.Printf("Median of %d typists; stuck: did not open every letter in %d rounds.\n\n", p.Runs, p.MaxRounds)
	fmt.Printf("| typist | words | half the letters | all %d | stuck |\n|---|---|--:|--:|--:|\n", letters)
	for _, k := range sim.Kinds(p) {
		for _, from := range sources {
			res, err := each(k.P.Runs, func(seed int64) (sim.Unlock, error) { return sim.RunUnlock(cfg, k.P, seed, from) })
			if err != nil {
				return err
			}
			var half, all []int
			stuck := 0
			for _, r := range res {
				half = append(half, orMax(r.Half, p.MaxRounds))
				all = append(all, orMax(r.All, p.MaxRounds))
				if r.All == 0 {
					stuck++
				}
			}
			fmt.Printf("| %s | %s | %s | %s | %d |\n", k.Name, from, median(half, p.MaxRounds), median(all, p.MaxRounds), stuck)
		}
	}

	fmt.Printf("\n### Learn: the control group\n\n")
	fmt.Printf("Each of %d beginners has %d pairs of letters next to each other in the order, both at %.0f%% mistakes;\n"+
		"the trainer sees one letter of a pair, the other's mistakes never reach it. Mean share of mistakes\n"+
		"when every letter is open.\n\n", p.Runs, p.ControlLetters, 100*p.ControlErr)
	fmt.Printf("| words | rounds | seen | hidden | the other letters |\n|---|--:|--:|--:|--:|\n")
	for _, from := range sources {
		res, err := each(p.Runs, func(seed int64) (sim.Control, error) { return sim.RunControl(cfg, p, seed, from) })
		if err != nil {
			return err
		}
		var rounds []int
		var seen, hidden, others float64
		for _, r := range res {
			rounds = append(rounds, r.Rounds)
			seen, hidden, others = seen+r.Seen, hidden+r.Hidden, others+r.Others
		}
		n := float64(len(res)) / 100
		fmt.Printf("| %s | %s | %.1f%% | %.1f%% | %.1f%% |\n", from, median(rounds, p.MaxRounds+1), seen/n, hidden/n, others/n)
	}
	return nil
}

// each runs f for the seeds 1..runs, in parallel, and keeps the order.
func each[T any](runs int, f func(seed int64) (T, error)) ([]T, error) {
	out, errs := make([]T, runs), make([]error, runs)
	var wg sync.WaitGroup
	sem := make(chan struct{}, runtime.GOMAXPROCS(0))
	for i := range runs {
		wg.Add(1)
		sem <- struct{}{}
		go func() {
			defer func() { <-sem; wg.Done() }()
			out[i], errs[i] = f(int64(i + 1))
		}()
	}
	wg.Wait()
	for _, err := range errs {
		if err != nil {
			return nil, err
		}
	}
	return out, nil
}

func orMax(v, max int) int {
	if v == 0 {
		return max
	}
	return v
}

// median of the rounds; "stuck" when at least half the typists hit the cap.
func median(v []int, capped int) string {
	slices.Sort(v)
	m := v[len(v)/2]
	if m >= capped {
		return "stuck"
	}
	return fmt.Sprint(m)
}
