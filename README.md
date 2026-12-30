<div align="center">

<h1>⚡ SmartQR Check-in</h1>
<p><strong>A full-stack event management & QR-based attendance system built with Spring Boot 3 + Java 21</strong></p>

<p>
  <img src="https://img.shields.io/badge/Java-21-orange?style=for-the-badge&logo=openjdk&logoColor=white" />
  <img src="https://img.shields.io/badge/Spring_Boot-3.5.10-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white" />
  <img src="https://img.shields.io/badge/JWT-Auth-black?style=for-the-badge&logo=jsonwebtokens&logoColor=white" />
  <img src="https://img.shields.io/badge/ZXing-QR_Codes-blueviolet?style=for-the-badge" />
</p>

<p>
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" />
  <img src="https://img.shields.io/badge/Build-Maven-C71A36?style=flat-square&logo=apachemaven" />
  <img src="https://img.shields.io/badge/Status-Active-brightgreen?style=flat-square" />
  <img src="https://img.shields.io/github/last-commit/KrishSorathiya/smartqr-checkin?style=flat-square" />
  <img src="https://img.shields.io/github/issues/KrishSorathiya/smartqr-checkin?style=flat-square" />
  <img src="https://img.shields.io/github/stars/KrishSorathiya/smartqr-checkin?style=flat-square" />
  <img src="https://img.shields.io/badge/Made%20with%20%E2%9D%A4%EF%B8%8F%20in-India-orange?style=flat-square" />
</p>

<p>
  <a href="#-demo">View Demo</a> •
  <a href="#%EF%B8%8F-setup--installation">Quick Start</a> •
  <a href="#-api-reference">API Docs</a> •
  <a href="#-postman-examples">Postman Examples</a> •
  <a href="#-troubleshooting">Troubleshooting</a>
</p>

</div>

---

## 📖 What is SmartQR Check-in?

SmartQR Check-in is a production-ready event attendance platform that handles the full lifecycle of an event — from creation to door check-in. Organizers create events, attendees self-register and receive a unique QR ticket via email, and staff scan tickets at the door using a camera or USB scanner for instant verification.

```
Organizer creates event  →  QR registration link generated
         ↓
Attendee scans link  →  Fills form  →  Gets QR ticket via email
         ↓
Staff scans QR at door  →  System marks attendee present  →  Live dashboard updates
```

---

## 🎬 Demo

> 📸 Drop your screenshots in `/docs/screenshots/` and they will show here.

| Admin Dashboard | Door Scanner | Attendee Enrollment |
|:-:|:-:|:-:|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Scanner](docs/screenshots/scanner.png) | ![Enroll](docs/screenshots/enroll.png) |

