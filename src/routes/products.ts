import { Router } from "express";
import { productsRepository } from "../repository/products.repository.js";
import { formatSuccess, formatError } from "../middleware/format-result.js";
import { authMiddleware } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import {
  getProductsInputSchema,
  createProductInputSchema,
  updateProductInputSchema,
  getProductsWithMetaOutputSchema,
} from "../schemas/products.schema.js";
import { prisma } from "../prisma.js";

export const productsRouter = Router();

productsRouter.get("/", async (request, response) => {
  const parsed = getProductsInputSchema.safeParse({ query: request.query });
  if (!parsed.success) {
    formatError(response, "Validation failed", "400", {
      issues: parsed.error.issues,
    });
    return;
  }

  const result = await productsRepository.getAll(parsed.data);
  const responseData = getProductsWithMetaOutputSchema.parse(result);
  formatSuccess(response, responseData, "200");
});

productsRouter.get("/:id", authMiddleware, async (request, response) => {
  const id = Number(request.params["id"]);
  if (!Number.isInteger(id) || id <= 0) {
    formatError(response, "Invalid product id", "400");
    return;
  }

  const product = await productsRepository.getOne(id);
  formatSuccess(response, product, "200");
});

productsRouter.post(
  "/",
  authMiddleware,
  upload.single("image"),
  async (request, response) => {
    const parsed = createProductInputSchema.safeParse({
      body: request.body,
      headers: { Authorization: request.user?.email ?? "" },
    });

    if (!parsed.success) {
      formatError(response, "Validation failed", "400", {
        issues: parsed.error.issues,
      });
      return;
    }

    const imageUrl = request.file
      ? `/static/${request.file.filename}`
      : null;

    const product = await productsRepository.add({
      ...parsed.data,
      body: { ...parsed.data.body, imageUrl },
    });
    formatSuccess(response, product, "201");
  },
);

productsRouter.patch(
  "/:id",
  authMiddleware,
  upload.single("image"),
  async (request, response) => {
    const parsed = updateProductInputSchema.safeParse({
      body: request.body,
      params: request.params,
      headers: { Authorization: request.user?.email ?? "" },
    });

    if (!parsed.success) {
      formatError(response, "Validation failed", "400", {
        issues: parsed.error.issues,
      });
      return;
    }

    const { id } = parsed.data.params;
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      formatError(response, "Product not found", "404");
      return;
    }

    if (
      request.user!.role !== "moderator" &&
      existing.accountId !== request.user!.id
    ) {
      formatError(response, "Forbidden", "403");
      return;
    }

    const imageUrl = request.file
      ? `/static/${request.file.filename}`
      : undefined;

const body = parsed.data.body;

const updateData: {
  name?: string;
  price?: number;
  category?: "electronics" | "clothing" | "food" | "other";
  description?: string | null;
  imageUrl?: string | null;
} = {};

if (body.name !== undefined) updateData.name = body.name;
if (body.price !== undefined) updateData.price = body.price;
if (body.category !== undefined) updateData.category = body.category;
if (body.description !== undefined) updateData.description = body.description;
if (imageUrl !== undefined) updateData.imageUrl = imageUrl;

const updated = await prisma.product.update({
  where: { id },
  data: updateData,
  include: {
    account: {
      select: {
        email: true,
        profile: { select: { bio: true, avatar: true } },
      },
    },
  },
});

    formatSuccess(response, updated, "200");
  },
);