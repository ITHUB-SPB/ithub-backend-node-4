import * as z from "zod";

export const accountSchema = z.object({
  id: z.number().positive().int(),
  email: z.email(),
  password: z.string().min(8),
  role: z.literal(["user", "moderator"]).default("user"),
  createdAt: z.date(),
});

export const getAccountSchema = accountSchema.omit({ password: true });

export const createAccountInputSchema = z.object({
  body: z.strictObject({
    email: z.email().min(3),
    password: z.string().min(8),
    role: z.literal(["user", "moderator"]).optional(),
  }),
});

export const createProfileInputSchema = z.object({
  body: z.strictObject({
    bio: z.string().min(3),
    avatar: z.string().url().nullable().optional(),
  }),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  headers: z.looseObject({
    Authorization: z.string().min(1),
  }),
});