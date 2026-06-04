# Express + TypeScript + Prisma Starter

REST API template with:

- Express 5
- TypeScript
- Prisma + PostgreSQL
- JWT auth
- Argon2 password hashing
- revoked-token logout

## Stack

- Node.js `>=20`
- npm
- PostgreSQL

## Quick start

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

API runs on `http://localhost:3000`.

`npm install` auto-runs `prisma generate` via `postinstall`.

## Environment

Copy [.env.example](/Users/lavergnatjeremie/Documents/template-express/.env.example) to `.env`.

Required for runtime:

```env
PORT=3000
DATABASE_URL="postgresql://user:password@host-pooler:6543/database?pgbouncer=true&sslmode=require"
JWT_SECRET="change-this-with-32+-random-chars"
```

Optional with defaults:

```env
JWT_ISSUER="template-express"
JWT_AUDIENCE="template-express-api"
ACCESS_TOKEN_TTL="15m"
```

Recommended for Prisma migrations when `DATABASE_URL` points to pooler:

```env
DIRECT_URL="postgresql://user:password@host:5432/database?sslmode=require"
```

## Scripts

```bash
npm run dev        # hot reload
npm run build      # compile to dist/
npm start          # run dist build
npm run check      # build-based sanity check
npm run db:generate
npm run db:migrate
npm run db:deploy
npm run db:setup   # generate + migrate dev
```

## Routes

### Health

`GET /api/health`

Response:

```json
{ "ok": true }
```

### Auth

`POST /api/auth/register`

```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

Response `201`:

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

`POST /api/auth/login`

Same body. Response `200` with same shape.

`GET /api/auth/me`

Header:

```http
Authorization: Bearer <token>
```

Response `200`:

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "createdAt": "2026-06-03T00:00:00.000Z"
  }
}
```

`POST /api/auth/logout`

Same `Authorization` header. Response `204`.

Logout stores token `jti` in `revoked_tokens`. Reusing same token after logout returns `401 Token revoked`.

## Validation / errors

- email normalized to lowercase
- password min `12`, max `128`
- malformed JSON returns `400`
- Zod validation errors return `400`
- duplicate email returns `409`
- bad / expired token returns `401`

## Manual smoke tests

Use [http-tests.http](/Users/lavergnatjeremie/Documents/template-express/http-tests.http) with VS Code REST Client.

Equivalent curl flow:

```bash
curl http://localhost:3000/api/health

curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"securePassword123"}'
```

## Production notes

- run `npm run build && npm start`
- put API behind HTTPS / reverse proxy
- use strong `JWT_SECRET`
- add CORS / rate limit / logs / monitoring for real app
