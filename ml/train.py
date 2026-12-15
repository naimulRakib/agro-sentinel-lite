"""Fine-tune a small classifier, calibrate it on validation, then score the untouched test photos once.

  ml/.venv/bin/python ml/train.py --arch <timm name> [--size 320] [--final]

The model is used in fields, so the checkpoint and the threshold are chosen on FIELD validation
photos only. Test photos are scored only with --final, after the model has been chosen.
"""
import argparse, csv, json, random, time
from collections import Counter
from pathlib import Path

import numpy as np
import timm
import torch
from PIL import Image
from torch.utils.data import DataLoader, Dataset, WeightedRandomSampler
from torchvision import transforms as T

from common import LABELS, MEAN, SIZE, STD

ROOT = Path(__file__).parent
HEAD_EPOCHS, FULL_EPOCHS, BATCH, SEED = 3, 20, 32, 1
FIELD_WEIGHT = 3  # field photos are sampled this much more often
TARGET_PRECISION = 0.85  # "not sure" threshold is chosen on validation to reach this
DEVICE = 'mps' if torch.backends.mps.is_available() else 'cpu'

normalise = [T.ToTensor(), T.Normalize(MEAN, STD)]
TRAIN_TF = T.Compose([
    T.RandomResizedCrop(SIZE, scale=(0.4, 1.0), ratio=(0.6, 1.6)), T.RandomHorizontalFlip(), T.RandomVerticalFlip(),
    T.RandomRotation(20), T.ColorJitter(0.3, 0.3, 0.25, 0.03), T.RandomApply([T.GaussianBlur(5)], p=0.2), *normalise,
])
EVAL_TF = T.Compose([T.Resize((SIZE, SIZE)), *normalise])


def build(arch, **kwargs):
    extra = {'img_size': SIZE} if 'vit' in arch else {}
    return timm.create_model(arch, num_classes=len(LABELS), **extra, **kwargs)


class Leaves(Dataset):
    def __init__(self, rows, transform):
        self.rows, self.transform = rows, transform

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, i):
        row = self.rows[i]
        return self.transform(Image.open(ROOT / row['path']).convert('RGB')), LABELS.index(row['label'])


@torch.no_grad()
def logits_of(model, rows):
    model.eval()
    out = [model(x.to(DEVICE)).cpu() for x, _ in DataLoader(Leaves(rows, EVAL_TF), batch_size=BATCH)]
    return torch.cat(out), torch.tensor([LABELS.index(r['label']) for r in rows])


def macro_accuracy(logits, y):
    pred = logits.argmax(1)
    return float(np.mean([(pred[y == c] == c).float().mean().item() for c in y.unique()]))


def temperature_of(logits, y):
    grid = [t / 100 for t in range(50, 501, 5)]
    return min(grid, key=lambda t: torch.nn.functional.cross_entropy(logits / t, y).item())


def threshold_of(probs, y):
    conf, pred = probs.max(1)
    for tau in [t / 100 for t in range(30, 100)]:
        answered = conf >= tau
        if answered.sum() and (pred[answered] == y[answered]).float().mean() >= TARGET_PRECISION:
            return tau
    return 0.99


def report(probs, y, tau):
    conf, pred = probs.max(1)
    answered = conf >= tau
    present = sorted(y.unique().tolist())
    return {
        'n': len(y),
        'correct': int((pred == y).sum()),
        'accuracy': round((pred == y).float().mean().item(), 4),
        'answered': int(answered.sum()),
        'coverage': round(answered.float().mean().item(), 4),
        'precisionWhenAnswered': round((pred[answered] == y[answered]).float().mean().item(), 4) if answered.sum() else None,
        'correctWhenAnswered': int((pred[answered] == y[answered]).sum()),
        'classes': LABELS,
        'matrix': [{'truth': LABELS[c], 'counts': [int(((y == c) & (pred == p)).sum()) for p in range(len(LABELS))]} for c in present],
        'curve': [{'tau': t, 'coverage': round((conf >= t).float().mean().item(), 3),
                   'precision': round((pred[conf >= t] == y[conf >= t]).float().mean().item(), 3) if (conf >= t).sum() else None}
                  for t in (0.3, 0.5, 0.7, 0.8, 0.9, 0.95)],
    }


def main():
    args = argparse.ArgumentParser()
    args.add_argument('--arch', default='mobilenetv3_large_100.ra_in1k')
    args.add_argument('--final', action='store_true')
    a = args.parse_args()
    torch.manual_seed(SEED)
    random.seed(SEED)
    rows = list(csv.DictReader(open(ROOT / 'splits' / 'manifest.csv')))
    split = lambda name: [r for r in rows if r['split'] == name]
    train, val, test, external = map(split, ('train', 'val', 'test', 'external'))
    val = [r for r in val if r['field'] == 'True']

    counts = Counter(r['label'] for r in train)
    weights = [(FIELD_WEIGHT if r['field'] == 'True' else 1) / counts[r['label']] for r in train]
    sampler = WeightedRandomSampler(weights, num_samples=len(train))
    loader = DataLoader(Leaves(train, TRAIN_TF), batch_size=BATCH, sampler=sampler, num_workers=4, persistent_workers=True, drop_last=True)
    model = build(a.arch, pretrained=True).to(DEVICE)
    head = model.get_classifier()
    loss_fn = torch.nn.CrossEntropyLoss(label_smoothing=0.05)

    best, best_state = -1.0, None
    for stage, epochs, lr in (('head', HEAD_EPOCHS, 2e-3), ('full', FULL_EPOCHS, 1e-4)):
        for p in model.parameters():
            p.requires_grad = stage == 'full'
        for p in head.parameters():
            p.requires_grad = True
        opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=lr, weight_decay=0.05)
        sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, epochs * len(loader))
        for epoch in range(epochs):
            model.train()
            start, total = time.time(), 0.0
            for x, y in loader:
                opt.zero_grad()
                loss = loss_fn(model(x.to(DEVICE)), y.to(DEVICE))
                loss.backward()
                opt.step()
                sched.step()
                total += loss.item()
            score = macro_accuracy(*logits_of(model, val))
            print(f'{stage} {epoch + 1:2d}/{epochs} loss {total / len(loader):.3f} val-macro {score:.3f} {time.time() - start:.0f}s', flush=True)
            if stage == 'full' and score > best:
                best, best_state = score, {k: v.cpu().clone() for k, v in model.state_dict().items()}

    model.load_state_dict(best_state)
    val_logits, val_y = logits_of(model, val)
    temperature = temperature_of(val_logits, val_y)
    tau = threshold_of((val_logits / temperature).softmax(1), val_y)
    torch.save({'state': best_state, 'arch': a.arch, 'size': SIZE, 'temperature': temperature, 'tau': tau}, ROOT / 'model.pt')

    result = {'arch': a.arch, 'inputSize': SIZE, 'temperature': temperature, 'threshold': tau, 'seed': SEED,
              'trainImages': len(train), 'valImages': len(val), 'selectedOn': 'field validation photos'}
    scored = [('validation', val)] + ([('fieldTest', test), ('externalTest', external)] if a.final else [])
    for name, items in scored:
        if items:
            logits, y = logits_of(model, items)
            result[name] = report((logits / temperature).softmax(1), y, tau)
            r = result[name]
            print(f"{name}: {r['correct']}/{r['n']} ({r['accuracy']:.1%}); answered {r['answered']}, precision {r['precisionWhenAnswered']}")
    if a.final:
        (ROOT.parent / 'data' / 'model-eval.json').write_text(json.dumps(result, indent=2) + '\n')


if __name__ == '__main__':
    main()
