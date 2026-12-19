import type { Account, Profile, Product } from '../../generated/prisma/client.js'
import { prisma } from '../prisma.js'

type Credentials = Pick<Account, 'email' | 'password'>
type PublicAccount = Omit<Account, 'password'>
type User = PublicAccount & { profile: Profile | null }
type Bio = Pick<Profile, 'bio' | 'avatar'>

export interface AccountsRepository {
  add(data: Credentials): Promise<PublicAccount>
  find(email: string): Promise<Account | null>
  list(skip: number, take: number): Promise<{ data: User[], total: number }>
  me(id: number): Promise<User & { products: Product[] }>
  profile(accountId: number, data: Bio): Promise<Profile>
}

export const accounts: AccountsRepository = {
  add: data => prisma.account.create({ data, omit: { password: true } }),
  find: email => prisma.account.findUnique({ where: { email } }),
  async list(skip, take) {
    const [data, total] = await prisma.$transaction([
      prisma.account.findMany({
        skip, take, orderBy: { id: 'asc' }, omit: { password: true }, include: { profile: true }
      }),
      prisma.account.count()
    ])
    return { data, total }
  },
  me: id => prisma.account.findUniqueOrThrow({
    where: { id }, omit: { password: true }, include: { profile: true, products: true }
  }),
  profile: (accountId, data) => prisma.profile.upsert({
    where: { accountId }, create: { accountId, ...data }, update: data
  })
}

export function memoryAccounts(): AccountsRepository {
  const users: Account[] = []
  const profiles = new Map<number, Profile>()

  function view({ password: _, ...user }: Account): User {
    return { ...user, profile: profiles.get(user.id) ?? null }
  }

  return {
    async add(data) {
      if (users.some(u => u.email === data.email)) throw Error('Почта занята')
      const user: Account = { ...data, id: users.length + 1, role: 'user', createdAt: new Date() }
      users.push(user)
      return view(user)
    },
    async find(email) { return users.find(u => u.email === email) ?? null },
    async list(skip, take) {
      return { data: users.slice(skip, skip + take).map(view), total: users.length }
    },
    async me(id) {
      const user = users.find(u => u.id === id)
      if (!user) throw Error('Нет аккаунта')
      return { ...view(user), products: [] }
    },
    async profile(accountId, data) {
      if (!users.some(u => u.id === accountId)) throw Error('Нет аккаунта')
      const profile = { id: accountId, accountId, ...data }
      profiles.set(accountId, profile)
      return profile
    }
  }
}
