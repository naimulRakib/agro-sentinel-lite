"""Resize, deduplicate and split the public datasets.

  ml/.venv/bin/python ml/prepare.py --dhan ~/Downloads/Dhan-Shomadhan --uci ml/raw/uci [--bd5 ml/raw/bd5]

Test photos are field photos only, and are chosen in blocks of consecutive file numbers, because
consecutive shots are usually the same plant. Near-duplicates (perceptual hash) are removed.
"""
import argparse, csv, random, re
from collections import Counter, defaultdict
from pathlib import Path

import imagehash
from PIL import Image, ImageOps

ROOT = Path(__file__).parent
BLOCK = 8
DUPLICATE_DISTANCE = 6


def label_of(folder: str):
    f = folder.lower().replace('_', ' ')
    for needle, label in [('bacterial', 'bacterial_blight'), ('smut', 'leaf_smut'), ('scal', 'leaf_scald'),
                          ('blast', 'blast'), ('brow', 'brown_spot'), ('spot', 'brown_spot'),
                          ('sheath', 'sheath_blight'), ('shath', 'sheath_blight'), ('tur', 'tungro'), ('tungro', 'tungro')]:
        if needle in f:
            return label
    return None


def scan(root: Path, source: str):
    for path in sorted(root.rglob('*')):
        if path.suffix.lower() not in {'.jpg', '.jpeg', '.png'}:
            continue
        label = label_of(path.parent.name)
        if not label:
            continue
        field = source == 'bd5' or (source == 'dhan' and 'field' in path.parent.parent.name.lower())
        number = re.findall(r'\d+', path.stem)
        yield {'path': path, 'label': label, 'source': source, 'field': field, 'number': int(number[-1]) if number else 0}


def main():
    args = argparse.ArgumentParser()
    for name in ('dhan', 'uci', 'bd5'):
        args.add_argument(f'--{name}', type=Path)
    a = args.parse_args()

    # BD5 goes first: if a photo is also in a training set, the training copy is the one dropped.
    rows = [r for name in ('bd5', 'dhan', 'uci') if getattr(a, name) for r in scan(getattr(a, name).expanduser(), name)]
    hashes, kept, removed = [], [], 0
    for i, row in enumerate(rows):
        image = ImageOps.exif_transpose(Image.open(row['path'])).convert('RGB')
        h = imagehash.phash(image)
        if any(h - other <= DUPLICATE_DISTANCE for other in hashes):
            removed += 1
            continue
        hashes.append(h)
        image.thumbnail((640, 640))
        out = ROOT / 'data' / row['source'] / row['label'] / f'{i:05d}.jpg'
        out.parent.mkdir(parents=True, exist_ok=True)
        image.save(out, quality=92)
        kept.append({**row, 'path': out.relative_to(ROOT).as_posix(), 'original': row['path'].name})

    rng = random.Random(7)
    groups = defaultdict(list)  # (label, block) for Dhan field photos
    for row in kept:
        if row['source'] == 'bd5':
            row['split'] = 'external'
        elif row['source'] == 'dhan' and row['field']:
            groups[(row['label'], row['number'] // BLOCK)].append(row)
        else:
            row['split'] = 'val' if rng.random() < 0.15 else 'train'
    by_label = defaultdict(list)
    for (label, _), members in sorted(groups.items()):
        by_label[label].append(members)
    for label, blocks in by_label.items():
        rng.shuffle(blocks)
        total, done = sum(map(len, blocks)), 0
        for members in blocks:
            split = 'test' if done < 0.2 * total else 'val' if done < 0.35 * total else 'train'
            done += len(members)
            for row in members:
                row['split'] = split

    (ROOT / 'splits').mkdir(exist_ok=True)
    with open(ROOT / 'splits' / 'manifest.csv', 'w', newline='') as f:
        writer = csv.DictWriter(f, ['path', 'label', 'source', 'field', 'split', 'original'], extrasaction='ignore')
        writer.writeheader()
        writer.writerows(sorted(kept, key=lambda r: r['path']))
    print(f'kept {len(kept)}, removed {removed} near-duplicates')
    for split in ('train', 'val', 'test', 'external'):
        print(split, dict(sorted(Counter(r['label'] for r in kept if r['split'] == split).items())))


if __name__ == '__main__':
    main()