> 🎥 **Video Walkthrough** — [Watch on YouTube / Loom](#) *(add your link here)*

---

## ✨ Features

### 🔐 Authentication & Authorization
- JWT-based stateless authentication (HMAC-SHA256, configurable expiry)
- Role-based access control: `ROLE_ADMIN` and `ROLE_ORGANIZER`
- BCrypt password hashing
- Auto-seeded default admin account on first startup
- Organizer self-registration endpoint

### 📅 Event Management
- Full CRUD for events (title, venue, date, description, redirect URL)
- Auto-generated unique public registration URL per event
- Organizer ownership enforcement — organizers can only modify their own events
- Admin can view and delete any event across all organizers
- Cascade deletion: removing an organizer removes all their events and attendees

### 🎟️ Attendee Enrollment
- Public enrollment endpoint — no login required for attendees
- Duplicate registration prevention via unique `(event_id, email)` constraint
- UUID-based ticket payload generation (`TICKET-{UUID}`)
- Optional post-check-in redirect URL (e.g., WhatsApp group link)

### 📧 Email Ticketing
- Async HTML email delivery (non-blocking, uses `@Async`)
- Embedded QR code PNG generated locally with ZXing (inline CID attachment — ticket tokens never leave the server)
- Professional ticket layout with event name, attendee name, QR code, and fallback ticket ID
- Gmail SMTP with TLS support

### 📸 QR Scanning & Check-in
- Camera-based QR scanning via `html5-qrcode` library
- USB barcode scanner fallback (manual text input)
- Cooldown mechanism prevents duplicate scans (1–3 second window)
- Real-time visual feedback: ✅ VALID / ❌ REJECTED
- Check-in timestamp logged on first scan

### 📊 Live Attendance Dashboard
- Real-time attendance count per event
- Live table of checked-in attendees (name, email, check-in time)
- Auto-refresh capability
- QR code display for sharing registration link

---

## 🔄 Flow Diagrams

### Attendee Journey

```
  [Organizer]                [Attendee]                  [Door Staff]
      │                          │                             │
      ▼                          │                             │
 Create Event                    │                             │
      │                          │                             │
      ▼                          │                             │
 QR Code Generated               │                             │
 (React /enroll/:eventId)     │                             │
      │                          │                             │
      ▼                          ▼                             │
 Share QR / Link ──────► Open Enrollment Form                  │
                               │                               │
                               ▼                               │
                         Submit Name + Email                    │
                               │                               │
                               ▼                               │
                    POST /api/public/events/{id}/enroll         │
                               │                               │
                               ▼                               │
                    ticketPayload = "TICKET-UUID"               │
                               │                               │
                               ▼                               │
                    📧 HTML Email Sent (Async)                  │
                               │                               │
                               ▼                               │
                    Attendee arrives at venue ─────────────────►│
                                                               ▼
                                                    Scan QR with camera
                                                    or USB scanner
                                                               │
                                                               ▼
                                              POST /api/organizer/scan-ticket
                                              { "ticketPayload": "TICKET-..." }
                                                               │
                                                    ┌──────────┴──────────┐
                                                    ▼                     ▼
                                               ✅ VALID              ❌ REJECTED
                                          (mark present,          (already scanned
                                          log checkInTime)         or invalid)
```

### JWT Token Flow

```
  Client                          Server
    │                               │
    ├── POST /api/auth/login ───────►│
    │   { username, password }       │
    │                               ▼
    │                    Validate credentials
    │                    Generate JWT (HS256)
    │◄── { token: "eyJ..." } ───────┤
    │                               │
    ├── GET /api/organizer/events ──►│
    │   Authorization: Bearer eyJ...│
    │                               ▼
    │                    JwtFilter extracts token
    │                    Validate signature + expiry
    │                    Set SecurityContext
    │◄── 200 OK [ events ] ─────────┤
```

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│             Frontend (React + TypeScript + Vite)         │
│    Login   │   Organizer Dashboard   │   Admin   │ Enroll│
└───────────────────────────┬─────────────────────────────┘
                            │ HTTP / REST
┌───────────────────────────▼─────────────────────────────┐
│                   Spring Boot Backend                    │
│                                                          │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │
│  │AuthController│  │AdminController│  │OrganizerCtrl  │  │
│  └──────┬──────┘  └──────┬───────┘  └───────┬────────┘  │
│         │                │                   │           │
│  ┌──────▼────────────────▼───────────────────▼────────┐  │
│  │                   EventService / AuthService        │  │
│  └──────────────────────────┬──────────────────────────┘  │
│                             │                             │
│  ┌──────────────────────────▼──────────────────────────┐  │
│  │  UserRepo │ EventRepo │ AttendeeRepo                 │  │
│  └──────────────────────────┬──────────────────────────┘  │
│                             │                             │
│  ┌──────────────────────────▼──────────────────────────┐  │
│  │                     MySQL Database                   │  │
│  │         users │ events │ attendees                   │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## 🗂️ Project Structure

```
smartqr_checkin/
├── src/main/java/com/smartqr/smartqr_checkin/
│   ├── config/
│   │   └── AdminInitializer.java       # Optional env-based admin bootstrap
│   ├── controller/
│   │   ├── AuthController.java         # /api/auth — login, register & logout
│   │   ├── AdminController.java        # /api/admin — admin-only routes
│   │   ├── OrganizerController.java    # /api/organizer — organizer routes
│   │   └── PublicController.java       # /api/public — health & enrollment
│   ├── dto/                            # Validated request/response DTOs
│   ├── Entity/
│   │   ├── User.java                   # Admin / Organizer (with tokenVersion)
│   │   ├── Event.java                  # Event with registration URL
│   │   └── Attendee.java               # Attendee with QR ticket payload
│   ├── exception/
│   │   ├── ApiException.java
│   │   └── GlobalExceptionHandler.java # Sanitized REST error responses
│   ├── repository/
│   │   ├── UserRepository.java
│   │   ├── EventRepository.java
│   │   └── AttendeeRepository.java
│   ├── security/
│   │   ├── SecurityConfig.java         # Route protection, headers & CORS
│   │   ├── RateLimitFilter.java        # Per-IP rate limiting
│   │   └── JwtFilter.java              # Bearer token & tokenVersion check
│   └── service/
│       ├── AuthService.java            # Registration, login & logout revocation
│       ├── EventService.java           # Core business logic (atomic check-in)
│       ├── EmailService.java           # Async HTML email with inline ZXing QR
│       ├── JwtService.java             # HS256 JWT (iss, aud, ver, jti)
│       └── CustomUserDetailsService.java
├── src/main/resources/
│   └── application.properties          # Environment-variable-only config
└── pom.xml
```

---

## 🔌 API Reference

### Auth — `/api/auth`

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/api/auth/register` | Public | Register a new organizer |
| `POST` | `/api/auth/login` | Public | Login, returns JWT token |
| `POST` | `/api/auth/logout` | Authenticated | Revokes all active JWTs for the current user |

### Admin — `/api/admin` (Requires `ROLE_ADMIN`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/admin/organizers` | List all organizers |
| `DELETE` | `/api/admin/organizers/{id}` | Delete organizer + cascade |
| `GET` | `/api/admin/events` | List all events |
| `GET` | `/api/admin/events/organizer/{id}` | Events by organizer |
| `DELETE` | `/api/admin/events/{id}` | Delete any event |
| `GET` | `/api/admin/events/{eventId}/attendees` | All attendees for event |
| `GET` | `/api/admin/events/{eventId}/attendees/present` | Checked-in attendees only |
| `GET` | `/api/admin/events/{eventId}/stats` | Live attendance count |

### Organizer — `/api/organizer` (Requires `ROLE_ORGANIZER`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/organizer/profile` | Get own profile |
| `POST` | `/api/organizer/events` | Create event |
| `PUT` | `/api/organizer/events/{id}` | Update own event |
| `DELETE` | `/api/organizer/events/{id}` | Delete own event |
| `GET` | `/api/organizer/events` | List own events |
| `GET` | `/api/organizer/events/{eventId}/attendees` | All attendees |
| `GET` | `/api/organizer/events/{eventId}/attendees/present` | Present attendees |
| `GET` | `/api/organizer/events/{eventId}/stats` | Live count |
| `POST` | `/api/organizer/scan-ticket` | Verify & check-in ticket (JSON body: `{"ticketPayload":"TICKET-xxx"}`) |

### Public — `/api/public` (No Auth)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/public/health` | Liveness health check |
| `POST` | `/api/public/events/{eventId}/enroll` | Attendee self-enrollment |

---

## 📬 Postman Examples

> Base URL: `http://localhost:8080`
> For protected routes, add header: `Authorization: Bearer <your_token>`

---

### 1. Register Organizer

```
POST /api/auth/register
Content-Type: application/json
```

**Request Body:**
```json
{
  "username": "krish_org",
  "email": "krish@example.com",
  "password": "password123"
}
```

**Response `200 OK`:**
```
Organizer Registered Successfully!
```

**Response (duplicate username):**
```
Username Already Exists!
```

---

### 2. Login (Admin or Organizer)

```
POST /api/auth/login
Content-Type: application/json
```

**Request Body:**
```json
{
  "username": "Admin",
  "password": "<your-admin-password>"
}
```

**Response `200 OK`:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJBZG1pbiIsImlhdCI6MTcxMTQ1MDAwMCwiZXhwIjoxNzExNDg2MDAwfQ.abc123xyz"
}
```

> Copy this token — you'll use it as `Bearer <token>` in all protected requests.

---

### 3. Create Event (Organizer)

```
POST /api/organizer/events
Authorization: Bearer <organizer_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "Annual Tech Fest 2026",
  "description": "A celebration of innovation and technology",
  "venue": "Main Auditorium, Block A",
  "eventDate": "2026-12-15T10:00:00",
  "redirectUrl": "https://chat.whatsapp.com/your-group-link"
}
```

**Response `200 OK`:**
```json
{
  "id": 1,
  "title": "Annual Tech Fest 2026",
  "description": "A celebration of innovation and technology",
  "venue": "Main Auditorium, Block A",
  "eventDate": "2026-12-15T10:00:00",
  "registrationUrl": "http://localhost:8080/api/public/events/1/enroll",
  "redirectUrl": "https://chat.whatsapp.com/your-group-link",
  "createdAt": "2026-03-26T10:00:00",
  "updatedAt": "2026-03-26T10:00:00"
}
```

---

### 4. Get My Events (Organizer)

```
GET /api/organizer/events
Authorization: Bearer <organizer_token>
```

**Response `200 OK`:**
```json
[
  {
    "id": 1,
    "title": "Annual Tech Fest 2026",
    "venue": "Main Auditorium, Block A",
    "eventDate": "2026-12-15T10:00:00",
    "registrationUrl": "http://localhost:8080/api/public/events/1/enroll",
    "createdAt": "2026-03-26T10:00:00"
  }
]
```

---

### 5. Update Event (Organizer)

```
PUT /api/organizer/events/1
Authorization: Bearer <organizer_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "Annual Tech Fest 2026 - Updated",
  "description": "Updated description",
  "venue": "New Venue Hall",
  "eventDate": "2026-12-20T09:00:00",
  "redirectUrl": "https://chat.whatsapp.com/new-link"
}
```

**Response `200 OK`:**
```json
{
  "id": 1,
  "title": "Annual Tech Fest 2026 - Updated",
  "venue": "New Venue Hall",
  "eventDate": "2026-12-20T09:00:00",
  "updatedAt": "2026-03-26T11:00:00"
}
```

---

### 6. Enroll Attendee (Public — No Auth)

```
POST /api/public/events/1/enroll
Content-Type: application/json
```

**Request Body:**
```json
{
  "fullName": "Krish Sorathiya",
  "email": "krish@example.com"
}
```

**Response `200 OK`:**
```json
{
  "message": "Enrollment successful! Check your email for the QR ticket.",
  "ticketPayload": "TICKET-A1B2C3D4-E5F6-7890-ABCD-EF1234567890",
  "redirectUrl": "https://chat.whatsapp.com/your-group-link"
}
```

**Response (duplicate email):**
```json
{
  "error": "This email is already registered for this event."
}
```

> After this call, the attendee receives an HTML email with an embedded QR code.

---

### 7. Scan Ticket at Door (Organizer)

```
POST /api/organizer/scan-ticket
Authorization: Bearer <organizer_token>
Content-Type: application/json

