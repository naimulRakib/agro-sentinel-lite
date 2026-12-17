import type { SourceDose } from '../engine/exposure'
import type { Verdict } from '../engine/fuse'
import type { Replay } from '../engine/replay'
import type { SecondOpinion } from '../engine/secondOpinion'

/** Shape of `Scan.trace`: the verdict plus what was available when it was made. */
export interface StoredTrace {
  verdict: Verdict
  sources: SourceDose[]
  weatherAt: string | null
  surveyed: boolean
  photoAnalysed: boolean
  photoModel?: string | null // which photo model answered; absent on older scans
  photoCached?: boolean // the photo analysis was reused from an earlier scan of the same photo
  stages?: { name: string; ms: number }[] // how long each step took
  second?: SecondOpinion // evidence-odds second opinion; absent on older scans
  replay?: Replay // absent on scans made before the map existed
}
