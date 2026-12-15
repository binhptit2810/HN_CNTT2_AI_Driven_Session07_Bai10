# Nhật ký giao việc – Bài 10 (Ba cách giao cùng một tính năng)

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 (`v1-mot-cau`, hội thoại mới) | "Chỉ làm trong thư mục `v1-mot-cau/app` (không đụng thư mục khác). Thêm tính năng cho lễ tân đặt lại một lịch cũ sang ngày khác (xem `docs/request.md`)." | Chỉ sửa `src/MyBookings.jsx`: thêm nút "Đặt lại", ô chọn ngày mặc định `+7`, gọi thẳng `POST /api/bookings`. Chưa cài `node_modules`, chưa chạy build/test. | Đọc diff so với `baseline/app`; chạy `harness/run-all.ps1` (T1–T9) và `npm run build`. Kết quả: **5/9 đạt** (hỏng T3, T4, T6, T7), build sạch. |
| 2 (`v2-loi-giao-dai`, hội thoại mới) | Lời giao dài ~494 từ mô tả bối cảnh, 6 quy tắc kiểm ở server, giao diện, phạm vi không làm và yêu cầu tự kiểm (nguyên văn lưu ở `v2-loi-giao-dai/loi-giao.txt`). | Sửa `server/index.js` (thêm `POST /api/bookings/:id/rebook`), `src/MyBookings.jsx`, `src/styles.css`. Tự chạy `npm install`, `npm run build` và tự kiểm 6 quy tắc trên server thật. | Chạy `harness/run-all.ps1` (T1–T9): **9/9 đạt**. Đọc mã nguồn so với `v3` để phát hiện các chi tiết agent tự đoán (`btn-primary`, `min` theo giờ máy khách, thông báo chung đầu trang, không bọc transaction). |
| 3a (`v3-theo-spec`, hội thoại mới – hỏi đáp) | "Dự án nằm ở `v3-theo-spec/app`... Tin nhắn của lễ tân ở `docs/request.md`... Tôi muốn làm tính năng này theo quy trình hỏi đáp, rồi spec, rồi mới làm. Bước này CHƯA viết spec, CHƯA viết code. Hãy đọc dự án (`AGENTS.md`, `server`, `src`), rồi gửi cho tôi danh sách đánh số mọi câu hỏi bạn cần tôi trả lời để viết được một spec không bỏ ngỏ quyết định." | Agent đọc toàn bộ dự án và gửi 20 câu hỏi chia 6 nhóm (khách quen/lần trước, trường sao chép, ngày mới, xung đột, giao diện/API, phạm vi/kiểm thử) kèm phương án đề xuất. | Đọc từng câu hỏi, chốt câu trả lời cho cả 20 câu rồi giao viết `docs/specs/rebook.md` (chưa viết code). |
| 3b (`v3-theo-spec` – duyệt spec & làm code) | "Tôi đã đọc và duyệt spec ở `docs/specs/rebook.md`. Hãy thực hiện đúng theo `docs/specs/rebook.md` và `AGENTS.md`. Không tự thêm tính năng ngoài spec, không thêm thư viện, không thêm seed, không commit. Trước khi báo xong: chạy `npm install` và `npm run build`; tự kiểm các trường hợp API ở mục 5 trên server thật." | Sửa `server/index.js` (`POST /api/bookings/:id/rebook` có `BEGIN`/`COMMIT`, đúng thứ tự kiểm 1–6), `src/MyBookings.jsx`, `src/styles.css`. Tự kiểm 23/23 ca API và build sạch. | Đọc lại `docs/specs/rebook.md` trước khi giao code; chạy `harness/run-all.ps1` (T1–T9): **9/9 đạt**; đối chiếu code với từng mục trong spec. |

## 2. Quyết định đã chốt

