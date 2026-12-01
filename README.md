# Đất Của Ai?

Cờ đất đai làng Việt cho 2 đến 6 người, chơi trên trình duyệt: một máy (có máy chơi cùng) hoặc online bằng phòng có mật khẩu.

Cơ chế dựa trên *The Landlord's Game* của Lizzie Magie: bằng sáng chế US 748,626 (1904) và US 1,509,312 (1924), đã thuộc phạm vi công cộng. Bản đồ, thẻ, giá tiền, hình vẽ, phần họp làng và cách dùng quỹ làng là làm mới.

## Một bàn cờ, hai bộ luật

- **Luật Chủ Đất**: tiền đất vào túi chủ đất, người giàu nhất thắng.
- **Luật Làng Chung**: tiền đất vào quỹ làng, quỹ dựng công trình chung rồi chia lại; có thể cả làng cùng thắng.
- **Họp làng**: bắt đầu bằng Luật Chủ Đất, người chơi bỏ phiếu đổi luật giữa ván.

Cuối ván có biểu đồ chênh lệch giàu nghèo qua từng lượt.

## Tệp

| Tệp | Việc |
|---|---|
| `engine.js` | Luật chơi và máy chơi, chạy được trong Node |
| `board3d.js` | Bàn cờ 3D (three.js) |
| `models.js` | Mô hình 3D đặt cạnh từng ô |
| `ui.js` | Giao diện, âm thanh |
| `net.js` | Phòng online, dùng `relay.js` và `vendor/peerjs-1.5.4.min.js` |
| `icons.js` | Bộ icon tự vẽ |
| `vendor/` | three.js 0.159.0 và PeerJS 1.5.4 (đều MIT) |
