"""Load the supplied NPZ files once and run NumPy inference."""
from pathlib import Path
import numpy as np
from features import FEATURE_NAMES, extract_features

ROOT = Path(__file__).resolve().parent
LABELS = ('quick_sort', 'shell_sort', 'tim_sort')


def doc_model(file_input=ROOT / 'models/model_A.npz'):
    with np.load(file_input, allow_pickle=False) as data:
        return tuple(data[k] for k in ('W1','b1','W2','b2','W3','b3'))


def load_smart_sort(file_model=ROOT/'models/model_A.npz', file_scaler=ROOT/'models/scaler.npz'):
    param = doc_model(file_model)
    with np.load(file_scaler, allow_pickle=False) as data:
        mean, std = data['mean'], data['std']
        names = tuple(data['feature_names'].tolist())
    if len(names) != len(FEATURE_NAMES) or set(names) != set(FEATURE_NAMES):
        raise ValueError('Danh sách đặc trưng không tương thích.')
    if tuple(p.shape for p in param) != ((len(names),64),(64,),(64,32),(32,),(32,3),(3,)):
        raise ValueError('Kích thước trọng số không hợp lệ.')
    if mean.shape != (len(names),) or std.shape != mean.shape or np.any(std <= 0):
        raise ValueError('Scaler không hợp lệ.')
    if not all(np.isfinite(x).all() for x in (*param, mean, std)):
        raise ValueError('Model hoặc scaler chứa NaN/Inf.')
    return param, mean, std, names


def chuan_hoa(X, mean, std):
    X = np.asarray(X, dtype=np.float64)
    if X.ndim not in (1,2) or X.shape[-1] != len(mean) or not np.isfinite(X).all():
        raise ValueError('Vector đặc trưng không hợp lệ.')
    return (X - mean) / std


def forward(X, param):
    W1,b1,W2,b2,W3,b3 = param
    Z1 = X @ W1 + b1
    A1 = np.maximum(Z1, 0)
    Z2 = A1 @ W2 + b2
    A2 = np.maximum(Z2, 0)
    Z3 = A2 @ W3 + b3
    E = np.exp(Z3 - np.max(Z3, axis=1, keepdims=True))
    A3 = E / E.sum(axis=1, keepdims=True)
    return Z1,A1,Z2,A2,Z3,A3


PARAM, MEAN, STD, NAMES = load_smart_sort()


def predict(a):
    features = extract_features(a)
    X = np.array([[features[k] for k in NAMES]], dtype=np.float64)
    X_scaled = chuan_hoa(X, MEAN, STD)
    P = forward(X_scaled, PARAM)[-1][0]
    if not np.isfinite(P).all():
        raise ValueError('Kết quả dự đoán không hữu hạn.')
    i = int(P.argmax())
    return LABELS[i], P, features


def du_doan_thuat_toan(a, param=PARAM, mean=MEAN, std=STD, feature_names=NAMES):
    features = extract_features(a)
    X = np.array([[features[k] for k in feature_names]], dtype=np.float64)
    P = forward(chuan_hoa(X, mean, std), param)[-1][0]
    return LABELS[int(P.argmax())], P
