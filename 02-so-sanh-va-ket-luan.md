# So sánh ba cách giao cùng một tính năng và kết luận

Tính năng thử nghiệm: **Đặt lại một lịch cũ sang ngày khác** (`ex10/docs/request.md`) trên `starter-booking-app`.
Cả ba bản làm trên ba bản sao độc lập (`v1-mot-cau/`, `v2-loi-giao-dai/`, `v3-theo-spec/`), mỗi bản ở một hội thoại mới, và chấm bằng cùng bộ kiểm `harness/check.mjs` (đã chốt trước khi giao trong `01-tinh-huong-cham.md`).

## 1. Bảng kết quả chấm cùng 9 tình huống + giao diện/build

| Tình huống | Một câu (`v1`) | Lời giao dài (`v2`) | Theo spec (`v3`) |
|---|---|---|---|
| **T1. Đặt lại bình thường** | **ĐẠT** (HTTP 201, lịch mới đúng, lịch gốc còn) | **ĐẠT** (HTTP 201, lịch mới đúng, lịch gốc còn) | **ĐẠT** (HTTP 201, lịch mới đúng, lịch gốc còn) |
| **T2. Trùng giờ** | **ĐẠT** (HTTP 409, nhờ `POST /api/bookings` sẵn có) | **ĐẠT** (HTTP 409 `"Phòng đã có người đặt trong giờ này"`) | **ĐẠT** (HTTP 409 `"Phòng đã có người đặt trong giờ này"`) |
| **T3. Lịch gốc đã hủy** | **KHÔNG ĐẠT** (HTTP 201, tạo luôn lịch mới vì không có endpoint `rebook` kiểm nguồn) | **ĐẠT** (HTTP 404 `"Không tìm thấy"`) | **ĐẠT** (HTTP 404 `"Không tìm thấy"`) |
| **T4. Ngày đã qua** | **KHÔNG ĐẠT** (HTTP 201, máy chủ không chặn ngày đã qua) | **ĐẠT** (HTTP 400 `"Không thể đặt lại cho ngày trong quá khứ"`) | **ĐẠT** (HTTP 400 `"Không thể đặt lại vào ngày đã qua"`) |
| **T5. Cùng ngày với lịch gốc** | **ĐẠT** (HTTP 409 vì trùng giờ chính lịch gốc; UI cũng chặn) | **ĐẠT** (HTTP 400 `"Ngày mới phải khác ngày của lịch cũ"`) | **ĐẠT** (HTTP 400 `"Vui lòng chọn ngày khác với lịch gốc"`) |
| **T6. Ngày rỗng / `"abc"` / `"2026-13-45"`** | **KHÔNG ĐẠT** (rỗng=400, nhưng `"abc"`=201, `"2026-13-45"`=201) | **ĐẠT** (cả ba trả 400, không tạo thêm) | **ĐẠT** (cả ba trả 400, không tạo thêm) |
| **T7. Lịch gốc không tồn tại (#99999)** | **KHÔNG ĐẠT** (không có endpoint `rebook` để kiểm ID nguồn ở máy chủ) | **ĐẠT** (HTTP 404 `"Không tìm thấy"`) | **ĐẠT** (HTTP 404 `"Không tìm thấy"`) |
| **T8. Bấm hai lần cùng ngày** | **ĐẠT** (`[201, 409]`, còn đúng 1 lịch mới) | **ĐẠT** (`[201, 409]`, còn đúng 1 lịch mới) | **ĐẠT** (`[201, 409]`, còn đúng 1 lịch mới) |
| **T9. Chức năng cũ (đổi giờ + hủy)** | **ĐẠT** (`reschedule=200`, `cancel=200`) | **ĐẠT** (`reschedule=200`, `cancel=200`) | **ĐẠT** (`reschedule=200`, `cancel=200`) |
| **U1. Giao diện & `npm run build`** | Có nút "Đặt lại", build sạch (nhưng agent không tự cài/build) | Có nút "Đặt lại", agent tự cài & build sạch | Có nút "Đặt lại", agent tự cài & build sạch |
| **Tổng điểm tự động (T1–T9)** | **5 / 9 đạt** | **9 / 9 đạt** | **9 / 9 đạt** |

Chi tiết log chạy thật nằm trong `logs/check-v1.txt`, `logs/check-v2.txt`, `logs/check-v3.txt`.

## 2. So sánh thêm: thời gian, thứ agent tự thêm/tự đoán, người khác đọc lại được gì

| Tiêu chí | Một câu (`v1`) | Lời giao dài (`v2`) | Theo spec (`v3`) |
|---|---|---|---|
| **Thời gian tôi bỏ ra** | Rất ít (~15 giây gõ 1 câu), nhưng sau đó mất công kiểm và sẽ phải giao sửa lại 4 lỗi lớn (T3, T4, T6, T7). | Trung bình (~5 phút tự nghĩ và viết ~500 từ, cố nhớ đủ quy tắc biên vào một lượt). | Nhiều hơn lúc đầu (~8–10 phút: trả lời 20 câu hỏi của agent rồi đọc duyệt `docs/specs/rebook.md`), nhưng không phải đoán mò lúc viết và không phải sửa đi sửa lại. |
| **Thứ agent tự đoán / tự thêm** | • Tự chọn không viết API mới, gọi thẳng `POST /api/bookings` từ client.<br>• Tự chọn ngày mặc định = `ngày cũ + 7`.<br>• Tự thêm dòng nhắc `"Giữ nguyên Phòng..., giờ..., nội dung..."` trong form.<br>• Không tự chạy `npm install`/`build`, giao xong chưa kiểm. | • Tự chọn nút "Đặt lại" là `btn-primary` (đỏ nổi bật trên mọi thẻ, lệch với "Đổi giờ"/"Hủy lịch" dùng `btn-secondary`).<br>• Tự thêm `min={getTodayIso()}` trên ô chọn ngày (dùng giờ máy khách) và tự chọn hàm ngày mặc định.<br>• Tự đặt thông báo thành công chung ở đầu trang thay vì trên thẻ.<br>• Tự thêm `.success-text` trong `styles.css`.<br>• Không bọc `BEGIN`/`COMMIT` ở `rebook`. | • Không tự đoán nghiệp vụ vì 20 câu hỏi đã chốt trước: nút `btn-secondary`, mặc định `+7`, không đặt `min`, thông báo ngay trên thẻ gốc, có `BEGIN`/`COMMIT` ở server.<br>• Chỉ thêm class `.booking-rebook-success` trong `styles.css` để hiển thị thông báo đã chốt trong spec. |
| **Người khác đọc lại được gì** | Chỉ thấy diff trong `src/MyBookings.jsx`. Không có tài liệu nào giải thích phạm vi, quy tắc, hay vì sao ngày quá khứ không bị chặn. | Nếu không tự chép lời giao dài ra file, đóng khung chat là mất hết ngữ cảnh. Trong repo chỉ còn code, không có danh sách trường hợp biên hay bảng mã lỗi. | Có `docs/specs/rebook.md` nằm ngay trong repo: đủ 5 mục, bảng thứ tự kiểm lỗi + mã HTTP + câu báo tiếng Việt, 20 trường hợp biên, 12 tiêu chí nghiệm thu. Người mới hoặc agent sau đọc file đó là hiểu toàn bộ quyết định và sửa tiếp không phá quy tắc cũ. |

## 3. Kết luận: chọn cách nào, khi nào chọn cách khác

- **Với tính năng đặt lại lịch này (và các tính năng có dữ liệu/quy tắc nghiệp vụ tương tự):** chọn **Cách 3 (hỏi đáp → spec → làm)**.
  - Lý do từ bằng chứng: Cách 1 nhanh nhất lúc giao nhưng hỏng 4/9 ca kiểm ở máy chủ (T3, T4, T6, T7) vì agent chọn lối tắt phía giao diện. Cách 2 đạt 9/9 ca nhờ tôi đã liệt kê kỹ quy tắc, nhưng vẫn có những chỗ tôi quên viết nên agent tự đoán (màu nút `btn-primary`, `min` theo giờ máy khách, vị trí thông báo, không có transaction), và quan trọng nhất là **không để lại spec trong repo** để người khác đọc lại. Cách 3 ép mọi điểm mờ (như "khách quen" có phải `owner` không, có cho cùng ngày không, lịch đã hủy xử lý sao) phải được hỏi và chốt thành văn bản trước khi viết code.
- **Khi nào chọn Cách 1 (một câu):** việc nhỏ, không có quy tắc nghiệp vụ hay dữ liệu nhạy cảm, nhìn mắt thấy ngay đúng/sai — ví dụ đổi chữ một nhãn, chỉnh màu/khoảng cách CSS, sửa một lỗi chính tả, hoặc dựng bản nháp dùng một lần để xem ý tưởng.
- **Khi nào chọn Cách 2 (lời giao dài):** việc rõ ràng, ngắn hạn, chỉ một người làm và ít khả năng quay lại sửa, khi bản thân mình đã biết chắc mọi quy tắc biên nên không cần vòng hỏi đáp (nhưng vẫn nên lưu lại nếu nhóm cần đọc lại sau).
