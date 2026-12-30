# SmartQR Check-in Frontend

Production-ready React + TypeScript + Vite frontend built specifically for the existing Spring Boot backend in `../smartqr_checkin`.

## Technology Stack

- **React 19** & **TypeScript**
- **Vite** (dev server with `/api` proxy to `http://localhost:8080`)
- **Tailwind CSS**
- **React Router v7**
- **TanStack Query v5**
- **Axios** (centralized client with JWT Bearer interceptor & 401 expiry handling)
- **React Hook Form** + **Zod**
- **Lucide React**
- **qrcode.react** (registration & ticket QR rendering + PNG export)
- **html5-qrcode** (camera QR scanner + USB/manual barcode fallback)
- **Vitest** & **React Testing Library**

## Installation

```bash
cd SmartQR-Event-CheckIn-System/frontend
npm install
```

## Environment Variables

Copy `.env.example` to `.env` if needed:

```env
# Leave empty in local Vite development to use Vite's /api -> http://localhost:8080 proxy.
# Set to your Spring Boot API origin when serving without a proxy (requires backend CORS).
VITE_API_BASE_URL=
```

## Running the Backend & Frontend

### 1. Start the Spring Boot Backend

From `SmartQR-Event-CheckIn-System/smartqr_checkin`:

```bash
./mvnw spring-boot:run
```

> **Backend Configuration Notes**:
> 1. `pom.xml` targets Java 21 (`<java.version>21</java.version>`) and supports both PostgreSQL (Supabase) and MySQL 8.
> 2. Provide `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, and a strong random `JWT_SECRET` (32+ bytes; generate via `openssl rand -base64 48`) through environment variables or an ignored `application-local.properties`.
> 3. CORS origins are configured via `CORS_ALLOWED_ORIGINS` (defaults to `http://localhost:5173`).
> 4. Initial admin seeding runs only when `ADMIN_USERNAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (8–72 chars) are all set.
> 5. For local development without SMTP, you can temporarily set `ENROLLMENT_RETURN_TICKET=true` so enrollment responses include `ticketPayload` for on-screen QR rendering; keep it `false` in production.

### 2. Start the Frontend

From `SmartQR-Event-CheckIn-System/frontend`:

```bash
npm run dev
```

Open `http://localhost:5173`.

## API Integration Map

### Public & Auth
- `POST /api/auth/register` — Organizer self-registration (`{ username, email, password }`, returns plain-text message)
- `POST /api/auth/login` — Login (`{ username, password }`, returns plain-text JWT string)
- `POST /api/auth/logout` — Revokes active JWTs for the signed-in user (authenticated)
- `GET /api/public/health` — Public health check
- `POST /api/public/events/{eventId}/enroll` — Public attendee enrollment (`{ fullName, email }`, returns `{ message, ticketPayload?, redirectUrl? }`)

### Organizer (`ROLE_ORGANIZER`)
- `GET /api/organizer/profile`
- `GET /api/organizer/events`
- `POST /api/organizer/events`
- `PUT /api/organizer/events/{id}`
- `DELETE /api/organizer/events/{id}`
- `GET /api/organizer/events/{eventId}/attendees`
- `GET /api/organizer/events/{eventId}/attendees/present`
- `GET /api/organizer/events/{eventId}/stats`
- `POST /api/organizer/scan-ticket` (JSON body `{ ticketPayload }`, returns plain-text confirmation)

### Admin (`ROLE_ADMIN`)
- `GET /api/admin/organizers`
- `DELETE /api/admin/organizers/{id}`
- `GET /api/admin/events`
- `GET /api/admin/events/organizer/{id}`
- `DELETE /api/admin/events/{id}`
- `GET /api/admin/events/{eventId}/attendees`
- `GET /api/admin/events/{eventId}/attendees/present`
- `GET /api/admin/events/{eventId}/stats`

## Verification & Testing Commands

```bash
npm run typecheck   # TypeScript check
npm run lint        # ESLint
npm test            # Vitest unit & integration tests
npm run build       # Production Vite bundle
```
