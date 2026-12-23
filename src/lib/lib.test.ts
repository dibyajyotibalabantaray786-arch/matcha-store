import { describe, expect, it } from 'vitest'
import { buildLines, parseSavedCart, setQuantity, subtotal } from './cart'
import { rupees } from './format'
import type { Product } from './types'
import { emptyForm, normalisePhone, validateCheckout } from './validation'

const product = (id: string, price_inr: number, stock: number) => ({ id, price_inr, stock }) as Product

describe('cart', () => {
  it('adds, caps and removes', () => {
    expect(setQuantity({}, 'a', 2)).toEqual({ a: 2 })
    expect(setQuantity({}, 'a', 99)).toEqual({ a: 20 })
    expect(setQuantity({ a: 1 }, 'a', 0)).toEqual({})
  })
  it('totals from live prices, drops missing products and flags low stock', () => {
    const lines = buildLines({ a: 2, b: 3, gone: 1 }, [product('a', 799, 10), product('b', 249, 2)])
    expect(lines.map((l) => l.tooMany)).toEqual([false, true])
    expect(subtotal(lines)).toBe(799 * 2 + 249 * 3)
  })
  it('ignores damaged saved carts', () => {
    expect(parseSavedCart('nope')).toEqual({})
    expect(parseSavedCart('[1]')).toEqual({})
    expect(parseSavedCart('{"a":2,"b":-1,"c":"x"}')).toEqual({ a: 2 })
  })
})

describe('checkout validation', () => {
  const good = { ...emptyForm, name: 'Ira Menon', email: 'ira@example.com', phone: '+91 98765 43210', address_line1: '14 Lake Road', city: 'Kochi', state: 'Kerala', pincode: '682001' }
  it('accepts a complete Indian address', () => expect(validateCheckout(good)).toEqual({}))
  it('reports every missing field', () =>
    expect(Object.keys(validateCheckout(emptyForm)).sort()).toEqual(['address_line1', 'city', 'email', 'name', 'phone', 'pincode', 'state']))
  it('rejects bad phones and PIN codes', () => {
    expect(validateCheckout({ ...good, phone: '12345' }).phone).toBeTruthy()
    expect(validateCheckout({ ...good, pincode: '012345' }).pincode).toBeTruthy()
  })
  it('normalises phones', () => expect(normalisePhone('098765 43210')).toBe('9876543210'))
})

it('formats rupees the Indian way', () => expect(rupees(149900)).toBe('₹1,49,900'))
