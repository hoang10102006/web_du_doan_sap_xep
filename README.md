# Smart Sort

Smart Sort gồm ứng dụng dự đoán thuật toán sắp xếp và báo cáo tương tác theo 14 bước nghiên cứu. Dữ liệu, bộ trọng số, scaler, ảnh, ảnh xem trước và phông chữ đều đã nằm trong gói. Ứng dụng dùng FastAPI và NumPy. Toàn bộ giao diện chính dùng HTML, CSS và JavaScript thuần.

## Đưa lên Vercel

1. Giải nén ZIP vào thư mục riêng. Tại thư mục gốc sẽ có `main.py`, `requirements.txt`, `vercel.json`, `.python-version`, `models/`, `templates/` và `lab/`.
2. Đưa **toàn bộ nội dung sau giải nén** lên repository GitHub. Nếu đang cập nhật dự án cũ, dùng đúng thư mục gốc đã liên kết trên Vercel và cho phép ghi đè các tệp trùng tên. Giữ đúng chữ hoa, chữ thường của các đường dẫn. Tránh đặt thêm một cấp thư mục trong repository.
3. Với dự án mới, vào [Vercel](https://vercel.com/new), nhập repository và chọn thư mục chứa `main.py` làm **Root Directory**. Preset là **FastAPI**. Giữ nguyên phần cài đặt, lệnh build và thư mục đầu ra mặc định rồi chọn **Deploy**. Không cần API key, cơ sở dữ liệu, Node.js, lệnh tạo dữ liệu hay huấn luyện lại.
4. Với dự án đã kết nối Git, commit lên nhánh triển khai và xem bản build mới trong mục Deployments.
5. Sau khi triển khai, mở trang chủ, kiểm tra `/api/health` và thử `/#du-doan`. Mở `/#quy-trinh/3/n` để kiểm tra ảnh phân phối, sau đó vào `/#du-lieu/A/test/all/miss` để kiểm tra bộ lọc 23 mẫu.

Khi tạo một website công khai, khách truy cập có thể xem và tải các CSV đặc trưng cùng ảnh nghiên cứu. Tệp trọng số và scaler đặt ngoài thư mục tĩnh. Có thể dùng repository riêng tư nếu cần giới hạn quyền đọc mã nguồn.

Tài liệu Vercel về [FastAPI](https://vercel.com/docs/frameworks/backend/fastapi) và [Python](https://vercel.com/docs/functions/runtimes/python).

## Chạy trên máy cá nhân

Dùng Python 3.13. Trên Windows chạy `run_local.bat`. Trên Linux hoặc macOS chạy `sh run_local.sh`. Lần đầu cần Internet để cài các thư viện Python. Sau khi Uvicorn khởi động, mở [trang chủ cục bộ](http://127.0.0.1:8000). Giao diện cần API nên hãy mở qua máy chủ này.

Có thể tự tạo môi trường riêng trên Windows bằng các lệnh sau.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe main.py
```

## Dùng ứng dụng

| Mục | Đường dẫn | Thao tác |
| --- | --- | --- |
| Tổng quan | `/#tong-quan` | Chuyển Accuracy và Loss, trỏ vào đồ thị theo epoch, chọn nhãn ở chú giải để xem dữ liệu. |
| Quy trình | `/#quy-trinh/1` đến `/#quy-trinh/14` | Chọn bước, cột, so sánh cặp biến, thử Z-score, xem VIF, bảng kiểm định và báo cáo. |
| Dữ liệu | `/#du-lieu` | Chọn A–D, train/valid/test, lọc nhãn, tìm cột, sắp xếp, phân trang và bấm số hàng để đọc đầy đủ. Số hàng tính từ 1 trong từng CSV sau hàng tiêu đề. |
| Biểu đồ | `/#bieu-do` | Lọc theo bước, tên hoặc đặc trưng. Bấm ảnh để mở trình xem, chọn tiểu đồ, lăn chuột, kéo, chụm hai ngón hoặc chạm hai lần. Phím ← và → chuyển ảnh, + và − thu phóng, 0 đặt lại, Esc đóng. |
| Dự đoán | `/#du-doan` | Nhập mảng, tạo một trong bảy dạng mẫu hoặc tải TXT/CSV/JSON. Nhấn Ctrl + Enter để dự đoán. Mở chi tiết 20 đặc trưng hoặc lưu kết quả JSON. |

Nút **Xuất CSV** lưu toàn bộ các hàng thỏa bộ lọc theo thứ tự đang xem, dùng giá trị gốc của cột đã chọn, kèm `split`, `row` và `label`. Riêng chế độ test của bộ A có thêm `prediction`. Các liên kết CSV dưới bảng tải bản gốc. Bảng hiển thị số theo quy ước tiếng Việt. CSV và dữ liệu nhập dùng dấu chấm cho phần thập phân.

### Mảng đầu vào và API

Mảng số hữu hạn một chiều dài từ 2 đến 100.000, giới hạn yêu cầu 3 MB. Có thể dùng JSON như `[5, -3, 2.5, 8]` hoặc dãy số phân cách bằng dấu phẩy, chấm phẩy hay khoảng trắng. Tệp TXT/CSV chỉ chứa số, không có hàng tiêu đề. JSON cũng hỗ trợ đối tượng có trường `array`. Các CSV đặc trưng đã qua trích xuất có mục đích riêng và không dùng trực tiếp làm mảng đầu vào.

- `GET /api/health` trả trạng thái Model A, kiến trúc và nhãn.
- `POST /api/predict` nhận `{"array":[5,-3,2.5,8]}`, trả nhãn, điểm Softmax, đặc trưng, số phần tử, thời gian suy luận và cảnh báo.
- `GET /docs` mở Swagger UI của FastAPI. Riêng trang Swagger mặc định có thể tải tài nguyên từ Internet.

Mô hình dùng số thực 64 bit. Số nguyên quá lớn có thể mất độ chính xác. Tập train có kích thước mảng từ 2 đến 10.000. Khoảng giá trị [−1.000, 1.000] dùng để cảnh báo theo thiết kế ban đầu. CSV đặc trưng không chứa giá trị từng phần tử để kiểm chứng khoảng này. Thời gian trả về tính cho trích xuất và suy luận trên máy chủ. Để đo lợi ích thực tế cần chạy và đo từng thuật toán sắp xếp.

## Kết quả và phạm vi

- Bốn bộ dữ liệu dùng chung 15.000 mẫu. A, B, C, D lần lượt có 20, 16, 11, 9 đặc trưng. Mỗi bộ gồm 10.500 hàng train, 2.250 valid và 2.250 test. Chia tập trước khi tính scaler. Thứ tự B9 và B10 trong báo cáo giữ theo đề cương.
- Phân tích thống kê toàn bộ cột dùng 15.000 hàng. Bảng chuẩn hóa dùng 10.500 mẫu train, độ lệch chuẩn tổng thể của tập train. Hai biểu đồ nhóm giữ và loại ở B6 phản ánh lần sàng lọc trung gian. B8 dùng tiêu đề CSV cuối cùng.
- Model A có kiến trúc 20–64–32–3, hai tầng ReLU và đầu ra Softmax. Lịch sử có 111 epoch. Validation loss thấp nhất tại epoch 96. Kết quả chạy lại trên các hàng đặc trưng test là 2.227/2.250 đúng, accuracy 98,98% và F1 macro 98,96%.
- Hai cấu hình 20–32–16–3 và 20–16–8–3 có sơ đồ và số tham số tính theo kích thước tầng. Tài nguyên chưa có kết quả huấn luyện cho hai cấu hình này hoặc các bộ B–D. B14 để trống các chỉ số còn thiếu. Hiện chưa thể kết luận cấu hình nào tốt nhất trong toàn bộ ứng viên.
- B1 mô tả quy trình đo thời gian gán nhãn và dùng MILP để chọn mẫu. ZIP phục vụ trình bày kết quả và dự đoán. Bên trong không có mảng thô, mã chạy lại bộ sinh, nhật ký bộ giải hoặc chương trình huấn luyện gốc. Chưa thể đối chiếu từ từng mảng gốc đến toàn bộ CSV.
- Chỉ số test phản ánh mức khớp với nhãn đã đo trên tập này. Điểm Softmax cao không bảo đảm thuật toán chạy nhanh nhất trên mọi máy.

## Mã nguồn và tài nguyên

| Tệp hoặc thư mục | Mục đích |
| --- | --- |
| `main.py`, `inference.py`, `features.py` | FastAPI, kiểm tra đầu vào, chuẩn hóa, trích xuất và suy luận NumPy. |
| `models/` | Hai tệp NPZ của mô hình và scaler. |
| `templates/index.html` | Khung giao diện và bảng dự đoán. |
| `lab/app.js`, `lab/research.js` | Điều hướng, tổng quan, đồ thị tương tác, nội dung 14 bước. |
| `lab/explore.js`, `lab/predict.js` | Trình xem dữ liệu, ảnh, tải xuống và giao diện dự đoán. |
| `lab/ui.css`, `lab/fonts/` | Giao diện thích ứng và phông Inter kèm giấy phép. |
| `lab/charts/` | 56 PNG gốc giữ nguyên độ phân giải. |
| `lab/dataset_A/` đến `lab/dataset_D/` | 12 CSV đặc trưng gốc. |
| `lab/previews.json` | Ảnh WebP thu nhỏ, chỉ tải khi mở thư viện biểu đồ. |
| `lab/report.json` | Thống kê, chỉ mục ảnh, dự đoán trên test, 28 CSV báo cáo dưới dạng văn bản và 2 NPY gốc mã hóa Base64. Bảng số liệu gốc ở từng bước cho phép tải lại các tệp. |
| `tools/prepare.py` | Công cụ bảo trì, đã chạy sẵn. Chạy lại bằng `python tools/prepare.py` để kiểm tra dữ liệu và tính lại các thống kê từ gói. |
| `tests/` | Kiểm thử API, phép tính, dữ liệu và tài nguyên. |

Khi cập nhật tài nguyên cùng cấu trúc, có thể chạy `python tools/prepare.py DUONG_DAN_TAI_NGUYEN --thumbs THU_MUC_WEBP`. Mỗi ảnh WebP xem trước cần có tên gốc giống PNG. Nếu đổi kết quả thí nghiệm, cập nhật mô tả và các chỉ số liên quan trong `lab/research.js`, `lab/explore.js` cùng các kiểm thử. Với một mô hình mới, cần có trọng số, scaler tương thích, đúng thứ tự đặc trưng và ánh xạ nhãn.

Sau khi cài `requirements.txt` trong môi trường ảo, chạy các lệnh kiểm thử dưới đây.

```bash
python -m pip install -r requirements-dev.txt
python -m unittest discover -s tests -v
```
