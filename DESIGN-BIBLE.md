# MONDOPET STORY — Tài liệu thiết kế chính
Cập nhật 16/12/2026. Đây là tài liệu theo dõi quyết định, không phải tuyên bố mọi chức năng đã hoàn thiện. Mọi thay đổi thiết kế cần đối chiếu tài liệu này trước khi sửa game.

## 1. Tầm nhìn đã chốt
Game mobile màn hình dọc, quản lý tiệm thú cưng 2D Pixel Art 16-bit, mang cảm giác game bán xôi/tiệm lẩu/Kairosoft; chơi vì thú vị, không phụ thuộc quà thật. Tên: MONDOPET — Tiệm nhỏ, nợ to! / MondoPet Story. Không làm website quản lý đội lốt game.
Thái (chủ Mơ) và Trúc (chủ Laiky) là người yêu, đồng sáng lập. Thái điềm tĩnh, vận hành/sửa máy; Trúc sắc sảo, bán hàng/tài chính. Laiky là Samoyed cái lông trắng, khăn xanh, háu ăn, lạc quan, báo đời; Mơ là mèo Anh Golden cái, nơ hồng, nhỏ hơn Laiky, kiêu và cà khịa. Tạo hình riêng, tham chiếu ảnh thật và phong cách mẫu, không sao chép cố định nhân vật mẫu.
Thoại tiếng Việt tự nhiên, hài láo lếu, bắt trend hợp ngữ cảnh, có tình cảm. Thái–Trúc xưng anh/em; Boss có thể xưng tao/mày, ông Thái/bà Trúc. Không lồng tiếng; chữ hiện dần, âm báo riêng, nhạc và SFX có bật tắt.

## 2. Màn hình mở đầu — quyết định mới nhất
Poster toàn màn hình, hình ảnh PNG riêng. Khách mới: Chơi mới; khách có tiến độ: Chơi tiếp và Chơi mới. Mỗi tài khoản một cửa tiệm duy nhất, không nhiều slot. Chơi tiếp đọc dữ liệu máy chủ.
Chơi mới với người đã chơi: hộp thoại xác nhận nêu rõ xóa toàn bộ tiến độ cửa tiệm cũ (tiền, nợ, kho, cấp, trang bị, nâng cấp, truyện, thành tựu/điểm riêng của lượt chơi); có nút hủy an toàn. Bắt đầu lại 300.000 xu, nợ 1.000.000 xu. Không xóa tài khoản, đơn thật, kho thật, voucher đã cấp, lượt quay, chuỗi lửa, Boss Đại Chiến. Không cho reset để nhận quà thật nhiều lần.
Cài đặt/đường về MondoPlay: đề xuất; bố cục poster, slogan, nhạc mở đầu và vị trí Album gia đình chưa chốt. Không triển khai trong lúc chủ dự án đang bàn.
Cần triển khai reset nguyên tử theo revision, chống thao tác đồng thời và xác nhận rõ; không reset ngầm khi mất mạng. Chính sách điểm BXH tuần và phần thưởng sau reset cần quyết định trước khi tích hợp quà thật.

