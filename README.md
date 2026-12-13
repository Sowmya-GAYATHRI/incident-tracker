# Incident Tracker

A full-stack MERN application for logging, assigning and resolving system incidents (server outages, slow APIs, failed deployments). It is a small Jira-style tool built for DevOps teams.

**Problem it solves:** when something breaks in production, teams lose track of what broke, who is fixing it and what happened along the way. Incident Tracker keeps severity, status, comments and a status timeline in one place.

## Features

- Register and log in with JWT authentication and bcrypt-hashed passwords
- Create, view and edit incidents with severity (low, medium, high, critical) and status (open, investigating, resolved)
- Filter by status and severity, search by title, and paginate results
- Automatic status timeline: every status change is recorded with who changed it and when
- Comments on incidents
- Dashboard with counts by status and severity
- Role-based access: only admins can delete incidents
- Input validation and centralized error handling with proper HTTP status codes

## Tech Stack

- **Frontend:** React (Vite), React Router, Axios
- **Backend:** Node.js, Express.js, express-validator
- **Database:** MongoDB Atlas with Mongoose
- **Auth:** JSON Web Tokens, bcryptjs
- **Testing:** Jest, Supertest

## Architecture

```
incident-tracker/
├── server/
│   ├── config/        # Database connection
│   ├── models/        # User, Incident (Mongoose schemas)
│   ├── controllers/   # authController, incidentController
│   ├── routes/        # API routes and validation rules
│   ├── middleware/    # JWT protect, adminOnly, error handler
│   ├── tests/         # Jest + Supertest suite
│   ├── app.js         # Express app (routes and middleware)
│   └── server.js      # Connects to DB and starts the server
└── client/
    └── src/
        ├── pages/       # Login, Register, IncidentList, IncidentDetail, CreateIncident, Dashboard
        ├── components/  # Navbar, ProtectedRoute
        ├── context/     # AuthContext (stores user and token)
        └── services/    # Axios instance that attaches the JWT
```

**Request flow:** React page → Axios (adds JWT header) → Express route (validation) → auth middleware → controller → Mongoose → MongoDB → JSON response.

`app.js` and `server.js` are split so tests can import the app without starting a real server.

## API Endpoints

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create a user, returns a JWT |
| POST | `/api/auth/login` | Log in, returns a JWT |
| GET | `/api/incidents` | List incidents (`status`, `severity`, `search`, `page`, `limit`) |
| POST | `/api/incidents` | Create an incident |
| GET | `/api/incidents/stats` | Counts by status and severity |
| GET | `/api/incidents/:id` | Incident detail with comments and history |
| PUT | `/api/incidents/:id` | Edit an incident |
| PATCH | `/api/incidents/:id/status` | Change status and append to history |
| POST | `/api/incidents/:id/comments` | Add a comment |
| DELETE | `/api/incidents/:id` | Delete (admin only) |

All `/api/incidents` routes require an `Authorization: Bearer <token>` header.

## Setup and Installation

**Requirements:** Node.js 18 or newer, npm, and a MongoDB Atlas database (free tier is fine).

```bash
git clone https://github.com/Sowmya-GAYATHRI/incident-tracker.git
cd incident-tracker

cd server
npm install

cd ../client
npm install
```

Create `server/.env` (see `server/.env.example`):

```
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/incident-tracker?retryWrites=true&w=majority
MONGO_URI_TEST=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/incident-tracker-test?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_string
```

`MONGO_URI_TEST` must point to a **different database** from `MONGO_URI`, because the tests delete all data in it.

## Running the Application

Open two terminals.

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev

# Terminal 2: React app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173, register an account and start creating incidents.

> Note: after changing `.env`, stop the server with Ctrl+C and start it again. Nodemon does not reload `.env`.

## Testing

```bash
cd server
npm test
```

17 automated tests cover registration, duplicate email, validation errors, login, wrong password, unauthenticated access, creating incidents, filters, status history, invalid status, comments, stats, invalid IDs and the admin-only delete check. They run against the separate test database.

I also tested every endpoint manually with curl, including failure cases (missing token, invalid severity, invalid ID, forbidden delete).

## Screenshots

| Login | Incident list |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Incident list](docs/screenshots/list.png) |

