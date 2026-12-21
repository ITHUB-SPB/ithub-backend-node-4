import * as z from 'zod'
import { prisma } from '../prisma.js'
import { ProductsRepository } from './abstract.js'
import type { CreateProductData, UpdateProductData, GetProductOutput, GetProductDetailOutput } from './abstract.js'
import { getProductsWithMetaOutputSchema, getManyProductsInputSchema, type productSchema } from '../schemas/products.schema.js'
import { products as seedProducts } from '../data.js'
import { httpError } from '../utils/http-error.js'

type Product = z.output<typeof productSchema>

const productInclude = {
    account: { select: { email: true } },
}

const productDetailInclude = {
    account: {
        select: {
            email: true,
            profile: { select: { bio: true, avatar: true } },
        },
    },
}

class ProductsRepositorySqlite extends ProductsRepository<false> {
    override async getAll(input: z.output<typeof getManyProductsInputSchema>): Promise<z.output<typeof getProductsWithMetaOutputSchema>> {
        const { category, creator, minPrice, maxPrice, page, limit } = input.query

        const where = {
            ...(category ? { category } : {}),
            ...(creator ? { account: { email: creator } } : {}),
            ...(minPrice !== undefined || maxPrice !== undefined
                ? {
                    price: {
                        ...(minPrice !== undefined ? { gte: minPrice } : {}),
                        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
                    },
                }
                : {}),
        }

        const [total, records] = await Promise.all([
            prisma.product.count({ where }),
            prisma.product.findMany({
                where,
                include: productInclude,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
        ])

        const data = records.map(record => ({
            ...record,
            email: record.account.email,
        }))

        return getProductsWithMetaOutputSchema.parse({
            data,
            meta: { total, page, limit, pages: Math.ceil(total / limit) },
        })
    }

    override async getOne(id: number): Promise<GetProductDetailOutput> {
        const record = await prisma.product.findUnique({
            where: { id },
            include: productDetailInclude,
        })

        if (!record) throw httpError('Товар не найден', '404')

        return {
            ...record,
            email: record.account.email,
            bio: record.account.profile?.bio ?? null,
            avatar: record.account.profile?.avatar ?? null,
        }
    }

    override async add(record: CreateProductData): Promise<GetProductOutput> {
        const created = await prisma.product.create({
            data: {
                name: record.body.name,
                price: record.body.price,
                category: record.body.category,
                description: record.body.description ?? null,
                imageUrl: record.imageUrl,
                accountId: record.accountId,
            },
            include: productInclude,
        })

        return { ...created, email: created.account.email }
    }

    override async update(id: number, record: UpdateProductData): Promise<GetProductOutput> {
        const updated = await prisma.product.update({
            where: { id },
            data: {
                ...(record.body.name !== undefined ? { name: record.body.name } : {}),
                ...(record.body.price !== undefined ? { price: record.body.price } : {}),
                ...(record.body.category !== undefined ? { category: record.body.category } : {}),
                ...(record.body.description !== undefined ? { description: record.body.description } : {}),
                ...(record.imageUrl !== undefined ? { imageUrl: record.imageUrl } : {}),
            },
            include: productInclude,
        })

        return { ...updated, email: updated.account.email }
    }

    override async delete(id: number): Promise<void> {
        await prisma.product.delete({ where: { id } })
    }
}

class ProductsRepositoryMemory extends ProductsRepository<true> {
    private readonly products: Product[] = seedProducts.map(p => ({ ...p }))

    override getAll(input: z.output<typeof getManyProductsInputSchema>): z.output<typeof getProductsWithMetaOutputSchema> {
        const { category, minPrice, maxPrice, page, limit } = input.query
        const filtered = this.products.filter(product => {
            if (category && product.category !== category) return false
            if (minPrice !== undefined && product.price < minPrice) return false
            if (maxPrice !== undefined && product.price > maxPrice) return false
            return true
        })
        const data = filtered
            .slice((page - 1) * limit, page * limit)
            .map(p => ({ ...p, email: 'memory@example.com' }))
        return {
            data,
            meta: { total: filtered.length, page, limit, pages: Math.ceil(filtered.length / limit) },
        }
    }

    override getOne(id: number): GetProductDetailOutput {
        const record = this.products.find(p => p.id === id)
        if (!record) throw httpError('Товар не найден', '404')
        return { ...record, email: 'memory@example.com', bio: null, avatar: null }
    }

    override add(record: CreateProductData): GetProductOutput {
        const lastId = this.products.at(-1)?.id ?? 0
        const created: Product = {
            id: lastId + 1,
            accountId: record.accountId,
            name: record.body.name,
            price: record.body.price,
            category: record.body.category,
            description: record.body.description ?? null,
            imageUrl: record.imageUrl,
            archived: false,
            createdAt: new Date(),
        }
        this.products.push(created)
        return { ...created, email: 'memory@example.com' }
    }

    override update(id: number, record: UpdateProductData): GetProductOutput {
        const index = this.products.findIndex(p => p.id === id)
        if (index === -1) throw httpError('Товар не найден', '404')
        const current = this.products[index]!
        const updated: Product = {
            ...current,
            ...(record.body.name !== undefined ? { name: record.body.name } : {}),
            ...(record.body.price !== undefined ? { price: record.body.price } : {}),
            ...(record.body.category !== undefined ? { category: record.body.category } : {}),
            ...(record.body.description !== undefined ? { description: record.body.description } : {}),
            ...(record.imageUrl !== undefined ? { imageUrl: record.imageUrl } : {}),
        }
        this.products[index] = updated
        return { ...updated, email: 'memory@example.com' }
    }

    override delete(id: number): void {
        const index = this.products.findIndex(p => p.id === id)
        if (index === -1) throw httpError('Товар не найден', '404')
        this.products.splice(index, 1)
    }
}

export const productsRepository = !process.env['DATABASE_URL']
    ? new ProductsRepositoryMemory()
    : new ProductsRepositorySqlite()