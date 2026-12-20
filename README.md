# DeployTrack

A full-stack MERN deployment and incident tracker built for DevOps and platform engineering teams.

## The Problem It Solves

Modern engineering teams ship dozens of releases across `development`, `staging`, and `production` every week. When an outage or latency regression happens, responders often waste critical minutes piecing together *what changed*, *which service was deployed*, and *who is investigating*. DeployTrack centralizes service ownership, deployment logs, incident response timelines, and DORA-style reliability metrics (deployment success rate and MTTR) into a single operational console.

## Features

- **JWT Authentication & Role-Based Access Control (RBAC)**: First registered user becomes `admin`; subsequent users default to `member`. Admins can delete services, deployments, and incidents; destructive service deletion is blocked when deployments or open incidents exist.
- **Service Registry**: Create, search (`?q=`), update, and track microservice ownership and repository links.
- **Deployment Tracking**: Log deployments by service, environment, and version; filter and paginate history; update rollout status inline (`in_progress`, `success`, `failed`, `rolled_back`).
- **Incident Management & Timeline**: Report `P1`–`P4` incidents, filter by service/severity/status, update status/severity (automatically maintaining `resolvedAt`), and collaborate on a live investigation timeline.
- **Operations Dashboard**: MongoDB aggregation pipelines power 7-day stacked deployment charts, 30-day success rate, open incidents by severity, and 30-day Mean Time To Resolve (MTTR).

## Tech Stack

- **Frontend**: React 18, Vite, React Router v6, Axios, Recharts, Plain CSS (CSS variables, dark-neutral theme)
- **Backend**: Node.js (18+, ES Modules), Express, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `morgan`, `express-rate-limit`
- **Database**: MongoDB (with `mongodb-memory-server` for isolated automated tests)
- **Testing & Tooling**: Jest, Supertest, `concurrently`, `nodemon`

## Architecture

```text
+-----------------------+        HTTP / JSON + JWT        +-------------------------+        Mongoose ODM        +-------------------+
|   React Client (Vite) | ------------------------------> |   Express REST API      | -------------------------> |     MongoDB       |
|   localhost:5173      |   Authorization: Bearer <jwt>   |   localhost:5000/api    |   Schemas & Aggregations   |   deploytrack     |
+-----------------------+                                 +-------------------------+                            +-------------------+
                                                                      |
                                           routes -> validators -> controllers -> models
                                           middleware: helmet, cors, sanitize, auth, errorHandler
```

### Folder Structure

```text
deploytrack/
├── package.json                  # Root scripts (dev, seed, test via concurrently)
├── README.md
├── server/
│   ├── package.json
│   ├── jest.config.js
│   ├── .env.example
│   └── src/
│       ├── app.js                # Express app (exported for Supertest)
│       ├── server.js             # DB connection + HTTP listener
│       ├── seed.js               # Idempotent demo data seeder
│       ├── config/db.js
│       ├── models/               # User, Service, Deployment, Incident
│       ├── controllers/          # auth, service, deployment, incident, dashboard
│       ├── routes/               # Express routers + rate limiter
│       ├── validators/           # express-validator rule sets
│       ├── middleware/           # auth (protect/restrictTo), asyncHandler, errorMiddleware, validate
│       ├── utils/                # ApiError, NoSQL sanitize helpers
│       └── tests/                # Jest + Supertest + mongodb-memory-server suite
└── client/
    ├── package.json
    ├── vite.config.js            # Includes /api dev proxy to localhost:5000
    ├── .env.example
    └── src/
        ├── api/                  # Axios instance, interceptors, domain API modules
        ├── context/AuthContext.jsx
        ├── components/           # Navbar, ProtectedRoute, Modal, StatusBadge, Loader, ErrorMessage, Pagination
        ├── pages/                # Login, Register, Dashboard, Services, Deployments, Incidents, IncidentDetail
        └── styles/global.css
```

## Setup & Installation

### Prerequisites

- Node.js 18+
- MongoDB running locally (or a MongoDB Atlas connection string)

### Install Dependencies

```bash
# Root tooling (concurrently)
npm install

# Backend dependencies
cd server && npm install

# Frontend dependencies
cd ../client && npm install
```

## Environment Variables

Copy the example environment files and configure your secrets:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### `server/.env`

| Variable | Description | Example |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `MONGO_URI` | MongoDB connection URI | `mongodb://127.0.0.1:27017/deploytrack` |
| `JWT_SECRET` | Secret key for signing JWTs | `change_me_to_a_long_random_secret` |
| `JWT_EXPIRES_IN` | JWT token expiration | `7d` |
| `CLIENT_URL` | Allowed CORS origin for frontend | `http://localhost:5173` |

### `client/.env`

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Base URL for API requests | `http://localhost:5000/api` |

## How to Run

### Seed Demo Data

```bash
npm run seed
```

