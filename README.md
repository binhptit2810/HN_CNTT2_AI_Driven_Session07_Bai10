# Bài 10 – Ba cách giao cùng một tính năng

So sánh ba cách giao tính năng **Đặt lại lịch họp sang ngày khác** (`ex10/docs/request.md`) trên ba bản sao độc lập của `starter-booking-app`, mỗi cách ở một hội thoại mới:

- `v1-mot-cau/app`: giao bằng một câu.
- `v2-loi-giao-dai/app`: giao bằng một lời giao dài (~494 từ, lưu ở `v2-loi-giao-dai/loi-giao.txt`).
- `v3-theo-spec/app`: hỏi đáp → viết và duyệt `docs/specs/rebook.md` → làm code.
- `baseline/app`: bản gốc chưa sửa để đối chiếu diff.

## Tệp chính

- [01-tinh-huong-cham.md](01-tinh-huong-cham.md): 9 tình huống API (T1–T9) + 1 mục giao diện/build (U1), chốt **trước** khi giao việc.
- [02-so-sanh-va-ket-luan.md](02-so-sanh-va-ket-luan.md): bảng so sánh kết quả chấm, thời gian, thứ agent tự đoán/tự thêm, khả năng đọc lại và kết luận.
- [ai-log.md](ai-log.md): nhật ký giao việc theo mẫu.
- `logs/check-v1.txt`, `logs/check-v2.txt`, `logs/check-v3.txt`: kết quả chạy thật của bộ kiểm `harness/check.mjs`.
- `evidence/`: ảnh kết quả kiểm và bảng so sánh.

## Kết quả tóm tắt

| Bản | Điểm tự động (T1–T9) | `npm run build` | Tài liệu để lại trong repo |
|---|---|---|---|
| Một câu (`v1`) | **5 / 9** (hỏng T3, T4, T6, T7) | Sạch | Không |
| Lời giao dài (`v2`) | **9 / 9** | Sạch | Không (chỉ nằm ở chat nếu không chép ra) |
| Theo spec (`v3`) | **9 / 9** | Sạch | Có `docs/specs/rebook.md` đầy đủ 5 mục |

## Chạy lại bộ kiểm trên cả 3 bản

```powershell
powershell -ExecutionPolicy Bypass -File harness\run-all.ps1
```
