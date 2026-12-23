/**
 * Payment options shown at checkout.
 *
 * Razorpay is listed but switched off: nothing here talks to Razorpay, and no
 * keys exist in this project. README.md ("Adding Razorpay") lists what has to be
 * built before `available` can become true. The database also rejects any method
 * other than 'cod' and 'demo', so turning it on here alone cannot take payments.
 */
export interface PaymentMethod {
  id: 'cod' | 'demo' | 'razorpay'
  label: string
  detail: string
  available: boolean
}

export const PAYMENT_METHODS: PaymentMethod[] = [
  { id: 'cod', label: 'Cash on delivery', detail: 'Pay in cash when your order arrives.', available: true },
  { id: 'demo', label: 'Demo payment', detail: 'Tries out the order flow. No money is taken.', available: true },
  { id: 'razorpay', label: 'UPI, cards and netbanking', detail: 'Coming later through Razorpay.', available: false },
]

export const paymentLabel = (id: string) => PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id
