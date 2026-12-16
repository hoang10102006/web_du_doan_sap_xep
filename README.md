# Smart Sort — Model A

Ứng dụng web dự đoán một trong ba thuật toán Quick Sort, Shell Sort, Tim Sort bằng chính mạng neural NumPy đã huấn luyện. Không cần huấn luyện lại, database, API key, React hoặc Node.js nếu deploy qua GitHub.

## 1. Chạy trên máy tính (khuyến nghị Python 3.13)

Giải nén ZIP rồi mở thư mục `smart-sort-web`. Nếu máy đã có Python 3.13, Windows có thể chạy `run_local.bat` (hoặc các lệnh bên dưới). Lần đầu cần Internet để cài thư viện.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe main.py
```

Khi thấy Uvicorn running, mở http://127.0.0.1:8000. Nhấn Ctrl+C tại Terminal để dừng.

Linux/macOS: `sh run_local.sh`.

Không mở trực tiếp `templates/index.html` bằng double-click vì frontend cần API Python.

## 2. Deploy miễn phí lên Vercel bằng GitHub

1. Đăng nhập https://github.com/new, tạo repository `smart-sort-web`. Chọn Private nếu muốn giữ trọng số riêng tư. Không thêm README khi tạo repo nếu dùng lệnh Git dưới đây.
2. Đưa toàn bộ nội dung thư mục đã giải nén (không phải nguyên file ZIP, không phải thư mục cha) lên repo. Nếu upload trên web, dùng Add file → Upload files, giữ nguyên thư mục `models` và `templates`; lưu ý cả `.python-version`, `.gitignore`, `.vercelignore`. Có thể dùng Git CLI:

```bash
git init
git add .
git commit -m "Deploy Smart Sort model A"
git branch -M main
git remote add origin https://github.com/USERNAME/smart-sort-web.git
git push -u origin main
```

Thay `USERNAME` bằng tài khoản GitHub của bạn. Nếu Git chưa được cài, xem https://git-scm.com/downloads. Nếu Git yêu cầu cấu hình tên/email, làm theo hướng dẫn Git.

3. Mở https://vercel.com/signup, đăng nhập bằng GitHub và chọn Hobby cho dự án cá nhân phi thương mại.
4. Mở https://vercel.com/new, Import repository vừa tạo. Nếu không thấy repo, cấp quyền Vercel truy cập repo.
5. Project Name: `smart-sort` hoặc tên còn trống. Framework Preset: FastAPI. Root Directory: thư mục chứa `main.py` (mặc định `./`). Giữ mặc định Build/Install/Output Directory, không cần Environment Variables. Bấm Deploy.
6. Mở URL `.vercel.app` mà Vercel cấp. Thử `/api/health` và bấm dự đoán trên trang chủ. Kiểm tra URL production trong cửa sổ ẩn danh nếu cần công khai.
7. Khi cập nhật code, commit và push vào production branch để Vercel tự deploy bản mới.

Gói Hobby có hạn mức tài nguyên và điều khoản phi thương mại. Tên miền phụ thuộc tình trạng còn trống. Không cần mua domain riêng. Không có deployment thực tế nào được tạo sẵn trong ZIP.

Tài liệu chính thức: https://vercel.com/docs/frameworks/backend/fastapi và https://vercel.com/docs/functions/runtimes/python.

## 3. Cấu trúc thư mục

```
smart-sort-web/
├── main.py                # FastAPI, endpoint và kiểm tra đầu vào
├── inference.py           # Đọc NPZ, chuẩn hóa, forward, softmax
├── features.py            # 20 đặc trưng
├── models/
│   ├── model_A.npz        # File gốc
│   └── scaler.npz         # File gốc
├── templates/index.html   # HTML/CSS/JS, không dùng CDN
├── requirements.txt
├── requirements-dev.txt
├── .python-version
├── vercel.json
├── .gitignore
├── .vercelignore
├── run_local.bat
├── run_local.sh
├── tests/test_app.py
├── TEST_REPORT.md
└── README.md
```

## 4. Sử dụng

- Nhập số nguyên, số thực, âm/dương, trùng nhau dưới dạng JSON array hoặc dãy số phân cách bằng dấu phẩy, chấm phẩy, khoảng trắng; phần thập phân dùng dấu chấm. Ví dụ `[49823,93825,6543,-2389745]`.
- Chọn một trong 7 kiểu mảng mẫu và số phần tử; bấm Tạo mảng.
- Nhập file TXT/CSV (chỉ chứa số, không có header), JSON array hoặc JSON có trường `array`.
- Bấm Dự đoán; hiển thị nhãn, ba điểm Softmax, thời gian trích xuất + suy luận trên server và 20 đặc trưng. Tải JSON hoặc sao chép kết quả.
- Hỗ trợ 2–100.000 phần tử, payload tối đa 3 MB (giới hạn chủ động để phù hợp serverless). Giá trị phải hữu hạn, biểu diễn được bằng float64. JavaScript và NumPy dùng double precision; số nguyên rất lớn có thể mất độ chính xác.
- Trang có cảnh báo nếu n ngoài 16–9.999 hoặc giá trị ngoài [-1000,1000]. Đây là phạm vi tham chiếu thận trọng dựa trên thiết kế dữ liệu trước đó, không phải kết luận chính xác về miền huấn luyện của file model. Mảng ngoài phạm vi vẫn được dự đoán.

## 5. Mô hình và tính tương thích

File scaler ghi 20 tên đặc trưng và 10.500 mẫu dùng tính scaler. Kiến trúc mạng 20 → 64 → 32 → 3, ReLU/ReLU/Softmax, tổng 3.523 tham số. Nhãn theo code người dùng: 0=quick_sort, 1=shell_sort, 2=tim_sort. Giữ nguyên cả hai NPZ.

Tính trực tiếp 20 đặc trưng bằng NumPy thay vì tạo DataFrame một hàng. Công thức dựa trên các định nghĩa Smart Sort trước đó: ln(n), các đoạn liên tiếp dài nhất, tỷ lệ đoạn / n, tỷ lệ cặp liền kề / (n-1), entropy Shannon cơ số 2 và entropy chuẩn hóa / log2(unique_count) (0 khi unique_count=1). Dùng mean, std và thứ tự cột trong scaler. Không áp dụng thêm transform vì hàm inference người dùng đưa chỉ chuẩn hóa, và scaler chứa thang đo raw tương ứng. Có thể có chênh lệch dấu phẩy động rất nhỏ so với vòng lặp tính entropy gốc.

Chưa có nguyên module `CAC_DAC_TRUNG` và dữ liệu kiểm thử gốc cuối cùng trong upload lần này nên chưa đối chiếu từng dòng với toàn bộ pipeline huấn luyện. Nếu cần xác nhận tính tương đương tuyệt đối, chạy cùng một số mảng trên code gốc rồi so sánh 20 đặc trưng và xác suất (dung sai 1e-10 chẳng hạn). Không có benchmark hoặc tuyên bố về độ chính xác của mô hình trong gói này. Điểm Softmax không phải xác suất đã hiệu chuẩn về tốc độ thực tế.

## 6. API

- GET `/`: giao diện
- GET `/api/health`: trạng thái và kiến trúc
- POST `/api/predict`: dự đoán, JSON `{"array":[1,2,3,4]}`
- GET `/docs`: Swagger UI (trang tài liệu API có thể cần Internet để tải tài nguyên Swagger mặc định)

```bash
curl -X POST http://127.0.0.1:8000/api/predict -H "Content-Type: application/json" -d '{"array":[1,2,3,4]}'
```

Kết quả gồm algorithm, confidence, probabilities, array_size, features, inference_ms, warnings, model. `inference_ms` chỉ đo thời gian trích xuất và suy luận, không đo network hoặc tốc độ sắp xếp.

## 7. Kiểm thử

Sau khi cài requirements.txt, cài thêm thư viện kiểm thử:

```bash
python -m pip install -r requirements-dev.txt
python -m unittest discover -s tests -v
```

Xem TEST_REPORT.md để biết phạm vi kiểm thử đã thực hiện. Chưa kiểm thử build/deploy trực tiếp trên tài khoản Vercel.
