/** Run three example cases through the fusion engine: npm run demo */
import { fuseEvidence, type FusionEvidence } from '../lib/scoring/fusion'

const cases: Record<string, FusionEvidence> = {
  'Fungal leaf spot, humid week': {
    features: { signs_present: true, lesion_margin: 'defined_with_halo', tip_or_margin_burn: false, interveinal_chlorosis: false, multi_species_damage_visible: false, image_quality: 'good' },
    humidityPct: 92, plumeExposureIndex: 0.05,
  },
  'Burn after brick-kiln smoke': {
    features: { signs_present: false, lesion_margin: 'sharp_bleached', tip_or_margin_burn: true, interveinal_chlorosis: false, multi_species_damage_visible: true, image_quality: 'good' },
    plumeExposureIndex: 0.8, humidityPct: 60,
  },
  'Chlorosis near effluent canal': {
    features: { signs_present: false, lesion_margin: 'diffuse', tip_or_margin_burn: false, interveinal_chlorosis: true, multi_species_damage_visible: true, image_quality: 'good' },
    verifiedMetalSeverity: 'high', effluentIrrigation: true,
  },
}

for (const [name, ev] of Object.entries(cases)) {
  const r = fuseEvidence(ev)
  const p = Object.entries(r.posterior).map(([k, v]) => `${k} ${(v * 100).toFixed(0)}%`).join(', ')
  console.log(`\n${name}\n  decision: ${r.decision}  (${p})\n  confirm by: ${r.confirmBy}`)
}
console.log('\nNote: likelihood ratios are uncalibrated expert priors, not measured accuracy.')
