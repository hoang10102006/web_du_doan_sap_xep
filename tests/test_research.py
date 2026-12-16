import csv
import base64
import io
import json
import sys
import unittest
from pathlib import Path

import numpy as np
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from main import app
from inference import LABELS, NAMES, STD, MEAN, PARAM, chuan_hoa, forward
from tools.prepare import read_set

LAB = ROOT / 'lab'


class ResearchTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.doc = json.loads((LAB/'report.json').read_text('utf8'))

    def test_static_files(self):
        # In local mode FastAPI serves the same URLs the CDN handles on Vercel.
        for path in ['app.js','research.js','explore.js','predict.js','ui.css','report.json',
                     'previews.json','mark.svg','fonts/inter-400.woff2','fonts/inter-700.woff2']:
            with self.subTest(path=path):
                self.assertEqual(self.client.get('/lab/'+path).content,(LAB/path).read_bytes())
        self.assertEqual(self.client.get('/models/model_A.npz').status_code,404)
        self.assertEqual(self.client.get('/lab/models/scaler.npz').status_code,404)

    def test_all_charts_and_sources(self):
        previews = json.loads((LAB/'previews.json').read_text('utf8'))
        self.assertEqual(len(self.doc['images']),56)
        self.assertEqual(set(previews),set(self.doc['images']))
        self.assertEqual(len(self.doc['csv']),28)
        for name, (path, w, h) in self.doc['images'].items():
            with self.subTest(chart=name):
                image = self.client.get('/lab/'+path)
                self.assertEqual(image.status_code,200)
                self.assertEqual(image.headers['content-type'],'image/png')
                self.assertEqual(image.content,(LAB/path).read_bytes())
                self.assertTrue(image.content.startswith(b'\x89PNG'))
                self.assertEqual(int.from_bytes(image.content[16:20],'big'),w)
                self.assertEqual(int.from_bytes(image.content[20:24],'big'),h)
                self.assertEqual(base64.b64decode(previews[name])[8:12],b'WEBP')
        for name in self.doc['csv']:
            # Source tables in this distribution contain only simple fields.
            text = self.doc['csv'][name].lstrip('\ufeff')
            self.assertEqual(list(csv.reader(io.StringIO(text))), [line.split(',') for line in text.splitlines()])
        self.assertEqual(len(self.doc['npy']),2)
        for binary in self.doc['npy'].values():
            self.assertTrue(base64.b64decode(binary).startswith(b'\x93NUMPY'))

    def test_datasets_scaler_and_outputs(self):
        expected = dict(train=10500, valid=2250, test=2250)
        for split, count in expected.items():
            cols,x,y = read_set('A',split)
            self.assertEqual(cols,list(NAMES))
            self.assertEqual(len(y),count)
            self.assertTrue(np.isfinite(x).all())
            for letter,width in zip('ABCD',[20,16,11,9]):
                with self.subTest(split=split, dataset=letter):
                    names,xx,yy = read_set(letter,split)
                    self.assertEqual(names,self.doc['sets'][letter])
                    self.assertEqual(xx.shape,(count,width))
                    np.testing.assert_array_equal(xx,x[:,[cols.index(c) for c in names]])
                    np.testing.assert_array_equal(yy,y)
            if split=='train':
                np.testing.assert_allclose(x.mean(axis=0),MEAN,atol=1e-10)
                np.testing.assert_allclose(x.std(axis=0),STD,atol=1e-10)
            self.assertEqual(self.doc['splits'][split]['counts'],np.bincount(y).tolist())
            p = forward(chuan_hoa(x,MEAN,STD),PARAM)[-1]
            pred = p.argmax(axis=1)
            self.assertAlmostEqual(float((pred==y).mean()),self.doc['splits'][split]['accuracy'])
            if split=='test':
                self.assertEqual(''.join(map(str,pred)), self.doc['testPred'])
                cm = np.zeros((len(LABELS),len(LABELS)),dtype=int)
                np.add.at(cm,(y,pred),1)
                self.assertEqual(cm.tolist(), [[740,8,2],[6,675,1],[5,1,812]])
                self.assertEqual(cm.tolist(),self.doc['matrix'])
                self.assertEqual(int(np.trace(cm)),2227)

    def test_training_and_correlations(self):
        training = list(csv.DictReader(io.StringIO(self.doc['csv']['training_A/training_history.csv'].lstrip('\ufeff'))))
        best = min(training,key=lambda r:float(r['valid_loss']))
        self.assertEqual(len(training),111)
        self.assertEqual(best['epoch'],'96')
        for split in ('train','valid'):
            for metric in ('loss','accuracy'):
                self.assertAlmostEqual(self.doc['splits'][split][metric],float(best[f'{split}_{metric}']))
        for filename in ['high_correlation','high_gap']:
            rows=csv.DictReader(io.StringIO(self.doc['csv']['correlation/'+filename+'.csv'].lstrip('\ufeff')))
            for row in rows:
                i,j=[NAMES.index(row[k]) for k in ['feature_1','feature_2']]
                for method in ('pearson','spearman'):
                    self.assertAlmostEqual(float(row[method]),self.doc[method][i][j],places=9)


if __name__=='__main__':
    unittest.main()
