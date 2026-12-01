import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { authRouter } from "./routes/auth.js";
import { protectedAreasRouter } from "./routes/protected-areas.js";
import { conservationRouter } from "./routes/conservation.js";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.API_CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));

app.get("/api/v1/health", (_request, response) => {
  response.status(200).json({ status: "ok", service: "wildlifeos-api", version: "v1", timestamp: new Date().toISOString() });
});
app.use("/api/v1/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false }), authRouter);
app.use("/api/v1/protected-areas", protectedAreasRouter);
app.use("/api/v1/conservation", conservationRouter);

app.use((_request, response) => response.status(404).json({ error: { message: "Resource not found", status: 404 } }));
app.use(errorHandler);
