# Phạm vi kiểm thử Smart Sort

## Mô hình và API

Kiểm thử cục bộ với Python 3.13, NumPy 2.3.5, FastAPI 0.128.2, Uvicorn 0.48.0 và HTTPX 0.28.1. Đã chạy 9 kiểm thử tự động trong thư mục `tests/`. Các bài kiểm thử bao gồm nhiều tình huống nhỏ.

- Trích xuất độ dài đoạn, cặp liền kề, entropy và singleton. Đối chiếu kết quả suy luận với phép nhân ma trận trực tiếp từ trọng số NPZ.
- Kiểm tra mảng tăng, giảm, toàn phần tử bằng nhau, số âm, số rất lớn, mảng 100.000 phần tử. Từ chối JSON lỗi, chuỗi, boolean, giá trị không hữu hạn, mảng 2 chiều, mảng quá dài và dữ liệu quá 3 MB.
- Kiểm tra URL giao diện, trạng thái API, tệp CSS, JS, phông chữ, 56 PNG gốc, 56 ảnh xem trước, 28 CSV báo cáo và 2 NPY.
- Kiểm tra số lượng, thứ tự nhãn và các cột chung trong 12 CSV. Tính lại mean và std trên train, so sánh với scaler. Kiểm tra tương quan, lịch sử 111 epoch và mốc validation loss nhỏ nhất.
- Đối chiếu mô hình với đủ 2.250 hàng trong `lab/dataset_A/test.csv`. Từng ô của ma trận nhầm lẫn khớp báo cáo.

| Nhãn thật / Dự đoán | Quick Sort | Shell Sort | Tim Sort |
| --- | ---: | ---: | ---: |
| Quick Sort | 740 | 8 | 2 |
| Shell Sort | 6 | 675 | 1 |
| Tim Sort | 5 | 1 | 812 |

Kết quả đúng 2.227/2.250. Accuracy bằng 98,98%, F1 macro bằng 98,96%. Phép kiểm tra này bắt đầu từ đặc trưng đã lưu trong CSV. Dữ liệu mảng thô của toàn bộ tập test chưa có để kiểm tra lại bước trích xuất từ đầu.

## Trình duyệt và đóng gói

- Chromium chạy kết nối HTTP đến Uvicorn cục bộ. Kiểm tra tương tác ở 1.440 và 390 px, kết hợp rà soát chiều rộng trang từ 320 đến 1.600 px. Các bảng lớn hỗ trợ cuộn ngang trong vùng riêng.
- Mở 14 bước, xem bảng gốc, chuyển cột, đổi kiến trúc, chuyển Accuracy và Loss, thử Z-score và xem từng nhóm nhầm lẫn. Kiểm tra tìm kiếm ảnh, phóng to tiểu đồ, kéo, chuyển ảnh, tải ảnh và đóng trình xem.
- Chọn bộ A–D, lọc các tập và nhãn, sắp xếp, chuyển trang, xem hàng, chọn cột, xuất 23 hàng dự đoán sai. Kiểm tra 7 mẫu mảng, nhập TXT, CSV, JSON, sao chép, lưu JSON và xử lý lỗi.
- Kiểm tra đóng gói cục bộ bằng `@vercel/python` 42.0.0 với chế độ thu thập tài nguyên FastAPI. Xác nhận hàm Python 3.13, hai NPZ, HTML và 79 tệp tĩnh. FastAPI cũng phục vụ trực tiếp tài nguyên từ `/lab` khi không có lớp CDN.

Đây là kiểm thử cục bộ và kiểm tra đầu ra của bộ build. Chưa phát hành lên tài khoản Vercel, kiểm thử đường truyền production hoặc thử trên thiết bị di động vật lý.
