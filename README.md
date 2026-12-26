# Lastly

Trang web cá nhân để nhớ lần cuối làm những việc lâu lâu mới làm một lần (thay nhớt xe, vệ sinh máy lạnh, khám răng) và khi nào cần làm lại. HTML, CSS, JS thuần: không cần build, không có backend. Mở thẳng `index.html` là chạy.

## Cách dùng

- **Thêm việc:** ghi tên, ngày làm gần nhất, và bao lâu làm lại một lần. Để trống số thì chỉ nhớ ngày, không tính hạn.
- **Vừa làm xong:** bấm ✓, ngày hôm nay được ghi lại và kỳ mới bắt đầu.
- **Sửa hoặc xóa:** bấm vào tên việc.
- Việc gấp nhất nằm trên cùng. Vạch dưới mỗi việc chạy đầy dần tới hạn, đến hạn thì đổi màu mận.

Trang không tự gửi thông báo, phải mở ra xem.

## Dữ liệu

Lưu trong `localStorage` của trình duyệt (khóa `lastly:v1`), không gửi đi đâu. Trên iPhone nên thêm trang vào màn hình chính, vì Safari có thể xóa dữ liệu của trang lâu không mở. Nút **Sao lưu** và **Khôi phục** ở cuối trang dùng tệp `.json`.

## Sửa code

`dates.js` là phần tính ngày, `app.js` là giao diện. Sau khi sửa `style.css`, `dates.js` hoặc `app.js` (cần Node 18 trở lên):

```bash
npm run version   # đổi mã ?v= trong index.html, để trình duyệt không ghép tệp mới với tệp cũ
npm test
```
