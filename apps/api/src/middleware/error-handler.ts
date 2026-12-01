import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error?.code === 11000) {
    response.status(409).json({ error: { message: "A record with this unique identifier already exists", status: 409 } });
    return;
  }
  const status = typeof error?.status === "number" ? error.status : 500;
  const message = status >= 500 ? "An unexpected server error occurred." : String(error.message ?? "Request failed");
  if (status >= 500) console.error(error);
  response.status(status).json({ error: { message, status } });
};
