# Báo cáo kiểm thử gói Smart Sort

Môi trường kiểm thử: Python 3.13, NumPy 2.3.5, FastAPI 0.128.2, Uvicorn 0.48.0.

- 5 test unittest đều PASS (có nhiều subtest): endpoint trang chủ/health, đoạn liên tiếp, entropy, forward propagation + API, dữ liệu lỗi và giới hạn kích thước.
- 9 mảng hợp lệ kiểm thử: mảng mẫu người dùng, mảng tăng/giảm 2 phần tử, 100 phần tử giống nhau, tăng/giảm 100 phần tử, ngẫu nhiên 1.500 và 100.000 phần tử, hai số cực lớn hữu hạn. Softmax hữu hạn, tổng xấp xỉ 1, khớp phép tính forward độc lập trên cùng vector đặc trưng.
- Dữ liệu không hợp lệ được từ chối (mảng rỗng, mảng 1 phần tử, chuỗi, boolean, mảng 2D, null, NaN, Inf, JSON lỗi, mảng quá lớn và payload quá lớn).
- Chromium/Playwright: kiểm tra giao diện desktop 1440px, mobile 390px không tràn ngang, kết nối health, dự đoán, cảnh báo, dữ liệu lỗi, tạo mảng, tải CSV, bảng đặc trưng, tải JSON, xóa kết quả. Tất cả các bước đã chạy thành công. Do môi trường chặn điều hướng HTTP/HTTPS, test trình duyệt nối fetch với ASGI TestClient thật qua bridge (không dùng dự đoán giả lập); không phải kiểm thử mạng end-to-end. Không kiểm chứng thao tác clipboard trên HTTPS thật.
- Mảng [49823,93825,6543,-2389745] cho Shell Sort; Quick Sort 0.0022780012285%, Shell Sort 99.9977219987715%, Tim Sort khoảng 1.91e-16%. Đây là đầu ra mô hình trên vector đặc trưng đã triển khai, không phải kết quả benchmark.
- Chưa thực hiện deployment/build trên Vercel; chưa có toàn bộ module feature extraction cuối cùng và bộ test gốc để xác minh tương đương tuyệt đối với pipeline trên máy người dùng.
