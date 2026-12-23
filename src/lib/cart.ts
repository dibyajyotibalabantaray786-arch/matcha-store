import { MAX_PER_PRODUCT } from '../config'
import type { Product } from './types'

export type CartItems = Record<string, number>
export interface CartLine { product: Product; quantity: number; tooMany: boolean }

export const maxFor = (p: Pick<Product, 'stock'>) => Math.min(p.stock, MAX_PER_PRODUCT)

export function setQuantity(items: CartItems, id: string, quantity: number): CartItems {
  const next = { ...items }
  if (quantity <= 0) delete next[id]
  else next[id] = Math.min(Math.floor(quantity), MAX_PER_PRODUCT)
  return next
}

/** Prices always come from the live product list, never from what was saved in the browser. */
export function buildLines(items: CartItems, products: Product[]): CartLine[] {
  return products
    .filter((p) => items[p.id])
    .map((product) => ({ product, quantity: items[product.id], tooMany: items[product.id] > maxFor(product) }))
}

export const subtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.product.price_inr * l.quantity, 0)

export function parseSavedCart(raw: string | null): CartItems {
  try {
    const data = JSON.parse(raw ?? '{}')
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
    return Object.fromEntries(
      Object.entries(data).filter(([, q]) => Number.isInteger(q) && (q as number) > 0 && (q as number) <= MAX_PER_PRODUCT),
    ) as CartItems
  } catch {
    return {}
  }
}
