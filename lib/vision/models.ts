/**
 * Which photo models to ask, in order. The main model gets two tries; if it is down, each backup gets
 * one. Backups are stable releases this project's key could reach on 17 Dec 2026. Our measured accuracy
 * is for the main model only, so a result says which model answered.
 */
export const DEFAULT_BACKUPS = ['gemini-3.1-flash-lite', 'gemini-2.5-flash']

/** One attempt may take this long. */
export const ATTEMPT_MS = 20_000
/**
 * All attempts together stay inside this, so the server answers ("not sure" if the photo was not analysed)
 * before the scan form gives up at 65 s. Without it, four slow attempts could take 80 s.
 */
export const VISION_BUDGET_MS = 50_000
/** Time for the next attempt, or 0 when too little of the budget is left to be worth starting one. */
export const attemptMs = (deadline: number, now: number) => {
  const left = deadline - now
  return left < 3_000 ? 0 : Math.min(ATTEMPT_MS, left)
}

export function visionModels(env: Record<string, string | undefined> = process.env): string[] {
  const main = env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
  const backups = env.GEMINI_FALLBACK_MODELS === undefined
    ? DEFAULT_BACKUPS
    : env.GEMINI_FALLBACK_MODELS.split(',').map((m) => m.trim()).filter(Boolean)
  return [main, ...backups.filter((m) => m !== main)]
}

/** Tries `call` for each model in turn and returns the first answer, or null with every error logged. */
export async function firstAnswer<T>(models: string[], call: (model: string) => Promise<T>, log: (error: unknown) => void = console.error): Promise<{ model: string; value: T } | null> {
  for (const [i, model] of models.entries()) {
    for (let attempt = 0; attempt < (i === 0 ? 2 : 1); attempt++) {
      try {
        return { model, value: await call(model) }
      } catch (error) {
        log(error)
      }
    }
  }
  return null
}
