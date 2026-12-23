import { useEffect, useRef } from 'react'

const steps = [
  { title: 'Sift', body: 'Press one level scoop, about 2 g, through a small strainer into a warm bowl. Sifting is what stops lumps.' },
  { title: 'Pour', body: 'Add 60 ml of water at 75 to 80°C. If your kettle only boils, let it stand for five minutes first.' },
  { title: 'Whisk', body: 'Move the whisk quickly in a zigzag, just off the bottom of the bowl, for about 20 seconds until foam covers the top.' },
  { title: 'Drink', body: 'Have it straight away, or pour it over cold milk and ice. Matcha settles if it waits.' },
]

// A spiral that starts at the rim of the bowl (r = 150) and opens outwards.
const TURNS = 2.6
const point = (t: number) => {
  const a = t * TURNS * 2 * Math.PI - Math.PI / 2
  const r = 158 + t * 132
  return [300 + Math.cos(a) * r, 300 + Math.sin(a) * r] as const
}
const PATH = 'M' + Array.from({ length: 181 }, (_, i) => point(i / 180).map((n) => n.toFixed(1)).join(' ')).join('L')

export function Whisk() {
  const section = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)
  const dot = useRef<SVGCircleElement>(null)
  const bowl = useRef<SVGGElement>(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const draw = () => {
      frame = 0
      const el = section.current
      if (!el) return
      const box = el.getBoundingClientRect()
      const t = Math.min(1, Math.max(0, (innerHeight * 0.55 - box.top) / (box.height - innerHeight * 0.45)))
      path.current?.setAttribute('stroke-dashoffset', String(1 - t))
      const [x, y] = point(t)
      dot.current?.setAttribute('transform', `translate(${x} ${y})`)
      bowl.current?.setAttribute('transform', `rotate(${t * 300} 300 300)`)
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(draw) }
    draw()
    addEventListener('scroll', queue, { passive: true })
    addEventListener('resize', queue)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', queue); removeEventListener('resize', queue) }
  }, [])

  return (
    <section className="whisk" id="whisk" aria-labelledby="whisk-title">
      <div className="wrap whisk-grid" ref={section}>
        <div className="whisk-visual" aria-hidden="true">
          <svg viewBox="0 0 600 600">
            <defs><clipPath id="bowl"><circle cx="300" cy="300" r="148" /></clipPath></defs>
            <path className="spiral-track" d={PATH} />
            <path ref={path} className="spiral" d={PATH} pathLength={1} strokeDasharray="1" strokeDashoffset="0" />
            <g ref={bowl}><image href="/images/topdown.webp" x="24" y="25" width="544" height="544" clipPath="url(#bowl)" /></g>
            <circle ref={dot} r="9" className="spiral-dot" transform={`translate(${point(1).join(' ')})`} />
          </svg>
        </div>
        <div className="whisk-text">
          <h2 id="whisk-title">Four steps, one bowl</h2>
          <ol>{steps.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.body}</p></li>)}</ol>
        </div>
      </div>
    </section>
  )
}
