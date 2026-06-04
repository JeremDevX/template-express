import { Router } from "express";
import { authRouter } from "./auth.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ ok: true });
});

router.use("/auth", authRouter);

export const apiRouter = router;
