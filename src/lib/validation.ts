export interface CheckoutForm {
  name: string
  email: string
  phone: string
  address_line1: string
  address_line2: string
  city: string
  state: string
  pincode: string
  notes: string
}

export const emptyForm: CheckoutForm = {
  name: '', email: '', phone: '', address_line1: '', address_line2: '', city: '', state: '', pincode: '', notes: '',
}

/** Accepts "+91 98765 43210", "098765 43210" and similar, and returns ten digits. */
export function normalisePhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1)
  return digits
}

export const isPhone = (v: string) => /^[6-9]\d{9}$/.test(normalisePhone(v))
export const isEmail = (v: string) => v.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim())

// place_order() in the database applies the same rules; these give faster feedback.
export function validateCheckout(f: CheckoutForm) {
  const e: Partial<Record<keyof CheckoutForm, string>> = {}
  if (f.name.trim().length < 2) e.name = 'Enter your full name.'
  if (!isEmail(f.email)) e.email = 'Enter an email address like name@example.com.'
  if (!isPhone(f.phone)) e.phone = 'Enter a 10-digit Indian mobile number.'
  if (f.address_line1.trim().length < 5) e.address_line1 = 'Enter your house number and street.'
  if (f.city.trim().length < 2) e.city = 'Enter your city or town.'
  if (!f.state) e.state = 'Choose your state.'
  if (!/^[1-9]\d{5}$/.test(f.pincode.trim())) e.pincode = 'Enter a 6-digit PIN code.'
  return e
}

export const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim',
  'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]
