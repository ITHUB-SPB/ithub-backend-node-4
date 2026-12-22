import * as z from "zod";
import { metaSchema } from "./common.schema.js";

export const createProductInputSchema = z.object({
  body: z.strictObject({
    name: z.string().min(2).max(100),
    price: z.coerce.number().positive(),
    category: z.enum(["electronics", "clothing", "food", "other"]),
    description: z.string().max(500).nullable().optional(),
    imageUrl: z.string().nullable().optional(),
  }),
  headers: z.looseObject({
    Authorization: z.string().min(1),
  }),
});

export const productSchema = z.object({
  id: z.number().positive().int(),
  accountId: z.number().positive().int(),
  name: z.string().min(2).max(100),
  price: z.number().positive(),
  category: z.enum(["electronics", "clothing", "food", "other"]),
  description: z.string().max(500).nullable(),
  imageUrl: z.string().nullable(),
  archived: z.boolean(),
  createdAt: z.date(),
});

export const getProductOutputSchema = productSchema.extend({
  account: z.object({
    email: z.email(),
    profile: z
      .object({
        bio: z.string(),
        avatar: z.string().nullable(),
      })
      .nullable(),
  }),
});

export const getProductsInputSchema = z.object({
  query: z.object({
    category: z.enum(["electronics", "clothing", "food", "other"]).optional(),
    creator: z.string().email().optional(),
    minPrice: z.coerce.number().optional(),
    maxPrice: z.coerce.number().optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
  }),
});

export const getProductsOutputSchema = z.array(productSchema);

export const getProductsWithMetaOutputSchema = z.object({
  data: getProductsOutputSchema,
  meta: metaSchema,
});

export const updateProductInputSchema = z.object({
  body: z.strictObject({
    name: z.string().min(2).max(100).optional(),
    price: z.coerce.number().positive().optional(),
    category: z.enum(["electronics", "clothing", "food", "other"]).optional(),
    description: z.string().max(500).nullable().optional(),
  }),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  headers: z.looseObject({
    Authorization: z.string().min(1),
  }),
});