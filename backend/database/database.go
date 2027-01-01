package database

import (
	"fmt"
	"log"

	"slotflow/backend/config"
	"slotflow/backend/models"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

func Connect(cfg config.Config) *gorm.DB {
	dsn := fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		cfg.DBUser,
		cfg.DBPassword,
		cfg.DBHost,
		cfg.DBPort,
		cfg.DBName,
	)

	db, err := gorm.Open(mysql.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatalf("Failed to connect to MySQL (%s): %v", cfg.DBName, err)
	}

	if err := db.AutoMigrate(
		&models.User{},
		&models.Service{},
		&models.AvailabilityRule{},
		&models.Booking{},
	); err != nil {
		log.Fatalf("Failed to run AutoMigrate: %v", err)
	}

	return db
}
