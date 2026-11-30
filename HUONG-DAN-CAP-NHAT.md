# Hướng dẫn cập nhật nội dung (dành cho Claude)

## Người dùng chỉ cần nói

- "Làm tuần mới" (có thể kèm chủ đề).
- "Đổi từ X ở ngày N" hoặc "Câu điền từ của X khó hiểu, sửa lại".
- "Thêm câu hỏi đáp về chủ đề Y".

Không bắt người dùng duyệt từng câu: họ đang học nên không đánh giá được tiếng Anh. Claude đóng vai giáo viên tiếng Anh (trình độ IELTS 9.0), tự soạn, tự rà, rồi báo ngắn gọn đã đổi gì.

## Nội dung nằm ở đâu

Chỉ sửa **`data/lessons.json`**. Không cần sửa code.
Các file `*-duyet.md` trên máy là bản nháp tuần 1, đã cũ, app không đọc và không đưa lên git.

```json
{
  "week": 1,
  "days": [
    {
      "day": 1,
      "topic": "Chào hỏi, giới thiệu (phần 1)",
      "words": [
        {
          "word": "goodbye",
          "ipa": "/ˌɡʊdˈbaɪ/",
          "meaning": "tạm biệt",
          "example": "Goodbye, see you soon.",
          "exampleVi": "Tạm biệt, hẹn sớm gặp lại.",
          "fill": "I'm leaving now. ___, see you next week!",
          "why": "Mình đi đây. Tạm biệt, hẹn gặp tuần sau!",
          "vi": "tạm biệt",
          "accept": ["tạm biệt", "chào tạm biệt"],
          "also": ["bye"]
        }
      ],
      "phrases": [{ "en": "...", "vi": "..." }]
    }
  ],
  "questions": [{ "day": 1, "q": "What's your name?", "sample": "My name is Nam." }]
}
```

| Trường | Dùng ở | Ghi chú |
|---|---|---|
| `word`, `ipa`, `meaning`, `example` | flashcard, danh sách, quiz, đáp án | IPA giọng Anh |
| `fill` | trang Điền từ | đúng một chỗ `___`, không lộ đáp án |
| `exampleVi` | đáp án trang dịch | tiếng Việt: dịch câu `example` |
| `why` | giải thích sau câu điền từ | tiếng Việt: dịch câu và manh mối |
| `vi` | đề trang Việt → Anh | không trùng giữa các từ |
| `accept` | đáp án trang Anh → Việt và ngày 7 | liệt kê đủ cách nói đúng, gồm cả hai kiểu bỏ dấu (khỏe, khoẻ; hóa, hoá) |
| `also` | đáp án phụ cho Điền từ và Việt → Anh | không bắt buộc; chỉ ghi từ thật sự đúng trong câu |

## Quy tắc soạn

1. Trình độ cơ bản, từ vựng và giao tiếp hằng ngày.
2. Tuần có 7 ngày: ngày 1–6 mỗi ngày **10 từ**, 3 câu giao tiếp. Ngày 7 để `words`, `phrases` rỗng.
3. 60 từ không trùng nhau.
4. Câu điền từ không có gợi ý tiếng Việt, nên ngữ cảnh phải đủ rõ để chỉ ra một đáp án. Thử thay các từ khác cùng ngày vào chỗ trống: nếu vẫn đúng thì viết lại hoặc thêm vào `also`.
5. Câu hỏi đáp: khoảng 4 câu mỗi ngày, dùng từ đã học, có câu trả lời mẫu.

## Làm tuần mới

1. Sao lưu `data/lessons.json` thành `data/tuan-<số cũ>.json`.
2. Hỏi người dùng đã học đến chủ đề nào. Gợi ý trong CLAUDE.md: thời gian và lịch hẹn, mua sắm, đi lại, gia đình và bạn bè, sở thích, cảm xúc và sức khỏe. Không lặp từ của các tuần trước (so với các file sao lưu).
3. Viết nội dung mới và **tăng `week` lên 1**. Quên bước này thì tiến độ tuần cũ lẫn sang tuần mới.
4. Chạy `node test.js`, phải ra `OK`.
5. Mở thử app (cấu hình `tienganh` trong `.claude/launch.json`), kiểm tra một ngày và ngày 7.
6. Đăng bản mới: commit và push lên GitHub (sau khi người dùng đồng ý). Netlify đã nối với kho thì tự đăng theo `netlify.toml`.

Khi tuần mới được đăng, tuần cũ không còn hiện trong app (chưa có chức năng chọn tuần).

## Sửa lẻ vài câu trong tuần đang học

Giữ nguyên `week`. Tiến độ lưu theo từ: đổi `word` thì người dùng phải làm lại từ đó; chỉ đổi câu hoặc đáp án thì tiến độ giữ nguyên.

## Luật tính tiến độ

- Ngày 1–6 hoàn thành khi đúng đủ 10/10 ở cả ba trang: Điền từ, Việt → Anh, Anh → Việt.
- Ngày 7 hoàn thành khi đúng đủ 60/60 ở trang Anh → Việt. Sau đó mở Hỏi đáp (không chấm, không tính tiến độ).
- Ngày sau bị khóa đến khi hoàn thành mọi ngày trước. Ngày đã mở học lại được. Đổi `word` ở ngày đã xong sẽ khóa lại các ngày sau cho đến khi làm đúng từ mới.
- Sai thì từ đó quay lại ở lượt sau. Không phân biệt hoa thường; tiếng Việt phải đúng dấu và khoảng cách.
- Quiz trắc nghiệm chỉ để luyện.
