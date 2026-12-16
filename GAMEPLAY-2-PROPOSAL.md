# Gameplay 2.0 — Đề xuất thiết kế lại lõi thời gian thực
Ngày 16/12/2026. Trạng thái: thiết kế thử, chưa chốt/triển khai. Bổ sung DESIGN-BIBLE.md, không thay thế các quyết định đã chốt (một tiệm/tài khoản, reset có xác nhận, 300k vốn, 1 triệu nợ ngày 7, PNG/visual novel, kinh tế độc lập Boss Đại Chiến). Bản đang chạy: 0.5.3, deployment 325983 success.

## Mục tiêu
Khác pilot bán theo lượt không giới hạn thời gian: một đồng hồ active-time điều phối khách, giao nguyên liệu, máy sấy, đóng gói, giờ đóng cửa. Người chơi quản lý song song, có cơ hội cứu đơn và chịu hậu quả có lý. Độ khó không chỉ tăng số khách; tăng yêu cầu dự báo, vốn và năng lực. Hướng dẫn ngay bằng cảnh truyện, đơn đầu dưới 60 giây thao tác (không tính người chơi tự dừng đọc).

## Vòng ngày và các trạng thái
Title (poster, Chơi mới/tiếp, reset theo xác nhận chưa triển khai) -> story -> prep (định giá, mua nguyên liệu, chuẩn bị mẻ đầu) -> open -> story event (pause clock) -> open -> last call -> settle -> end story -> upgrade/debt -> next.
Đề xuất thời lượng thực: chuẩn bị khoảng 60–90 giây (không bắt buộc đồng hồ để học và lập kế hoạch), mở cửa 420 giây (7 phút), tối đa 45 giây phục vụ khách đã đến, tổng kết 30–60 giây; mục tiêu 8–10 phút chưa tính đọc truyện. Hết giờ không sinh thêm khách; khách còn chờ được phục vụ đến hết kiên nhẫn hoặc 45 giây. Không mất hàng vì đóng cửa; công việc đã trả phí giữ tiến độ, không phát sinh thành phẩm miễn phí.
Ca ngày đầu có hướng dẫn chuẩn bị 12 gói (6/3/3, 129k), không buộc người mới hiểu mọi menu. Trình tự tương tác: chạm khách -> đọc icon/số lượng -> chạm/drag món vào giỏ -> gửi Trúc đóng gói -> thanh toán sau 3 giây. Chạm máy sấy để chọn mẻ, chạm kệ kiểm tồn. Hướng dẫn xuất hiện theo ngữ cảnh.

## Thông số cân bằng v0
| Hạng mục | Mốc thử |
|---|---|
| Khách đầu | 5–8 giây sau mở cửa |
| Khoảng khách đến | 20–32s giai đoạn đầu, đợt đông có thể 8–15s |
| Tổng khách tuần 1 | 15,16,17,18,19,20,21 dự kiến, chưa tính uy tín/thị trường |
| Hàng chờ | 3 khách, mỗi khách timer riêng từ lúc vào hàng |
| Kiên nhẫn | ngày 1–2 50–70s; ngày 3–7 38–58s; kiểu vội 20–30s, khách mua nhiều 60–90s thử ở giai đoạn sau |
| Kho | 30 phần tính nguyên liệu, thành phẩm, hàng đang giao/sấy đã đặt chỗ |
| Máy sấy | 1 máy, một mẻ 1–5 phần, gà 20s/tim 30s/mix 40s |
| Giao nguyên liệu trong ca | 25s, tối đa một chuyến đang giao, phụ phí 1k/phần |
| Đóng gói | 3s, một đơn/lần, khóa hàng được đặt trước |
| Chi phí | như pilot: gà 6k+2k, tim 9k+3k, mix 12k+3k, phí ngày 35k |
| Giá tham chiếu | 15k/22k/28k, ngân sách ngẫu nhiên minh bạch theo nhóm khách |
| Lãi và mất uy tín | thanh toán thành công +1; hết kiên nhẫn -2; quay đi vì giá/hàng chờ đầy -1; combo/tip khi phục vụ liên tiếp |

