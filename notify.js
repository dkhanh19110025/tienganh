// Gửi thông báo nhắc học. Chạy trong GitHub Actions, khóa lấy từ secret ONESIGNAL_API_KEY.
const { ONESIGNAL_APP_ID: appId } = require('./app.js');
const key = process.env.ONESIGNAL_API_KEY;

async function main() {
  if (!appId) return console.log('Chưa điền ONESIGNAL_APP_ID trong app.js, bỏ qua.');
  if (!key) throw new Error('Thiếu secret ONESIGNAL_API_KEY.');
  const res = await fetch('https://api.onesignal.com/notifications', {
    method: 'POST',
    headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      app_id: appId,
      target_channel: 'push',
      // Lọc theo số lần mở app để không phụ thuộc tên segment trong tài khoản.
      filters: [{ field: 'session_count', relation: '>', value: '0' }],
      // OneSignal bắt buộc có khóa "en", nội dung vẫn là tiếng Việt.
      headings: { en: 'Đến giờ học tiếng Anh' },
      contents: { en: 'Dành 20 phút học bài hôm nay nhé!' },
    }),
  });
  const text = await res.text();
  console.log(res.status, text);
  // Không có người nhận vẫn trả 200 nhưng id rỗng.
  if (!res.ok || !JSON.parse(text).id) throw new Error('Chưa gửi được thông báo.');
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
