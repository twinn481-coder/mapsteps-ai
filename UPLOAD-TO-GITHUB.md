# Tải MAPSTEPS AI lên GitHub

## Cách nhanh nhất: GitHub website

1. Đăng nhập GitHub và chọn **New repository**.
2. Đặt tên repository, ví dụ `mapsteps-ai`. Chọn **Private** nếu chưa muốn công khai mã nguồn.
3. Tạo repository trống; không chọn thêm README, `.gitignore` hoặc license vì dự án đã có sẵn.
4. Giải nén `MAPSTEPS-AI-github.zip` trên máy tính.
5. Mở repository vừa tạo, chọn **Add file → Upload files**.
6. Kéo các tệp và thư mục bên trong thư mục `MAPSTEPS-AI` đã giải nén vào trang tải lên. Đừng tải cả file ZIP như một tệp duy nhất.
7. Chờ tải xong, nhập nội dung commit, ví dụ `Initial MAPSTEPS AI upload`, rồi bấm **Commit changes**.
8. Địa chỉ trang GitHub sẽ có dạng `https://github.com/<ten-tai-khoan>/mapsteps-ai`.

## Nếu GitHub website không nhận nhiều tệp

Cài **GitHub Desktop**, chọn **Add an Existing Repository** hoặc **Create a New Repository**, trỏ đến thư mục dự án đã giải nén, rồi dùng **Publish repository**. Chọn Private hoặc Public trước khi xuất bản.

## Bảo mật trước khi tải

- Không tải `backend/.env`, `.env` thật, khóa AI, mật khẩu database, dữ liệu `backend/.data` hoặc thư mục `storage`.
- Các tệp `.env.example` chỉ là mẫu cấu hình; điền secret thật sau khi triển khai, không commit secret vào GitHub.
- `.gitignore` đã được thiết lập để loại các tệp môi trường, dữ liệu cục bộ, dependencies và kết quả kiểm thử phổ biến.
- Nếu từng vô tình đưa secret lên GitHub, xóa khỏi file là chưa đủ: cần thu hồi/đổi secret ngay.

## Lưu ý

Tệp ZIP này chứa mã nguồn và tài liệu, không chứa `node_modules` hoặc dữ liệu tài khoản. Sau khi tải dự án về, cài Node.js 20+ và làm theo hướng dẫn trong `README.md`.
