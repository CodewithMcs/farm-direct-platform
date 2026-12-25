import { z } from 'zod'
import { CATEGORIES } from '../types'

export const loginSchema = z.object({
  email: z.email('Enter an email address like name@example.com.'),
  password: z.string().min(1, 'Enter your password.'),
})
export const checkoutSchema = z.object({
  address: z.string().trim().min(8, 'Enter the house number and street.'),
  city: z.string().trim().min(2, 'Enter the city or town.'),
})
export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.'),
  phone: z.string().trim().regex(/^(\+?[\d ]{10,15})?$/, 'Enter a phone number with at least 10 digits, or leave it empty.'),
  address: z.string().trim(),
  city: z.string().trim().min(2, 'Enter the city or town.'),
})
export const harvestSchema = z.object({ productId: z.string().min(1, 'Choose the produce.'), date: z.string().min(1, 'Choose a date.'), qty: z.coerce.number({ error: 'Enter how much you expect.' }).int('Enter a whole number.').min(1, 'Enter how much you expect.') })
const rupees = (what: string) => z.coerce.number({ error: `Enter the ${what} in rupees.` }).positive(`Enter the ${what} in rupees.`)
const whole = (what: string, min = 0) => z.coerce.number({ error: `Enter ${what} as a number.` }).int(`Enter ${what} as a whole number.`).min(min, `${what[0].toUpperCase() + what.slice(1)} must be at least ${min}.`)
export const productSchema = z.object({
  name: z.string().trim().min(3, 'Give the produce a name.'),
  category: z.enum(CATEGORIES),
  art: z.string(),
  unit: z.string().trim().min(1, 'Say how it is sold, such as kg or bunch.'),
  price: rupees('price'),
  bulkPrice: rupees('bulk price'),
  bulkMin: whole('bulk quantity', 2),
  stock: whole('stock'),
  lowAt: whole('the low-stock level'),
  organic: z.boolean(),
  about: z.string().trim().min(20, 'Describe it in at least 20 characters.'),
}).refine((p) => p.bulkPrice <= p.price, { path: ['bulkPrice'], message: 'The bulk price cannot be above the normal price.' })
export const rateSchema = z.object({
  charge: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, 'Enter the charge in rupees, or 0.'),
  freeAbove: z.string().trim().regex(/^(\d+(\.\d{1,2})?)?$/, 'Enter an amount in rupees, or leave it empty.').refine((v) => !v || Number(v) > 0, 'Enter an amount above 0, or leave it empty.'),
  days: z.coerce.number({ error: 'Enter the days as a number.' }).int('Enter whole days.').min(1, 'Enter 1 to 14 days.').max(14, 'Enter 1 to 14 days.'),
})
export const offerSchema = z.object({ qty: whole('the weekly quantity', 1), offer: rupees('price you want') })

export type Errors = Record<string, string>
/** Returns the parsed value, or the first message for each field. */
export function check<T extends z.ZodType>(schema: T, value: unknown): { ok: true; data: z.output<T> } | { ok: false; errors: Errors } {
  const r = schema.safeParse(value)
  if (r.success) return { ok: true, data: r.data }
  const errors: Errors = {}
  for (const i of r.error.issues) errors[String(i.path[0])] ??= i.message
  return { ok: false, errors }
}
