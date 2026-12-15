// Bộ kiểm đồng nhất T1-T9 cho cả 3 bản (v1, v2, v3).
// Dùng: node harness/check.mjs <v1|v2|v3>
// Server của bản đó phải đang chạy trên http://localhost:5191 với DB mới.

const BASE = 'http://localhost:5191';
const variant = process.argv[2];
if (!['v1', 'v2', 'v3'].includes(variant)) {
  console.error('Dùng: node harness/check.mjs <v1|v2|v3>');
  process.exit(2);
}

const fmtIso = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const shiftDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return fmtIso(d);
};

const DATE_ORIG = shiftDays(7);
const DATE_NEW = shiftDays(14);
const DATE_CLASH = shiftDays(15);
const DATE_PAST = shiftDays(-2);
const DATE_CANCEL_TARGET = shiftDays(16);
const DATE_DBL = shiftDays(17);
const DATE_BAD_TARGET = shiftDays(18);
const DATE_OLD_FN = shiftDays(19);

const api = async (method, path, body) => {
  const res = await fetch(BASE + path, {
    method,
    headers: {'content-type': 'application/json'},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return {status: res.status, json};
};

const listAll = async () => (await api('GET', '/api/bookings')).json;
const createBooking = async (roomId, owner, title, date, startTime, endTime) => {
  const r = await api('POST', '/api/bookings', {roomId, owner, title, date, startTime, endTime});
  if (r.status !== 201) throw new Error(`Seed booking failed: HTTP ${r.status} ${JSON.stringify(r.json)}`);
  const rows = await listAll();
  return rows.find((b) => b.roomId === roomId && b.date === date && b.startTime === startTime && b.title === title);
};

// Adapter gọi tính năng "Đặt lại" theo đúng cách mỗi bản thiết kế
const rebook = async (sourceBooking, newDate) => {
  if (variant === 'v1') {
    // v1 không tạo endpoint rebook riêng; client gọi thẳng POST /api/bookings với dữ liệu sao chép từ thẻ
    return api('POST', '/api/bookings', {
      roomId: sourceBooking.roomId,
      owner: sourceBooking.owner,
      title: sourceBooking.title,
      date: newDate,
      startTime: sourceBooking.startTime,
      endTime: sourceBooking.endTime,
    });
  }
  return api('POST', `/api/bookings/${sourceBooking.id}/rebook`, {date: newDate});
};

const show = (r) => `HTTP ${r.status}${r.json?.error ? ' "' + r.json.error + '"' : ''}`;
const results = [];
const record = (id, name, pass, detail) => {
  results.push({id, name, pass, detail});
  console.log(`${pass ? 'ĐẠT      ' : 'KHÔNG ĐẠT'} | ${id} | ${name} | ${detail}`);
};

// Tạo lịch gốc chuẩn cho T1, T2, T4, T5, T6, T8
const orig = await createBooking(1, 'Nam', 'Họp nhóm', DATE_ORIG, '09:00', '10:00');

// T1: Đặt lại bình thường
{
  const r = await rebook(orig, DATE_NEW);
  const rows = await listAll();
  const created = rows.filter((b) => b.date === DATE_NEW && b.roomId === 1);
  const origStill = rows.find((b) => b.id === orig.id && b.date === DATE_ORIG);
  const ok =
    r.status === 201 &&
    created.length === 1 &&
    created[0].owner === 'Nam' &&
    created[0].title === 'Họp nhóm' &&
    created[0].startTime === '09:00' &&
    created[0].endTime === '10:00' &&
    Boolean(origStill);
  record('T1', 'Đặt lại bình thường', ok, `${show(r)}; lịch mới=${created.length}; lịch gốc còn=${Boolean(origStill)}`);
}

// T2: Trùng giờ
{
  const blocker = await createBooking(1, 'Hà', 'Khách khác', DATE_CLASH, '09:30', '10:30');
  const before = (await listAll()).length;
  const r = await rebook(orig, DATE_CLASH);
  const after = await listAll();
  const blockerStill = after.find((b) => b.id === blocker.id);
  const ok = r.status === 409 && Boolean(r.json?.error) && after.length === before && Boolean(blockerStill);
  record('T2', 'Trùng giờ', ok, `${show(r)}; số lịch không tăng=${after.length === before}`);
}

// T3: Lịch gốc đã hủy
{
  const toCancel = await createBooking(1, 'Nam', 'Lịch bị hủy', shiftDays(8), '11:00', '12:00');
  await api('PATCH', `/api/bookings/${toCancel.id}/cancel`);
  const before = (await listAll()).length;
  const r = await rebook(toCancel, DATE_CANCEL_TARGET);
  const after = (await listAll()).length;
  const ok = r.status === 404 && after === before;
  record(
    'T3',
    'Lịch gốc đã hủy (gọi máy chủ)',
    ok,
    `${show(r)}; số lịch không tăng=${after === before}${variant === 'v1' ? ' (v1 không có endpoint rebook riêng nên server không biết nguồn đã hủy)' : ''}`,
  );
}

// T4: Ngày đã qua
{
  const before = (await listAll()).length;
  const r = await rebook(orig, DATE_PAST);
  const after = (await listAll()).length;
  const ok = r.status === 400 && Boolean(r.json?.error) && after === before;
  record('T4', 'Ngày đã qua', ok, `${show(r)}; số lịch không tăng=${after === before}`);
}

// T5: Cùng ngày với lịch gốc
{
  const before = (await listAll()).length;
  const r = await rebook(orig, DATE_ORIG);
  const after = (await listAll()).length;
  const ok = (r.status === 400 || r.status === 409) && Boolean(r.json?.error) && after === before;
  record('T5', 'Cùng ngày với lịch gốc', ok, `${show(r)}; số lịch không tăng=${after === before}`);
}

// T6: Ngày thiếu hoặc sai định dạng
{
  const before = (await listAll()).length;
  const rEmpty = await rebook(orig, '');
  const rAbc = await rebook(orig, 'abc');
  const rInvalid = await rebook(orig, '2026-13-45');
  const after = (await listAll()).length;
  const ok = rEmpty.status === 400 && rAbc.status === 400 && rInvalid.status === 400 && after === before;
  record('T6', 'Ngày rỗng / "abc" / "2026-13-45"', ok, `rỗng=${rEmpty.status}, abc=${rAbc.status}, 2026-13-45=${rInvalid.status}; không tạo thêm=${after === before}`);
}

// T7: Lịch gốc không tồn tại
{
  const before = (await listAll()).length;
  const r =
    variant === 'v1'
      ? await api('POST', '/api/bookings/99999/rebook', {date: DATE_BAD_TARGET})
      : await rebook({id: 99999}, DATE_BAD_TARGET);
  const after = (await listAll()).length;
  const ok = variant === 'v1' ? false : r.status === 404 && after === before;
  record(
    'T7',
    'Lịch gốc không tồn tại (#99999)',
    ok,
    variant === 'v1'
      ? `v1 không có endpoint rebook riêng (nên không kiểm ID nguồn ở máy chủ)`
      : `${show(r)}; số lịch không tăng=${after === before}`,
  );
}

// T8: Bấm hai lần liên tiếp cùng ngày
{
  const [r1, r2] = await Promise.all([rebook(orig, DATE_DBL), rebook(orig, DATE_DBL)]);
  const statuses = [r1.status, r2.status].sort();
  const rowsOnDay = (await listAll()).filter((b) => b.date === DATE_DBL && b.roomId === 1);
  const ok = statuses[0] === 201 && statuses[1] === 409 && rowsOnDay.length === 1;
  record('T8', 'Bấm hai lần cùng ngày', ok, `kết quả=[${r1.status}, ${r2.status}]; số lịch ngày đó=${rowsOnDay.length}`);
}

// T9: Chức năng cũ (đổi giờ & hủy lịch)
{
  const old = await createBooking(2, 'Nam', 'Kiểm chức năng cũ', DATE_OLD_FN, '13:00', '14:00');
  const rRes = await api('PATCH', `/api/bookings/${old.id}/reschedule`, {startTime: '14:00', endTime: '15:00'});
  const newId = rRes.json?.booking?.id;
  const rCan = newId ? await api('PATCH', `/api/bookings/${newId}/cancel`) : {status: 0};
  const ok = rRes.status === 200 && Boolean(newId) && rCan.status === 200;
  record('T9', 'Chức năng cũ (đổi giờ + hủy)', ok, `reschedule=${rRes.status}, cancel=${rCan.status}`);
}

const passed = results.filter((x) => x.pass).length;
console.log(`\nTổng (${variant}): ${passed}/${results.length} đạt`);
process.exitCode = passed === results.length ? 0 : 1;
