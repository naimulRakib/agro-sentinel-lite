import { describe, expect, it } from 'vitest'
import { guardAnswer, REFERRAL, SPRAY_BLOCKED } from '../guard'
import { ask, type Model } from '../run'

const say = (text: string) => ({ role: 'model' as const, parts: [{ text }] })
const call = (name: string) => ({ role: 'model' as const, parts: [{ functionCall: { name } }] })
const script = (...replies: ReturnType<Model> extends Promise<infer C> ? C[] : never): Model => async () => replies.shift()!
const tools = {
  get_weather: { description: 'w', run: async () => ({ temperatureC: 25 }) },
  echo: { description: 'e', run: async (args: Record<string, unknown>) => args },
}

describe('assistant guard', () => {
  it('drops answers naming a product or a dose', () => {
    for (const bad of ['Use Tricyclazole.', 'প্রতি লিটার পানিতে ২ গ্রাম দিন', 'mix 5 ml in water', 'নাটিভো ছিটান']) {
      expect(guardAnswer(bad, false).text).toBe(REFERRAL)
    }
  })
  it('allows water limits for metals but still rejects mg/L doses of anything else', () => {
    expect(guardAnswer('FAO limit for arsenic in irrigation water is 0.10 mg/L.', false).violations).toEqual([])
    expect(guardAnswer('সেচের পানিতে আর্সেনিকের সীমা ০.১০ মিলিগ্রাম প্রতি লিটার।', false).violations).toEqual([])
    expect(guardAnswer('প্রতি লিটারে ২ মিলিগ্রাম দিন', false).text).toBe(REFERRAL)
    expect(guardAnswer('Mix 2 mg/L in the tank.', false).text).toBe(REFERRAL)
    expect(guardAnswer('Arsenic is bad. Mix 5 ml in water.', false).text).toBe(REFERRAL)
  })
  it('keeps ordinary answers, including words containing a product name', () => {
    expect(guardAnswer('তাপমাত্রা ২৫ ডিগ্রি, ৭ দিনে ২ দিন আর্দ্র ছিল।', false).violations).toEqual([])
    expect(guardAnswer('Tilted leaves after 3 days.', false).violations).toEqual([])
  })
  it('states a blocked spray whatever the model said', () => {
    expect(guardAnswer('হ্যাঁ, স্প্রে করুন।', true).text.startsWith(SPRAY_BLOCKED)).toBe(true)
    expect(guardAnswer('হ্যাঁ।', true, 'আজ ওষুধ দেব?').text.startsWith(SPRAY_BLOCKED)).toBe(true)
  })
  it('does not add the warning to unrelated answers', () => {
    expect(guardAnswer('তাপমাত্রা ১৮ ডিগ্রি।', true, 'আবহাওয়া কেমন?').text).toBe('তাপমাত্রা ১৮ ডিগ্রি।')
  })
})

describe('assistant loop', () => {
  it('runs a tool and records it', async () => {
    const result = await ask('আবহাওয়া?', tools, script(call('get_weather'), say('২৫ ডিগ্রি')), false)
    expect(result).toMatchObject({ text: '২৫ ডিগ্রি', used: ['get_weather'] })
  })
  it('passes the model\'s arguments to the tool', async () => {
    let seen: unknown
    const model: Model = async (contents) => {
      const last = contents.at(-1)!.parts[0]
      if (last.functionResponse) { seen = last.functionResponse.response; return say('done') }
      return { role: 'model', parts: [{ functionCall: { name: 'echo', args: { query: 'arsenic' } } }] }
    }
    await ask('q', tools, model, false)
    expect(seen).toEqual({ result: { query: 'arsenic' } })
  })
  it('gives up after too many tool calls', async () => {
    expect(await ask('q', tools, async () => call('get_weather'), false)).toBeNull()
  })
  it('gives up if the model fails', async () => {
    expect(await ask('q', tools, async () => { throw new Error('503') }, false)).toBeNull()
  })
})
