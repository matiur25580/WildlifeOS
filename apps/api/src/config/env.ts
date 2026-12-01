import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_CORS_ORIGIN: z.string().url().default("http://localhost:5173"),
  MONGODB_URI: z.string().min(1).default("mongodb://localhost:27017/wildlifeos"),
  AUTH_ACCESS_TOKEN_SECRET: z.string().min(32).default("development-access-token-secret-change-me"),
  AUTH_REFRESH_TOKEN_SECRET: z.string().min(32).default("development-refresh-token-secret-change-me")
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}`);
}
if (parsed.data.NODE_ENV === "production" && (
  parsed.data.AUTH_ACCESS_TOKEN_SECRET.startsWith("development-") ||
  parsed.data.AUTH_REFRESH_TOKEN_SECRET.startsWith("development-")
)) {
  throw new Error("Production requires dedicated AUTH_ACCESS_TOKEN_SECRET and AUTH_REFRESH_TOKEN_SECRET values");
}

export const env = parsed.data;
