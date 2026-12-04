package trainer

import (
	"testing"
	"time"

	"typetrain/internal/storage"
)

// The calendar of days takes every round since its first day, whatever its
// length, each with the time its typing took; the list of rounds keeps to
// the length asked for.
func TestHistoryOf_TypedSinceTheCalendarsFirstDay(t *testing.T) {
	now := time.Date(2026, 12, 4, 12, 0, 0, 0, time.UTC)
	rounds := []storage.Round{
		{Length: "words-30", WPM: 60, Chars: 300, FinishedAt: now},
		{Length: "time-30", WPM: 30, Chars: 150, FinishedAt: now.AddDate(0, 0, -3)},
		{Length: "words-30", WPM: 60, Chars: 300, FinishedAt: now.AddDate(0, 0, -40)},
	}
	h := HistoryOf(rounds, "words-30", now.AddDate(0, 0, -7))
	if h.Count != 2 || len(h.Rounds) != 2 || h.All != 3 {
		t.Fatalf("rounds of the length: %d counted, %d listed, want 2; of every length %d, want 3", h.Count, len(h.Rounds), h.All)
	}
	if len(h.Typed) != 2 || !h.Typed[1].At.Equal(now.AddDate(0, 0, -3)) {
		t.Fatalf("typed: %+v, want the two rounds of the last week", h.Typed)
	}
	if h.Seconds != 180 {
		t.Fatalf("the time of every round: %v s, want 180", h.Seconds)
	}
	if h.Typed[0].Seconds != 60 || h.Typed[1].Seconds != 60 {
		t.Fatalf("seconds: %+v, want a minute each (60 words at 60 wpm, 30 at 30)", h.Typed)
	}
}
