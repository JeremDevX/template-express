import express from "express";
import { ZodError } from "zod";
import { apiRouter } from "./routes/index.js";

export const app = express();

app.use(express.json());
app.use("/api", apiRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: "Validation error",
      details: error.flatten()
    });
    return;
  }

  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});
