import { useEffect, useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { srcSet } from '../lib/format'
import { STATUS_LABEL, type OrderStatus, type OrderSummary } from '../lib/types'
import { paymentLabel } from '../lib/payments'
import { rupees } from '../lib/format'

const paths = {
  bag: 'M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9c.6-4 3.400-6 7-6s6.400 2 7 6',
  menu: 'M4 8h16M4 16h16',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 6v12M6 12h12',
  minus: 'M6 12h12',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4',
}
export const Icon = ({ name }: { name: keyof typeof paths }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>
)

export const Mark = () => (
  <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 16c0-1.600 2.400-1.800 3 0 .9 2.700-2 5-4.800 4.300-3.800-1-4.900-5.600-2.700-8.700 2.700-3.900 8.500-4.200 11.700-.9 3.600 3.900 3.100 10.300-.6 13.900" />
  </svg>
)

export function Photo({ src, alt, sizes, eager }: { src: string; alt: string; sizes: string; eager?: boolean }) {
  return src
    ? <img src={src} srcSet={srcSet(src)} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
    : <div className="photo-empty"><Mark /></div>
}

export function Quantity({ value, max, onChange, label, removable }: {
  value: number; max: number; onChange: (n: number) => void; label: string; removable?: boolean
}) {
  return (
    <div className="qty" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={!removable && value <= 1} aria-label={value === 1 && removable ? `Remove ${label}` : `One less ${label}`}><Icon name="minus" /></button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`One more ${label}`}><Icon name="plus" /></button>
    </div>
  )
}

/** Native dialog: the browser handles focus trapping, Escape and the backdrop. */
export function Modal({ open, onClose, className, label, children }: {
  open: boolean; onClose: () => void; className: string; label: string; children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className={className} aria-label={label} onClose={onClose}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      {open && children}
    </dialog>
  )
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'children'> & { label: string; error?: string; hint?: string; children?: (p: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode }
export function Field({ label, error, hint, children, className = '', ...input }: FieldProps) {
  const id = useId()
  const a11y = { id, 'aria-invalid': error ? true as const : undefined, 'aria-describedby': error || hint ? `${id}-note` : undefined }
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children ? children(a11y) : <input {...input} {...a11y} />}
      {(error || hint) && <p id={`${id}-note`} className={error ? 'field-error' : 'field-hint'}>{error || hint}</p>}
    </div>
  )
}

export const Notice = ({ tone = 'error', children }: { tone?: 'error' | 'info' | 'success'; children: ReactNode }) => (
  <div className={`notice ${tone}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>
)

export const StatusTag = ({ status }: { status: OrderStatus }) => <span className={`status ${status}`}>{STATUS_LABEL[status]}</span>

export const PAYMENT_STATUS = { pending: 'To be collected', paid: 'Paid', demo: 'Demo, nothing charged' }

export function OrderReceipt({ order }: { order: OrderSummary }) {
  return (
    <div className="receipt">
      <ul>
        {order.items.map((i) => (
          <li key={i.product_name}><span>{i.product_name} <small>× {i.quantity}</small></span><span>{rupees(i.line_total_inr)}</span></li>
        ))}
      </ul>
      <dl>
        <div><dt>Delivery</dt><dd>{order.shipping_inr ? rupees(order.shipping_inr) : 'Free'}</dd></div>
        <div><dt>{paymentLabel(order.payment_method)}</dt><dd>{order.status === 'cancelled' ? 'Cancelled' : PAYMENT_STATUS[order.payment_status]}</dd></div>
        <div className="total"><dt>Total</dt><dd>{rupees(order.total_inr)}</dd></div>
      </dl>
    </div>
  )
}
