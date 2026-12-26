import { useEffect, useRef, useState } from 'react'
import { Icon } from '../art/Scenes.jsx'

const ICONS = ['form', 'search', 'talk', 'offer']

// Each card lights up under the mouse (see .steps in styles.css).
// With a mouse, the four cards also light up once in order when the section comes into view.
// On touch screens, the card nearest the middle of the screen is lit.
export default function Steps({ steps }) {
  const list = useRef(null)
  const [lit, setLit] = useState(-1)
  const stop = useRef(() => {})

  useEffect(() => {
    const cards = [...list.current.children]
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    if (window.matchMedia('(hover: hover)').matches) {
      let timer
      const watch = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return
        watch.disconnect()
        let n = 0
        const next = () => { setLit(n < cards.length ? n : -1); if (n++ < cards.length) timer = setTimeout(next, 700) }
        timer = setTimeout(next, 250)
      }, { threshold: 0.6 })
      watch.observe(list.current)
      stop.current = () => { watch.disconnect(); clearTimeout(timer); setLit(-1) }
      return () => { watch.disconnect(); clearTimeout(timer) }
    }

    // A thin band across the middle of the screen
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const i = cards.indexOf(e.target)
        setLit((now) => (e.isIntersecting ? i : now === i ? -1 : now))
      }
    }, { rootMargin: '-48% 0px -48% 0px' })
    cards.forEach((c) => watch.observe(c))
    return () => watch.disconnect()
  }, [])

  return (
    <ol className="steps" ref={list} onPointerEnter={(e) => { if (e.pointerType === 'mouse') stop.current() }}>
      {steps.map(([title, text], i) => (
        <li key={title} className={i === lit ? 'lit' : undefined}>
          <div className="step-card">
            <i><Icon name={ICONS[i]} /></i>
            <span className="step">Step</span>
            <span className="num">0{i + 1}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
