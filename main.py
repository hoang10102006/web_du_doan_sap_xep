"""FastAPI entry point for Vercel and local Uvicorn."""
from pathlib import Path
from time import perf_counter
import json
import math
import logging
import numpy as np
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from starlette.concurrency import run_in_threadpool
from inference import LABELS, NAMES, predict

app = FastAPI(title='Smart Sort API', version='1.0.0')
ROOT = Path(__file__).resolve().parent
PAGE = (ROOT/'templates/index.html').read_text(encoding='utf-8')
MAX_N = 100_000
MAX_BYTES = 3_000_000


def error(message, status=400):
    return JSONResponse({'error': message}, status_code=status)


@app.get('/', response_class=HTMLResponse, include_in_schema=False)
def home():
    return HTMLResponse(PAGE, headers={'Cache-Control':'no-cache', 'X-Content-Type-Options':'nosniff'})


@app.get('/api/health')
def health():
    return {'status':'ok','model':'model_A','architecture':[20,64,32,3], 'feature_count':len(NAMES),'labels':LABELS, 'max_array_size':MAX_N}


def validate(data):
    if not isinstance(data, dict) or not isinstance(data.get('array'), list):
        raise ValueError('Đầu vào phải có dạng {"array": [1, 2, 3]}.')
    values = data['array']
    if not 2 <= len(values) <= MAX_N:
        raise ValueError(f'Mảng phải có từ 2 đến {MAX_N:,} phần tử.')
    for i, v in enumerate(values):
        if type(v) not in (int, float):
            raise ValueError(f'Phần tử thứ {i+1} không phải số thực.')
        try:
            finite = math.isfinite(v)
        except OverflowError:
            finite = False
        if not finite:
            raise ValueError(f'Phần tử thứ {i+1} phải là số hữu hạn float64.')
    return np.asarray(values, dtype=np.float64)


def infer(a):
    start = perf_counter()
    label, P, features = predict(a)
    elapsed = (perf_counter() - start) * 1000
    warnings = []
    if len(a) < 16 or len(a) > 9999:
        warnings.append('Kích thước ngoài khoảng tham chiếu 16–9.999; độ chính xác có thể chưa được kiểm chứng.')
    if (a < -1000).any() or (a > 1000).any():
        warnings.append('Có giá trị ngoài khoảng tham chiếu [-1000, 1000]. Mô hình vẫn dự đoán dựa trên các đặc trưng.')
    return {'algorithm':label,'confidence':float(P.max()),
            'probabilities':{k:float(p) for k,p in zip(LABELS,P)},
            'array_size':len(a),'features':features,'inference_ms':elapsed,
            'warnings':warnings,'model':'model_A'}


@app.post('/api/predict')
async def api_predict(request: Request):
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > MAX_BYTES:
            return error('Dữ liệu vượt giới hạn 3 MB.', 413)
    try:
        data = json.loads(raw)
        a = validate(data)
    except (ValueError, UnicodeError, RecursionError) as exc:
        return error(str(exc) if not isinstance(exc, (json.JSONDecodeError, UnicodeError, RecursionError)) else 'JSON không hợp lệ.')
    try:
        result = await run_in_threadpool(infer, a)
        return JSONResponse(result, headers={'Cache-Control':'no-store'})
    except Exception:
        logging.exception('Smart Sort inference failed')
        return error('Không thể thực hiện dự đoán. Kiểm tra log máy chủ.', 500)


if __name__ == '__main__':
    import uvicorn
    uvicorn.run(app, host='127.0.0.1', port=8000)
