# Dự án: App học tiếng Anh cho hai người

## 1. Mục tiêu

- Người dùng: tôi và bạn tôi.
- Học từ vựng và giao tiếp hằng ngày.
- Trình độ: cơ bản (đang tạm tính).
- Bản đầu có nội dung đủ 1 tuần.

## 2. Cách làm việc (dành cho Claude)

- Trả lời bằng tiếng Việt, ngắn gọn, dễ hiểu.
- Phân tích và thống nhất trước. Chỉ code khi tôi yêu cầu.
- Soạn nội dung xong phải để tôi duyệt rồi mới đưa vào app.
- Làm từng giai đoạn, không tự thêm tính năng ngoài kế hoạch.

## 3. Hình thức và kỹ thuật

- Web app (PWA): mở bằng Safari, Chia sẻ, Thêm vào MH chính.
- HTML, CSS, JavaScript thuần.
- Dữ liệu bài học trong file JSON.
- Tiến độ lưu trên từng máy bằng `localStorage`.
- Đưa lên GitHub Pages, Netlify hoặc Vercel (cần HTTPS).

### Cấu trúc thư mục đề xuất

```
index.html
style.css
app.js
data/lessons.json
manifest.json
sw.js
icons/icon-180.png
icons/icon-512.png
```

## 4. Giao diện

- Ưu tiên màn hình điện thoại, nút to, dễ bấm.
- Menu dưới cùng: Học, Ôn tập, Tiến độ.
- Chừa vùng an toàn cho tai thỏ và thanh vuốt (`viewport-fit=cover`, `env(safe-area-inset-*)`).

## 5. Lịch học 1 tuần

10 từ mới mỗi ngày, khoảng 20 phút: ôn 5 phút, học từ mới 10 phút, đặt câu hoặc đóng vai 5 phút.

| Ngày | Nội dung                          | Từ mới |
| ---- | --------------------------------- | ------ |
| 1    | Chào hỏi, giới thiệu (phần 1)     | 10     |
| 2    | Chào hỏi, giới thiệu (phần 2)     | 10     |
| 3    | Hỏi thăm, xã giao (phần 1)        | 10     |
| 4    | Hỏi thăm, xã giao (phần 2)        | 10     |
| 5    | Ăn uống, gọi món (phần 1)         | 10     |
| 6    | Ăn uống, gọi món (phần 2)         | 10     |
| 7    | Ôn tập: quiz tổng hợp và đóng vai | 0      |

Chủ đề thêm sau: thời gian và lịch hẹn, mua sắm, đi lại, gia đình và bạn bè, sở thích, cảm xúc và sức khỏe.

## 6. Nội dung

- Mỗi từ: từ, phiên âm (IPA), nghĩa, câu ví dụ.
- Mỗi ngày học mới: 10 từ, 2–3 câu giao tiếp, 1 hội thoại ngắn có dịch.
- Danh sách từ tham khảo NGSL (giấy phép CC BY-SA 4.0, cần ghi nguồn).
- Phiên âm ghi sẵn trong dữ liệu, cần rà lại trước khi dùng.

### Mẫu dữ liệu `data/lessons.json`

```json
{
  "days": [
    {
      "day": 1,
      "topic": "Chào hỏi, giới thiệu",
      "words": [
        {
          "word": "hello",
          "ipa": "/həˈləʊ/",
          "meaning": "xin chào",
          "example": "Hello, I'm Lan."
        }
      ],
      "phrases": [{ "en": "Nice to meet you.", "vi": "Rất vui được gặp bạn." }],
      "dialogue": [
        {
          "speaker": "A",
          "en": "Hello! What's your name?",
          "vi": "Xin chào! Bạn tên gì?"
        },
        {
          "speaker": "B",
          "en": "I'm Nam. Nice to meet you.",
          "vi": "Mình là Nam. Rất vui được gặp bạn."
        }
      ]
    }
  ]
}
```

### Nội dung mẫu đã duyệt độ khó

Ngày 1: hello, name, meet, from, live.
Ngày 3: today, busy, tired, great, weekend.
Mỗi ngày còn thiếu 5 từ.

## 7. Các bước thực hiện

### Giai đoạn 0: Nội dung

- [ ] Soạn đủ 10 từ, câu giao tiếp, hội thoại cho ngày 1 đến ngày 6
- [ ] Tôi duyệt nội dung
- [ ] Chuyển vào `data/lessons.json`

### Giai đoạn 1: Bản đầu

- [ ] Khung giao diện và menu
- [ ] Danh sách bài theo ngày
- [ ] Flashcard
- [ ] Quiz trắc nghiệm, gồm quiz tổng hợp ngày 7
- [ ] Màn hội thoại để đóng vai
- [ ] Lưu tiến độ
- [ ] `manifest.json`, icon, thẻ meta cho iPhone
- [ ] `sw.js` để mở được khi không có mạng
- [ ] Đưa lên mạng, cài thử trên hai máy

### Giai đoạn 2: Phát âm

- [ ] Nút nghe, dùng giọng đọc của máy (Web Speech API, `speechSynthesis`, giọng tiếng Anh)

### Giai đoạn 3: Thông báo

- [ ] Tạo tài khoản OneSignal (tôi tự tạo), kiểm tra giới hạn gói miễn phí
- [ ] Gắn mã và nút bật thông báo
- [ ] Hẹn nhắc hằng ngày (gợi ý 20:00)
- Điều kiện: iOS 16.4 trở lên, đã thêm app vào màn hình chính, người dùng bấm Cho phép.

### Để sau, nếu cần

Ôn lặp lại ngắt quãng, chuỗi ngày học, xem tiến độ của nhau (cần cơ sở dữ liệu, ví dụ Supabase).

## 8. Không làm ở bản đầu

Chấm phát âm, trò chuyện với AI, đăng nhập.

## 9. Kiểm tra trước khi coi là xong

- [ ] Chạy được trên Safari iPhone và khi mở từ màn hình chính
- [ ] Chữ và nút không bị che bởi tai thỏ hoặc thanh vuốt
- [ ] Đóng app mở lại vẫn còn tiến độ
- [ ] Mở được khi không có mạng (sau lần tải đầu)
- [ ] Mỗi câu quiz chỉ có một đáp án đúng

## 10. Cập nhật nội dung hằng tuần

Khi tôi muốn đổi câu hỏi, từ vựng hoặc ra tuần mới: đọc và làm theo [HUONG-DAN-CAP-NHAT.md](HUONG-DAN-CAP-NHAT.md). Với nội dung hằng tuần, tôi giao Claude tự soạn và tự rà, không cần chờ tôi duyệt (thay cho quy định duyệt nội dung ở mục 2).
