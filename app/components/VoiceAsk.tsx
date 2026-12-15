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

export default function VoiceAsk({ farmId }: { farmId?: string }) {
  const [text, setText] = useState('')
  const [message, setMessage] = useState<string>()
  const [listening, setListening] = useState(false)

  const [busy, setBusy] = useState(false)

  async function go(question: string) {
    if (busy || question.trim().length < 2) return
    if (farmId) {
      setBusy(true)
      setMessage('ভাবছি…')
      const body = await fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId, question }) })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
      setBusy(false)
      if (body?.answer) return setMessage(body.answer)
      setMessage(undefined)
    }
    // Without the assistant (offline, no key, over the limit) take the farmer to the right page.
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
        <button className="btn-primary" disabled={busy}>Go</button>
      </div>
      {message && <p role="status" className="m-0 whitespace-pre-line text-[14px]">{message}</p>}
      <p className="m-0 text-[12px] text-[var(--ink-3)]">Questions are answered by Google Gemini from your plot&apos;s data. It never names a medicine or dose.</p>
    </form>
  )
}
