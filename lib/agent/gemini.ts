import { SYSTEM, type Model } from './run'

export const geminiModel = (key: string, model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'): Model =>
  async (contents, tools, signal) => {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents,
        tools: [{ functionDeclarations: Object.entries(tools).map(([name, t]) => ({ name, description: t.description, ...(t.parameters && { parameters: t.parameters }) })) }],
        generationConfig: { temperature: 0 },
      }),
    })
    if (!response.ok) throw new Error(`Gemini ${response.status}`)
    const content = (await response.json()).candidates?.[0]?.content
    if (!content?.parts) throw new Error('Gemini sent no content')
    return content
  }
