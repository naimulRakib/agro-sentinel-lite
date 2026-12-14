'use client'
import { useState } from 'react'

/** Reads the Bangla advice using the voice built into the phone or browser. */
export default function ReadAloud({ text }: { text: string }) {
  const [message, setMessage] = useState<string>()

  function speak() {
    const synth = window.speechSynthesis
    if (!synth) return setMessage('This browser cannot read aloud.')
    synth.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'bn-BD'
    const voice = synth.getVoices().find((v) => v.lang.startsWith('bn'))
    if (voice) utterance.voice = voice
    setMessage(synth.getVoices().length && !voice ? 'No Bangla voice is installed on this device.' : undefined)
    synth.speak(utterance)
  }

  return (
    <div className="grid justify-items-start gap-1">
      <button type="button" className="btn-secondary" onClick={speak} style={{ minHeight: 48 }}>🔊 বাংলায় শুনুন</button>
      {message && <p role="status" className="m-0 text-[13px]">{message}</p>}
    </div>
  )
}
