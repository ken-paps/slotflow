# SlotFlow — Appointment Booking & Scheduling Platform

Full-stack appointment booking and scheduling platform built with a **Go (1.27+) + Gin + GORM + MySQL** REST API (`/backend`) and a **React (Vite) + TypeScript + Tailwind CSS** web app (`/frontend`).

## Demo Credentials

- **Email:** `demo@slotflow.co.ke`
- **Password:** `password123`
- **Demo Booking Page:** `http://localhost:5173/book/fade-studio`
- **Provider Dashboard:** `http://localhost:5173/dashboard`

The backend automatically seeds this demo provider (**Fade Studio Nairobi**), 4 services priced in KES, Mon–Sat working hours (`09:00`–`18:00`, Sun closed), and 5 sample bookings on first startup if the database is empty.

---

## Project Structure

```text
slotflow/
├── .gitignore
├── README.md
├── backend/          # Go + Gin + GORM + MySQL REST API (:8080)
│   ├── .env.example
│   ├── go.mod
│   ├── main.go
│   ├── config/
│   ├── database/
│   ├── handlers/
│   ├── middleware/
│   ├── models/
│   └── utils/        # Slot slicing, overlap checks & unit tests
└── frontend/         # React + Vite + TypeScript + Tailwind CSS (:5173)
    ├── .env.example
    ├── package.json
    └── src/
```

---

## 1. Create the MySQL Database (Herd / Local MySQL)

Ensure MySQL is running on `127.0.0.1:3306` (e.g., via Laravel Herd / TablePlus / MySQL CLI), then create the database:

```sql
CREATE DATABASE IF NOT EXISTS slotflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

---

## 2. Backend Setup (`/backend`)

```bash
cd backend
copy .env.example .env    # On macOS/Linux: cp .env.example .env
go mod tidy
go test ./...
go run .
```

Default `backend/.env` values:

```env
PORT=8080
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=slotflow
JWT_SECRET=change-this-to-a-long-random-secret
CORS_ORIGIN=http://localhost:5173
```

The API runs at `http://localhost:8080/api/v1`.

### API Endpoints (`/api/v1`)

**Public**
- `POST /auth/register` — Register provider + default Mon–Sat availability rules
- `POST /auth/login` — Authenticate and receive JWT
- `GET /public/:slug` — Provider profile + active services
- `GET /public/:slug/slots?service_id=&date=YYYY-MM-DD` — Real-time available slots
- `POST /public/:slug/bookings` — Transactional booking (`409 Conflict` if slot is taken)

**Protected (Bearer JWT)**
- `GET /auth/me`
- `GET /dashboard/stats`
- `GET /services`, `POST /services`, `PATCH /services/:id`, `DELETE /services/:id`
- `GET /availability`, `PUT /availability`
- `GET /bookings?status=&date=`, `PATCH /bookings/:id/status`

---

## 3. Frontend Setup (`/frontend`)

In a second terminal:

```bash
cd frontend
copy .env.example .env    # On macOS/Linux: cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
