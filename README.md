# Experiences Marketplace Backend

Backend API for an Experiences marketplace with authentication, RBAC, and booking functionality.

## Tech Stack

- Node.js
- Express
- TypeScript
- PostgreSQL
- JWT Authentication
- Zod validation

---

## Setup Instructions

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd marketplace
```

### 2. Install dependencies

```bash
npm install
```

---

## Environment Variables

Create a `.env` file in the root:

```
PORT=3000
DATABASE_URL=postgres://user:password@localhost:5432/experiences
JWT_SECRET=supersecret
```

---

## Database Setup

Run the following SQL in PostgreSQL:

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT CHECK (role IN ('admin','host','user')) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE experiences (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  price INTEGER,
  start_time TIMESTAMP,
  created_by INTEGER REFERENCES users(id),
  status TEXT CHECK (status IN ('draft','published','blocked')) DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  experience_id INTEGER REFERENCES experiences(id),
  user_id INTEGER REFERENCES users(id),
  seats INTEGER CHECK (seats >= 1),
  status TEXT CHECK (status IN ('confirmed','cancelled')) DEFAULT 'confirmed',
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (experience_id, user_id)
);

CREATE INDEX idx_experiences_location_start
ON experiences(location, start_time);

CREATE INDEX idx_bookings_user_exp
ON bookings(user_id, experience_id);
```

---

## How to Run

Development:

```bash
npm run dev
```

Production build:

```bash
npm run build
npm start
```

Server runs at:

```
http://localhost:3000
```

---

## RBAC Rules Implemented

- Only **host** or **admin** can create experiences
- Experiences are created in **draft** state
- Only the **owner host** or **admin** can publish an experience
- Only **admin** can block an experience
- Only **user** or **admin** can book experiences
- A **host cannot book their own experience**
- Duplicate bookings by same user are prevented

---

## Indexes and Reasoning

1. `experiences(location, start_time)`
   - Speeds up filtered experience searches by location and time range.

2. `bookings(user_id, experience_id)`
   - Improves performance for booking lookups and duplicate booking checks.

---

## Example API Requests

### Signup (User)

```bash
curl -X POST http://localhost:3000/auth/signup \
-H "Content-Type: application/json" \
-d '{"email":"user@test.com","password":"123456","role":"user"}'
```

### Signup (Host)

```bash
curl -X POST http://localhost:3000/auth/signup \
-H "Content-Type: application/json" \
-d '{"email":"host@test.com","password":"123456","role":"host"}'
```

---

### Login

```bash
curl -X POST http://localhost:3000/auth/login \
-H "Content-Type: application/json" \
-d '{"email":"host@test.com","password":"123456"}'
```

---

### Create Experience (Host/Admin)

```bash
curl -X POST http://localhost:3000/experiences \
-H "Authorization: Bearer HOST_TOKEN" \
-H "Content-Type: application/json" \
-d '{
  "title":"Hiking",
  "description":"Mountain hike",
  "location":"Goa",
  "price":1000,
  "start_time":"2026-03-01T10:00:00"
}'
```

---

### Publish Experience

```bash
curl -X PATCH http://localhost:3000/experiences/1/publish \
-H "Authorization: Bearer HOST_TOKEN"
```

---

### Block Experience (Admin)

```bash
curl -X PATCH http://localhost:3000/experiences/1/block \
-H "Authorization: Bearer ADMIN_TOKEN"
```

---

### List Published Experiences

```bash
curl "http://localhost:3000/experiences?location=Goa&page=1&limit=10&sort=asc"
```

---

### Book Experience

```bash
curl -X POST http://localhost:3000/experiences/1/book \
-H "Authorization: Bearer USER_TOKEN" \
-H "Content-Type: application/json" \
-d '{"seats":2}'
```

---

## Health Check

```bash
GET /health
```

Response:

```json
{ "status": "ok" }
```

---

## Observability

- Request logging middleware:
  - method
  - path
  - status
  - latency

- `/health` endpoint checks database connectivity