## 3. Gameplay mục tiêu
Vòng chơi: nhập nguyên liệu -> chế biến/sấy -> định giá -> mở cửa -> nhận món khách gọi -> chạm/drag lấy hàng, phục vụ -> tổng kết tiền/kho/lãi -> trả nợ/nâng cấp -> chương tiếp theo.
Mục tiêu thiết kế trước đây: ca 8–12 phút, 60% tương tác bán trực tiếp, đơn đầu trong 60 giây. Có kiên nhẫn của khách, combo/tip, khách khác nhau, mặc cả, hàng chờ. Có pause/lưu, không phạt khi offline. Khởi đầu 300k vốn, 1 triệu nợ đến hạn sau ngày 7; nếu khó khăn có trả dần/gia hạn/phục hồi (xe đẩy là hướng phát triển, chưa có code). Không tự xóa dữ liệu khi thất bại; reset chỉ do khách xác nhận.
Ba sản phẩm ảo ban đầu: Vụn gà sấy, Tim gà sấy, Vụn sấy Mix. Kho 30 phần. Công thức, giá, chi phí và số khách hiện tại là thông số pilot, có thể cân bằng lại khi playtest.
Tiến trình hướng đến tiệm nhỏ -> petshop -> xưởng -> đế chế; nâng cấp phải thay đổi thế giới và thao tác, không chỉ tăng số.
Cốt truyện: ngày 1 khai trương, ngày 2 mặc cả, ngày 3 Laiky liên quan kho, ngày 4 rival Mun, ngày 5 influencer, ngày 6 mưa/máy, ngày 7 Bà Bảy đòi nợ. Các NPC: Bà Bảy, Chú Ba, Linh Boss, Mun mèo đen, Khoai chó lạc. Mục tiêu mở rộng sau tuần đầu (60 ngày là định hướng, chưa phải nội dung đã viết).

## 4. Đồ họa bắt buộc
Không SVG, CSS shapes hoặc emoji để vẽ nhân vật, vật phẩm, tiệm. PNG qua img, image-rendering: pixelated. Sân chơi 320x240, 4:3, tọa độ theo tỉ lệ; toàn trang khóa cuộn, tôn trọng safe area, cửa sổ nổi chỉ cuộn nội dung nếu cần.
Layer 1 nền, Layer 2 nhân vật/nội thất tự sắp thứ tự theo chân Y, Layer 3 tên/bong bóng món/icon. Tên và thoại phải đọc rõ, không chồng nhau hoặc che nhân vật. HUD, khay ba món có kho, giá, nút +/-; thanh đáy Nhập hàng, Chế biến, Định giá, Sổ sách viền pixel 2–3px, bóng cứng.
Tên ảnh chuẩn: bg_shop.png, char_thai.png, char_truc.png, char_hanh.png, char_laiky.png, char_mo.png, item_ga_say.png, item_tim_say.png, item_mix.png, mach_say.png, quay_tinh_tien.png, ke_hang.png, icon_coin.png, icon_heart.png. Sprite thay thế ở assets/. 12 PNG trước đây đã cài riêng làm fallback. Sprite nhiều khung, đi bốn hướng/làm việc/biểu cảm, NPC tự sinh hoạt, nhạc thích ứng là mục tiêu chưa đạt.

## 5. Dữ liệu và hệ sinh thái
Một site mondopet.shopping, route /?mondostory=1, plugin riêng, giữ Boss Đại Chiến nguyên vẹn. Dùng chung tài khoản/avatar/team theo định hướng, không chung tiền, kho, lượt, điểm, thưởng. Không pay-to-win. Seller Center cần cấu hình kinh tế, thoại/trend, nhiệm vụ/sự kiện, mỹ phẩm; BXH tuần điều kiện công bằng, quà thật do chủ shop cấu hình, chống lạm dụng reset. Chưa phát hành công khai.
Máy chủ là nguồn dữ liệu chính; kiểm tra phiên đăng nhập/nonce, revision, giao dịch tiền/kho; giữ khả năng tiếp tục sau lỗi mạng. Không xóa dữ liệu cũ ngoài thao tác khách xác nhận hoặc yêu cầu rõ của chủ dự án.

## 6. Hiện trạng xác minh
16/12/2026: WordPress deployment 325966 của 0.5.1 báo success. Pilot giới hạn quản trị viên. Code có nhập/chế biến/bán/định giá, khởi đầu nhanh, trả nợ, lưu tiến độ, sprite PNG, hàng chờ cơ bản, cảnh truyện tự kích hoạt đầu/giữa/cuối ca; 7 chương, 21 cảnh, 96 lời thoại và 20 phương án lựa chọn. Kiểm tra logic JS và mô phỏng server đã được bổ sung; chưa xác nhận E2E tài khoản thật trên Safari iPhone. Chưa có poster/menu mới/reset. Chưa có game loop thời gian thực hoàn chỉnh, sprite animation đa khung, nâng cấp, chương 8+, Seller Center chuyên sâu, cân bằng BXH/quà. Không gọi pilot là sản phẩm hoàn chỉnh.

