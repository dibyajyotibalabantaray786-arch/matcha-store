const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const rupees = (n: number) => inr.format(n)

const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const dateTime = (iso: string) => date.format(new Date(iso))

/** Bundled photos have a smaller 560px version for phones and cards. */
export const srcSet = (url: string) =>
  /^\/images\/[a-z]+\.webp$/.test(url) ? `${url.replace('.webp', '-560.webp')} 560w, ${url} 928w` : undefined
