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
	svg := flag.String("svg", "", "write the picture of two typists to this file instead of the tables")
	flag.Parse()
	cfg := config.Default()
	if *svg != "" {
		if err := writePicture(*svg, cfg, p); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		return
	}
	if err := learn(cfg, p); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if err := speed(cfg, p); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if err := rhythm(cfg, p); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if err := levels(cfg, p); err != nil {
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

func speed(cfg config.Config, p sim.Params) error {
	goal := cfg.Engine.TargetWPM
	fmt.Printf("\n### Reinforce: the speed goal\n\n")
	fmt.Printf("%d typists of each kind type %d Reinforce rounds from the first one. First goal: rounds until every\n"+
		"letter is mastered at %.0f wpm (median; stuck: not in %d rounds). Then, as a median: the speed goal step\n"+
		"(+%.0f wpm each), the word level, and the typist's own speed from the mean time per letter.\n\n",
		p.Runs, p.ReinforceRounds, goal, p.ReinforceRounds, cfg.Laps.StepWPM)
	fmt.Printf("| typist | words | first goal | stuck | goal then, wpm | word level then | own wpm then |\n|---|---|--:|--:|--:|--:|--:|\n")
	for _, k := range sim.Kinds(p) {
		for _, from := range sources {
			res, err := each(k.P.Runs, func(seed int64) (sim.Speed, error) { return sim.RunSpeed(cfg, k.P, seed, from) })
			if err != nil {
				return err
			}
			var first, steps, lvls, wpm []int
			stuck := 0
			for _, r := range res {
				first = append(first, orMax(r.First, p.ReinforceRounds+1))
				if r.First == 0 {
					stuck++
				}
				steps, lvls, wpm = append(steps, r.Step), append(lvls, r.Level), append(wpm, int(r.WPM+0.5))
			}
			fmt.Printf("| %s | %s | %s | %d | %.0f | %d (%d words) | %d |\n", k.Name, from, median(first, p.ReinforceRounds+1), stuck,
				goal+float64(mid(steps))*cfg.Laps.StepWPM, mid(lvls), cfg.WordLevels[mid(lvls)-1], mid(wpm))
		}
	}

	fmt.Printf("\n### Reinforce: the control group\n\n")
	fmt.Printf("Each of %d beginners has %d pairs of letters next to each other in the order, both at %.0f ms per press;\n"+
		"the trainer gets one letter of a pair as typed, the other at the round's mean time. Mean time per press\n"+
		"after %d rounds.\n\n", p.Runs, p.ControlLetters, p.ControlMs, p.ControlRounds)
	fmt.Printf("| words | seen | hidden | the other letters |\n|---|--:|--:|--:|\n")
	for _, from := range sources {
		res, err := each(p.Runs, func(seed int64) (sim.SpeedControl, error) { return sim.RunSpeedControl(cfg, p, seed, from) })
		if err != nil {
			return err
		}
		var seen, hidden, others float64
		for _, r := range res {
			seen, hidden, others = seen+r.Seen, hidden+r.Hidden, others+r.Others
		}
		n := float64(len(res))
		fmt.Printf("| %s | %.0f ms | %.0f ms | %.0f ms |\n", from, seen/n, hidden/n, others/n)
	}
	return nil
}

func rhythm(cfg config.Config, p sim.Params) error {
	lists := cfg.Freetype.Lists
	fmt.Printf("\n### Freetype: consistency, the word list and the stumble pairs\n\n")
	fmt.Printf("%d typists of each kind type %d rounds; each stumbles on %d of the %d most common pairs of letters of\n"+
		"the first word list, +%.0f ms on the pair's second letter at the start. Medians: consistency of the first and\n"+
		"the last %d rounds; rounds to reach the last word list (%d words); after %d rounds, the pairs Freetype names\n"+
		"(how many of them the typist stumbles on) and the extra time left on the typist's pairs.\n\n",
		p.Runs, p.FreetypeRounds, p.StumblePairs, p.CommonPairs, p.StumbleMs, p.Window, lists[len(lists)-1], p.ControlRounds)
	fmt.Printf("| typist | words | consistency at the start | at the end | last list | pairs named (right) | pair delay left |\n" +
		"|---|---|--:|--:|--:|--:|--:|\n")
	for _, k := range append(sim.Kinds(p), sim.SlowPairs(p)) {
		for _, from := range sources {
			res, err := each(k.P.Runs, func(seed int64) (sim.Rhythm, error) { return sim.RunRhythm(cfg, k.P, seed, from, false) })
			if err != nil {
				return err
			}
			var start, end, delay []int
			var top []int
			named, right := 0, 0
			for _, r := range res {
				start, end = append(start, int(r.Start+0.5)), append(end, int(r.End+0.5))
				top = append(top, orMax(r.Top, p.FreetypeRounds+1))
				delay = append(delay, int(r.Seen+0.5))
				named, right = named+r.Named, right+r.Right
			}
			fmt.Printf("| %s | %s | %d | %d | %s | %.1f (%.1f) | %d ms |\n", k.Name, from, mid(start), mid(end),
				median(top, p.FreetypeRounds+1), float64(named)/float64(len(res)), float64(right)/float64(len(res)), mid(delay))
		}
	}

	fmt.Printf("\n### Freetype: the control group\n\n")
	fmt.Printf("The same %d beginners; of each two stumble pairs next to each other in frequency, the trainer gets one\n"+
		"at the round's mean time. Mean extra time left on each group after %d rounds.\n\n", p.Runs, p.ControlRounds)
	fmt.Printf("| words | seen | hidden |\n|---|--:|--:|\n")
	for _, from := range sources {
		res, err := each(p.Runs, func(seed int64) (sim.Rhythm, error) { return sim.RunRhythm(cfg, p, seed, from, true) })
		if err != nil {
			return err
		}
		var seen, hidden float64
		for _, r := range res {
			seen, hidden = seen+r.Seen, hidden+r.Hidden
		}
		n := float64(len(res))
		fmt.Printf("| %s | %.0f ms | %.0f ms |\n", from, seen/n, hidden/n)
	}
	return nil
}

func levels(cfg config.Config, p sim.Params) error {
	fmt.Printf("\n### The levels switched off one at a time\n\n")
	fmt.Printf("%d beginners who also stumble on %d common pairs (+%.0f ms) and have a weak finger (+%.0f %% mistakes on\n"+
		"each of its letters) type Learn until every letter is open and, from a new start, Reinforce until the first\n"+
		"speed goal. Medians of the rounds; after %d Reinforce rounds, how many typists' weak finger the stats named\n"+
		"and the mean share of its mistakes; after %d, the mean delay left on the pairs.\n\n",
		p.Runs, p.StumblePairs, p.StumbleMs, 100*p.WeakFingerErr, p.LevelRounds, p.ControlRounds)
	fmt.Printf("| words | Learn: all letters | Reinforce: first goal | finger named | finger mistakes | pair delay left |\n" +
		"|---|--:|--:|--:|--:|--:|\n")
	for _, v := range sim.Variants() {
		res, err := each(p.Runs, func(seed int64) (sim.Levels, error) { return sim.RunLevels(cfg, p, seed, v) })
		if err != nil {
			return err
		}
		var learn, goal []int
		named, finger, pairs := 0, 0.0, 0.0
		for _, r := range res {
			learn = append(learn, orMax(r.LearnRounds, p.MaxRounds))
			goal = append(goal, orMax(r.FirstGoal, p.ReinforceRounds+1))
			if r.Named {
				named++
			}
			finger, pairs = finger+r.Finger, pairs+r.Pairs
		}
		n := float64(len(res))
		fmt.Printf("| %s | %s | %s | %d of %d | %.1f %% | %.0f ms |\n", v.Name, median(learn, p.MaxRounds),
			median(goal, p.ReinforceRounds+1), named, len(res), 100*finger/n, pairs/n)
	}
	return nil
}

func writePicture(path string, cfg config.Config, p sim.Params) error {
	ps, err := sim.Picture(cfg, p)
	if err != nil {
		return err
	}
	f, err := os.Create(path)
	if err != nil {
		return err
	}
	if err := picture(f, ps); err != nil {
		f.Close()
		return err
	}
	return f.Close()
}

// mid is the median.
func mid(v []int) int {
	slices.Sort(v)
	return v[len(v)/2]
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
