import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = Boolean(url && key)

// The fallback keeps the page rendering, so a missing setting shows a clear message instead of a blank screen.
export const supabase = createClient(url || 'https://not-configured.invalid', key || 'not-configured')

/** Turns technical failures into something a shopper can act on. */
export function friendlyError(error: { message?: string; code?: string } | null | undefined): string {
  const m = error?.message ?? ''
  if (!isConfigured) return 'The store is not connected to its database yet. Add the Supabase settings and redeploy.'
  if (/fetch|network|load failed/i.test(m)) return 'We could not reach the store. Check your connection and try again.'
  if (/invalid login credentials/i.test(m)) return 'That email and password do not match. Try again or reset your password.'
  if (/email not confirmed/i.test(m)) return 'Open the confirmation link in your email first, then sign in.'
  if (/rate limit/i.test(m)) return 'Too many emails have been sent recently. Please wait an hour and try again.'
  if (/jwt expired/i.test(m)) return 'Your session has expired. Sign in again.'
  if (error?.code === '42501') return 'This account does not have permission to do that.'
  if (error?.code === '23505') return 'That web address is already used by another product.'
  // P0001 messages are written for shoppers in the database functions.
  if (error?.code === 'P0001' || /password|email/i.test(m)) return m
  return 'Something went wrong. Please try again.'
}