Timer khách chạy ngay từ khi vào hàng chờ, không phải khi tới quầy. Khách chọn riêng, không buộc phục vụ FIFO nếu có đơn sẵn: nhãn ưu tiên và thanh xanh/vàng/đỏ. Mỗi đơn có id, arrivedAt, deadline, items, budget, price snapshot, trạng thái queued/packing/paid/left. Khách đến nếu hàng đầy thì rời đi; theo dõi thống kê khách bị mất. Giá vượt ngân sách: đề xuất mặc cả (chưa mô hình hóa); người chơi có thể giảm giá đơn trong giới hạn hoặc bỏ qua. Phục vụ sai: cảnh báo trước xác nhận hoặc giảm uy tín khi giao sai ở cấp cao; không trừ tiền vô lý.
Máy có idle/running/ready/maintenance; giữ raw/cost đang sản xuất trong WIP, khi chín ghi stock/cost đúng một lần. Trúc có idle/packing; hàng đặt chỗ không bán trùng. Đơn giao đã chấp nhận trong thời hạn sẽ hoàn tất sau 3s, không bỏ đi giữa lúc đóng gói. Sau ngày 7 nghiên cứu chất lượng, hạn bảo quản, độ bền, nhân sự; chưa đưa ngay vào tutorial.

## Trục độ khó
Ngày 1–2: hướng dẫn, khách chờ lâu, 1 máy, 3 món, không cháy hàng.
Ngày 3–7: khách đến dồn dập, giá nhập biến động nhẹ, lựa chọn Laiky/Mơ, Mun, KOL, mưa, nợ. Cảnh truyện có hậu quả thật; ví dụ mua tủ khóa giảm mất hàng (chi phí vốn), Mơ trông kho giảm năng lực hỗ trợ, khẩu phần riêng thêm phí ngày. Đây là proposal, chưa cân bằng xác suất. Không ép biến cố không thể cứu.
Ngày 8–15: thêm dòng món, kiểu khách và thiết bị, tăng năng lực theo nhu cầu; 16–30: nhân viên, bảo trì, chất lượng; 31–45: nhiều kênh/không gian; 46–60: thương hiệu và cạnh tranh. Độ khó phụ thuộc năng lực và uy tín có giới hạn; tránh vòng lặp nghèo càng nghèo. Cho nhánh trả góp/gia hạn/xe đẩy và Chơi mới rõ ràng; không mất tiến độ tự động.

## Logic đồng hồ và dữ liệu
Mỗi tài khoản có revision, day, phase, activeMs, queue, deliveries, oven, packing, stock/raw/WIP/allocatedCost, nextArrival, generatedIds, rng seed, cash/debt/rep, scene flags, ledger. Chỉ máy chủ có quyền sinh khách, tính deadline, hoàn thành mẻ, chuyển tiền. Client gửi intent + revision + transactionId; tick UI dự đoán dựa trên snapshot, không gửi kết quả tự tính. Server elapsed dựa trên thời gian máy chủ và lease phiên hiện diện, cập nhật từ heartbeat (đề xuất 2–3 giây), mỗi cập nhật nguyên tử; không nhận elapsed do client tự khai. Timer không chạy khi pause/cutscene/tab hidden/phiên rớt mạng; heartbeat stale không cộng thời gian offline (giới hạn khoảng chưa xác nhận tối đa một chu kỳ). Nhiều tab: một active lease, tab khác đọc/tiếp quản có xác nhận; retry cùng id, revision conflict resync. Tranh chấp đúng lúc hết giờ: xử lý deadline trước intent trừ khi giao đã chấp nhận trước deadline; thứ tự cố định completion->expiry->arrival->intent (packing đã khóa hàng được hoàn tất trước expiry). Reconnect không trừ tiền hoặc phục vụ hai lần.
Giờ game dừng khi cảnh truyện/explicit pause/thoát; mở menu kho, máy, sổ sách trong ca vẫn chạy. Tạm dừng khóa thao tác kinh doanh; không cho dùng pause để sản xuất. Bảng xếp hạng nếu có cần tính điểm active time và chống lợi dụng, quà thật chưa bật.
Khi đóng ca: đối soát tài sản - nợ = vốn ròng ban đầu + lợi nhuận tích lũy (có tính tài sản WIP/delivery). Giữ tiền mặt tối thiểu 80k khi trả nợ tuần đầu; nếu không đủ thì có nhánh trả góp, không tự reset.
Migration: không reset pilot 0.5.3; giữ tiền, nợ, kho, giá, truyện/choice, ngày, lịch sử. Nếu đang mở cửa giữa ca, bắt đầu timer với số đơn còn lại, không phạt thời gian trước cập nhật. Đề xuất làm trên bản thử độc lập, chỉ chuyển sau khi test.

