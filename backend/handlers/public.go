package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"slotflow/backend/models"
	"slotflow/backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type PublicHandler struct {
	DB *gorm.DB
}

func (h *PublicHandler) GetProvider(c *gin.Context) {
	slug := c.Param("slug")

	var provider models.User
	if err := h.DB.Where("slug = ?", slug).First(&provider).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Provider not found"})
		return
	}

	var services []models.Service
	h.DB.Where("user_id = ? AND is_active = ?", provider.ID, true).
		Order("price_kes ASC").
		Find(&services)

	c.JSON(http.StatusOK, gin.H{
		"provider": gin.H{
			"id":            provider.ID,
			"name":          provider.Name,
			"business_name": provider.BusinessName,
			"slug":          provider.Slug,
			"phone":         provider.Phone,
			"bio":           provider.Bio,
		},
		"services": services,
	})
}

func (h *PublicHandler) GetAvailableSlots(c *gin.Context) {
	slug := c.Param("slug")
	dateStr := c.Query("date")
	serviceIDStr := c.Query("service_id")

	parsedDate, err := time.Parse("2006-01-02", dateStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid date format, expected YYYY-MM-DD"})
		return
	}

	serviceID, err := strconv.ParseUint(serviceIDStr, 10, 64)
	if err != nil || serviceID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Valid service_id is required"})
		return
	}

	var provider models.User
	if err := h.DB.Where("slug = ?", slug).First(&provider).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Provider not found"})
		return
	}

	var service models.Service
	if err := h.DB.Where("id = ? AND user_id = ? AND is_active = ?", serviceID, provider.ID, true).
		First(&service).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Active service not found"})
		return
	}

	// Don't offer slots in the past
	today := time.Now().Format("2006-01-02")
	if dateStr < today {
		c.JSON(http.StatusOK, gin.H{"date": dateStr, "slots": []utils.TimeSlot{}, "closed": true})
		return
	}

	weekday := int(parsedDate.Weekday())
	var rule models.AvailabilityRule
	if err := h.DB.Where("user_id = ? AND day_of_week = ?", provider.ID, weekday).
		First(&rule).Error; err != nil || !rule.IsOpen {
		c.JSON(http.StatusOK, gin.H{"date": dateStr, "slots": []utils.TimeSlot{}, "closed": true})
		return
	}

	var bookings []models.Booking
	h.DB.Where("user_id = ? AND booking_date = ? AND status != ?", provider.ID, dateStr, "cancelled").
		Find(&bookings)

	booked := make([]utils.TimeSlot, 0, len(bookings))
	for _, b := range bookings {
		booked = append(booked, utils.TimeSlot{
			StartTime: b.StartTime,
			EndTime:   b.EndTime,
		})
	}

	slots, err := utils.GenerateAvailableSlots(
		rule.StartTime,
		rule.EndTime,
		service.DurationMinutes,
		booked,
		dateStr,
		time.Now(),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to calculate available slots"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"date":   dateStr,
		"closed": false,
		"slots":  slots,
	})
}

type createBookingInput struct {
	ServiceID     uint   `json:"service_id" binding:"required"`
	CustomerName  string `json:"customer_name" binding:"required,min=2"`
	CustomerPhone string `json:"customer_phone" binding:"required,min=7"`
	CustomerEmail string `json:"customer_email" binding:"required,email"`
	BookingDate   string `json:"booking_date" binding:"required"`
	StartTime     string `json:"start_time" binding:"required"`
	Notes         string `json:"notes"`
}

var errSlotTaken = errors.New("slot already booked")

func (h *PublicHandler) CreateBooking(c *gin.Context) {
	slug := c.Param("slug")

	var in createBookingInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	parsedDate, err := time.Parse("2006-01-02", in.BookingDate)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid booking_date format, expected YYYY-MM-DD"})
		return
	}

	var provider models.User
	if err := h.DB.Where("slug = ?", slug).First(&provider).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Provider not found"})
		return
	}

	var service models.Service
	if err := h.DB.Where("id = ? AND user_id = ? AND is_active = ?", in.ServiceID, provider.ID, true).
		First(&service).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Active service not found"})
		return
	}

	endTime, err := utils.ComputeEndTime(in.StartTime, service.DurationMinutes)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid start_time"})
		return
	}

	reqStart, _ := utils.ParseHHMM(in.StartTime)
	reqEnd, _ := utils.ParseHHMM(endTime)

	// Verify weekday is open and slot sits inside working hours
	var rule models.AvailabilityRule
	if err := h.DB.Where("user_id = ? AND day_of_week = ?", provider.ID, int(parsedDate.Weekday())).
		First(&rule).Error; err != nil || !rule.IsOpen {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Provider is closed on the selected day"})
		return
	}

	ruleStart, err1 := utils.ParseHHMM(rule.StartTime)
	ruleEnd, err2 := utils.ParseHHMM(rule.EndTime)
	if err1 != nil || err2 != nil || reqStart < ruleStart || reqEnd > ruleEnd {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Selected time is outside working hours"})
		return
	}

	var created models.Booking

	err = h.DB.Transaction(func(tx *gorm.DB) error {
		// Lock existing non-cancelled bookings for this provider/date to prevent race conditions
		var existing []models.Booking
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("user_id = ? AND booking_date = ? AND status != ?", provider.ID, in.BookingDate, "cancelled").
			Find(&existing).Error; err != nil {
			return err
		}

		for _, b := range existing {
			bs, errB := utils.ParseHHMM(b.StartTime)
			be, errE := utils.ParseHHMM(b.EndTime)
			if errB != nil || errE != nil {
				continue
			}
			if utils.Overlaps(reqStart, reqEnd, bs, be) {
				return errSlotTaken
			}
		}

		created = models.Booking{
			UserID:        provider.ID,
			ServiceID:     service.ID,
			BookingRef:    utils.GenerateBookingRef(),
			CustomerName:  strings.TrimSpace(in.CustomerName),
			CustomerPhone: strings.TrimSpace(in.CustomerPhone),
			CustomerEmail: strings.ToLower(strings.TrimSpace(in.CustomerEmail)),
			BookingDate:   in.BookingDate,
			StartTime:     in.StartTime,
			EndTime:       endTime,
			Status:        "pending",
			Notes:         strings.TrimSpace(in.Notes),
		}

		if err := tx.Create(&created).Error; err != nil {
			return err
		}

		created.Service = service
		return nil
	})

	if errors.Is(err, errSlotTaken) {
		c.JSON(http.StatusConflict, gin.H{"error": "That time slot was just booked. Please pick another time."})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create booking"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"booking": created})
}
