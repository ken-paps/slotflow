package handlers

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"slotflow/backend/models"
	"slotflow/backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type DashboardHandler struct {
	DB *gorm.DB
}

func (h *DashboardHandler) GetStats(c *gin.Context) {
	userID := c.GetUint("userID")
	today := time.Now().Format("2006-01-02")

	var todayCount int64
	h.DB.Model(&models.Booking{}).
		Where("user_id = ? AND booking_date = ? AND status != ?", userID, today, "cancelled").
		Count(&todayCount)

	var upcomingCount int64
	h.DB.Model(&models.Booking{}).
		Where("user_id = ? AND booking_date >= ? AND status IN ?", userID, today, []string{"pending", "confirmed"}).
		Count(&upcomingCount)

	var activeServices int64
	h.DB.Model(&models.Service{}).
		Where("user_id = ? AND is_active = ?", userID, true).
		Count(&activeServices)

	var revenueKES int64
	h.DB.Table("bookings").
		Select("COALESCE(SUM(services.price_kes), 0)").
		Joins("JOIN services ON services.id = bookings.service_id").
		Where("bookings.user_id = ? AND bookings.status = ?", userID, "completed").
		Scan(&revenueKES)

	c.JSON(http.StatusOK, gin.H{
		"today_bookings":        todayCount,
		"upcoming_bookings":     upcomingCount,
		"completed_revenue_kes": revenueKES,
		"active_services":       activeServices,
	})
}

func (h *DashboardHandler) ListServices(c *gin.Context) {
	userID := c.GetUint("userID")
	var services []models.Service
	h.DB.Where("user_id = ?", userID).Order("created_at DESC").Find(&services)
	c.JSON(http.StatusOK, gin.H{"services": services})
}

type serviceInput struct {
	Name            string `json:"name" binding:"required,min=2"`
	DurationMinutes int    `json:"duration_minutes" binding:"required,min=10,max=480"`
	PriceKES        int    `json:"price_kes" binding:"required,min=0"`
	Description     string `json:"description"`
	IsActive        *bool  `json:"is_active"`
}

func (h *DashboardHandler) CreateService(c *gin.Context) {
	userID := c.GetUint("userID")
	var in serviceInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	isActive := true
	if in.IsActive != nil {
		isActive = *in.IsActive
	}

	svc := models.Service{
		UserID:          userID,
		Name:            strings.TrimSpace(in.Name),
		DurationMinutes: in.DurationMinutes,
		PriceKES:        in.PriceKES,
		Description:     strings.TrimSpace(in.Description),
		IsActive:        isActive,
	}

	if err := h.DB.Create(&svc).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create service"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"service": svc})
}

type updateServiceInput struct {
	Name            *string `json:"name"`
	DurationMinutes *int    `json:"duration_minutes"`
	PriceKES        *int    `json:"price_kes"`
	Description     *string `json:"description"`
	IsActive        *bool   `json:"is_active"`
}

func (h *DashboardHandler) UpdateService(c *gin.Context) {
	userID := c.GetUint("userID")
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid service id"})
		return
	}

	var svc models.Service
	if err := h.DB.Where("id = ? AND user_id = ?", id, userID).First(&svc).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Service not found"})
		return
	}

	var in updateServiceInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if in.Name != nil && strings.TrimSpace(*in.Name) != "" {
		svc.Name = strings.TrimSpace(*in.Name)
	}
	if in.DurationMinutes != nil && *in.DurationMinutes >= 10 && *in.DurationMinutes <= 480 {
		svc.DurationMinutes = *in.DurationMinutes
	}
	if in.PriceKES != nil && *in.PriceKES >= 0 {
		svc.PriceKES = *in.PriceKES
	}
	if in.Description != nil {
		svc.Description = strings.TrimSpace(*in.Description)
	}
	if in.IsActive != nil {
		svc.IsActive = *in.IsActive
	}

	if err := h.DB.Save(&svc).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update service"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"service": svc})
}