## 7. Quy trình làm việc
Trợ lý chịu trách nhiệm duy trì tài liệu này, rà lại quyết định trước mỗi thay đổi, tự xử lý chi tiết kỹ thuật. Chủ dự án chỉ cần chọn phương án ở điểm ảnh hưởng trải nghiệm/quyền lợi và phản hồi khi chơi. Khi đang bàn: không sửa gameplay hoặc triển khai. Khi chốt build: sửa thực tế, kiểm thử và nêu rõ điều đã xác minh, chưa xác minh, lỗi còn lại. Không lặp câu hỏi đã có câu trả lời; không thay đổi thiết kế đã chốt ngầm. Nếu phát hiện mâu thuẫn, nêu một điểm cần quyết định. Không bắt chủ dự án nhớ danh sách chức năng.

## 8. Pixel-perfect render (16/12/2026)
0.5.2: stage and sprite sizes align to integer multiples of native pixels in physical device pixels (DPR), with absolute snapped coordinates and no fractional sprite transforms. Extremely small viewports use a fit fallback rather than crop. Text stays responsive. Portrait and product icon sizes also use device-grid integer scaling where possible. Existing PNG art unchanged; any softness baked into source PNG requires new assets. No gameplay or story changes.

## 9. Phong cách cảnh truyện 0.5.3
Nền tối đặc, chân dung pixel art ở góc dưới trái/phải theo người nói, không che thoại; 13 PNG biểu cảm tách riêng từ bộ tạo hình đã có. Nhịp chữ và âm báo theo nhân vật; cue shock/punch/surprise rung khung thoại ngắn một lần, không rung lúc tâm sự. Có nút tắt âm/rung trong cảnh và tôn trọng reduced motion. Rung vật lý chỉ nếu thiết bị/trình duyệt hỗ trợ. Cốt truyện kinh doanh và tiến độ giữ nguyên. Tiếp tục nâng chất lượng hình ảnh, trải nghiệm và hài kịch có nhịp; chưa có chân dung riêng cho mọi NPC.

## 10. Quy tắc tên nhân vật và hội thoại
Theo chỉ đạo chủ dự án 16/12/2026: hạn chế hiển thị tên trong gameplay thường. Không gắn tên cố định trên đầu Thái, Trúc, Boss hoặc NPC; nhận diện qua sprite và hành động. Trên đầu khách chỉ ưu tiên thanh kiên nhẫn nhỏ và bong bóng icon món/số lượng, trạng thái đóng gói nếu cần. Tương tác có thể hiện tên ngắn khi thực sự cần phân biệt, không che cảnh. Khi kích hoạt cốt truyện, tên người đang nói phải nổi bật cùng chân dung góc màn hình và khung thoại tương phản cao trên nền tối; nhân vật đổi theo lượt thoại, rung có chủ đích, không chồng lên chữ. Đây là quy tắc bắt buộc cho lần build giao diện mới, chưa thay đổi runtime.

## 11. Đồ họa V2 — 0.5.4
Gói độc lập 26 PNG; nền tiệm 640x480, 4 nhân vật chính, 8 NPC/bé gái, vật dụng, khung chợ/xưởng/nâng cấp tiệm. 3 icon thành phẩm hiện tại tái dùng ảnh cũ, phóng nearest-neighbor, không coi là vẽ mới. 7 NPC mới luân phiên vào đơn hàng (bé gái chưa độc lập mua hàng), tên không gắn trên sân; vùng chạm vẫn giữ, bong bóng đơn hàng neo trên đầu khách đang phục vụ. Chợ và xưởng là màn hình toàn khung riêng với ảnh nền và thao tác mua/chế biến hiện có; chưa là bản đồ đi lại. Không đổi kinh tế, lưu tiến độ, đồng hồ hay logic sản xuất. Cầm, thú cưng NPC, chủ nhà Bà Bảy, rig và walk cycle, portrait mới còn thiếu asset đạt chuẩn. Tài nguyên concept sai tên/giống không dùng. 

