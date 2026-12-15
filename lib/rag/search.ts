import knowledge from '../../data/knowledge.json'

export interface Passage {
  id: string
  title: string
  text: string
  source: string
  url: string | null
}

type Entry = (typeof knowledge.entries)[number]

/** Latin words of 3+ letters and Bangla words, lower-cased. Bangla is matched as written: no stemming. */
export function tokens(text: string): string[] {
  return text.normalize('NFC').toLowerCase().match(/[a-z_]{3,}|[ঀ-৿]{2,}/g) ?? []
}

const docs = knowledge.entries.map((e: Entry) => ({ entry: e, words: tokens(`${e.title} ${e.text} ${e.bn} ${e.tags.join(' ')} ${e.tags.join(' ')}`) }))
const avgLength = docs.reduce((s, d) => s + d.words.length, 0) / docs.length
const docFreq = new Map<string, number>()
for (const d of docs) for (const w of new Set(d.words)) docFreq.set(w, (docFreq.get(w) ?? 0) + 1)

/** BM25 over a small, hand-checked knowledge base. Every passage carries its source. */
export function search(query: string, limit = 3, ids?: string[]): Passage[] {
  const q = [...new Set(tokens(query))]
  const scored = docs
    .filter((d) => !ids || ids.includes(d.entry.id))
    .map((d) => {
      let score = 0
      for (const w of q) {
        const tf = d.words.filter((x) => x === w).length
        if (!tf) continue
        const n = docFreq.get(w) ?? 0
        const idf = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))
        score += idf * ((tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (d.words.length / avgLength))))
      }
      return { d, score }
    })
  return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).slice(0, limit)
    .map(({ d }) => toPassage(d.entry))
}

const toPassage = (e: Entry): Passage => ({ id: e.id, title: e.title, text: e.text, source: e.source, url: e.url })

export function passage(id: string): Passage | undefined {
  const e = knowledge.entries.find((x) => x.id === id)
  return e && toPassage(e)
}
