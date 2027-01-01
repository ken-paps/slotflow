package database

import (
	"log"
	"time"

	"slotflow/backend/models"
	"slotflow/backend/utils"

	"gorm.io/gorm"
)

func SeedIfEmpty(db *gorm.DB) {
	var count int64
	db.Model(&models.User{}).Count(&count)
	if count > 0 {
		return
	}

	hash, err := utils.HashPassword("password123")
	if err != nil {
		log.Printf("Seed warning: failed to hash password: %v", err)
		return
	}

	provider := models.User{
		Name:         "Brian Otieno",
		BusinessName: "Fade Studio Nairobi",
		Slug:         "fade-studio",
		Email:        "demo@slotflow.co.ke",
		PasswordHash: hash,
		Phone:        "0712345678",
		Bio:          "Precision fades, hot-towel shaves, and modern grooming in Westlands, Nairobi.",
	}
	if err := db.Create(&provider).Error; err != nil {
		log.Printf("Seed warning: failed to create demo provider: %v", err)
		return
	}

	services := []models.Service{
		{
			UserID:          provider.ID,
			Name:            "Signature Skin Fade",
			DurationMinutes: 45,
			PriceKES:        1200,
			Description:     "Precision clipper fade with razor lineup and styling finish.",
			IsActive:        true,
		},
		{
			UserID:          provider.ID,
			Name:            "Beard Trim & Hot Towel",
			DurationMinutes: 30,
			PriceKES:        800,
			Description:     "Detailed beard shaping paired with eucalyptus steam towel treatment.",
			IsActive:        true,
		},
		{
			UserID:          provider.ID,
			Name:            "Full Executive Grooming",
			DurationMinutes: 60,
			PriceKES:        2200,
			Description:     "Skin fade, beard sculpt, mini facial cleanse, and scalp massage.",
			IsActive:        true,
		},
		{
			UserID:          provider.ID,
			Name:            "Kids Classic Cut",
			DurationMinutes: 30,
			PriceKES:        700,
			Description:     "Clean, comfortable haircut tailored for kids under 12.",
			IsActive:        true,
		},
	}
	if err := db.Create(&services).Error; err != nil {
		log.Printf("Seed warning: failed to create demo services: %v", err)
		return
	}

	// Default schedule: Mon (1) – Sat (6) 09:00–18:00, Sun (0) closed
	for day := 0; day <= 6; day++ {
		rule := models.AvailabilityRule{
			UserID:    provider.ID,
			DayOfWeek: day,
			StartTime: "09:00",
			EndTime:   "18:00",
			IsOpen:    day != 0,
		}
		db.Create(&rule)
	}

	now := time.Now()
	today := now.Format("2006-01-02")
	tomorrow := now.AddDate(0, 0, 1).Format("2006-01-02")
	yesterday := now.AddDate(0, 0, -1).Format("2006-01-02")

	bookings := []models.Booking{
		{
			UserID:        provider.ID,
			ServiceID:     services[0].ID,
			BookingRef:    "SF-DEMO01",
			CustomerName:  "Kevin Mwangi",
			CustomerPhone: "0722112233",
			CustomerEmail: "kevin@example.com",
			BookingDate:   today,
			StartTime:     "10:30",
			EndTime:       "11:15",
			Status:        "confirmed",
			Notes:         "Low drop fade please.",
		},
		{
			UserID:        provider.ID,
			ServiceID:     services[2].ID,
			BookingRef:    "SF-DEMO02",
			CustomerName:  "Daniel Kariuki",
			CustomerPhone: "0733445566",
			CustomerEmail: "daniel@example.com",
			BookingDate:   today,
			StartTime:     "14:00",
			EndTime:       "15:00",
			Status:        "pending",
			Notes:         "First visit.",
		},
		{
			UserID:        provider.ID,
			ServiceID:     services[1].ID,
			BookingRef:    "SF-DEMO03",
			CustomerName:  "Samuel Ochieng",
			CustomerPhone: "0711998877",
			CustomerEmail: "samuel@example.com",
			BookingDate:   tomorrow,
			StartTime:     "11:00",
			EndTime:       "11:30",
			Status:        "confirmed",
			Notes:         "",
		},
		{
			UserID:        provider.ID,
			ServiceID:     services[0].ID,
			BookingRef:    "SF-DEMO04",
			CustomerName:  "Peter Njoroge",
			CustomerPhone: "0700334455",
			CustomerEmail: "peter@example.com",
			BookingDate:   yesterday,
			StartTime:     "15:00",
			EndTime:       "15:45",
			Status:        "completed",
			Notes:         "Paid via M-Pesa.",
		},
		{
			UserID:        provider.ID,
			ServiceID:     services[3].ID,
			BookingRef:    "SF-DEMO05",
			CustomerName:  "Grace Wambui",
			CustomerPhone: "0799112233",
			CustomerEmail: "grace@example.com",
			BookingDate:   tomorrow,
			StartTime:     "16:00",
			EndTime:       "16:30",
			Status:        "cancelled",
			Notes:         "Will reschedule next week.",
		},
	}
	db.Create(&bookings)

	log.Println("Seeded demo provider: demo@slotflow.co.ke / password123 (slug: fade-studio)")
}