## Mô phỏng cân bằng thử (không phải game live)
Mô hình thời gian rời rạc 1 giây, seed 42, 7 ngày, 126 lượt khách dự kiến, 420 giây mở + tối đa 45 giây cuối ca. Khách 1–2 phần (một số đơn thêm món), dự toán chi phí máy và giao, hàng chờ 3, bỏ khách khi quá deadline/giá vượt ngân sách/hàng đầy. Giả định người chơi mô phỏng tự ưu tiên đơn có đủ hàng và nhập/sấy khi cần; giá và mức tồn khác nhau. Kết quả:
| Kiểu | Giá | Phản ứng | Tồn đệm | Đơn thành công | Khách không phục vụ | Tiền sau trả nợ | Nợ còn |
|---|---|---|---|---|---:|---:|---:|---:|
| Chuẩn bị kỹ | 100% | 5s | 6/món | 126 | 0 | 810.000 | 0 |
| Bình thường | 105% làm tròn | 9s | 4/món | 121 | 5 | 932.500 | 0 |
| Bị động/giá cao | 120% làm tròn | 16s | 2/món, không dự báo | 37 | 89 | 80.000 | 245.000 |
Đây là một lần chạy với seed cố định, không đại diện người chơi thật. Chưa mô phỏng mặc cả, phụ thuộc lượng khách vào uy tín, sự kiện, bảo trì, chất lượng, thời gian học hay luồng vốn WIP chi tiết. Hai kiểu đầu còn dư nhiều tiền: cần tăng chi phí có lý hoặc giảm nhu cầu/margin, cân bằng trên nhiều seed và playtest; không tăng nợ tùy tiện. Kiểu bình thường lời hơn chuẩn bị kỹ vì giá cao hơn và ít tiền nằm ở tồn, là tradeoff hợp lý nhưng chưa chứng minh mức giá tối ưu. Không coi tiền cuối tuần là lợi nhuận.
## Thứ tự phát triển khi được chốt
1. Đồng hồ trung tâm + queue timer + deadline + pause/reconnect, test server trước UI.
2. Công việc song song (giao, sấy, đóng gói), kiểm tra kế toán/đồng thời/capacity.
3. Khách theo kiểu, định giá/mặc cả, nhịp khách & tutorial; chơi thử ngày 1–3.
4. Biến cố có hậu quả, nhánh nợ/phục hồi, cân bằng 7 ngày và UX/animation.
5. Nâng cấp, chương 8+, Seller Center, BXH sau khi lõi ổn.
Chưa triển khai bất cứ thay đổi runtime nào trong lượt thiết kế này. 

## Sức chứa khách — quyết định bổ sung của chủ dự án
Số khách có thể chờ đồng thời phụ thuộc số bàn ghế đã mua và đặt trong tiệm; mua thêm bàn ghế tạo vị trí chờ thực trên sân, không phải chỉ tăng chỉ số. Khởi đầu đề xuất 2 chỗ; mỗi bộ thêm 1–2 chỗ tùy loại, giới hạn theo mặt bằng. Khi hết chỗ khách mới không vào hàng chờ; khách ngồi có bong bóng món và thanh kiên nhẫn riêng. Tăng sức chứa không tự tăng nhu cầu thị trường hoặc kéo dài kiên nhẫn; nâng cấp quảng cáo, nước chờ, máy sấy, đóng gói là các trục riêng. Chi phí, số chỗ tối đa và lịch mở khóa cần cân bằng. Chưa triển khai runtime.

## 0.7.0 triển khai thử
Queue thật, ghế mua được và vị trí trên sân, đóng gói server, máy sấy/quầy/nước chờ nâng cấp. Giá thử theo đề xuất. Không đổi vốn nợ hay xóa save. Xem DESIGN-BIBLE mục 13 về giới hạn.