| Tình huống | Bạn chọn | Lý do |
|---|---|---|
| Chốt bộ tình huống chấm trước khi giao | 9 ca API (T1–T9) + 1 kiểm tra giao diện/build (U1), lưu ở `01-tinh-huong-cham.md` | Đảm bảo chấm công bằng cả 3 bản theo cùng tiêu chí, không sửa tiêu chí sau khi thấy kết quả. |
| "Khách quen" trong `request.md` là gì | Dùng `owner` hiện có, đặt lại ngay trong "Lịch của tôi" | Dự án chưa có bảng khách hàng hay đăng nhập; giữ phạm vi gọn, đúng với ứng dụng hiện tại. |
| Lịch đã hủy có đặt lại được không | Không; gọi thẳng máy chủ trả 404 `"Không tìm thấy"` | Theo `AGENTS.md`, lịch đã hủy không hiện và không giữ chỗ. |
| Ngày mới có được là ngày quá khứ hoặc trùng ngày lịch gốc không | Không; cả hai đều bị máy chủ từ chối (HTTP 400 tiếng Việt). Ngày hôm nay thì được | Đề yêu cầu "chỉ khác ngày" và không nên tạo lịch trong quá khứ. |
| Cách gọi API khi đặt lại | Server tự lấy phòng, giờ, nội dung, `owner` từ lịch mẫu (`POST /api/bookings/:id/rebook`), client chỉ gửi `{date}` | Tránh client giả mạo dữ liệu hoặc đặt lại từ lịch đã hủy/không tồn tại (lỗi đã lộ rõ ở `v1`). |

## 3. Một chỗ agent làm lệch, làm thiếu hoặc tự đoán

- **Lệch gì:**
  1. Ở `v1-mot-cau`: agent chỉ sửa giao diện (`src/MyBookings.jsx`) để gọi thẳng `POST /api/bookings`, bỏ qua hoàn toàn kiểm tra phía máy chủ cho nguồn đã hủy (T3), ngày đã qua (T4), định dạng ngày sai (T6), ID không tồn tại (T7); và không chạy `npm install`/`build`.
  2. Ở `v2-loi-giao-dai`: tuy đạt 9/9 ca kiểm, agent vẫn tự đoán ở những chỗ lời giao dài không ghi kỹ: đặt nút "Đặt lại" thành `btn-primary` (đỏ nổi bật trên mọi thẻ, lệch phong cách với "Đổi giờ"/"Hủy lịch"), thêm `min={getTodayIso()}` phía client, đặt thông báo thành công chung ở đầu trang thay vì trên thẻ, và không dùng transaction.
  3. Lỗi của chính bộ kiểm lúc đầu: tôi dùng `shiftDays(-1)` cho T4 (ngày đã qua) thì đúng ngày `2026-12-14` đã có lịch mẫu trong seed nên `v1` vô tình trả 409 trùng giờ thay vì lộ lỗi chấp nhận ngày quá khứ.
- **Phát hiện bằng cách nào:**
  1. Chạy bộ kiểm đồng nhất `harness/run-all.ps1` trên cả 3 bản (`logs/check-v1.txt`, `check-v2.txt`, `check-v3.txt`).
  2. So sánh dòng code giữa `v2` và `v3` (`server/index.js`, `src/MyBookings.jsx`).
  3. Đọc kỹ kết quả T4 của `v1` thấy HTTP 409 thay vì 201, kiểm tra `server/db.js` thấy lịch mẫu ngày `2026-12-14` 09:00–10:00.
- **Đã xử lý và kiểm lại ra sao:**
  - Giữ nguyên code của `v1` và `v2` để giữ đúng bằng chứng so sánh giữa ba cách giao.
  - Sửa `DATE_PAST` trong `harness/check.mjs` thành `shiftDays(-2)` (`2026-12-13`, ngày trống) rồi chạy lại cả ba bản: `v1` lộ rõ HTTP 201 ở T4 (5/9 đạt), `v2` đạt 9/9, `v3` đạt 9/9.
  - Ghi rõ các điểm chưa kiểm: chưa bấm thử trực tiếp trên trình duyệt thật cho cả 3 bản (đã kiểm API trên server thật và `vite build` sạch cho cả 3).
