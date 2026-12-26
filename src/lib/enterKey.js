// Enter moves to the next empty box. It never submits from inside a box.
// Order: the next empty box below, then any required box left empty above, then the submit button.
export function moveOnEnter(e, hasFile) {
  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
  const from = e.target
  if (from.matches('button')) {
    if (e.repeat) e.preventDefault() // holding Enter must not press the submit button
    return
  }
  if (!from.matches('input:not([type=file]), select, textarea')) return
  if (from.matches('textarea') && e.shiftKey) return // Shift + Enter starts a new line
  if (from.matches('select') && !from.value) return // lets the list open
  e.preventDefault()
  if (e.repeat) return

  const form = e.currentTarget
  const boxes = [...form.querySelectorAll('input, select, textarea')].filter((x) => !x.closest('.trap') && !('skip' in x.dataset) && !x.closest('[hidden]'))
  const empty = (x) => {
    if (x.type === 'file') return !hasFile
    if (x.type === 'radio') return ![...form.querySelectorAll('input[type=radio]')].some((r) => r.name === x.name && r.checked)
    if (x.type === 'checkbox') return x.id === 'consent' && !x.checked
    return !x.value.trim()
  }
  const required = (x) => ['file', 'radio', 'checkbox'].includes(x.type) || x.getAttribute('aria-required') === 'true'
  const sameGroup = (x) => x === from || (x.type === 'radio' && x.name === from.name)
  const at = boxes.indexOf(from)
  const next = boxes.slice(at + 1).find((x) => empty(x) && !sameGroup(x)) || boxes.find((x) => empty(x) && required(x)) || form.querySelector('.submit')
  next.focus({ preventScroll: true })
  ;(next.closest('.field, .upload') || next).scrollIntoView({ block: 'center' })
}