## 12. Motion engine 0.6.0
Theo yêu cầu mới: không dùng rig xương; stage 4:3, tọa độ phần trăm (chân), z-index theo Y, căn DPR, waypoint cửa (50%,85%) và quầy (45%,60%), lật mặt ngang. Sprite sheet ngang 4 frame PNG với steps(4,end), fallback ảnh tĩnh nhún khi thiếu file. Bong bóng emote 24px, nghĩ/sốt ruột/mồ hôi theo thời gian hiển thị, tim và tiền khi server xác nhận bán. Đây chưa phải thời gian kiên nhẫn làm khách tự bỏ đi. Máy sấy có mẻ thật, tối đa 5 phần tạm thời, thời lượng theo số lượng, server giữ nguyên liệu/chi phí, thu hàng đúng một lần khi hết giờ; máy sấy dùng thời gian máy chủ nên hoàn tất cả khi offline/cốt truyện (không phạt); đây là ngoại lệ pilot, cần đồng hồ active-time thống nhất cho Gameplay 2.0. Gói khai trương 12 phần vẫn tức thì để không chặn tutorial. Chưa thêm nâng cấp và đóng gói thời gian thực. Tên file tại assets/README.md; sheet mới cần vẽ, không giả mạo 4 frame.

## 13. 0.7.0 — Bàn ghế, khách đồng thời và đầu tư
Sức chứa 2/3/5/8/12, giá 80k/250k/600k/1,5m; ghế PNG và vị trí riêng. Khách đến 5–8s, deadline riêng, server tick active-time, tự đóng gói sau đủ món, giữ hàng và giá vốn, chỉ ghi doanh thu khi xong. Nâng cấp máy, quầy và nước chờ; 80k vốn dự phòng. Mẻ sấy mới dùng thời gian rút ngắn đã nghiên cứu; mẻ cũ giữ deadline. Đồng hồ khách dừng truyện/pause/kết nối cũ; máy sấy vẫn dùng giờ máy chủ như 0.6.0. Giữ hạn mức khách/ngày cũ, chưa ca cố định 3–5 phút. Ghế dùng sprite ghế đẩu, chưa đủ bộ bàn/mặt bằng từng cấp; 12 chỗ cần playtest bố cục. Đầu tư vốn lưu riêng. Chưa multi-tab lease hoặc kiểm thử tải thực.

## 14. 0.7.1 — Chương mở đầu và luồng vào game
Màn hình chính trước gameplay, dùng nền PNG cửa tiệm hiện có tạm thời (chưa có poster riêng hoàn chỉnh). Chơi mới -> chương 0 gồm 21 câu thoại/ba nhịp (ở nhà, thuê tiệm, sáng khai trương) -> chương 1 có hướng dẫn đi chợ/sấy/định giá/chạm món/đóng gói và mục tiêu nợ. Bà Bảy cho ghi nợ vốn khởi nghiệp là chi tiết hư cấu mới, không đổi số tiền. Chơi tiếp giữ save cũ; có xem lại mở đầu không ghi dữ liệu. Reset chỉ khi xác nhận riêng, revision tăng liên tục; chỉ thay state game, không đụng dữ liệu thương mại/Boss Đại Chiến. Chương 2–7 thêm dẫn nối mạch, chưa viết chương 8+. Lưu hoàn thành chương 0, không lưu từng câu đang đọc. Nền cảnh mở đầu chuyển tông tối, chưa có tranh nhà/mặt bằng/portrait Bà Bảy riêng. Đồng hồ khách không chạy trong title hoặc xem lại; máy sấy theo thời gian máy chủ như bản trước.
