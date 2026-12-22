import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { formatError } from "./format-result.js";

type Payload = {
  id: number;
  email: string;
  role: "user" | "moderator";
};

export function authMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const header = request.headers["authorization"];
  const token =
    header && header.startsWith("Bearer ")
      ? header.slice("Bearer ".length)
      : header;

  if (!token) {
    formatError(response, "Unauthorized", "401");
    return;
  }

  try {
    const secret = process.env["JWT_ACCESS_SECRET"] ?? "access-secret";
    const payload = jwt.verify(token, secret) as Payload;
    request.user = { id: payload.id, email: payload.email, role: payload.role };
    next();
  } catch {
    formatError(response, "Invalid or expired token", "401");
  }
}

export function roleMiddleware(roles: Array<"user" | "moderator">) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (!request.user || !roles.includes(request.user.role)) {
      formatError(response, "Forbidden", "403");
      return;
    }
    next();
  };
}