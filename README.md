# Math Fight – đấu toán đối kháng (tivi + 2 điện thoại)

Tác giả: **ManhSimAds**

## Cách chơi
1. Máy tính nối tivi: bấm đúp **START-GAME.bat** (nếu Windows hỏi Firewall thì bấm *Allow access*). Trình duyệt mở `http://localhost:3000/tv`; bấm **F** để toàn màn hình.
2. Tivi hiện **mã QR**, **địa chỉ** và **mã phòng 4 chữ**. Hai học sinh quét mã QR (cùng Wi-Fi) rồi nhập tên, hoặc tự mở địa chỉ và nhập mã phòng. Nếu điện thoại không vào được, bấm "Đổi địa chỉ" trên tivi (chỉ hiện khi máy có nhiều mạng). Máy tính cũng vào được.
3. Cô chọn phép tính, độ khó, số câu, số giây rồi bấm **Bắt đầu đấu!**
4. Mỗi câu hỏi hiện trên tivi và điện thoại. **Ai nhập đúng trước** thì võ sĩ của bạn đó ra đòn, đối thủ mất máu. Nhập sai bị khóa 1,5 giây. Hết giờ không ai đúng thì không ai mất máu.
5. Hết máu (K.O.) hoặc hết số câu: ai còn nhiều HP hơn thắng. Đòn thứ 3 liên tiếp là "SIÊU ĐÒN" (chỉ khác hiệu ứng, sát thương như nhau).

Sát thương mỗi đòn = 100 ÷ (nửa số câu, làm tròn lên). Ví dụ 10 câu: 20 HP, thắng 5 câu là K.O.

## Luật khi chọn sai (cô chọn ở phòng chờ, mục "Khi chọn sai")
- **Chỉ bị khóa vài giây** (mặc định cho Toán): sai thì không bấm được tiếp 1,5 giây (Toán) / 2 giây (trắc nghiệm).
- **Mất nửa đòn + khóa** (mặc định khi chọn bộ câu hỏi trắc nghiệm): sai thì mất HP bằng nửa một đòn và bị khóa 2 giây. Không tự hạ gục mình: tối thiểu còn 1 HP, chỉ đối thủ mới K.O. được bạn. Câu hỏi vẫn mở cho người kia.
- **Đối thủ phản đòn**: sai là đối thủ ra đòn ngay, câu hỏi kết thúc (không tính điểm đúng cho người phản đòn).
Trắc nghiệm 4 đáp án nên đoán bừa có 25% trúng, luật "mất nửa đòn" làm đoán bừa không có lợi.

## Soạn câu hỏi trắc nghiệm (giáo viên)
- **Tải file lên:** trong trang soạn có nút **Tải file mẫu Excel** (hoặc CSV). Điền mỗi dòng 1 câu: Câu hỏi | A | B | C | D | đáp án đúng (A/B/C/D), lưu lại rồi **Tải file lên** (.xlsx, .csv, .txt). Dùng cho mọi môn. Dòng lỗi được báo rõ số dòng. File mẫu tạo bằng `node tools/make-template.mjs`.
- **Mỗi câu đúng 4 đáp án khác nhau, 1 đáp án đúng.**
- Trên tivi bấm link **Soạn câu hỏi trắc nghiệm** (hoặc mở `http://localhost:3000/teacher`).
- Tạo bộ câu hỏi: nhập câu hỏi, 2-4 đáp án (A-D), tích **Đúng** cho đáp án đúng, đặt giây mỗi câu. Có ô **Dán nhiều câu** (mỗi dòng: `câu hỏi | A | B | C | D | đáp án đúng`).
- Chỉ soạn được trên máy chạy trò chơi (học sinh vào bằng điện thoại không sửa được). Lưu tại `data/sets.json`.
- Ở phòng chờ trên tivi, chọn **Nội dung** = bộ câu hỏi đó. Học sinh chỉ bấm A/B/C/D. Thứ tự câu và đáp án được xáo trộn mỗi trận, chọn sai bị khóa 2 giây.
- Đã có sẵn bộ mẫu "Tiếng Anh cơ bản" (10 câu).

## Câu hay sai (giáo viên)
- Trên tivi bấm **Câu hay sai** (hoặc mở `http://localhost:3000/stats`): xem câu nào học sinh hay sai nhất, hay chọn nhầm đáp án nào.
- Không lưu tên học sinh, không tính câu trả lời của MÁY. Mỗi bạn chỉ tính sai một lần cho mỗi lượt hỏi. Lưu tại `data/stats.json`.

