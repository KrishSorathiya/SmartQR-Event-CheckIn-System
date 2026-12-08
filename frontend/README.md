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

> **Important Backend Notes Observed in Source Code**:
> 1. `pom.xml` targets Java 21 (`<java.version>21</java.version>`), and MySQL 8 must be running on port `3306`.
> 2. `JwtService.java` injects `@Value("${jwt.secret}")` and `@Value("${jwt.expiration-ms}")`, whereas `application.properties` defines `app.jwt.secret` and `app.jwt.expiration-ms`. Pass `--jwt.secret=... --jwt.expiration-ms=3600000` at runtime or align the property keys in `application.properties`.
> 3. `AdminInitializer.java` seeds the default admin with `role = "ADMIN"`, whereas `SecurityConfig.java` checks `hasAuthority("ROLE_ADMIN")` for `/api/admin/**`. Update `AdminInitializer.java` to `"ROLE_ADMIN"` so the seeded admin can access `/api/admin/**`.
> 4. `SecurityConfig.java` does not configure CORS. In local development, Vite proxies `/api` to `http://localhost:8080` so no CORS configuration is needed. For cross-origin production hosting, configure `.cors(...)` in `SecurityConfig.java`.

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
- `POST /api/public/events/{eventId}/enroll` — Public attendee enrollment (`{ fullName, email }`, returns `{ message, ticketPayload, redirectUrl? }`)

### Organizer (`ROLE_ORGANIZER`)
- `GET /api/organizer/profile`
- `GET /api/organizer/events`
- `POST /api/organizer/events`
- `PUT /api/organizer/events/{id}`
- `DELETE /api/organizer/events/{id}`
- `GET /api/organizer/events/{eventId}/attendees`
- `GET /api/organizer/events/{eventId}/attendees/present`
- `GET /api/organizer/events/{eventId}/stats`
- `POST /api/organizer/scan-ticket?ticketPayload=...`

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
