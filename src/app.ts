import express from "express";
import { ZodError } from "zod";
import { apiRouter } from "./routes/index.js";

export const app = express();

function isInvalidJsonError(
  error: unknown
): error is SyntaxError & { status: number; type: string } {
  if (!(error instanceof SyntaxError)) {
    return false;
  }

  const bodyParserError = error as SyntaxError & {
    status?: unknown;
    type?: unknown;
  };

  return bodyParserError.status === 400 && bodyParserError.type === "entity.parse.failed";
}

app.use(express.json());
app.use("/api", apiRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (isInvalidJsonError(error)) {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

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
