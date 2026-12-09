# MONDOPET 2.0 — Hướng dẫn triển khai

Đây là repository độc lập `mondopet2`, không trộn mã nguồn website cũ.

## Trạng thái
- Có giao diện cửa hàng, giỏ hàng demo và quản trị danh mục sản phẩm.
- Chưa đủ điều kiện nhận đơn thật: checkout hiện là demo; cần hoàn thiện backend/RPC bảo mật, kiểm thử tồn kho và đơn hàng trước khi mở bán.
- Không chứa Supabase service-role key. Chỉ dùng publishable/anon key ở frontend.

## Chạy local
1. Cài Node.js LTS.
2. Chạy `npm install`.
3. Sao chép `.env.example` thành `.env`.
4. Điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`.
5. Chạy `npm run dev`; kiểm tra production bằng `npm run build`.

## Supabase
- Chỉ chạy `supabase/schema.sql` trong project Supabase mới dành cho MondoPet 2.0.
- Tạo tài khoản chủ shop trong Supabase Auth, sau đó thêm UUID vào `public.admin_users` theo hướng dẫn trong README.
- Không bật quyền ghi công khai cho đơn hàng/khách hàng/tồn kho.
- Không đưa service-role key vào GitHub hoặc Netlify frontend.

## Netlify
- Build command: `npm run build`
- Publish directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

## Cảnh báo
Không mở bán bằng bản demo hiện tại. Cần hoàn thiện và kiểm thử luồng đặt đơn thật trước khi nhận thanh toán/đơn hàng.
