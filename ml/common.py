"""Shared by the data, training and export scripts."""
LABELS = ['bacterial_blight', 'blast', 'brown_spot', 'leaf_scald', 'leaf_smut', 'sheath_blight', 'tungro']
SIZE = 336  # the app resizes to SIZE x SIZE the same way (lib/ml/classifier.ts)
MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]
