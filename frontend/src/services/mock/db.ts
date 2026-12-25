import { storage } from '../../lib/storage'
import type { Role, User } from '../../types'
import { ServiceError } from '../errors'
import { createSeed, type Db } from './seed'

const DB_KEY = 'farmdirect-demo-db-1'
const SESSION_KEY = 'farmdirect-demo-session'

let cache: Db | null = null
// Seed first, so data saved by an older version still gains any newer tables.
export const db = (): Db => (cache ??= { ...createSeed(), ...storage.get<Db>(DB_KEY) })
export const commit = () => storage.set(DB_KEY, db())
export const nextId = (prefix: string) => `${prefix}-${++db().seq}`

export function resetDemo() {
  cache = null
  storage.remove(DB_KEY)
}

export const session = {
  user: (): User | null => {
    const id = storage.get<string>(SESSION_KEY)
    return db().users.find((u) => u.id === id) ?? null
  },
  start: (id: string) => storage.set(SESSION_KEY, id),
  end: () => storage.remove(SESSION_KEY),
}

/** Returns the signed-in user, or throws when nobody is signed in or the role is not allowed. */
export function requireUser(...roles: Role[]): User {
  const user = session.user()
  if (!user) throw new ServiceError('Sign in to continue.')
  if (roles.length && !roles.includes(user.role)) throw new ServiceError('Your account does not have access to this.')
  return user
}
export function found<T>(value: T | undefined, what: string): T {
  if (!value) throw new ServiceError(`We could not find that ${what}.`)
  return value
}

/** Runs a handler with a short delay and returns a copy, so the UI behaves as it would over a network. */
export async function respond<T>(run: () => T): Promise<T> {
  await new Promise((r) => setTimeout(r, import.meta.env.MODE === 'test' ? 0 : 160))
  return structuredClone(run())
}
