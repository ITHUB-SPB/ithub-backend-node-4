import * as z from "zod";
import { prisma } from "../prisma.js";
import { AccountsRepository } from "./abstract.js";
import { accountSchema, getAccountSchema } from "../schemas/accounts.schema.js";
import { getAuthSchema, createAuthSchema } from "../schemas/auth.schema.js";
import { inputSchema } from "../schemas/common.schema.js";
import type { DataWithMeta } from "../types.js";
import { accounts } from "../data.js";

type Account = z.output<typeof accountSchema>;
type GetAccountOutput = z.output<typeof getAccountSchema>;
type GetAuthOutput = z.output<typeof getAuthSchema>;

class AccountsRepositorySqlite extends AccountsRepository<false> {
  override async add(
    record: z.output<typeof createAuthSchema>,
  ): Promise<GetAccountOutput> {
    const created = await prisma.account.create({
      data: record.body,
    });
    return getAccountSchema.parse(created);
  }

  override async getAll(
    input: z.output<typeof inputSchema>,
  ): Promise<DataWithMeta<GetAccountOutput>> {
    const page = Number(input.query?.page ?? 1);
    const limit = Number(input.query?.limit ?? 10);

    const [data, total] = await Promise.all([
      prisma.account.findMany({
        skip: (page - 1) * limit,
        take: limit,
        include: { profile: true },
      }),
      prisma.account.count(),
    ]);

    return {
      data: data.map((a) => getAccountSchema.parse(a)),
      meta: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  override async getOne(
    id: Account["id"],
  ): Promise<GetAccountOutput | GetAuthOutput | undefined> {
    const account = await prisma.account.findUnique({
      where: { id: Number(id) },
      include: { profile: true, products: true },
    });
    return account ? getAccountSchema.parse(account) : undefined;
  }

  override async delete(id: Account["id"]): Promise<void> {
    await prisma.account.delete({ where: { id: Number(id) } });
  }
}

class AccountsRepositoryMemory extends AccountsRepository<true> {
  private accounts: Account[];

  constructor() {
    super();
    this.accounts = accounts;
  }

  override getAll(
    _input: z.output<typeof inputSchema>,
  ): DataWithMeta<GetAccountOutput> {
    return {
      data: [],
      meta: { total: 0, page: 1, limit: 10, pages: 0 },
    };
  }

  override getOne(
    _id: Account["id"],
  ): GetAccountOutput | GetAuthOutput | undefined {
    return undefined;
  }

  override add(record: z.output<typeof createAuthSchema>): GetAccountOutput {
    const lastId = this.accounts.at(-1)?.id ?? 0;
    const created: Account = {
      id: lastId + 1,
      email: record.body.email,
      password: record.body.password,
      role: record.body.role ?? "user",
      createdAt: new Date(),
    };
    this.accounts.push(created);
    return getAccountSchema.parse(created);
  }

  override delete(_id: Account["id"]): void {
    throw new Error("Not Implemented");
  }
}

export const accountsRepository = !process.env["DATABASE_URL"]
  ? new AccountsRepositoryMemory()
  : new AccountsRepositorySqlite();