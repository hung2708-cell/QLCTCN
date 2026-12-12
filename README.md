# Sổ Chi Tiêu & Nhắc Việc Cá Nhân (PWA)

Ứng dụng Web App chuẩn **PWA (Progressive Web App)** quản lý chi tiêu cá nhân, nhắc việc thông minh và **Lịch Việt (Âm - Dương lịch UTC+7)**, tối ưu giao diện **Mobile-First**, đồng bộ thời gian thực qua **Firebase**.

## Tính năng chính
- **Sổ Chi Tiêu:** Nhập nhanh với bàn phím số lớn (Bottom Sheet), tự động định dạng VNĐ, phân loại Thu/Chi, Ví tiền, Danh mục có icon, cảnh báo vượt hạn mức tháng, biểu đồ tròn Recharts và tìm kiếm/lọc giao dịch.
- **Nhắc Việc Cá Nhân & Lịch Việt (UTC+7):**
  - Quy đổi Âm - Dương lịch Việt Nam offline (thuật toán Hồ Ngọc Đức), hiển thị song song trên tiêu đề, lịch sử giao dịch và **Lịch Vạn Niên** theo tháng.
  - Tự động nhắc ngày **Mùng 1** và **Rằm (15)** Âm lịch (hỗ trợ nhắc trước 1 ngày & chọn giờ thông báo qua Web Notification API).
  - Hỗ trợ lặp lại theo cả Dương lịch và **Âm lịch** (*Hàng tháng Âm lịch*, *Hàng năm Âm lịch*).
- **Bảo mật & Tài khoản:** Đăng nhập Email/Mật khẩu, Google 1 chạm, Quên mật khẩu, khóa ứng dụng bằng **Sinh trắc học (WebAuthn: Vân tay / Khuôn mặt)** kèm **mã PIN 4 số dự phòng** (tự động khóa sau 1 phút ẩn nền).
- **Đa giao diện & Offline:** Light/Dark Mode, 4 bộ màu chủ đạo, Firestore Offline Persistence (`persistentLocalCache`), xuất báo cáo Excel/CSV và sao lưu/khôi phục JSON.

## Cài đặt & Chạy thử
```bash
npm install
npm run dev
```

## Build Production
```bash
npm run build
```

> **Lưu ý:** Để dùng tính năng **Khóa sinh trắc học (WebAuthn)** và cài đặt **PWA** trên điện thoại Android/iOS, hãy deploy thư mục `dist` (hoặc kết nối repo GitHub này) lên nền tảng hỗ trợ **HTTPS** như Vercel, Netlify hoặc Firebase Hosting.
