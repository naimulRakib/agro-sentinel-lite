# Rice leaf disease classifier (experiment, not deployed)

**Status:** not used by the app. It is not good enough to name a disease to a farmer.

- **Model:** MobileNetV3-Large (timm, ImageNet weights, Apache-2.0), fine-tuned, 336 px input, 7 classes.
- **Data:** Dhan-Shomadhan (Mendeley Data, doi:10.17632/znsxdctwtt.1, CC BY 4.0) and UCI Rice Leaf Diseases (doi:10.24432/C5R013, CC BY 4.0). 31 near-duplicates removed. No images are in this repository.
- **Split:** test photos are field photos only, held out in blocks of consecutive file numbers. Block splitting reduces, but cannot rule out, the same plant appearing on both sides.
- **Selection:** checkpoint, temperature and "not sure" threshold were chosen on field validation photos (47).

| Set | Correct | Answered (above threshold) | Right when answered |
|---|---|---|---|
| Field validation | 32/47 (68%) | 14 | 86% (threshold chosen here) |
| Field test | 27/84 (32%) | 16 | 56% |

Full numbers: `data/model-eval.json`.

**Why it is not deployed:** the bar, written down before training (`docs/PHASE3_PLAN.md` §1.5), was at least 80% precision on field photos while answering at least 30% of them. The planned external test set (BD5) was not run: a model that fails on the internal field test is not going to pass it.

**Limits:** about 1,200 images; no healthy class; bacterial blight and leaf smut have no field photos, so the field test covers five diseases. The test set was scored twice.

**What would change this:** several hundred labelled field photos per disease, from many farms, with the farm recorded so that the split can be by farm.

**Reproduce:**

```
uv venv ml/.venv --python 3.12 && uv pip install --python ml/.venv/bin/python -r ml/requirements.txt
ml/.venv/bin/python ml/prepare.py --dhan <Dhan-Shomadhan folder> --uci <unzipped UCI folder>
ml/.venv/bin/python ml/train.py --final
```
