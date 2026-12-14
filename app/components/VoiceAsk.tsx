'use client'
import { useState } from 'react'
import { routeQuestion } from '@/lib/voice/intent'

/** Minimal shape of the browser speech recogniser, which TypeScript does not ship. */
interface Recogniser {
  lang: string
  onresult: (e: { results: { 0: { transcript: string } }[] }) => void
  onerror: () => void
  onend: () => void
  start: () => void
}

export default function VoiceAsk() {
  const [text, setText] = useState('')
  const [message, setMessage] = useState<string>()
  const [listening, setListening] = useState(false)

  function go(question: string) {
    const intent = routeQuestion(question)
    if (intent) return window.location.assign(intent.href)
    setMessage('Ask about a leaf, spraying, weather or smoke. · পাতা, স্প্রে, আবহাওয়া বা ধোঁয়া নিয়ে বলুন')
  }

  function listen() {
    const w = window as unknown as Record<string, new () => Recogniser>
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!Recognition) return setMessage('Voice is not supported here. Type your question. · লিখে জিজ্ঞাসা করুন')
    const recogniser = new Recognition()
    recogniser.lang = 'bn-BD'
    recogniser.onresult = (e) => {
      const heard = e.results[0][0].transcript
      setText(heard)
      go(heard)
    }
    recogniser.onerror = () => setMessage('Could not hear you. Type instead. · শোনা যায়নি')
    recogniser.onend = () => setListening(false)
    setListening(true)
    setMessage(undefined)
    recogniser.start()
  }

  return (
    <form className="card grid gap-2" onSubmit={(e) => { e.preventDefault(); go(text) }}>
      <label htmlFor="ask" className="text-[14px] font-medium">Ask a question · প্রশ্ন করুন</label>
      <div className="flex gap-2">
        <input id="ask" className="form-input min-w-0 flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder="পাতায় দাগ…" />
        <button type="button" className="btn-secondary" onClick={listen} aria-label="Speak your question">{listening ? '…' : '🎤'}</button>
        <button className="btn-primary">Go</button>
      </div>
      {message && <p role="status" className="m-0 text-[13px]">{message}</p>}
    </form>
  )
}