## Khi có sự cố
- Tải lại trang tivi hoặc điện thoại: tự vào lại trận đang đấu. Muốn bỏ trận bấm **Dừng trận**, muốn đổi mã phòng bấm **Phòng mới**.
- Khởi động lại máy chủ: tivi mở lại đúng mã phòng cũ, học sinh bấm **Vào phòng** để vào tiếp (trận dở bị mất).
- `data/sets.json` hỏng: game cất file hỏng thành `sets.hong-….json` và tự lấy lại từ `sets.backup.json` (bản ngay trước lần lưu cuối).
- Đáp án và thống kê chỉ xem được trên máy chạy trò chơi, bằng địa chỉ `localhost`.

## Nhân vật
8 võ sĩ: Ninja, Hồng, Robo, Mèo, Rồng, Trâu, Tí, Sao. Mỗi học sinh tự chọn khi vào phòng trên điện thoại; MÁY chọn ngẫu nhiên một nhân vật khác. Vẽ bằng SVG trong `public/fighter.js`, hoạt ảnh trong `public/fighter.css`. Thêm nhân vật thì thêm vào `CHARS` và sửa `AVATAR_COUNT` trong `server.js`.

## Chạy qua mạng khác Wi-Fi?
Hiện chạy trên mạng nội bộ (lớp học). Muốn chơi từ xa cần đưa máy chủ lên Cloudflare/Render (chưa làm).

## Kiểm tra
`npm test` (logic trận đấu, sao lưu, vào lại phòng, thống kê). `node test/shots.mjs <thư mục>` chụp ảnh màn hình tivi.

## Cấu trúc
`server.js` (phòng, câu hỏi, luật; giao tiếp SSE, không cần cài gói), `store.js` (đọc/ghi file an toàn), `stats.js` (đếm câu hay sai), `public/tv.*` (tivi), `public/play.*` (điện thoại), `public/fighter.js` (hình võ sĩ SVG), `public/stats.*` (trang câu hay sai), `public/qrcode.js` (thư viện tạo mã QR của Kazuhiko Arase, giấy phép MIT).

## 1 người chơi với MÁY, và câu nhập số

- Phòng chờ trên tivi, mục **Số người chơi**: chọn "1 người đấu với MÁY" (dễ / vừa / khó). Máy tự vào làm người chơi 2, tự trả lời (có thể sai) và bị phạt như người thật.
- File câu hỏi của giáo viên có thêm **câu nhập số**: để trống 4 cột đáp án, ghi một số nguyên (≥ 0) ở cột "Đáp án đúng". Có 2 dòng ví dụ trong file mẫu. Trình soạn có ô chọn "Nhập số" cho từng câu. Một bộ có thể trộn cả hai dạng.
- Tivi: bấm M để bật/tắt tiếng. Đếm ngược lớn ở 5 giây cuối mỗi câu.

## Giao diện

- `public/theme.css`: phông chữ, màu và logo dùng chung cho mọi trang. Đổi màu ở phần `:root`.
- `public/assets/`: sân đấu, cúp (SVG) và phông Bungee, Baloo 2 (giấy phép OFL, kèm trong thư mục). Mọi thứ nằm trên máy nên game chạy không cần Internet.
- `node tools/make-art.mjs`: vẽ lại sân đấu cho tivi, điện thoại và cúp. Võ sĩ vẽ trong `public/fighter.js`.

## Chạy online (Render, miễn phí)
1. Đưa mã lên GitHub, vào render.com → New → Blueprint (hoặc Web Service) → chọn kho này. File `render.yaml` đã cấu hình sẵn.
2. Ở Render, đặt biến môi trường **TEACHER_PASSWORD** = mật khẩu giáo viên (không đưa lên git).
3. Mở `https://<tên>.onrender.com/tv` trên tivi; học sinh quét mã QR. Trang soạn câu hỏi `/teacher` và `/stats` hỏi mật khẩu giáo viên.
- Gói miễn phí ngủ sau ~15 phút không dùng (lần mở đầu chờ 30-60 giây) và **xóa file khi khởi động lại**: bộ câu hỏi soạn online và thống kê sẽ mất. Muốn giữ bộ câu hỏi, soạn ở máy mình rồi commit `data/sets.json`.
