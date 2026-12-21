import * as z from 'zod'
import { prisma } from '../prisma.js'
import { AccountsRepository } from './abstract.js'
import type { GetAccountOutput, GetAuthOutput, GetMeOutput, GetUsersOutput } from './abstract.js'
import type { registerInputSchema } from '../schemas/auth.schema.js'
import type { getUsersInputSchema, createProfileInputSchema } from '../schemas/users.schema.js'
import { httpError } from '../utils/http-error.js'

type RegisterInput = z.output<typeof registerInputSchema>

const accountPublicSelect = {
    id: true,
    email: true,
    role: true,
    createdAt: true,
    profile: true,
}

class AccountsRepositorySqlite extends AccountsRepository<false> {
    override async getAll(input: z.output<typeof getUsersInputSchema>): Promise<GetUsersOutput> {
        const { page, limit } = input.query
        const [total, records] = await Promise.all([
            prisma.account.count(),
            prisma.account.findMany({
                select: accountPublicSelect,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { id: 'asc' },
            }),
        ])
        return {
            data: records,
            meta: { total, page, limit, pages: Math.ceil(total / limit) },
        }
    }

    override async getOne(id: number): Promise<GetAccountOutput | undefined> {
        const record = await prisma.account.findUnique({
            where: { id },
            select: accountPublicSelect,
        })
        return record ?? undefined
    }

    override async findByEmail(email: string): Promise<GetAuthOutput | undefined> {
        const record = await prisma.account.findUnique({ where: { email } })
        return record ?? undefined
    }

    override async add(record: RegisterInput, hashedPassword: string): Promise<GetAccountOutput> {
        const created = await prisma.account.create({
            data: {
                email: record.body.email,
                password: hashedPassword,
                role: 'user',
            },
            select: accountPublicSelect,
        })
        return created
    }

    override async getMe(id: number): Promise<GetMeOutput> {
        const record = await prisma.account.findUnique({
            where: { id },
            select: {
                ...accountPublicSelect,
                products: true,
            },
        })
        if (!record) throw httpError('Аккаунт не найден', '404')

        const productsWithEmail = record.products.map(p => ({ ...p, email: record.email }))
        return { ...record, products: productsWithEmail }
    }

    override async upsertProfile(id: number, body: z.output<typeof createProfileInputSchema>['body']): Promise<GetMeOutput> {
        const account = await prisma.account.findUnique({ where: { id } })
        if (!account) throw httpError('Аккаунт не найден', '404')

        await prisma.profile.upsert({
            where: { accountId: id },
            create: { accountId: id, bio: body.bio, avatar: body.avatar ?? null },
            update: {
                bio: body.bio,
                ...(body.avatar !== undefined ? { avatar: body.avatar } : {}),
            },
        })

        return this.getMe(id)
    }

    override async delete(id: number): Promise<void> {
        await prisma.account.delete({ where: { id } })
    }
}

type MemoryAccount = {
    id: number
    email: string
    password: string
    role: 'user' | 'moderator'
    createdAt: Date
    profile: { id: number; bio: string; avatar: string | null } | null
}

class AccountsRepositoryMemory extends AccountsRepository<true> {
    private readonly accounts: MemoryAccount[] = []

    override getAll(input: z.output<typeof getUsersInputSchema>): GetUsersOutput {
        const { page, limit } = input.query
        const data = this.accounts
            .slice((page - 1) * limit, page * limit)
            .map(({ password: _password, ...rest }) => rest)
        return {
            data,
            meta: { total: this.accounts.length, page, limit, pages: Math.ceil(this.accounts.length / limit) },
        }
    }

    override getOne(id: number): GetAccountOutput | undefined {
        const account = this.accounts.find(a => a.id === id)
        if (!account) return undefined
        const { password: _password, ...rest } = account
        return rest
    }

    override findByEmail(email: string): GetAuthOutput | undefined {
        return this.accounts.find(a => a.email === email)
    }

    override add(record: RegisterInput, hashedPassword: string): GetAccountOutput {
        const lastId = this.accounts.at(-1)?.id ?? 0
        const created: MemoryAccount = {
            id: lastId + 1,
            email: record.body.email,
            password: hashedPassword,
            role: 'user',
            createdAt: new Date(),
            profile: null,
        }
        this.accounts.push(created)
        const { password: _password, ...rest } = created
        return rest
    }

    override getMe(id: number): GetMeOutput {
        const account = this.accounts.find(a => a.id === id)
        if (!account) throw httpError('Аккаунт не найден', '404')
        const { password: _password, ...rest } = account
        return { ...rest, products: [] }
    }

    override upsertProfile(id: number, body: z.output<typeof createProfileInputSchema>['body']): GetMeOutput {
        const account = this.accounts.find(a => a.id === id)
        if (!account) throw httpError('Аккаунт не найден', '404')
        account.profile = { id, bio: body.bio, avatar: body.avatar ?? null }
        return this.getMe(id)
    }

    override delete(id: number): void {
        const index = this.accounts.findIndex(a => a.id === id)
        if (index !== -1) this.accounts.splice(index, 1)
    }
}

export const accountsRepository = !process.env['DATABASE_URL']
    ? new AccountsRepositoryMemory()
    : new AccountsRepositorySqlite()