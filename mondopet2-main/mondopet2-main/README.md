# MONDOPET 2.0

Bản khởi tạo mới, độc lập với website cũ.

## Đã có trong gói
- Giao diện cửa hàng responsive, phong cách kem – nâu – xanh ngọc.
- Danh mục, tìm kiếm, sản phẩm mẫu, chi tiết sản phẩm.
- Giỏ hàng lưu trên trình duyệt, điều chỉnh số lượng.
- Form thông tin nhận hàng và phương thức COD/chuyển khoản (hiện ở chế độ demo).
- Khung kết nối Supabase.
- Schema SQL ban đầu cho sản phẩm, biến thể, khách hàng, đơn hàng và quản trị.

## Chưa được coi là tính năng production
Đăng nhập OTP/mật khẩu bằng số điện thoại, đặt đơn thật, giữ/trừ tồn kho nguyên tử, QR ngân hàng động, phân quyền admin, vận chuyển, voucher, loyalty, khiếu nại, AI và tích hợp sàn cần backend/API, kiểm thử và cấu hình riêng. Form đặt hàng hiện không ghi đơn thật; không mở bán bằng bản demo.

## Cấu hình local
1. Cài Node.js bản LTS.
2. Giải nén gói.
3. Chạy `npm install`.
4. Sao chép `.env.example` thành `.env`.
5. Điền:
   - `VITE_SUPABASE_URL=https://yobtybzieabrjukfwopo.supabase.co`
   - `VITE_SUPABASE_ANON_KEY=` publishable key của project mới.
6. Chạy `npm run dev`.
7. Kiểm tra build bằng `npm run build`.

## Supabase
- Chỉ chạy `supabase/schema.sql` trong project mới `mondopet2`.
- Không dùng service_role key ở trình duyệt.
- Không bật public insert/update/delete cho orders/customers/stock.
- Cần bổ sung Edge Functions/RPC bảo mật trước khi nhận đơn thật.

## Netlify
- Build command: `npm run build`
- Publish directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

## GitHub
Repository mục tiêu: `mondopet2`. Không chứa bất kỳ mã nguồn nào từ repository cũ.


## Admin panel – catalog phase
- Footer link "Quản trị cửa hàng" opens the admin login.
- Auth uses Supabase Phone + Password.
- User must exist in Supabase Auth and have a row in `public.admin_users`.
- Create the first owner account in Supabase Auth (enable Phone provider and password sign-in as appropriate).
- After creating the owner Auth user, run this SQL in the NEW project's SQL Editor, replacing the UUID:
  ```sql
  insert into public.admin_users (id, display_name, role)
  values ('AUTH_USER_UUID_HERE', 'Chủ shop', 'owner');
  ```
- Then run the updated `supabase/schema.sql` in the NEW project.
- Product create/edit/hide uses RLS policies requiring an `admin_users` membership.
- Do not expose service-role keys. Never create admin membership from the public website.
