/**
 * What tells each disease apart by eye, keyed by disease id. These go into the photo prompt.
 * Draft from general rice pathology; to be checked against BRRI/IRRI field guides.
 */
export const SIGNS: Record<string, string> = {
  blast: 'isolated spindle or diamond lesions with POINTED ends, grey-white centre and brown rim, inside the blade',
  brown_spot: 'many small ROUND or oval brown spots like sesame seeds, rounded ends, often a yellow halo, scattered; large ones may have a pale centre',
  bacterial_blight: 'long lesions starting at the leaf TIP or EDGE and running down the margin, yellow to straw coloured with a wavy border, not isolated spots',
  bacterial_streak: 'many very fine translucent yellow-orange streaks between the veins',
  leaf_scald: 'alternating light and dark brown bands (zonate) spreading from the tip or edge',
  narrow_brown_spot: 'short, very narrow brown dashes parallel to the veins',
  sheath_blight: 'irregular greenish-grey patches with brown borders on the sheath near the water line',
  sheath_rot: 'rotting brown patches on the top sheath around the emerging panicle',
  stem_rot: 'black lesions on the stem at the water line',
  tungro: 'yellow to orange leaves on stunted plants, no distinct lesions',
  false_smut: 'grains replaced by yellow or greenish-black balls',
  bakanae: 'seedlings abnormally tall, thin and pale',
}
