import { Router } from "express";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { prisma } from "../prisma.js";
import { formatSuccess, formatError } from "../middleware/format-result.js";
import { loginInputSchema, createAuthSchema } from "../schemas/auth.schema.js";

export const authRouter = Router();

const ACCESS_SECRET = process.env["JWT_ACCESS_SECRET"] ?? "access-secret";
const REFRESH_SECRET = process.env["JWT_REFRESH_SECRET"] ?? "refresh-secret";

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(hash));
}

authRouter.post("/register", async (request, response) => {
  const parsed = createAuthSchema.safeParse({
    body: request.body,
    query: {},
    params: {},
    headers: request.headers,
  });

  if (!parsed.success) {
    formatError(response, "Validation failed", "400", {
      issues: parsed.error.issues,
    });
    return;
  }

  const { email, password, role } = parsed.data.body;

  const existing = await prisma.account.findUnique({ where: { email } });
  if (existing) {
    formatError(response, "Email already registered", "409");
    return;
  }

  const account = await prisma.account.create({
    data: {
      email,
      password: hashPassword(password),
      role: role ?? "user",
    },
  });

  formatSuccess(response, account, "201");
});

authRouter.post("/login", async (request, response) => {
  const parsed = loginInputSchema.safeParse({ body: request.body });
  if (!parsed.success) {
    formatError(response, "Validation failed", "400", {
      issues: parsed.error.issues,
    });
    return;
  }

  const { email, password } = parsed.data.body;
  const account = await prisma.account.findUnique({ where: { email } });

  if (!account || !verifyPassword(password, account.password)) {
    formatError(response, "Invalid credentials", "401");
    return;
  }

  const accessToken = jwt.sign(
    { id: account.id, email: account.email, role: account.role },
    ACCESS_SECRET,
    { expiresIn: "15m" },
  );

  const refreshToken = jwt.sign(
    { id: account.id, email: account.email, role: account.role },
    REFRESH_SECRET,
    { expiresIn: "7d" },
  );

  response.cookie("refresh-token", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  formatSuccess(response, { accessToken }, "200");
});

authRouter.post("/refresh", async (request, response) => {
  const token = request.cookies?.["refresh-token"];
  if (!token) {
    formatError(response, "Refresh token missing", "401");
    return;
  }

  try {
    const payload = jwt.verify(token, REFRESH_SECRET) as {
      id: number;
      email: string;
      role: "user" | "moderator";
    };

    const accessToken = jwt.sign(
      { id: payload.id, email: payload.email, role: payload.role },
      ACCESS_SECRET,
      { expiresIn: "15m" },
    );

    formatSuccess(response, { accessToken }, "200");
  } catch {
    formatError(response, "Invalid refresh token", "401");
  }
});

authRouter.post("/logout", (_request, response) => {
  response.clearCookie("refresh-token", { path: "/" });
  formatSuccess(response, { message: "Logged out" }, "200");
});