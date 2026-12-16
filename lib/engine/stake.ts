/** Money at stake on a plot, from numbers the farmer typed. Nothing here is estimated or assumed. */
export interface StakeInput {
  pricePerMaund: number | null
  expectedMaund: number | null
  sprayCostBdt: number | null
  /** Scans on this plot, in the past 90 days, where the app advised against spraying. */
  blockedScans: number
}

export function stake(i: StakeInput) {
  return {
    cropValue: i.pricePerMaund !== null && i.expectedMaund !== null ? Math.round(i.pricePerMaund * i.expectedMaund) : null,
    /** An upper bound: it assumes the farmer would have sprayed after every one of those scans. */
    sprayNotBought: i.sprayCostBdt !== null && i.blockedScans > 0 ? Math.round(i.sprayCostBdt * i.blockedScans) : null,
    blockedScans: i.blockedScans,
  }
}
