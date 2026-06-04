# Express + TypeScript + Prisma Starter

Starter template for building REST APIs with Express, TypeScript, and Prisma. Includes JWT authentication, password hashing, and PostgreSQL support.

---

## Prerequisites

- Node.js >= 20
- PostgreSQL database
- npm or pnpm

---

## Installation

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env` and update with your database credentials:

```bash
cp .env.example .env
```

Required environment variables:

```env
PORT=3000
DATABASE_URL="postgresql://user:password@host:5432/database?sslmode=require"
DIRECT_URL="postgresql://user:password@host:5432/database?sslmode=require"
JWT_SECRET="your_secure_random_string_minimum_32_characters"
ACCESS_TOKEN_TTL=15m
```

> **Note:** Generate a secure JWT secret using `openssl rand -base64 32`

### 3. Initialize Prisma

```bash
npm run db:generate
npm run db:migrate
```

### 4. Start the server

```bash
# Development mode with hot reload
npm run dev

# Production mode
npm run build
npm start
```

The API will be available at `http://localhost:3000`

---

## API Endpoints

### Health Check

```
GET /api/health
```

Returns `{"ok": true}` to verify the API is running.

### Authentication

#### Register

```
POST /api/auth/register
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Constraints:**

- Email: valid format, normalized to lowercase
- Password: minimum 12 characters, maximum 128

**Response (201):**

```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "createdAt": "2026-06-03T00:00:00.000Z"
  }
}
```

#### Login

```
POST /api/auth/login
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response (200):**

```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "createdAt": "2026-06-03T00:00:00.000Z"
  }
}
```

#### Get Current User

```
GET /api/auth/me
```

**Headers:**

```
Authorization: Bearer <token>
```

**Response (200):**

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "createdAt": "2026-06-03T00:00:00.000Z"
  }
}
```

#### Logout

```
POST /api/auth/logout
```

**Headers:**

```
Authorization: Bearer <token>
```

**Response (204):** No content

> **Note:** Tokens are invalidated server-side via blacklist.

---

## Usage Examples

### Register a new user

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"securePassword123"}'
```

### Login and get JWT token

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"securePassword123"}'
```

### Access protected route

```bash
TOKEN="your_jwt_token_here"
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

---

## Adding Routes

### Create a protected route

1. Create a new route file:

```typescript
// src/routes/demo.ts
import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.get("/private", requireAuth, (req, res) => {
  res.json({
    userId: req.auth?.sub,
    email: req.auth?.email,
  });
});

export const demoRouter = router;
```

2. Mount the route in `src/routes/index.ts`:

```typescript
import { demoRouter } from "./demo.ts";
router.use("/demo", demoRouter);
```

The route will be available at `GET /api/demo/private` with JWT authentication required.

---

## Security

### Implemented

- Passwords hashed with Argon2 (argon2id variant)
- JWT tokens signed with HS256
- Input validation with Zod
- Token blacklist for logout functionality
- Environment variable validation

### Production Checklist

- [ ] Use HTTPS (reverse proxy or direct)
- [ ] Generate a strong JWT secret (32+ random characters)
- [ ] Configure CORS appropriately for your frontend
- [ ] Set up rate limiting
- [ ] Configure proper database connection pooling
- [ ] Set up monitoring and logging
- [ ] Implement proper error tracking

---

## Project Structure

```
src/
  app.ts              # Express application configuration
  server.ts           # Server entry point
  lib/
    env.ts            # Environment validation
    jwt.ts            # JWT utilities
    password.ts       # Password hashing
    prisma.ts         # Prisma client
  middlewares/
    auth.middleware.ts # Authentication middleware
  routes/
    auth.routes.ts    # Authentication routes
    index.ts          # Route aggregation
  utils/
    async-handler.ts  # Async error handling
prisma/
  schema.prisma       # Database schema
  migrations/         # Database migrations
```

---

## Technology Stack

| Component  | Version                   |
| ---------- | ------------------------- |
| Node.js    | >= 20                     |
| Express    | 5.x                       |
| TypeScript | 6.x                       |
| Prisma     | 7.x                       |
| PostgreSQL | 14+                       |
| Jose       | 6.x (JWT)                 |
| Argon2     | 0.44.x (password hashing) |
| Zod        | 4.x (validation)          |

---

## Available Scripts

| Script                | Description                               |
| --------------------- | ----------------------------------------- |
| `npm run dev`         | Start development server with hot reload  |
| `npm run build`       | Compile TypeScript to JavaScript          |
| `npm start`           | Start production server                   |
| `npm run db:generate` | Generate Prisma client                    |
| `npm run db:migrate`  | Create and apply migrations (development) |
| `npm run db:deploy`   | Apply migrations (production)             |

---

## Configuration Reference

### Environment Variables

| Variable           | Required | Default              | Description                                |
| ------------------ | -------- | -------------------- | ------------------------------------------ |
| `PORT`             | No       | 3000                 | API server port                            |
| `DATABASE_URL`     | Yes      | -                    | PostgreSQL connection URL (runtime)        |
| `DIRECT_URL`       | No       | -                    | PostgreSQL connection URL (for migrations) |
| `JWT_SECRET`       | Yes      | -                    | JWT signing secret (min 32 chars)          |
| `JWT_ISSUER`       | No       | template-express     | JWT issuer                                 |
| `JWT_AUDIENCE`     | No       | template-express-api | JWT audience                               |
| `ACCESS_TOKEN_TTL` | No       | 15m                  | Token expiration time                      |

> **Note:** For connection pooling services (Neon, Supabase), use `DATABASE_URL` for runtime and `DIRECT_URL` for Prisma CLI operations.

---

## Database Schema

### Models

#### User

- `id`: UUID, primary key
- `email`: String, unique, normalized to lowercase
- `passwordHash`: String, Argon2 hash
- `createdAt`: DateTime
- `updatedAt`: DateTime

#### RevokedToken

- `id`: UUID, primary key
- `jti`: UUID, unique, JWT ID
- `userId`: UUID, foreign key to User
- `expiresAt`: DateTime, token expiration
- `revokedAt`: DateTime, when token was revoked

---

## License

MIT