### Run Development Servers (Server + Client)

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`
- Health check: `GET http://localhost:5000/api/health`

### Run Backend Tests

```bash
npm test
```

## Demo Credentials

After running `npm run seed`:

- **Admin**: `admin@demo.com` / `Admin1234`
- **Member**: `member@demo.com` / `Member1234`

## API Endpoints

All endpoints (except `/api/health`, `/api/auth/register`, and `/api/auth/login`) require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | API health status |
| `POST` | `/api/auth/register` | Public | Register user (first user is `admin`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Protected | Get authenticated user profile |
| `GET` | `/api/services` | Protected | List services (`?q=` search) |
| `POST` | `/api/services` | Protected | Create a service |
| `GET` | `/api/services/:id` | Protected | Get single service |
| `PUT` | `/api/services/:id` | Protected | Update service |
| `DELETE` | `/api/services/:id` | Admin | Delete service (blocked if deployments or open incidents exist) |
| `GET` | `/api/deployments` | Protected | List deployments (`?service=&environment=&status=&page=&limit=`) |
| `POST` | `/api/deployments` | Protected | Log a deployment |
| `GET` | `/api/deployments/:id` | Protected | Get single deployment |
| `PATCH` | `/api/deployments/:id/status` | Protected | Update deployment status/notes |
| `DELETE` | `/api/deployments/:id` | Admin | Delete deployment |
| `GET` | `/api/incidents` | Protected | List incidents (`?service=&severity=&status=&page=&limit=`) |
| `POST` | `/api/incidents` | Protected | Report a new incident |
| `GET` | `/api/incidents/:id` | Protected | Get incident details and timeline |
| `PATCH` | `/api/incidents/:id` | Protected | Update incident title, description, severity, or status |
| `POST` | `/api/incidents/:id/updates` | Protected | Append timeline update |
| `DELETE` | `/api/incidents/:id` | Admin | Delete incident |
| `GET` | `/api/dashboard/stats` | Protected | Aggregated KPIs, 7-day chart data, open incidents, MTTR |

## Screenshots

- `[TODO: Add Operations Dashboard screenshot]`
- `[TODO: Add Deployments Table & Filter screenshot]`
- `[TODO: Add Incident Detail & Timeline screenshot]`

## Testing

The backend test suite uses **Jest**, **Supertest**, and **mongodb-memory-server** so tests run completely isolated from any local MongoDB instance. Coverage includes:

- Auth registration, admin promotion for first user, duplicate email (`400`), weak password (`400`), login (`200` / `401`), and `/me` guard (`401`)
- Service creation, duplicate name rejection, updates, role-based delete (`403` for members), and deletion block when deployments exist
- Deployment creation, invalid environment rejection (`400`), environment filtering, and status updates
- Incident creation, timeline updates, and `resolvedAt` lifecycle hook on resolve/reopen
- Dashboard aggregation response shape, 7-day padding, open incident severity counts, `successRate`, and `mttrHours`

Run with:

```bash
cd server && npm test
```

## Known Limitations

- **No Refresh Tokens**: Access tokens are single JWTs stored in `localStorage` with a configurable expiry (`7d` by default); token revocation and refresh rotation are not implemented.
- **No Real-Time Updates**: Dashboard metrics, deployment rows, and incident timelines require manual refresh or navigation rather than WebSocket/SSE push updates.
- **Basic RBAC**: Two flat roles (`admin` and `member`) govern destructive deletes rather than per-service or per-team permissions.

## Future Improvements

- Add HTTP-only cookie refresh tokens and token revocation lists.
- Stream live deployment logs and incident updates over WebSockets / Server-Sent Events.
- Integrate GitHub Actions / GitLab CI webhooks to auto-log deployments on merge or tag events.
- Add Slack/PagerDuty webhook notifications for `P1`/`P2` incidents.

## AI Development Experience

During development, **Code0** was used as an AI engineering partner across scaffolding, backend pipelines, testing, and frontend UI implementation.

| Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|
| Backend scaffold, Mongoose schemas & hooks | Generated Express app structure, error middleware, pre-save password hashing, and `resolvedAt` lifecycle hook | TODO | TODO |
| Auth, CRUD validators & NoSQL sanitization | Created `express-validator` rules, `protect`/`restrictTo` middleware, and recursive operator stripping | TODO | TODO |
| Dashboard MongoDB aggregation pipelines | Built parallel `$match`/`$group`/`$project` pipelines for 7-day rollups, 30-day success rate, and MTTR | TODO | TODO |
| Automated Jest + Supertest test suite | Wrote in-memory MongoDB helper and integration tests covering auth, CRUD, RBAC, and stats | TODO | TODO |
| React + Recharts frontend & CSS theme | Built AuthContext, Axios interceptors, shared UI components, and all 7 pages with inline validation | TODO | TODO |
