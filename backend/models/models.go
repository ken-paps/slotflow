package models

import "time"

type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Name         string    `gorm:"size:120;not null" json:"name"`
	BusinessName string    `gorm:"size:150;not null" json:"business_name"`
	Slug         string    `gorm:"size:120;uniqueIndex;not null" json:"slug"`
	Email        string    `gorm:"size:180;uniqueIndex;not null" json:"email"`
	PasswordHash string    `gorm:"size:255;not null" json:"-"`
	Phone        string    `gorm:"size:40" json:"phone"`
	Bio          string    `gorm:"type:text" json:"bio"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`

	Services          []Service          `gorm:"foreignKey:UserID" json:"services,omitempty"`
	AvailabilityRules []AvailabilityRule `gorm:"foreignKey:UserID" json:"availability_rules,omitempty"`
}

type Service struct {
	ID              uint      `gorm:"primaryKey" json:"id"`
	UserID          uint      `gorm:"index;not null" json:"user_id"`
	Name            string    `gorm:"size:120;not null" json:"name"`
	DurationMinutes int       `gorm:"not null" json:"duration_minutes"`
	PriceKES        int       `gorm:"not null" json:"price_kes"`
	Description     string    `gorm:"type:text" json:"description"`
	IsActive        bool      `gorm:"default:true;not null" json:"is_active"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type AvailabilityRule struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    uint      `gorm:"uniqueIndex:idx_user_day;not null" json:"user_id"`
	DayOfWeek int       `gorm:"uniqueIndex:idx_user_day;not null" json:"day_of_week"` // 0=Sun .. 6=Sat
	StartTime string    `gorm:"size:5;not null" json:"start_time"`                    // HH:MM
	EndTime   string    `gorm:"size:5;not null" json:"end_time"`                      // HH:MM
	IsOpen    bool      `gorm:"default:true;not null" json:"is_open"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Booking struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	UserID        uint      `gorm:"index;not null" json:"user_id"`
	ServiceID     uint      `gorm:"index;not null" json:"service_id"`
	BookingRef    string    `gorm:"size:24;uniqueIndex;not null" json:"booking_ref"`
	CustomerName  string    `gorm:"size:120;not null" json:"customer_name"`
	CustomerPhone string    `gorm:"size:40;not null" json:"customer_phone"`
	CustomerEmail string    `gorm:"size:180;not null" json:"customer_email"`
	BookingDate   string    `gorm:"size:10;index;not null" json:"booking_date"` // YYYY-MM-DD
	StartTime     string    `gorm:"size:5;not null" json:"start_time"`          // HH:MM
	EndTime       string    `gorm:"size:5;not null" json:"end_time"`            // HH:MM
	Status        string    `gorm:"size:20;default:'pending';not null" json:"status"`
	Notes         string    `gorm:"type:text" json:"notes"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`

	Service Service `gorm:"foreignKey:ServiceID" json:"service"`
}
