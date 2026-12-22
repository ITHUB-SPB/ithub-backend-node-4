import { Router } from "express";
import { prisma } from "../prisma.js";
import { formatSuccess, formatError } from "../middleware/format-result.js";
import { authMiddleware, roleMiddleware } from "../middleware/auth.js";
import { createProfileInputSchema } from "../schemas/accounts.schema.js";

export const usersRouter = Router();

usersRouter.get(
  "/",
  authMiddleware,
  roleMiddleware(["moderator"]),
  async (request, response) => {
    const page = Number(request.query["page"] ?? 1);
    const limit = Number(request.query["limit"] ?? 10);

    const [data, total] = await Promise.all([
      prisma.account.findMany({
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          email: true,
          role: true,
          createdAt: true,
          profile: true,
        },
      }),
      prisma.account.count(),
    ]);

    formatSuccess(
      response,
      {
        data,
        meta: { total, page, limit, pages: Math.ceil(total / limit) },
      },
      "200",
    );
  },
);

usersRouter.get("/me", authMiddleware, async (request, response) => {
  const user = request.user;
  if (!user) {
    formatError(response, "Unauthorized", "401");
    return;
  }

  const account = await prisma.account.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      profile: true,
      products: true,
    },
  });

  if (!account) {
    formatError(response, "Account not found", "404");
    return;
  }

  formatSuccess(response, account, "200");
});

usersRouter.post("/:id/profile", authMiddleware, async (request, response) => {
  const parsed = createProfileInputSchema.safeParse({
    body: request.body,
    params: request.params,
    headers: request.headers,
  });

  if (!parsed.success) {
    formatError(response, "Validation failed", "400", {
      issues: parsed.error.issues,
    });
    return;
  }

  const { id } = parsed.data.params;
  const user = request.user;

  if (!user) {
    formatError(response, "Unauthorized", "401");
    return;
  }

  if (user.id !== id && user.role !== "moderator") {
    formatError(response, "Forbidden", "403");
    return;
  }

  const profile = await prisma.profile.upsert({
    where: { accountId: id },
    update: {
      bio: parsed.data.body.bio,
      avatar: parsed.data.body.avatar ?? null,
    },
    create: {
      bio: parsed.data.body.bio,
      avatar: parsed.data.body.avatar ?? null,
      accountId: id,
    },
  });

  formatSuccess(response, profile, "200");
});