{
  "ticketPayload": "TICKET-A1B2C3D4-E5F6-7890-ABCD-EF1234567890"
}
```

**Response `200 OK` (first scan):**
```
Access Granted: Krish Sorathiya
```

**Response `409 Conflict` (already scanned):**
```json
{
  "error": "Ticket already scanned at 2026-12-15T10:45:23"
}
```

**Response `404 Not Found` (invalid ticket):**
```json
{
  "error": "Invalid Ticket."
}
```

---

### 8. Get Live Attendance Stats (Admin)

```
GET /api/admin/events/1/stats
Authorization: Bearer <admin_token>
```

**Response `200 OK`:**
```json
{
  "presentCount": 42
}
```

---

### 9. Get Present Attendees (Admin)

```
GET /api/admin/events/1/attendees/present
Authorization: Bearer <admin_token>
```

**Response `200 OK`:**
```json
[
  {
    "id": 3,
    "fullName": "Krish Sorathiya",
    "email": "krish@example.com",
    "ticketPayload": "TICKET-A1B2C3D4-E5F6-7890-ABCD-EF1234567890",
    "present": true,
    "checkInTime": "2026-12-15T10:45:23",
    "enrolledAt": "2026-12-10T09:30:00"
  },
  {
    "id": 7,
    "fullName": "Raj Patel",
    "email": "raj@example.com",
    "ticketPayload": "TICKET-B2C3D4E5-F6A7-8901-BCDE-F12345678901",
    "present": true,
    "checkInTime": "2026-12-15T10:47:10",
    "enrolledAt": "2026-12-11T14:20:00"
  }
]
```

---

### 10. Get All Organizers (Admin)

```
GET /api/admin/organizers
Authorization: Bearer <admin_token>
```

**Response `200 OK`:**
```json
[
  {
    "id": 2,
    "username": "krish_org",
    "email": "krish@example.com",
    "role": "ROLE_ORGANIZER",
    "createdAt": "2026-03-26T09:00:00"
  }
]
```

---

### 11. Delete Organizer (Admin)

```
DELETE /api/admin/organizers/2
Authorization: Bearer <admin_token>
```

**Response `200 OK`:**
```json
{
  "message": "Organizer and all associated events deleted successfully."
}
```

**Response (trying to delete admin):**
```json
{
  "error": "Admin accounts cannot be deleted via this endpoint."
}
```

---

### 12. Get Organizer Profile

```
GET /api/organizer/profile
Authorization: Bearer <organizer_token>
```

**Response `200 OK`:**
```json
{
  "id": 2,
  "username": "krish_org",
  "email": "krish@example.com",
  "role": "ROLE_ORGANIZER",
  "createdAt": "2026-03-26T09:00:00",
  "updatedAt": "2026-03-26T09:00:00"
}
```

---

### 13. Delete Own Event (Organizer)

```
DELETE /api/organizer/events/1
Authorization: Bearer <organizer_token>
```

**Response `200 OK`:**
```json
{
  "message": "Event deleted successfully."
}
```

**Response (not your event):**
```json
{
  "error": "Event not found or you do not own this event."
}
```

---

### Common Error Responses

| Status | Meaning | Example |
|--------|---------|---------|
| `400 Bad Request` | Validation failed or business rule violated | `"This email is already registered"` |
| `401 Unauthorized` | No token or invalid token | Spring Security default response |
| `403 Forbidden` | Valid token but wrong role | Spring Security default response |

---

## 🗄️ Data Model

```
users
├── id (PK)
├── username (unique)
├── email (unique)
├── password (BCrypt)
├── role (ROLE_ADMIN | ROLE_ORGANIZER)
└── createdAt, updatedAt

