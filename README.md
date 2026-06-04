# template-express

Template Express + TypeScript + Prisma 7 + PostgreSQL prêt pour:
- inscription
- login
- middleware JWT
- blacklist de token
- ajout simple de nouvelles routes

## Stack

- Node `>= 20`
- Express `5`
- TypeScript
- Prisma `7`
- PostgreSQL
- `@prisma/adapter-pg`
- `jose` pour JWT
- `argon2` en mode `argon2id`
- `zod` pour validation env + payloads

## Ce que fait template

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/health`

Auth:
- mot de passe hashé en `argon2id`
- JWT signé en `HS256`
- token blacklisté par `jti` en DB
- middleware `requireAuth` pour protéger routes

## Structure

```txt
src/
  app.ts
  server.ts
  lib/
    env.ts
    jwt.ts
    password.ts
    prisma.ts
  middlewares/
    auth.middleware.ts
  routes/
    auth.routes.ts
    index.ts
  utils/
    async-handler.ts
prisma/
  schema.prisma
  migrations/
```

## Variables d'env

Voir [`.env.example`](/Users/lavergnatjeremie/Documents/template-express/.env.example).

```env
PORT=3000
DATABASE_URL="postgresql://user:password@host-pooler:6543/database?pgbouncer=true&sslmode=require"
DIRECT_URL="postgresql://user:password@host:5432/database?sslmode=require"
JWT_SECRET="change-this-with-32+-random-chars"
JWT_ISSUER="template-express"
JWT_AUDIENCE="template-express-api"
ACCESS_TOKEN_TTL="15m"
```

Usage:
- `DATABASE_URL`: URL runtime poolée. Neon/Supabase pooler.
- `DIRECT_URL`: URL directe pour Prisma CLI/migrations.
- `JWT_SECRET`: min `32` chars.

Pattern conseillé:
- Neon/Supabase pooler -> `DATABASE_URL`
- connexion directe -> `DIRECT_URL`

`prisma.config.ts` prend `DIRECT_URL` si présente, sinon fallback sur `DATABASE_URL`.

## Installation

```bash
rtk npm install
```

## Démarrage

### 1. Renseigner `.env`

Mettre vraies URLs PostgreSQL Neon/Supabase.

### 2. Générer client Prisma

```bash
rtk npm run db:generate
```

### 3. Appliquer migration

Dev:

```bash
rtk npm run db:migrate
```

Deploy:

```bash
rtk npm run db:deploy
```

### 4. Lancer API

Dev:

```bash
rtk npm run dev
```

Prod locale:

```bash
rtk npm run build
rtk npm run start
```

## Endpoints

### `GET /api/health`

```json
{ "ok": true }
```

### `POST /api/auth/register`

Body:

```json
{
  "email": "user@example.com",
  "password": "very-strong-password"
}
```

Contraintes:
- email normalisé en lowercase
- password min `12`, max `128`

Réponse `201`:

```json
{
  "token": "jwt",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "createdAt": "2026-06-03T00:00:00.000Z"
  }
}
```

### `POST /api/auth/login`

Body:

```json
{
  "email": "user@example.com",
  "password": "very-strong-password"
}
```

Réponse `200`:

```json
{
  "token": "jwt",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "createdAt": "2026-06-03T00:00:00.000Z"
  }
}
```

### `POST /api/auth/logout`

Header:

```http
Authorization: Bearer <token>
```

Effet:
- extrait `jti`
- insère token en blacklist
- token devient invalide pour `requireAuth`

Réponse `204`.

### `GET /api/auth/me`

Header:

```http
Authorization: Bearer <token>
```

Réponse `200`:

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "createdAt": "2026-06-03T00:00:00.000Z"
  }
}
```

## Exemples `curl`

Register:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"very-strong-password"}'
```

Login:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"very-strong-password"}'
```

Me:

```bash
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <token>"
```

Logout:

```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer <token>"
```

## Middleware auth

Middleware principal:
[src/middlewares/auth.middleware.ts](/Users/lavergnatjeremie/Documents/template-express/src/middlewares/auth.middleware.ts)

Il fait:
1. lit header `Authorization`
2. vérifie JWT
3. check blacklist table `revoked_tokens`
4. injecte `req.auth` + `req.token`

Si token invalide/révoqué:
- `401 Unauthorized`

## Ajouter une route protégée

Créer route:

```ts
import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/private", requireAuth, (req, res) => {
  res.json({
    userId: req.auth?.sub,
    email: req.auth?.email
  });
});

export const demoRouter = router;
```

Puis brancher dans [`src/routes/index.ts`](/Users/lavergnatjeremie/Documents/template-express/src/routes/index.ts):

```ts
router.use("/demo", demoRouter);
```

## Prisma

Schema:
[prisma/schema.prisma](/Users/lavergnatjeremie/Documents/template-express/prisma/schema.prisma)

Modèles:
- `User`
- `RevokedToken`

Migration initiale déjà présente:
[prisma/migrations/0001_init/migration.sql](/Users/lavergnatjeremie/Documents/template-express/prisma/migrations/0001_init/migration.sql)

Client généré dans:

```txt
src/generated/prisma
```

## Sécurité

### Hash mot de passe

Config actuelle:

```ts
memoryCost: 19456
timeCost: 2
parallelism: 1
type: argon2id
```

### JWT

Payload utile:
- `sub`: user id
- `email`
- `jti`
- `iss`
- `aud`
- `exp`

TTL piloté par:

```env
ACCESS_TOKEN_TTL=15m
```

## Scripts

```bash
rtk npm run dev
rtk npm run build
rtk npm run start
rtk npm run db:generate
rtk npm run db:migrate
rtk npm run db:deploy
```

## Points à connaître

- pas de refresh token
- pas de reset password
- pas de rôles/permissions
- pas de rate limiting
- pas de cleanup auto des tokens expirés blacklistés

Volontaire: template minimal, base propre.