| Incident detail | Dashboard |
|---|---|
| ![Incident detail](docs/screenshots/detail.png) | ![Dashboard](docs/screenshots/dashboard.png) |

![Validation error](docs/screenshots/validation.png)

## AI Development Experience (Code0)

I used the Code0 VS Code extension (OpenRouter provider, free auto model) on the backend. Code0's default Copilot provider would not start on my Mac (macOS 13.5), so I switched provider. I treated its output as a draft: I read each change, ran the tests, and rejected what was wrong.

### Activity 1: Reviewing the server for bugs and validation gaps
- **What I asked Code0:** "Review this file for bugs, missing validation and error-handling problems. Explain each issue briefly." It reviewed the server files and produced a 7-item fix plan.
- **How it helped:** It flagged the unescaped `search` regex, error responses that could leak internal messages, and missing rate limiting.
- **What I verified myself:** I checked each item against my code. Item 4 (add ObjectId checks to update, status and comment) was unnecessary because `incidentRoutes.js` already validates ids with `idRule`. Item 6 (remove `.select('+password')` from login) would have broken login, because `password` is `select: false` and login needs the hash to compare.
- **What I changed or rejected:** I rejected items 4, 6 and 7 and told Code0 to do only three things: escape the search, improve the error handler, and add a test. Rate limiting is listed under known limitations.
- **Outcome:** Three focused changes, all tests passing.

### Activity 2: Mongoose-aware error handler
- **What I asked Code0:** Update `errorHandler.js` so Mongoose validation and cast errors return 400, duplicate keys return 409, and 500 responses do not leak details in production.
- **What Code0 got wrong:** Its first version checked `err.name === 'MongooseValidationError'`, but Mongoose's real name is `ValidationError`, so validation errors would still have returned 500. It also changed the response shape to `{ error }` while the rest of the API uses `{ message }`.
- **What I verified myself:** I read the diff before accepting it, caught both problems and asked for a fix. The final version uses `ValidationError`, keeps `{ message }`, `console.error` and the `statusCode` fallback.
- **Outcome:** `server/middleware/errorHandler.js` updated. It is not yet covered by a dedicated test.

### Activity 3: Safe search, and tests that prove it
- **What I asked Code0:** Escape regex special characters in the `search` query and add a test.
- **What Code0 got wrong:** Its first escape list, `[.^$+{}?()|\\]`, missed `*`, `[` and `]`, so searching for `*` could still crash. Its `a.b` test also passed with or without escaping, so it proved nothing.
- **What I verified myself:** I rewrote the test so it fails without escaping: it creates `Server a.b down` and `Server axb down` and expects `search=a.b` to return only one. I added a second test for `search=*`. With escaping removed, these tests failed with 500 responses. With it restored, all 17 tests pass. A later stats test also failed in that run because a crashed test left data behind.
- **Outcome:** `getIncidents` escapes the search with `/[.*+?^${}()|[\]\\]/g`. 17 passing tests, up from 15.

### What I learned
- AI suggestions can be partly wrong: two of the seven items in Code0's plan would have been harmful or pointless.
- A test is only useful if it fails without the fix.

## Bugs Found and Fixed

- **`secretOrPrivateKey must have a value` on register:** `JWT_SECRET` was missing from `.env`. Traced it from the `injected env (1)` log line and added the variable.
- **`bad auth` persisted after changing the database password:** a stale Node process still held the old credentials on port 5000. Found it with `lsof -i :5000`, killed it and restarted.
- **`app.listen is not a function`:** `app.js` was empty after splitting app and server, so `require('./app')` returned an empty object.
- **Tests failed with `ENOTFOUND`:** a placeholder `MONGO_URI_TEST` line was overriding the real one, because dotenv uses the last duplicate. Removed the duplicate.

## Known Limitations

- Users cannot be promoted to admin from the UI; the role is set directly in the database.
- Assignee is supported by the API but cannot be chosen in the UI yet.
- No refresh tokens; the JWT expires after 7 days.
- No frontend tests, only backend tests.
- No rate limiting on the login and register endpoints.
- Any authenticated user can edit any incident (no per-incident ownership rules).
- `npm audit` reports moderate warnings in dev-only dependencies.
- Not deployed; runs locally.