events
├── id (PK)
├── title, description, venue
├── eventDate (must be future/present)
├── registrationUrl (auto-generated, unique)
├── redirectUrl (optional post-checkin redirect)
├── organizer_id (FK → users)
└── createdAt, updatedAt

attendees
├── id (PK)
├── event_id (FK → events)
├── fullName, email
├── ticketPayload (TICKET-UUID, unique)
├── isPresent (default false)
├── checkInTime (set on scan)
├── enrolledAt
└── UNIQUE(event_id, email)
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Java 21+
- Maven 3.8+
- MySQL 8.0+
- Gmail account with [App Password](https://support.google.com/accounts/answer/185833) enabled

### 1. Clone the repository

```bash
git clone https://github.com/KrishSorathiya/smartqr-checkin.git
cd smartqr-checkin/smartqr_checkin
```

### 2. Configure `application.properties`

```properties
# Database
spring.datasource.url=jdbc:mysql://localhost:3306/smart_qr_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD

# Mail (Gmail)
spring.mail.username=your-email@gmail.com
spring.mail.password=your-app-specific-password

# JWT
jwt.secret=your-256-bit-secret-key-here
jwt.expiration-ms=3600000
```

> ⚠️ Never commit real credentials. Use environment variables or an ignored `application-local.properties` file in production.

### 3. Build & Run

```bash
mvn clean install
mvn spring-boot:run
```

The app starts at `http://localhost:8080`

### 4. Initial Admin Bootstrap

Set `ADMIN_USERNAME`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD` (12+ characters recommended) as environment variables on first startup to seed an admin account. If unset, seeding is skipped automatically.

> Remove or rotate the bootstrap password after initial setup.

---

## 🌍 Environment Variables Reference

| Key | Description | Example |
|-----|-------------|---------|
| `server.port` | Port the app runs on | `8080` |
| `spring.datasource.url` | MySQL JDBC connection string | `jdbc:mysql://localhost:3306/smart_qr_db` |
| `spring.datasource.username` | MySQL username | `root` |
| `spring.datasource.password` | MySQL password | `yourpassword` |
| `spring.jpa.hibernate.ddl-auto` | Schema strategy | `create` first run, then `update` |
| `spring.mail.host` | SMTP host | `smtp.gmail.com` |
| `spring.mail.port` | SMTP port | `587` |
| `spring.mail.username` | Sender Gmail address | `you@gmail.com` |
| `spring.mail.password` | Gmail App Password | `xxxx xxxx xxxx xxxx` |
| `jwt.secret` | HMAC-SHA256 signing key (min 32 chars) | `your-super-secret-key` |
| `jwt.expiration-ms` | Token lifetime in milliseconds | `3600000` (1 hour) |

> 💡 `ddl-auto=create` drops and recreates tables on every startup. Switch to `update` after your first run to preserve data.

---

## 🖥️ Frontend Pages (React App)

| Page | Route | Description |
|------|-------|-------------|
| Login | `/login` | Sign-in portal for admins & organizers |
| Register | `/register` | Organizer self-registration |
| Organizer Dashboard | `/organizer` | Create/manage events & view live attendance |
| Door Scanner | `/organizer/scanner` | Camera + USB QR scanner for check-in |
| Admin Console | `/admin` | Manage organizers, events & attendance |
| Attendee Enrollment | `/enroll/:eventId` | Public registration form |

---

## 🔒 Security Model

```
Public Routes          → POST /api/auth/login, POST /api/auth/register,
                         POST /api/public/events/*/enroll, GET /api/public/health
Authenticated Routes   → POST /api/auth/logout
ROLE_ADMIN Routes      → /api/admin/**
ROLE_ORGANIZER Routes  → /api/organizer/**
All other routes       → Require authentication
```

- Tokens are passed as `Authorization: Bearer <token>` header (HS256, `iss`/`aud`/`ver`/`jti` claims)
- Tokens expire after 1 hour (configurable via `jwt.expiration-ms`) and are revoked server-side on logout via `tokenVersion`
- Organizers are scoped to their own events; cross-organizer access and double check-ins are blocked atomically
- Per-IP rate limiting protects login, registration, enrollment, and scan endpoints
- QR images are generated locally with ZXing and embedded as inline CID email attachments

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Spring Boot 3.5.10, Java 21 |
| Security | Spring Security, JWT (`jjwt` 0.12.6), Bucket-free in-memory rate limiter |
| Database | PostgreSQL (Supabase) & MySQL 8, Spring Data JPA, Hibernate |
| Email | Spring Mail, Gmail SMTP (STARTTLS required) |
| QR Generation | Google ZXing 3.5.3 (local PNG generation, inline CID email attachment) |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, `qrcode.react`, `html5-qrcode` |
| Build | Maven & npm |
| Utilities | Lombok, Spring DevTools |

---

## 🐛 Troubleshooting

### ❌ `Communications link failure` (MySQL)
MySQL is not running or the DB URL is wrong.
```bash
# Start MySQL (Windows)
net start mysql

# Verify connection
mysql -u root -p -e "SHOW DATABASES;"
```

---

### ❌ `535-5.7.8 Username and Password not accepted` (Gmail)
You're using your Gmail login password instead of an App Password.
1. Go to [Google Account → Security](https://myaccount.google.com/security)
2. Enable 2-Step Verification
3. Go to [App Passwords](https://myaccount.google.com/apppasswords)
4. Generate a password for "Mail" and paste it into `spring.mail.password`

---

### ❌ `403 Forbidden` on API calls
Your JWT token expired or wasn't stored correctly.
- Open DevTools → Application → Local Storage → check `adminToken`
- Log out and log back in to get a fresh token

---

### ❌ `Table 'users' doesn't exist` on startup
Set `spring.jpa.hibernate.ddl-auto=create` for the first run, then switch to `update`.

---

### ❌ CORS error in browser console
Add `@CrossOrigin` to your controllers or configure a global CORS bean in `SecurityConfig`.

---

## 🙏 Acknowledgements

- [Spring Boot](https://spring.io/projects/spring-boot) — Backend framework
- [jjwt](https://github.com/jwtk/jjwt) — JWT library for Java
- [Google ZXing](https://github.com/zxing/zxing) — Local QR code generation
- [html5-qrcode](https://github.com/mebjas/html5-qrcode) — Browser-based QR scanner
- [qrcode.react](https://github.com/zpao/qrcode.react) — Frontend QR rendering
- [Lombok](https://projectlombok.org) — Boilerplate reduction

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 👨‍💻 Author

**Krish Sorathiya**
- GitHub: [@KrishSorathiya](https://github.com/KrishSorathiya)

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">
  <p>If this project helped you, consider giving it a ⭐ — it means a lot!</p>
  <p>Built with ☕ and Spring Boot</p>
</div>
