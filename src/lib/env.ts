import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().min(1).default("template-express"),
  JWT_AUDIENCE: z.string().min(1).default("template-express-api"),
  ACCESS_TOKEN_TTL: z.string().min(2).default("15m")
});

export const env = envSchema.parse(process.env);
