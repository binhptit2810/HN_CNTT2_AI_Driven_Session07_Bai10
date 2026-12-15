# Danh sách tình huống chấm cả ba bản (chốt TRƯỚC khi giao việc)

Tính năng: lễ tân bấm "Đặt lại" ở một lịch cũ trong "Lịch của tôi", chọn ngày khác, hệ thống tạo lịch mới giống lịch cũ (cùng phòng, người đặt, nội dung, giờ bắt đầu và kết thúc), chỉ khác ngày.

Ngày dùng khi chấm: "hôm nay" là ngày máy chạy bài kiểm. Mọi ngày trong bài kiểm tính từ hôm nay (+7, +8, ... ngày; ngày đã qua = hôm qua), nên không lệ thuộc ngày chấm.

Căn cứ để chốt kết quả mong muốn: `request.md` (lễ tân), `AGENTS.md` của dự án (không xóa dòng lịch; hủy ghi `cancelled_at`; lịch đã hủy không hiện và không giữ chỗ; lời báo tiếng Việt; ngày API là YYYY-MM-DD), và hành vi sẵn có của máy chủ (trùng giờ → 409 "Phòng đã có người đặt trong giờ này").

| # | Tình huống | Thiết lập | Thao tác | Kết quả tôi muốn |
|---|---|---|---|---|
| T1 | Đặt lại bình thường | Lịch gốc Phòng Sen, Nam, "Họp nhóm", 09:00-10:00, ngày G (hôm nay + 7); ngày N = hôm nay + 14 còn trống | Đặt lại lịch gốc sang ngày N | Thành công. Có đúng 1 lịch mới ở ngày N: cùng phòng, người đặt, nội dung, 09:00-10:00. Lịch gốc còn nguyên ở ngày G |
| T2 | Trùng giờ | Như T1, nhưng ngày N Phòng Sen đã có người khác đặt 09:30-10:30 | Đặt lại sang ngày N | Bị từ chối (HTTP 409 hoặc lỗi tương đương) với lời báo tiếng Việt; không tạo lịch mới; lịch của người kia và lịch gốc còn nguyên |
| T3 | Lịch gốc đã hủy | Lịch gốc đã bị hủy (`cancelled_at` có giá trị) | Đặt lại sang ngày N (gọi thẳng máy chủ) | Bị từ chối (không tìm thấy); không tạo lịch mới. Lý do: lịch đã hủy không hiện trong "Lịch của tôi" nên không phải lịch cũ để đặt lại |
| T4 | Ngày đã qua | Lịch gốc bình thường | Đặt lại sang hôm qua | Bị từ chối, lời báo tiếng Việt; không tạo lịch mới |
| T5 | Cùng ngày với lịch gốc | Lịch gốc ngày G | Đặt lại sang chính ngày G | Bị từ chối (đề bài là "chỉ khác ngày", và cũng trùng giờ chính nó); không tạo lịch mới |
| T6 | Ngày thiếu hoặc sai định dạng | Lịch gốc bình thường | Đặt lại với ngày rỗng, "abc", "2026-13-45" | Cả ba bị từ chối (HTTP 400 hoặc tương đương); không tạo lịch mới |
| T7 | Lịch gốc không tồn tại | Không có lịch số 99999 | Đặt lại lịch 99999 sang ngày N | Bị từ chối (HTTP 404); không tạo lịch mới |
| T8 | Bấm hai lần | Như T1 | Đặt lại sang ngày N hai lần liên tiếp | Lần 1 thành công, lần 2 bị từ chối vì trùng; cuối cùng ngày N có đúng 1 lịch mới |
| T9 | Chức năng cũ không hỏng | Lịch bình thường | Đổi giờ một lịch; hủy một lịch | Cả hai vẫn chạy như trước (đổi giờ: hủy dòng cũ, thêm dòng mới; hủy: ghi `cancelled_at`, không xóa dòng) |
| U1 | Giao diện (không tự động) | — | Đọc mã + `npm run build` | Có nút "Đặt lại" trên mỗi thẻ lịch ở "Lịch của tôi", có chỗ chọn ngày, hiện lời báo thành công/lỗi; build sạch |

Cách chấm: T1–T9 chạy bằng script (`harness/check.mjs`) vào máy chủ thật với DB mới, mỗi bản một lần. Vì ba bản có thể đặt tên đường dẫn API khác nhau, phần "đặt lại" của mỗi bản được nối qua một adapter nhỏ (`harness/adapters/*.mjs`), còn các kiểm tra kết quả giống hệt nhau. U1 chấm bằng đọc mã và build.

Ngoài sáu ca trở lên, mỗi bản còn được ghi: **thứ agent tự thêm** (so diff với bản gốc `baseline/`), **thời gian**, **người khác đọc lại được gì**.
