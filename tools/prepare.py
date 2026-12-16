"""Build bundled metadata from the project resources. Not invoked during deployment.

Usage: python tools/prepare.py path/to/extracted_resources
Optional: supply --thumbs path/to/thumbnails (WebP matching each PNG stem).
With no arguments, recompute stats and predictions from already bundled files.
"""
import argparse
import base64
import csv
import io
import json
import shutil
import struct
import sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from inference import NAMES, LABELS, MEAN, STD, PARAM, forward, chuan_hoa

LAB = ROOT / 'lab'
REPORT = LAB / 'report.json'
SPLITS = ('train', 'valid', 'test')


def read_set(letter, part):
    path = LAB / f'dataset_{letter}' / (part + '.csv')
    with path.open(encoding='utf-8-sig') as stream:
        header, *rows = csv.reader(stream)
    assert header[-1] == 'label'
    return (header[:-1], np.array([r[:-1] for r in rows], dtype=float),
            np.array([LABELS.index(r[-1]) for r in rows]))


def rank(x):
    _, inv, counts = np.unique(x, return_inverse=True, return_counts=True)
    return (counts.cumsum() - (counts - 1) / 2)[inv]


def summarize(x):
    n = len(x)
    z = (x - x.mean()) / x.std()
    skew = (z**3).mean() * np.sqrt(n*(n-1)) / (n-2)
    kurt = ((n+1)*((z**4).mean()-3)+6)*(n-1)/((n-2)*(n-3))
    return dict(zip(('min','q1','median','q3','max','mean','std','skew','kurt'),
                    [*np.percentile(x, [0,25,50,75,100]), x.mean(), x.std(ddof=1), skew, kurt]))


def build(src, thumbs):
    doc = {}
    if src:
        if (src/'standardization_A/scaler.npz').read_bytes() != (ROOT/'models/scaler.npz').read_bytes():
            raise ValueError('Scaler does not match deployed model')
        doc['csv'] = {}
        doc['npy'] = {}
        for p in sorted(src.rglob('*')):
            if not p.is_file():
                continue
            rel = p.relative_to(src).as_posix()
            if p.suffix == '.png' or rel.startswith('dataset_'):
                out = LAB / ('charts' if p.suffix == '.png' else '') / rel
                out.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(p, out)
            elif p.suffix == '.csv':
                doc['csv'][rel] = p.read_bytes().decode('utf8')
            elif p.suffix == '.npy':
                doc['npy'][rel] = base64.b64encode(p.read_bytes()).decode()
    else:
        old = json.loads(REPORT.read_text('utf8'))
        doc = {k:old[k] for k in ['csv','npy']}
    images = {}
    for p in sorted((LAB/'charts').rglob('*.png')):
        with p.open('rb') as f:
            head = f.read(24)
        assert p.stem not in images and head.startswith(b'\x89PNG')
        images[p.stem] = [p.relative_to(LAB).as_posix(), *struct.unpack('>II',head[16:24])]
    doc['images'] = images
    if thumbs:
        small = {k:base64.b64encode((thumbs/(k+'.webp')).read_bytes()).decode() for k in images}
        (LAB/'previews.json').write_text(json.dumps(small, separators=(',',':')), 'utf8')
    parts = []
    sets, splits = {}, {}
    for part in SPLITS:
        names, x, y = read_set('A',part)
        assert names == list(NAMES) and np.isfinite(x).all()
        parts.append(x)
        for letter in 'ABCD':
            cols, xx, yy = read_set(letter,part)
            assert np.array_equal(x[:,[names.index(c) for c in cols]],xx)
            assert np.array_equal(y,yy) and sets.setdefault(letter,cols) == cols
        if part == 'train':
            np.testing.assert_allclose(x.mean(axis=0), MEAN, atol=1e-10)
            np.testing.assert_allclose(x.std(axis=0), STD, atol=1e-10)
        probs = forward(chuan_hoa(x,MEAN,STD),PARAM)[-1]
        pred = probs.argmax(1)
        splits[part] = {'counts':np.bincount(y).tolist(),'accuracy':float((pred==y).mean()),
                        'loss':float(-np.log(probs[np.arange(len(x)),y]).mean())}
        if part == 'test':
            cm = np.zeros((3,3),dtype=int)
            np.add.at(cm,(y,pred),1)
            original = list(csv.reader(io.StringIO(doc['csv']['training_A/test/confusion_matrix.csv'])))
            np.testing.assert_array_equal(cm,np.array([r[1:] for r in original[1:]],dtype=int))
            doc['testPred'] = ''.join(str(t) for t in pred)
            doc['matrix'] = cm.tolist()
    x = np.vstack(parts)
    doc.update(sets=sets, splits=splits, mean=MEAN.tolist(), std=STD.tolist(),
               stats={key:summarize(col) for key,col in zip(NAMES,x.T)},
               duplicateFeatures=int(len(x)-len(np.unique(x,axis=0))),
               pearson=np.corrcoef(x.T).tolist(), spearman=np.corrcoef([rank(c) for c in x.T]).tolist())
    REPORT.write_text(json.dumps(doc,allow_nan=False,ensure_ascii=False,separators=(',',':')), 'utf8')
    print('Assets:',len(images),'PNG,',len(doc['csv']),'summary CSV. Verified partitions:',splits)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('src', type=Path, nargs='?')
    parser.add_argument('--thumbs',type=Path)
    args = parser.parse_args()
    build(args.src,args.thumbs)
