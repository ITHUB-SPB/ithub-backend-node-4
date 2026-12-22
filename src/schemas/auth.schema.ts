import * as z from "zod";
import { accountSchema } from "./accounts.schema.js";
import { inputSchema } from "./common.schema.js";

export const getAuthSchema = accountSchema.omit({ password: true });

export const createAuthSchema = inputSchema.extend({
  body: z.strictObject({
    email: z.email().min(3),
    password: z.string().min(8),
    role: z.literal(["user", "moderator"]).optional().default("user"),
  }),
});

export const loginInputSchema = z.object({
  body: z.strictObject({
    email: z.email(),
    password: z.string().min(1),
  }),
});