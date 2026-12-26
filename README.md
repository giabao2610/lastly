# Lastly

Trang web cá nhân để nhớ lần cuối làm những việc lâu lâu mới làm một lần (thay nhớt xe, vệ sinh máy lạnh, khám răng) và khi nào cần làm lại. HTML, CSS, JS thuần: không cần build, không có backend. Mở thẳng `index.html` là chạy.

## Cách dùng

- **Thêm việc:** ghi tên, ngày làm gần nhất, và bao lâu làm lại một lần. Có nút chọn nhanh việc gợi ý và ngày (hôm qua, tuần trước...). Để trống số thì chỉ nhớ ngày, không tính hạn.
- **Vừa làm xong:** bấm ✓, ngày hôm nay được ghi lại và kỳ mới bắt đầu.
- **Sửa hoặc xóa:** bấm vào một việc. Xóa nhầm thì bấm Hoàn tác.
- Việc gấp nhất nằm trên cùng, chia thành **Tới hạn**, **Sắp tới**, **Còn lâu** và **Chỉ nhớ ngày**. Sắp tới là khi còn một phần tư chu kỳ, nhiều nhất 14 ngày.
- Mỗi việc ghi hạn và còn (hay đã quá) bao lâu. Vạch bên dưới chạy đầy dần tới hạn, càng gần hạn màu càng đậm.

Trang không tự gửi thông báo, phải mở ra xem.

## Dữ liệu

Lưu trong `localStorage` của trình duyệt (khóa `lastly:v1`), không gửi đi đâu. Trên iPhone nên thêm trang vào màn hình chính, vì Safari có thể xóa dữ liệu của trang lâu không mở. Nút **Sao lưu** và **Khôi phục** ở cuối trang dùng tệp `.json`.

## Sửa code

`dates.js` là phần tính ngày, `app.js` là giao diện. Sau khi sửa `style.css`, `dates.js` hoặc `app.js` (cần Node 18 trở lên):

```bash
npm run version   # đổi mã ?v= trong index.html, để trình duyệt không ghép tệp mới với tệp cũ
npm test
```
