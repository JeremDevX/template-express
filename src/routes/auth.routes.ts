import { Prisma } from "../generated/prisma/client.js";
import { Router } from "express";
import { z } from "zod";
import { verifyPassword, hashPassword } from "../lib/password.js";
import { prisma } from "../lib/prisma.js";
import { signAccessToken } from "../lib/jwt.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { asyncHandler } from "../utils/async-handler.js";

const credentialsSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(12).max(128)
});

const router = Router();

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const data = credentialsSchema.parse(req.body);
    const passwordHash = await hashPassword(data.password);

    try {
      const user = await prisma.user.create({
        data: {
          email: data.email,
          passwordHash
        },
        select: {
          id: true,
          email: true,
          createdAt: true
        }
      });

      const { token } = await signAccessToken(user);

      res.status(201).json({
        token,
        user
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        res.status(409).json({ error: "Email already in use" });
        return;
      }

      throw error;
    }
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const data = credentialsSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: data.email }
    });

    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const isValid = await verifyPassword(user.passwordHash, data.password);

    if (!isValid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const { token } = await signAccessToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt
      }
    });
  })
);

router.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req, res) => {
    const auth = req.auth;

    if (!auth?.exp) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    await prisma.revokedToken.upsert({
      where: { jti: auth.jti },
      update: {},
      create: {
        jti: auth.jti,
        userId: auth.sub,
        expiresAt: new Date(auth.exp * 1000)
      }
    });

    res.status(204).send();
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.auth?.sub },
      select: {
        id: true,
        email: true,
        createdAt: true
      }
    });

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({ user });
  })
);

export const authRouter = router;
