package utils

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"strconv"
	"strings"
	"time"
)

type TimeSlot struct {
	StartTime string `json:"start_time"`
	EndTime   string `json:"end_time"`
}

// ParseHHMM converts "HH:MM" into minutes since midnight.
func ParseHHMM(value string) (int, error) {
	parts := strings.Split(strings.TrimSpace(value), ":")
	if len(parts) != 2 {
		return 0, fmt.Errorf("invalid time format %q, expected HH:MM", value)
	}
	h, err := strconv.Atoi(parts[0])
	if err != nil || h < 0 || h > 23 {
		return 0, fmt.Errorf("invalid hour in %q", value)
	}
	m, err := strconv.Atoi(parts[1])
	if err != nil || m < 0 || m > 59 {
		return 0, fmt.Errorf("invalid minute in %q", value)
	}
	return h*60 + m, nil
}

// FormatMinutes converts minutes since midnight back to "HH:MM".
func FormatMinutes(total int) string {
	h := total / 60
	m := total % 60
	return fmt.Sprintf("%02d:%02d", h, m)
}

// Overlaps returns true if half-open intervals [startA, endA) and [startB, endB) overlap.
func Overlaps(startA, endA, startB, endB int) bool {
	return startA < endB && startB < endA
}

// GenerateAvailableSlots slices [ruleStart, ruleEnd) into slots of durationMinutes,
// removes any slot overlapping existing non-cancelled bookings, and filters out past slots
// when dateStr matches now's YYYY-MM-DD date.
func GenerateAvailableSlots(
	ruleStart string,
	ruleEnd string,
	durationMinutes int,
	booked []TimeSlot,
	dateStr string,
	now time.Time,
) ([]TimeSlot, error) {
	if durationMinutes <= 0 {
		return nil, fmt.Errorf("duration must be positive, got %d", durationMinutes)
	}

	startMin, err := ParseHHMM(ruleStart)
	if err != nil {
		return nil, err
	}
	endMin, err := ParseHHMM(ruleEnd)
	if err != nil {
		return nil, err
	}
	if endMin <= startMin {
		return []TimeSlot{}, nil
	}

	type interval struct {
		start int
		end   int
	}

	occupied := make([]interval, 0, len(booked))
	for _, b := range booked {
		bs, err := ParseHHMM(b.StartTime)
		if err != nil {
			continue
		}
		be, err := ParseHHMM(b.EndTime)
		if err != nil {
			continue
		}
		if be > bs {
			occupied = append(occupied, interval{start: bs, end: be})
		}
	}

	isToday := dateStr == now.Format("2006-01-02")
	nowMin := now.Hour()*60 + now.Minute()

	slots := make([]TimeSlot, 0)
	for cur := startMin; cur+durationMinutes <= endMin; cur += durationMinutes {
		slotEnd := cur + durationMinutes

		if isToday && cur <= nowMin {
			continue
		}

		conflict := false
		for _, occ := range occupied {
			if Overlaps(cur, slotEnd, occ.start, occ.end) {
				conflict = true
				break
			}
		}
		if !conflict {
			slots = append(slots, TimeSlot{
				StartTime: FormatMinutes(cur),
				EndTime:   FormatMinutes(slotEnd),
			})
		}
	}

	return slots, nil
}

// ComputeEndTime adds durationMinutes to startTime (HH:MM) and returns HH:MM.
func ComputeEndTime(startTime string, durationMinutes int) (string, error) {
	if durationMinutes <= 0 {
		return "", fmt.Errorf("duration must be positive")
	}
	startMin, err := ParseHHMM(startTime)
	if err != nil {
		return "", err
	}
	endMin := startMin + durationMinutes
	if endMin > 24*60 {
		return "", fmt.Errorf("slot exceeds end of day")
	}
	return FormatMinutes(endMin), nil
}

// GenerateBookingRef generates a unique-style short reference like SF-4F9A.
func GenerateBookingRef() string {
	b := make([]byte, 3)
	if _, err := rand.Read(b); err != nil {
		return fmt.Sprintf("SF-%06d", time.Now().UnixNano()%1000000)
	}
	return "SF-" + strings.ToUpper(hex.EncodeToString(b))
}
