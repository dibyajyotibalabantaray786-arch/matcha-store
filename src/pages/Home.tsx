import { Link } from 'react-router'
import { ProductCard, ProductsState } from '../components/ProductCard'
import { Icon } from '../components/ui'
import { Whisk } from '../components/Whisk'
import { STORE } from '../config'
import { useShop, useTitle } from '../lib/store'

const benefits = [
  { title: 'You drink the whole leaf', body: 'Regular green tea is steeped and the leaves are thrown away. Matcha is ground leaf whisked into water, so the flavour is fuller and the green is real.' },
  { title: 'It wakes you up', body: 'Matcha naturally contains caffeine, along with an amino acid called L-theanine. Many people like it as a morning drink in place of coffee.' },
  { title: 'It asks for five minutes', body: 'Water, a whisk and a bowl. No machine, no pods, and only one thing to wash afterwards.' },
]

const faqs = [
  { q: 'I have never made matcha. What should I buy?', a: 'The Matcha Starter Kit. It has the bowl, whisk, scoop and a tin of powder, so you need only hot water. If you already own a whisk, the 30 g tin is enough.' },
  { q: 'What does ceremonial mean?', a: 'It is a trade word for matcha meant to be drunk with just water. It is not an official grade, so treat it as a guide to how to use the powder: smooth enough to drink plain, and good in milk too.' },
  { q: 'How much caffeine is in it?', a: 'It varies with the leaf and how much you use. A 2 g bowl usually has less than a mug of filter coffee. If you are pregnant, sensitive to caffeine or buying for a child, check with a doctor first.' },
  { q: 'How should I store the powder?', a: 'Keep the tin closed, cool and out of sunlight. Once opened, try to finish it within four to six weeks, while the colour is still bright.' },
  { q: 'Do the lattes contain dairy?', a: 'Yes, both are made with milk. They are fresh, so drink them the same day.' },
  { q: 'How can I pay?', a: 'Choose cash on delivery at checkout. UPI and card payments are not available yet.' },
]

export default function Home() {
  const { products, status } = useShop()
  useTitle(`${STORE.name} | Ceremonial matcha, lattes and starter kits`)
  const featured = products.slice(0, 4)

  return <>
    <section className="hero">
      <div className="hero-photo"><img src="/images/hero.webp" srcSet="/images/hero-560.webp 560w, /images/hero.webp 928w" sizes="(max-width: 800px) 100vw, 55vw" alt="A stoneware bowl of frothy green matcha beside a bamboo whisk and a scoop of powder" fetchPriority="high" /></div>
      <div className="wrap hero-text">
        <h1><span>Good green,</span> <span>whisked slowly.</span></h1>
        <p>Ceremonial matcha for your own bowl, two iced lattes for warm afternoons, and a kit that gets you started.</p>
        <div className="actions"><Link to="/shop" className="btn">Shop matcha</Link><Link to="/#whisk" className="link-arrow">How to whisk it <Icon name="arrow" /></Link></div>
      </div>
    </section>

    <section className="section wrap" aria-labelledby="menu-title">
      <div className="section-head"><h2 id="menu-title">On the menu</h2><Link to="/shop" className="link-arrow">See everything <Icon name="arrow" /></Link></div>
      {status === 'ready'
        ? featured.length
          ? <div className={`bento n${featured.length}`}>{featured.map((p, i) => <ProductCard key={p.id} product={p} sizes={i ? '(max-width: 700px) 50vw, 30vw' : '(max-width: 700px) 100vw, 45vw'} />)}</div>
          : <p className="muted">The shelves are empty right now. Please check back soon.</p>
        : <ProductsState />}
    </section>

    <Whisk />

    <section className="story" id="story" aria-labelledby="story-title">
      <img className="story-photo" src="/images/field.webp" srcSet="/images/field-560.webp 560w, /images/field.webp 1376w" sizes="100vw" alt="Curving rows of tea bushes on misty hills" loading="lazy" />
      <div className="wrap story-grid">
        <h2 id="story-title">Tea you drink, leaf and all</h2>
        <dl>{benefits.map((b) => <div key={b.title}><dt>{b.title}</dt><dd>{b.body}</dd></div>)}</dl>
      </div>
    </section>

    <section className="section wrap faq" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">Before your first bowl</h2>
      <div>{faqs.map((f) => <details key={f.q}><summary>{f.q}<Icon name="plus" /></summary><p>{f.a}</p></details>)}</div>
    </section>
  </>
}