func (h *DashboardHandler) DeleteService(c *gin.Context) {
	userID := c.GetUint("userID")
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid service id"})
		return
	}

	var svc models.Service
	if err := h.DB.Where("id = ? AND user_id = ?", id, userID).First(&svc).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Service not found"})
		return
	}

	var bookingCount int64
	h.DB.Model(&models.Booking{}).Where("service_id = ?", svc.ID).Count(&bookingCount)
	if bookingCount > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "Cannot delete a service with existing bookings. Toggle it inactive instead."})
		return
	}

	if err := h.DB.Delete(&svc).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete service"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Service deleted"})
}

func (h *DashboardHandler) GetAvailability(c *gin.Context) {
	userID := c.GetUint("userID")
	var rules []models.AvailabilityRule
	h.DB.Where("user_id = ?", userID).Order("day_of_week ASC").Find(&rules)
	c.JSON(http.StatusOK, gin.H{"rules": rules})
}

type availabilityRuleInput struct {
	DayOfWeek int    `json:"day_of_week" binding:"min=0,max=6"`
	StartTime string `json:"start_time" binding:"required"`
	EndTime   string `json:"end_time" binding:"required"`
	IsOpen    bool   `json:"is_open"`
}

type updateAvailabilityInput struct {
	Rules []availabilityRuleInput `json:"rules" binding:"required,min=1"`
}

func (h *DashboardHandler) UpdateAvailability(c *gin.Context) {
	userID := c.GetUint("userID")
	var in updateAvailabilityInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	for _, r := range in.Rules {
		sm, err1 := utils.ParseHHMM(r.StartTime)
		em, err2 := utils.ParseHHMM(r.EndTime)
		if err1 != nil || err2 != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Times must use HH:MM format"})
			return
		}
		if r.IsOpen && em <= sm {
			c.JSON(http.StatusBadRequest, gin.H{"error": "End time must be after start time for open days"})
			return
		}
	}

	err := h.DB.Transaction(func(tx *gorm.DB) error {
		for _, r := range in.Rules {
			var existing models.AvailabilityRule
			res := tx.Where("user_id = ? AND day_of_week = ?", userID, r.DayOfWeek).First(&existing)
			if res.Error != nil {
				newRule := models.AvailabilityRule{
					UserID:    userID,
					DayOfWeek: r.DayOfWeek,
					StartTime: r.StartTime,
					EndTime:   r.EndTime,
					IsOpen:    r.IsOpen,
				}
				if err := tx.Create(&newRule).Error; err != nil {
					return err
				}
			} else {
				existing.StartTime = r.StartTime
				existing.EndTime = r.EndTime
				existing.IsOpen = r.IsOpen
				if err := tx.Save(&existing).Error; err != nil {
					return err
				}
			}
		}
		return nil
	})

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save availability"})
		return
	}

	var saved []models.AvailabilityRule
	h.DB.Where("user_id = ?", userID).Order("day_of_week ASC").Find(&saved)
	c.JSON(http.StatusOK, gin.H{"rules": saved})
}

func (h *DashboardHandler) ListBookings(c *gin.Context) {
	userID := c.GetUint("userID")
	q := h.DB.Preload("Service").Where("user_id = ?", userID)

	if status := strings.TrimSpace(c.Query("status")); status != "" && status != "all" {
		q = q.Where("status = ?", status)
	}
	if date := strings.TrimSpace(c.Query("date")); date != "" {
		q = q.Where("booking_date = ?", date)
	}

	var bookings []models.Booking
	q.Order("booking_date ASC, start_time ASC").Find(&bookings)
	c.JSON(http.StatusOK, gin.H{"bookings": bookings})
}

type updateStatusInput struct {
	Status string `json:"status" binding:"required,oneof=pending confirmed completed cancelled"`
}

func (h *DashboardHandler) UpdateBookingStatus(c *gin.Context) {
	userID := c.GetUint("userID")
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid booking id"})
		return
	}

	var booking models.Booking
	if err := h.DB.Preload("Service").Where("id = ? AND user_id = ?", id, userID).First(&booking).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Booking not found"})
		return
	}

	var in updateStatusInput
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	booking.Status = in.Status
	if err := h.DB.Save(&booking).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update booking status"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"booking": booking})
}
