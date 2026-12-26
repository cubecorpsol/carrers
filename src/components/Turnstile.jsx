import { useEffect, useRef } from 'react'
import { TURNSTILE_SITE_KEY } from '../config.js'

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

// resetKey changes after each attempt, because a token works only once.
export default function Turnstile({ onToken, resetKey }) {
  const box = useRef(null)
  useEffect(() => {
    let id
    let gone = false
    const draw = () => {
      if (gone || !window.turnstile) return
      id = window.turnstile.render(box.current, {
        sitekey: TURNSTILE_SITE_KEY, theme: 'dark',
        callback: onToken, 'expired-callback': () => onToken(''), 'error-callback': () => onToken(''),
      })
    }
    let script = document.querySelector(`script[src="${SRC}"]`)
    if (window.turnstile) draw()
    else {
      if (!script) {
        script = Object.assign(document.createElement('script'), { src: SRC, async: true })
        document.head.append(script)
      }
      script.addEventListener('load', draw)
    }
    return () => { gone = true; script?.removeEventListener('load', draw); if (id) window.turnstile.remove(id) }
  }, [resetKey, onToken])
  return <div ref={box} className="turnstile" />
}
