package main

import (
	"log"
	"net/http"

	"slotflow/backend/config"
	"slotflow/backend/database"
	"slotflow/backend/handlers"
	"slotflow/backend/middleware"

	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.Load()
	db := database.Connect(cfg)
	database.SeedIfEmpty(db)

	r := gin.Default()
	r.Use(middleware.CORS(cfg.CORSOrigin))

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "service": "slotflow-api"})
	})

	authHandler := &handlers.AuthHandler{DB: db, JWTSecret: cfg.JWTSecret}
	publicHandler := &handlers.PublicHandler{DB: db}
	dashboardHandler := &handlers.DashboardHandler{DB: db}

	v1 := r.Group("/api/v1")
	{
		// Public auth routes
		auth := v1.Group("/auth")
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
		}

		// Public booking routes
		public := v1.Group("/public")
		{
			public.GET("/:slug", publicHandler.GetProvider)
			public.GET("/:slug/slots", publicHandler.GetAvailableSlots)
			public.POST("/:slug/bookings", publicHandler.CreateBooking)
		}

		// Protected provider routes
		protected := v1.Group("")
		protected.Use(middleware.AuthRequired(cfg.JWTSecret))
		{
			protected.GET("/auth/me", authHandler.Me)
			protected.GET("/dashboard/stats", dashboardHandler.GetStats)

			protected.GET("/services", dashboardHandler.ListServices)
			protected.POST("/services", dashboardHandler.CreateService)
			protected.PATCH("/services/:id", dashboardHandler.UpdateService)
			protected.DELETE("/services/:id", dashboardHandler.DeleteService)

			protected.GET("/availability", dashboardHandler.GetAvailability)
			protected.PUT("/availability", dashboardHandler.UpdateAvailability)

			protected.GET("/bookings", dashboardHandler.ListBookings)
			protected.PATCH("/bookings/:id/status", dashboardHandler.UpdateBookingStatus)
		}
	}

	log.Printf("SlotFlow API listening on http://localhost:%s", cfg.Port)
	if err := r.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
