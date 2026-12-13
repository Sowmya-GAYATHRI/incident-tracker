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
MONGO_URI=mongodb+srv://<user>:<password>@