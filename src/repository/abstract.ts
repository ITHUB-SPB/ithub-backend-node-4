import * as z from 'zod'
import type { BaseEntity, DataWithMeta } from '../types.js'
import type {
    productSchema,
    getProductOutputSchema,
    getProductDetailOutputSchema,
    getManyProductsInputSchema,
    getProductsWithMetaOutputSchema,
    createProductInputSchema,
    updateProductInputSchema,
} from '../schemas/products.schema.js'
import type { accountSchema, getAccountSchema } from '../schemas/accounts.schema.js'
import type { registerInputSchema, getAuthSchema } from '../schemas/auth.schema.js'
import type { getUsersInputSchema, createProfileInputSchema, getMeOutputSchema, getUsersOutputSchema } from '../schemas/users.schema.js'

type Product = z.output<typeof productSchema>
type Account = z.output<typeof accountSchema>

export type GetProductOutput = z.output<typeof getProductOutputSchema>
export type GetProductDetailOutput = z.output<typeof getProductDetailOutputSchema>
export type GetAccountOutput = z.output<typeof getAccountSchema>
export type GetAuthOutput = z.output<typeof getAuthSchema>
export type GetMeOutput = z.output<typeof getMeOutputSchema>
export type GetUsersOutput = z.output<typeof getUsersOutputSchema>

export type CreateProductData = z.output<typeof createProductInputSchema> & { accountId: number; imageUrl: string | null }
export type UpdateProductData = z.output<typeof updateProductInputSchema> & { accountId: number; imageUrl?: string }

abstract class BaseRepository<T extends BaseEntity, TSync> {
    abstract getAll(input: unknown): TSync extends true ? DataWithMeta<T> : Promise<DataWithMeta<T>>
    abstract getOne(id: T['id']): TSync extends true ? Partial<T> | undefined : Promise<Partial<T> | undefined>
    abstract add(record: unknown, ...args: unknown[]): TSync extends true ? Partial<T> : Promise<Partial<T>>
    abstract delete(id: T['id']): TSync extends true ? void : Promise<void>
}

export abstract class ProductsRepository<KSync> extends BaseRepository<Product, KSync> {
    abstract override getAll(input: z.output<typeof getManyProductsInputSchema>): KSync extends true ? z.output<typeof getProductsWithMetaOutputSchema> : Promise<z.output<typeof getProductsWithMetaOutputSchema>>
    abstract override getOne(id: Product['id']): KSync extends true ? GetProductDetailOutput : Promise<GetProductDetailOutput>
    abstract override add(record: CreateProductData): KSync extends true ? GetProductOutput : Promise<GetProductOutput>
    abstract update(id: Product['id'], record: UpdateProductData): KSync extends true ? GetProductOutput : Promise<GetProductOutput>
    abstract override delete(id: Product['id']): KSync extends true ? void : Promise<void>
}

export abstract class AccountsRepository<KSync> extends BaseRepository<Account, KSync> {
    abstract override getAll(input: z.output<typeof getUsersInputSchema>): KSync extends true ? GetUsersOutput : Promise<GetUsersOutput>
    abstract override getOne(id: Account['id']): KSync extends true ? GetAccountOutput | undefined : Promise<GetAccountOutput | undefined>
    abstract findByEmail(email: string): KSync extends true ? GetAuthOutput | undefined : Promise<GetAuthOutput | undefined>
    abstract override add(record: z.output<typeof registerInputSchema>, hashedPassword: string): KSync extends true ? GetAccountOutput : Promise<GetAccountOutput>
    abstract getMe(id: Account['id']): KSync extends true ? GetMeOutput : Promise<GetMeOutput>
    abstract upsertProfile(id: Account['id'], record: z.output<typeof createProfileInputSchema>['body']): KSync extends true ? GetMeOutput : Promise<GetMeOutput>
    abstract override delete(id: Account['id']): KSync extends true ? void : Promise<void>
}