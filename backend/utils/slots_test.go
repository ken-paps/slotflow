package utils

import (
	"testing"
	"time"
)

func TestGenerateAvailableSlots_BasicAndOverlap(t *testing.T) {
	now := time.Date(2026, 12, 31, 8, 0, 0, 0, time.UTC)
	booked := []TimeSlot{
		{StartTime: "10:00", EndTime: "11:00"},
		{StartTime: "11:30", EndTime: "12:00"},
	}

	slots, err := GenerateAvailableSlots("09:00", "13:00", 60, booked, "2027-01-05", now)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	// Expected: 09:00-10:00 and 12:00-13:00 only.
	// 10:00-11:00 directly conflicts, 11:00-12:00 overlaps with 11:30-12:00.
	if len(slots) != 2 {
		t.Fatalf("expected 2 slots, got %d: %+v", len(slots), slots)
	}
	if slots[0].StartTime != "09:00" || slots[0].EndTime != "10:00" {
		t.Errorf("unexpected first slot: %+v", slots[0])
	}
	if slots[1].StartTime != "12:00" || slots[1].EndTime != "13:00" {
		t.Errorf("unexpected second slot: %+v", slots[1])
	}
}

func TestGenerateAvailableSlots_FiltersPastSlotsToday(t *testing.T) {
	now := time.Date(2026, 12, 31, 14, 15, 0, 0, time.UTC)

	slots, err := GenerateAvailableSlots("09:00", "17:00", 60, nil, "2026-12-31", now)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	// Only 15:00-16:00 and 16:00-17:00 are in the future relative to 14:15
	if len(slots) != 2 {
		t.Fatalf("expected 2 future slots, got %d: %+v", len(slots), slots)
	}
	if slots[0].StartTime != "15:00" {
		t.Errorf("expected first future slot to start at 15:00, got %s", slots[0].StartTime)
	}
}

func TestOverlaps(t *testing.T) {
	cases := []struct {
		name           string
		sa, ea, sb, eb int
		want           bool
	}{
		{"identical", 540, 600, 540, 600, true},
		{"partial start", 540, 600, 570, 630, true},
		{"partial end", 570, 630, 540, 600, true},
		{"back to back", 540, 600, 600, 660, false},
		{"disjoint", 540, 570, 600, 630, false},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := Overlaps(tc.sa, tc.ea, tc.sb, tc.eb); got != tc.want {
				t.Errorf("Overlaps(%d,%d,%d,%d) = %v, want %v", tc.sa, tc.ea, tc.sb, tc.eb, got, tc.want)
			}
		})
	}
}

func TestGenerateBookingRef(t *testing.T) {
	ref := GenerateBookingRef()
	if len(ref) < 6 || ref[:3] != "SF-" {
		t.Fatalf("unexpected booking ref format: %q", ref)
	}
}
