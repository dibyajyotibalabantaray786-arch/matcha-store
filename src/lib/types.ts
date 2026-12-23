export type Category = 'powder' | 'latte' | 'kit'
export const CATEGORIES: Record<Category, string> = { powder: 'Matcha powder', latte: 'Lattes', kit: 'Kits' }

export interface Product {
  id: string
  slug: string
  name: string
  category: Category
  short_description: string
  description: string
  unit: string
  highlights: string[]
  image_url: string
  price_inr: number
  stock: number
  low_stock_threshold: number
  active: boolean
  sort_order: number
}

export const ORDER_STATUSES = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Placed', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
}

export interface OrderItem {
  product_name: string
  quantity: number
  unit_price_inr: number
  line_total_inr: number
}

export interface OrderSummary {
  order_number: string
  status: OrderStatus
  created_at: string
  payment_method: 'cod' | 'demo'
  payment_status: 'pending' | 'paid' | 'demo'
  subtotal_inr: number
  shipping_inr: number
  total_inr: number
  items: OrderItem[]
}

export interface AdminOrder extends OrderSummary {
  id: string
  customer_name: string
  email: string
  phone: string
  address_line1: string
  address_line2: string
  city: string
  state: string
  pincode: string
  notes: string
}

export interface Profile {
  id: string
  full_name: string
  phone: string
  role: 'customer' | 'admin'
}
