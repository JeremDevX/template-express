import type { RequestHandler } from "express";
import { prisma } from "../lib/prisma.js";
import { verifyAccessToken } from "../lib/jwt.js";

export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const token = header.slice("Bearer ".length).trim();
    const payload = await verifyAccessToken(token);
    const revokedToken = await prisma.revokedToken.findUnique({
      where: { jti: payload.jti },
      select: { id: true }
    });

    if (revokedToken) {
      res.status(401).json({ error: "Token revoked" });
      return;
    }

    req.token = token;
    req.auth = payload;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
};
