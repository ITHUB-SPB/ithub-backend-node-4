import * as z from "zod";
import { prisma } from "../prisma.js";
import { ProductsRepository } from "./abstract.js";
import {
  productSchema,
  createProductInputSchema,
  getProductOutputSchema,
  getProductsInputSchema,
  getProductsWithMetaOutputSchema,
} from "../schemas/products.schema.js";
import { products } from "../data.js";

type Product = z.output<typeof productSchema>;
type ProductInput = z.output<typeof createProductInputSchema>;
type ProductsInput = z.output<typeof getProductsInputSchema>;

class ProductsRepositorySqlite extends ProductsRepository<false> {
  override async add(
    record: ProductInput,
  ): Promise<z.output<typeof getProductOutputSchema>> {
    const email = record.headers.Authorization;

    const account = await prisma.account.findUnique({ where: { email } });
    if (!account) {
      throw new Error("Account not found");
    }

    const created = await prisma.product.create({
      data: {
        name: record.body.name,
        price: record.body.price,
        category: record.body.category,
        description: record.body.description ?? null,
        accountId: account.id,
      },
      include: {
        account: {
          select: {
            email: true,
            profile: { select: { bio: true, avatar: true } },
          },
        },
      },
    });

    return getProductOutputSchema.parse(created);
  }

  override async getAll(
    input: ProductsInput,
  ): Promise<z.output<typeof getProductsWithMetaOutputSchema>> {
    const { category, creator, minPrice, maxPrice, page, limit } = input.query;

    const where = {
      ...(category ? { category } : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? {
            price: {
              ...(minPrice !== undefined ? { gte: minPrice } : {}),
              ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
            },
          }
        : {}),
      ...(creator ? { account: { email: creator } } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          account: {
            select: {
              email: true,
              profile: { select: { bio: true, avatar: true } },
            },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    return getProductsWithMetaOutputSchema.parse({
      data,
      meta: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  }

  override async getOne(
    id: number | string,
  ): Promise<z.output<typeof getProductOutputSchema>> {
    const product = await prisma.product.findUnique({
      where: { id: Number(id) },
      include: {
        account: {
          select: {
            email: true,
            profile: { select: { bio: true, avatar: true } },
          },
        },
      },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    return getProductOutputSchema.parse(product);
  }

  override async delete(id: number | string): Promise<void> {
    await prisma.product.delete({ where: { id: Number(id) } });
  }
}

class ProductsRepositoryMemory extends ProductsRepository<true> {
  private products: Product[];

  constructor() {
    super();
    this.products = products;
  }

  override getAll(
    input: ProductsInput,
  ): z.output<typeof getProductsWithMetaOutputSchema> {
    const filteredData = this.products.filter((product) => {
      if (input.query.category && product.category !== input.query.category) {
        return false;
      }
      if (
        input.query.minPrice !== undefined &&
        product.price < input.query.minPrice
      ) {
        return false;
      }
      if (
        input.query.maxPrice !== undefined &&
        product.price > input.query.maxPrice
      ) {
        return false;
      }
      return true;
    });

    const paginated = filteredData.slice(
      (input.query.page - 1) * input.query.limit,
      input.query.page * input.query.limit,
    );

    return {
      data: paginated,
      meta: {
        total: filteredData.length,
        page: input.query.page,
        limit: input.query.limit,
        pages: Math.ceil(filteredData.length / input.query.limit),
      },
    } as z.output<typeof getProductsWithMetaOutputSchema>;
  }

  override getOne(
    id: number | string,
  ): z.output<typeof getProductOutputSchema> {
    const record = this.products.find((p) => p.id === Number(id));
    if (!record) {
      throw new Error("Product not found");
    }
    return getProductOutputSchema.parse({
      ...record,
      account: { email: "test@example.com", profile: null },
    });
  }

  override add(record: ProductInput): z.output<typeof getProductOutputSchema> {
    const lastId = this.products.at(-1)?.id ?? 0;
    const created = {
      ...record.body,
      id: lastId + 1,
      accountId: 1,
      imageUrl: null,
      archived: false,
      createdAt: new Date(),
    } as Product;
    this.products.push(created);
    return getProductOutputSchema.parse({
      ...created,
      account: { email: "test@example.com", profile: null },
    });
  }

  override delete(id: number | string): void {
    const index = this.products.findIndex((p) => p.id === Number(id));
    if (index === -1) {
      throw new Error("Product not found");
    }
    this.products.splice(index, 1);
  }
}

export const productsRepository = !process.env["DATABASE_URL"]
  ? new ProductsRepositoryMemory()
  : new ProductsRepositorySqlite();