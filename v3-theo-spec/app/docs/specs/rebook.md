# Spec: Đặt lại lịch họp (chỉ đổi ngày)

## 1. Vấn đề

Lễ tân nhắn: "Khách quen hay họp lại y như lần trước, chỉ khác ngày. Cho mình bấm một cái để đặt lại được không?" (xem `docs/request.md`).

Hiện nay muốn họp lại, người dùng phải mở màn hình "Đặt phòng" và nhập lại từ đầu phòng, nội dung, giờ bắt đầu, giờ kết thúc. Cần một thao tác trên chính thẻ lịch ở "Lịch của tôi" để tạo lịch mới giống lịch cũ, chỉ khác ngày.

## 2. Phạm vi

### Làm

- Thêm nút **"Đặt lại"** trên mỗi thẻ lịch ở màn hình "Lịch của tôi", cạnh "Đổi giờ" và "Hủy lịch".
- Thêm API đặt lại: server tự lấy phòng, nội dung, người đặt, giờ bắt đầu, giờ kết thúc từ lịch mẫu; client chỉ gửi ngày mới.
- Áp dụng cho cả lịch sắp tới và lịch đã qua (miễn là chưa hủy).
- Mọi kiểm tra (định dạng ngày, ngày quá khứ, trùng ngày lịch mẫu, trùng giờ phòng) thực hiện ở server, không chỉ ở giao diện.

### Không làm

- Đặt lặp lại hàng tuần, đặt nhiều ngày cùng lúc.
- Sửa nội dung, phòng hoặc giờ khi đặt lại (muốn khác thì dùng "Đổi giờ" sau khi đặt lại, hoặc màn hình "Đặt phòng").
- Đặt lại từ lịch đã hủy; hiện lịch đã hủy để đặt lại.
- Đặt cho người khác: `owner` giữ nguyên từ lịch mẫu, màn hình vẫn chỉ xem lịch của owner hiện tại ("Nam").
- Đăng nhập, khái niệm "khách" riêng, hủy hàng loạt.
- Tách danh sách thành "Sắp tới" và "Đã qua" (giữ một danh sách).
- Thêm dữ liệu mẫu (seed), thêm thư viện, thêm test framework.
- Sửa hành vi của "Đổi giờ", "Hủy lịch", `POST /api/bookings`.

## 3. Hành vi

### 3.1 Giao diện (`src/MyBookings.jsx`)

