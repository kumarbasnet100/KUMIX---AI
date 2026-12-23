// reads replies aloud with the browser's built-in voice
let current = 0
let finish = null // tells the screen that speech has ended

// remove markdown symbols and code so they are not read out
const toPlainText = (markdown) =>
  markdown
    .replace(/```[\s\S]*?```/g, ' Code is shown on screen. ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*[-+]\s+/gm, '')
    .replace(/[*_#`>|~]/g, '')
    .replace(/-{3,}/g, ' ')

export const stopSpeaking = () => {
  current += 1
  window.speechSynthesis?.cancel()
  finish?.()
  finish = null
}

// some browsers only allow speech after a click, so call this from the mic button
export const unlockSpeech = () => {
  window.speechSynthesis?.speak(new SpeechSynthesisUtterance(''))
}

export const speak = (markdown, onDone) => {
  const synth = window.speechSynthesis
  if (!synth) return false

  stopSpeaking()
  const id = current

  // short pieces, because some browsers cut off long speech
  const parts = (toPlainText(markdown).match(/[^.!?\n]+[.!?]*/g) || [])
    .map((part) => part.trim())
    .filter(Boolean)
  if (!parts.length) return false

  finish = onDone
  const done = () => {
    if (id !== current) return // an older reply
    finish = null
    onDone()
  }

  parts.forEach((part, i) => {
    const utterance = new SpeechSynthesisUtterance(part)
    utterance.lang = 'en-US'
    utterance.onerror = done
    if (i === parts.length - 1) utterance.onend = done
    synth.speak(utterance)
  })
  return true
}