1. Mỗi thẻ lịch có nút **"Đặt lại"** (`btn-secondary`) đặt cạnh "Đổi giờ" và "Hủy lịch". Chữ trên giao diện bằng tiếng Việt.
2. Bấm "Đặt lại" thì ngay trên thẻ đó hiện một ô chọn ngày (`input type="date"`), với:
   - giá trị mặc định = ngày của lịch mẫu + 7 ngày (tính theo lịch, không lệch múi giờ; ví dụ 2026-12-14 → 2026-12-21);
   - nút **"Xác nhận đặt lại"** (`btn-primary`, #b3121b, bo góc 8px) và nút **"Đóng"** (`btn-secondary`).
3. Tại một thời điểm, mỗi danh sách chỉ có một thẻ ở trạng thái "đang đổi giờ", "đang hỏi xác nhận hủy" hoặc "đang đặt lại". Bấm "Đặt lại" ở thẻ này thì đóng trạng thái của thẻ khác (giống cách "Đổi giờ" và "Hủy lịch" đang làm).
4. Bấm "Đóng" thì ẩn ô chọn ngày, không gọi server, xóa thông báo lỗi của thẻ.
5. Bấm "Xác nhận đặt lại" thì gọi API ở mục 3.2 chỉ với ngày đã chọn. Trong lúc chờ, hai nút bị vô hiệu hóa (chặn bấm đúp).
6. Thành công:
   - ô chọn ngày đóng; trên thẻ gốc hiện thông báo dạng `Đã đặt lại cho Thứ Ba, 22/12` (định dạng ngày theo `formatDate` hiện có);
   - lịch mới được thêm vào danh sách ngay, đúng thứ tự theo ngày rồi giờ bắt đầu (giống `GET /api/bookings`), không cần tải lại trang;
   - người dùng ở lại màn hình "Lịch của tôi".
   - Thông báo thành công mất đi khi người dùng bắt đầu thao tác khác trên cùng thẻ (đổi giờ, hủy, hoặc bấm "Đặt lại" lần nữa).
7. Thất bại: hiện đúng thông báo lỗi tiếng Việt mà server trả về ngay trên thẻ đó, ô chọn ngày vẫn mở và giữ ngày đã chọn để sửa. Không thêm lịch nào vào danh sách.
8. Giao diện không tự chặn ngày hợp lệ hay không (không dùng `min`); quyết định là của server. Giao diện chỉ chặn trường hợp ngày trống bằng thông báo "Vui lòng chọn ngày." (không gọi server).
9. Lịch vừa tạo cũng là lịch bình thường: có thể "Đổi giờ", "Hủy lịch", hoặc "Đặt lại" tiếp.

### 3.2 API

**`POST /api/bookings/:id/rebook`**

Chọn `POST` vì tạo một dòng lịch mới; đường dẫn theo dạng `/api/bookings/:id/<hành động>` như `cancel`, `reschedule`.

- Body: `{"date": "YYYY-MM-DD"}`. Client không gửi phòng, nội dung, owner, giờ; nếu có gửi thì server bỏ qua.
- Server lấy từ lịch mẫu (`id`, `cancelled_at IS NULL`): `room_id`, `owner`, `title`, `start_time`, `end_time`.
- Thứ tự kiểm tra và mã trả về:

| Thứ tự | Điều kiện | Mã | `error` |
|---|---|---|---|
| 1 | Body không phải JSON, hoặc không có `date`, hoặc `date` không phải chuỗi `YYYY-MM-DD` đúng của một ngày có thật (ví dụ `"abc"`, `"2026-13-45"`, `"2026-02-30"`, `"2026-1-5"`) | 400 | `Ngày chưa hợp lệ` |
| 2 | `date` < ngày hôm nay (theo giờ máy chủ, múi giờ của máy chủ). `date` = hôm nay thì được | 400 | `Không thể đặt lại vào ngày đã qua` |
| 3 | Không có lịch `id`, hoặc lịch đã hủy | 404 | `Không tìm thấy` |
| 4 | `date` = ngày của lịch mẫu | 400 | `Vui lòng chọn ngày khác với lịch gốc` |
| 5 | Phòng đã có lịch chưa hủy trùng giờ vào `date` (cùng điều kiện trùng như `POST /api/bookings`: `start_time < endTime` và `end_time > startTime`) | 409 | `Phòng đã có người đặt trong giờ này` |
| 6 | Hợp lệ | 201 | — |

- Thành công: thêm **một** dòng mới vào `bookings` (`room_id`, `owner`, `title`, `start_time`, `end_time` copy từ lịch mẫu; `date` = ngày mới; `cancelled_at` rỗng). Trả `201` với `{"ok": true, "booking": {...}}`, `booking` cùng cấu trúc với `BOOKING_SELECT` (`id, roomId, roomName, owner, title, date, startTime, endTime`).
- Kiểm tra trùng giờ và thêm dòng chạy liền nhau không có `await` xen giữa (hoặc trong một transaction) để hai yêu cầu đồng thời không cùng qua bước kiểm tra.
- Lịch mẫu **không bị sửa, không bị xóa**; không dòng nào trong `bookings` bị xóa hoặc thay đổi. Khi lỗi thì không tạo dòng nào.
- Lịch của người khác không bị ảnh hưởng.
- `GET /api/bookings`, `POST /api/bookings`, `PATCH .../cancel`, `PATCH .../reschedule` giữ nguyên hành vi.

### 3.3 Dữ liệu

- Không đổi cấu trúc bảng, không thêm cột, không thêm seed.
- Ngày lưu và truyền dạng `YYYY-MM-DD`; chỉ phần hiển thị dùng `Thứ Hai, 14/12`.

## 4. Trường hợp biên

| # | Tình huống | Kết quả mong đợi |
|---|---|---|
| 1 | Đặt lại lịch sắp tới sang ngày hợp lệ, phòng trống | 201, lịch mới xuất hiện đúng thứ tự, lịch gốc còn nguyên |
| 2 | Đặt lại lịch đã qua (ví dụ 2026-12-14) sang ngày hôm nay hoặc sau đó | 201 |
| 3 | Ngày mặc định (lịch cũ + 7) vẫn nằm trong quá khứ vì lịch mẫu quá xa | Giao diện vẫn hiện ngày mặc định; khi xác nhận, server trả 400 `Không thể đặt lại vào ngày đã qua`, hiện trên thẻ, ô chọn ngày vẫn mở |
| 4 | Ngày là hôm nay (theo giờ máy chủ) | Được (nếu qua các kiểm tra còn lại). Giờ bắt đầu đã trôi qua trong hôm nay không bị chặn |
| 5 | Ngày trước hôm nay | 400 `Không thể đặt lại vào ngày đã qua`, không tạo lịch |
| 6 | Ngày trùng ngày lịch mẫu | 400 `Vui lòng chọn ngày khác với lịch gốc`, không tạo lịch |
| 7 | Ngày thiếu, rỗng, không phải chuỗi, sai định dạng (`abc`, `2026-13-45`, `2026-02-30`, `22/12/2026`) | 400 `Ngày chưa hợp lệ` |
| 8 | Body rỗng hoặc không phải JSON | 400 `Ngày chưa hợp lệ` |
| 9 | Phòng đã bị người khác đặt trùng giờ vào ngày mới (kể cả trùng một phần) | 409 `Phòng đã có người đặt trong giờ này`; không tạo lịch; lịch của người kia và lịch gốc giữ nguyên |
| 10 | Giờ chỉ chạm nhau (lịch kia kết thúc đúng lúc lịch mới bắt đầu) | Không coi là trùng (giống quy tắc `<` và `>` hiện có) |
| 11 | Dòng của lịch bị hủy trùng giờ vào ngày mới | Không giữ chỗ, vẫn đặt được |
| 12 | Bấm xác nhận hai lần liên tiếp, cùng ngày | Lần 1: 201. Lần 2: 409. Chỉ có 1 lịch mới; giao diện chặn bấm đúp trong lúc chờ |
| 13 | Gọi API với `id` đã hủy | 404 `Không tìm thấy`, không tạo lịch |
| 14 | Gọi API với `id` không tồn tại hoặc `id` không phải số | 404 `Không tìm thấy` |
| 15 | Lịch mẫu bị hủy ở nơi khác sau khi trang đã tải, rồi bấm xác nhận | 404 hiện trên thẻ; danh sách không thêm lịch mới (thẻ gốc để người dùng tải lại sau; không tự xóa khỏi danh sách) |
| 16 | Đặt lại lịch vừa được đặt lại | Hoạt động bình thường (cùng quy tắc) |
| 17 | Mất kết nối hoặc server lỗi | Hiện thông báo lỗi tiếng Việt trên thẻ (ví dụ `Không thể đặt lại lịch`), không thêm lịch vào danh sách |
| 18 | Ô chọn ngày bị xóa trống rồi xác nhận | Giao diện hiện `Vui lòng chọn ngày.`, không gọi server |
| 19 | Gửi kèm `roomId`, `title`, `owner`, giờ trong body | Bị bỏ qua; dữ liệu luôn lấy từ lịch mẫu |
| 20 | Đặt lại rồi "Hủy lịch" lịch mới | Lịch mới có `cancelled_at`, biến mất khỏi danh sách; lịch gốc không đổi; có thể đặt lại cùng ngày đó lần nữa |

## 5. Tiêu chí nghiệm thu

Kiểm thủ công (dữ liệu mẫu hiện có: lịch #1 Sen 14/12 09:00–10:00 của Nam, lịch #2 Mai 15/12 14:00–15:30 của Nam, lịch #3 Trúc 14/12 13:30–14:30 của Hà). Dùng ngày hôm nay của máy chủ làm mốc, thay ngày cho phù hợp.

1. Ở "Lịch của tôi", mỗi thẻ có nút "Đặt lại" (`btn-secondary`) cạnh "Đổi giờ" và "Hủy lịch".
2. Bấm "Đặt lại" thì hiện ô chọn ngày với mặc định = ngày lịch cũ + 7, cùng nút "Xác nhận đặt lại" và "Đóng". "Đóng" ẩn ô này và không gọi server.
3. Chọn một ngày tương lai chưa ai đặt phòng đó và xác nhận thì: hiện `Đã đặt lại cho <Thứ>, dd/mm` trên thẻ; lịch mới xuất hiện ngay trong danh sách đúng thứ tự ngày; phòng, nội dung, giờ giống lịch mẫu; owner giống lịch mẫu; lịch gốc vẫn còn, không đổi. Bảng `bookings` chỉ tăng đúng 1 dòng (`npm run show:bookings`).
4. Chọn ngày trùng giờ với lịch khác của cùng phòng thì hiện `Phòng đã có người đặt trong giờ này`; không có dòng mới; lịch người kia và lịch gốc không đổi.
5. Bấm xác nhận hai lần cùng một ngày: chỉ có 1 lịch mới; lần hai bị từ chối bằng 409.
6. Gọi trực tiếp API (ví dụ bằng `fetch` hoặc `curl`) để chắc rằng server tự kiểm tra, không nhờ giao diện:
   - `date` = `abc`, `2026-13-45`, `2026-02-30`, thiếu `date` → 400 `Ngày chưa hợp lệ`;
   - `date` trước hôm nay → 400 `Không thể đặt lại vào ngày đã qua`;
   - `date` = ngày của lịch mẫu → 400 `Vui lòng chọn ngày khác với lịch gốc`;
   - `date` = hôm nay (khi không trùng giờ và khác ngày lịch mẫu) → 201;
   - `id` đã hủy hoặc không tồn tại → 404 `Không tìm thấy`;
   - trường hợp nào lỗi cũng không tạo thêm dòng.
7. Lịch đã hủy không hiện nút "Đặt lại" (vì không hiện trong danh sách) và gọi API với `id` đó trả 404.
8. Lịch sắp tới và lịch đã qua đều đặt lại được; lịch mới đặt lại có thể "Đổi giờ", "Hủy lịch" (có hỏi xác nhận), "Đặt lại".
9. "Đổi giờ" và "Hủy lịch" trên các thẻ khác vẫn chạy như cũ; `POST /api/bookings` vẫn như cũ.
10. Không xóa dòng nào khỏi `bookings`; không đổi cấu trúc bảng; không thêm thư viện hay seed.
11. Chữ trên giao diện và lời báo lỗi bằng tiếng Việt; ngày hiện dạng `Thứ Hai, 14/12`; API và cơ sở dữ liệu dùng `YYYY-MM-DD`; nút chính #b3121b bo 8px; không dùng bảng để hiển thị lịch.
12. `npm run build` chạy sạch, không lỗi.
