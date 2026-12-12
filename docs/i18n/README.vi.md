<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p>Công cụ di động trên Windows cho <strong>Google Antigravity</strong>: 18 gói dịch giao diện, chỉ số phiên và hạn mức mô hình, thanh trượt mức suy luận, thanh trạng thái nổi, quản lý mức dùng và lưu trữ phiên cục bộ, chuyển đổi tài khoản Google và mô hình ChatGPT hoặc dịch vụ tương thích OpenAI. Cửa sổ cài đặt hỗ trợ 19 ngôn ngữ.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Tải bản ổn định mới nhất cho Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Các bản phát hành trên GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Đã kiểm tra với Antigravity 2.40.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Giấy phép MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <strong>Tiếng Việt</strong> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Tính năng chính

- **18 gói dịch giao diện, không can thiệp trò chuyện** — Dịch cài đặt, điều khiển trò chuyện, menu mô hình, menu gốc và hộp thoại thoát trong khi giữ nguyên câu lệnh và lịch sử hội thoại của bạn.
- **Chỉ số phiên và hạn mức mô hình** *(tùy chọn)* — Thêm chỉ báo thích ứng cạnh bộ chọn mô hình cùng bảng chi tiết ngữ cảnh, tốc độ phát trực tiếp và tổng thể, tỷ lệ trúng bộ nhớ đệm, thời gian đến token đầu tiên và giờ đặt lại.
- **Thanh trượt mức suy luận** *(tùy chọn)* — Tích hợp thanh trượt dạng viên thuốc ngay trong menu chọn mô hình cho các mô hình hỗ trợ chọn mức suy luận.
- **Thanh trạng thái nổi** *(tùy chọn)* — Hiển thị thanh nhỏ gọn luôn ở trên cùng khi Antigravity chạy nền cho các cuộc trò chuyện đang chạy, chờ xác nhận, đã xong và gặp lỗi; nhấp để mở thẳng cuộc trò chuyện, thu gọn thành viên thuốc mini hoặc tùy chỉnh độ mờ, ghim trên cùng, hiện khi đang dùng và âm báo ngay trên thanh.
- **Khôi phục ngữ cảnh sau khi nén** *(tùy chọn)* — Đăng ký hook `PreInvocation` gốc của Antigravity để tự động khôi phục mục tiêu chính và ngữ cảnh tệp đang mở sau khi nén hội thoại dài (có hiệu lực ngay mà không cần vá ứng dụng).
- **Mức dùng phiên và quản lý phiên cục bộ** *(tích hợp sẵn, chỉ đọc)* — Xem tổng số token, tỷ lệ trúng bộ nhớ đệm, biểu đồ nhiệt hoạt động và xu hướng hằng ngày trong **Mức dùng phiên**, hoặc tìm kiếm toàn văn, nhóm theo dự án, đọc hội thoại (hỗ trợ thu gọn khối suy nghĩ và ẩn nhanh công cụ), đánh dấu kèm ghi chú, xuất Markdown và dọn dẹp cuộc trò chuyện cũ vào Thùng rác trong **Quản lý phiên**.
- **Nhà cung cấp và mô hình** *(tùy chọn)* — Chuyển đổi tài khoản Google dùng chung lịch sử cục bộ kèm huy hiệu gói đăng ký (`FREE` / `PRO` / `ULTRA`) và hạn mức còn lại ngay trong Regravity; sử dụng mô hình gói ChatGPT (gồm Chế độ nhanh) hoặc dịch vụ tùy chỉnh tương thích OpenAI ngay trong khung chat và làm mô hình thực thi Orchestrator.
- **Kiểm tra mạng** *(tích hợp, chạy khi bấm)* — Tự động nhận diện proxy hệ thống/môi trường và card TUN, kiểm tra đầu ra IPv4/IPv6 và lệch khu vực, kiểm tra dịch vụ AI (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub và dịch vụ tùy chỉnh) hoặc kiểm tra đầy đủ kèm phát trực tuyến, cùng đo tốc độ và sao chép báo cáo ẩn danh.
- **Tùy chọn độc lập và hoàn nguyên nguyên bản** — Mỗi tính năng hoạt động độc lập và tương thích với giao diện tiếng Anh gốc; đóng công cụ sau khi áp dụng và khôi phục bản chính thức bất cứ lúc nào từ bản sao lưu sạch.

## Bắt đầu

Chọn ngôn ngữ cho Regravity ở góc dưới bên trái thanh bên; ngay phía trên có công tắc **Ẩn thông tin tài khoản** để che thông tin nhạy cảm trên mọi màn hình khi chụp ảnh, còn **Cài đặt** cho phép chuyển **Giao diện** giữa **Hệ thống**, **Sáng** và **Tối**.

1. Mở `regravity.exe`. Nếu công cụ nhận nhầm vị trí, nhấn **Thay đổi vị trí** và chọn thư mục chứa `Antigravity.exe`.
2. Trong **Ngôn ngữ**, chọn **Tiếng Việt** (hoặc giữ **English** nếu chỉ muốn dùng các tính năng bổ sung).
3. Mở **Tính năng** ở thanh bên trái để bật **Chỉ số phiên**, **Thanh trượt mức suy luận**, **Thanh trạng thái nổi** hoặc **Khôi phục ngữ cảnh sau khi nén**.
4. Lưu công việc, thoát Antigravity rồi nhấn **Áp dụng thay đổi**. Khi Antigravity mở lại, bạn có thể đóng Regravity.

> [!WARNING]
> **Buộc thoát và thử lại** sẽ ngắt các phiên đang chạy. Hãy thoát Antigravity theo cách thông thường để tránh mất thay đổi chưa lưu.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Cửa sổ cài đặt bằng tiếng Trung, Antigravity 2.37.0"></a>
</p>

## Chỉ số phiên và mức suy luận

Khi có đủ chỗ, chỉ báo bên cạnh bộ chọn mô hình sẽ mở rộng để hiện hạn mức của mô hình đang dùng và tốc độ phát trực tiếp. Di chuột lên chỉ báo để xem hạn mức Google còn lại theo nhóm mô hình, rồi di chuột lên tỷ lệ phần trăm để xem giờ đặt lại theo múi giờ địa phương. Sau khi gọi mô hình, mỗi bảng hiển thị lượng ngữ cảnh đã dùng, tốc độ phát trực tiếp, tốc độ tổng thể tính cả token suy luận, tỷ lệ trúng bộ nhớ đệm và thời gian đến token đầu tiên. Nhấp vào chỉ báo để ghim hoặc đóng bảng. Nút ở đầu bảng chuyển giữa **Tự mở rộng** và **Chỉ vòng tròn**.

<p align="center">
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="Hạn mức mô hình trước tin nhắn đầu tiên"></a>
</p>

Với mô hình hỗ trợ điều chỉnh mức suy luận, thanh trượt xuất hiện ngay phía trên **Xem mức sử dụng** trong menu mô hình. Kéo đến mức mong muốn rồi thả để áp dụng.

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="Mức suy luận cao trong menu mô hình"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="Mức suy luận cao nhất trong menu mô hình"></a>
</p>

## Cập nhật và khôi phục

- Nếu bản cập nhật Regravity thay đổi bản dịch hoặc tính năng bổ sung, nhấn **Áp dụng lại** để áp dụng các thay đổi. Nếu bản dịch hoặc tính năng bổ sung biến mất sau khi cập nhật Antigravity, hãy kiểm tra phiên bản được hỗ trợ rồi áp dụng lại cài đặt. Lưu ý rằng tính năng chuyển đổi tài khoản Google và mô hình bên ngoài có thể tạm thời không khả dụng trên phiên bản Antigravity mới hơn cho đến khi có bản cập nhật Regravity tương ứng — hãy tạm hoãn cập nhật Antigravity nếu bạn phụ thuộc vào chúng.
- Dấu chấm xanh trên mục **Cài đặt** ở thanh bên trái báo có bản phát hành mới; mở ra để xem ghi chú cập nhật và cập nhật trực tiếp. Bạn có thể bật/tắt kiểm tra tự động trong **Cài đặt** và luôn có nút **Kiểm tra các bản cập nhật** thủ công. Nếu không thể cập nhật trong ứng dụng, hãy tải [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), thoát Regravity rồi thay tệp thực thi cũ. Cài đặt hiện tại sẽ được giữ lại.
- Để khôi phục bản gốc chính thức, hãy thoát Antigravity, mở **Cài đặt** ở thanh bên trái, nhấn **Khôi phục bản gốc** rồi xác nhận.

> [!IMPORTANT]
> Hãy giữ tệp `resources/app.asar.clean-backup` được tạo khi áp dụng lần đầu.

### Thanh trạng thái nổi

Bật **Thanh trạng thái nổi** trong mục **Tính năng** ở thanh bên trái và áp dụng thay đổi:

- **Theo dõi hoạt động nền trong nháy mắt** — Khi Antigravity không ở tiêu điểm, một cửa sổ nổi nhỏ gọn hiển thị các cuộc trò chuyện đang chạy, chờ xác nhận, đã xong và gặp lỗi theo từng hàng hai dòng kèm biểu tượng trạng thái, bộ đếm thời gian và thẻ không gian làm việc. Nhấp vào một hàng để khôi phục Antigravity và chuyển thẳng đến cuộc trò chuyện đó.
- **Thu gọn thành viên thuốc mini, dọn dẹp và tự ẩn thông minh** — Thu gọn thanh thành viên thuốc mini hiện số lượng theo từng trạng thái, kéo để di chuyển vị trí (khi thay đổi kích thước sẽ tự neo theo cạnh màn hình gần nhất) và ẩn từng hàng đã hoàn tất hoặc xóa tất cả cùng lúc. Khi đóng thanh, thanh sẽ ẩn đi cho đến khi có cuộc trò chuyện khác cần xác nhận, hoàn tất hoặc gặp lỗi.
- **Ngăn cài đặt trực tiếp** — Nhấp vào biểu tượng bánh răng trên thanh để chỉnh **Độ mờ** (55%–100%, tự khôi phục 100% khi di chuột vào lúc đóng ngăn), **Luôn ở trên cùng**, **Hiện cả khi đang dùng Antigravity** và **Âm báo**.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="Thanh trạng thái nổi ở chế độ sáng với viên thuốc mini thu gọn và chế độ tối mở ngăn cài đặt trực tiếp">
  </a>
  <br>
  <sub>Thanh trạng thái nổi ở chế độ sáng (thẻ mở rộng và viên thuốc mini) và chế độ tối với ngăn cài đặt trực tiếp đang mở.</sub>
</p>

### Khôi phục ngữ cảnh sau khi nén

Bật hoặc tắt **Khôi phục ngữ cảnh sau khi nén** trong Regravity sẽ có hiệu lực ngay lập tức — không cần nhấn **Áp dụng thay đổi** hay khởi động lại Antigravity:

- **Hook không xâm lấn và tự chọn môi trường chạy** — Tự động chọn môi trường sẵn có theo thứ tự `Node.js → Python 3 → PowerShell`, ghi tệp script hỗ trợ và gộp mục `regravity-compact-rehydrate` (`PreInvocation`) vào `~/.gemini/config/hooks.json` mà vẫn giữ nguyên các hook tùy chỉnh khác. Tắt công tắc sẽ gỡ bỏ cả mục cấu hình lẫn tệp script (**Khôi phục bản gốc** chỉ khôi phục tệp ứng dụng, không sửa `hooks.json`).
- **Chỉ chèn một lần cho mỗi lần nén mới** — Các lượt bình thường trả về `{}` ngay với chi phí rất nhỏ. Chỉ khi phát hiện sự kiện nén ngữ cảnh mới trong nhật ký hội thoại, hook mới chèn một lần bản tóm tắt gọn (yêu cầu ban đầu cùng các yêu cầu gần đây, tệp vừa sửa và vừa xem, các thao tác chính gần đây) và bỏ qua các lần nén cũ trước khi bật.
- **Tự ẩn thông tin nhạy cảm và tùy chọn bật** — Tự động che các khóa/token phổ biến (Bearer token, API key, khóa riêng…) trước khi chèn và giới hạn dung lượng (mặc định 16 KB). Bạn có thể để tắt nếu cơ chế nén mặc định đã đủ ổn; chỉ cần bật khi hội thoại dài hay quên ràng buộc ban đầu hoặc phải tìm lại tệp.

### Nhà cung cấp và mô hình

> [!IMPORTANT]
> **Chuyển đổi tài khoản Google** và **tích hợp mô hình bên ngoài** yêu cầu bản dựng Antigravity đã được kiểm chứng (hiện là **2.40.0** trên Windows x64). Sau khi Antigravity phát hành bản cập nhật mới, hai tính năng này có thể tạm thời không khả dụng cho đến khi có bản phát hành Regravity tương ứng (bản dịch và các tính năng bổ sung khác thường không bị ảnh hưởng). Nếu bạn phụ thuộc vào chúng, hãy tạm hoãn cập nhật Antigravity cho đến khi Regravity hỗ trợ phiên bản mới.

Mở **Tài khoản Google** hoặc **Nhà cung cấp và mô hình** ở thanh bên trái của Regravity và bật tính năng cho Antigravity 2.40.0 trên Windows x64:

- **Tài khoản Google và gói ChatGPT** — Đăng nhập Google trong Antigravity rồi chọn **Lưu tài khoản hiện tại** trong Regravity. Để thêm tài khoản Google khác, chọn **Thêm tài khoản Google** để sao lưu tài khoản hiện tại và khởi động lại Antigravity vào màn hình đăng nhập, sau đó đăng nhập tại đó; Regravity tự động lưu tài khoản mới. Các tài khoản đã lưu hiển thị huy hiệu gói đăng ký (`FREE`, `PRO`, `ULTRA`) cùng hạn mức còn lại theo nhóm mô hình và giờ đặt lại để bạn kiểm tra trước khi nhấn **Chuyển và khởi động lại**. Với ChatGPT, đăng nhập bằng trình duyệt mặc định hoặc sao chép liên kết sang trình duyệt khác trên máy; mọi tài khoản Google dùng chung dự án và lịch sử trò chuyện cục bộ. Chọn các mô hình ChatGPT trong **Mô hình** và áp dụng một lần để chuyển đổi trong khung chat. Nếu tài khoản Google có quyền Orchestrator, bật tùy chọn thực thi Orchestrator trước khi áp dụng để Neon lập kế hoạch và GPT thực thi.
- **Dịch vụ tùy chỉnh tương thích OpenAI** — Trong **Nhà cung cấp → Dịch vụ tùy chỉnh**, nhập tên và URL gốc API, chỉ nhập khóa API nếu dịch vụ yêu cầu xác thực (có thể để trống nếu không cần xác thực), chọn **Chat Completions** (mặc định) hoặc **Responses** (cổng cục bộ như Magpie hỗ trợ `http://127.0.0.1:3425/v1`). Lấy danh sách hoặc thêm ID mô hình thủ công, chọn nhiều mô hình, nhấn **Kiểm tra mục đã chọn** để kiểm tra hàng loạt trò chuyện và gọi công cụ rồi áp dụng một lần; trong **Cài đặt mô hình** có thể sửa tên hiển thị, kiểm tra từng mô hình hoặc đặt cửa sổ ngữ cảnh (mặc định 8.192 token nếu không khai báo). Nếu có quyền Orchestrator, bạn cũng có thể bật riêng tùy chọn dùng mô hình từ dịch vụ tùy chỉnh làm mô hình thực thi và kiểm tra cửa sổ ngữ cảnh trong **Cài đặt mô hình**.
- **Công tắc độc lập, Chế độ nhanh và ẩn thông tin** — ChatGPT và từng dịch vụ tùy chỉnh có công tắc riêng. Dịch vụ mới mặc định tắt và chuyển sang trạng thái chờ sau khi chọn mô hình đầu tiên; nhấn **Áp dụng và khởi động lại** để kích hoạt, hoặc **Hủy thay đổi** để bỏ các thay đổi đang chờ. Tắt đi sẽ ẩn mô hình nhưng giữ lại tài khoản, khóa, lựa chọn và thiết lập mô hình thực thi Orchestrator. Với mô hình ChatGPT hỗ trợ, nhấn biểu tượng tia sét cạnh tên để bật/tắt **Chế độ nhanh** (tiêu tốn nhiều hạn mức gói đăng ký hơn; lưu theo tài khoản và mô hình, độc lập với mức suy luận). Dùng công tắc **Ẩn thông tin tài khoản** ở cuối thanh bên trái để che đường dẫn cài đặt, tài khoản, URL dịch vụ, mức dùng phiên, phiên trò chuyện và nhật ký trên toàn ứng dụng.
- **Định tuyến dữ liệu, chuyển tài khoản và dọn dẹp** — Khi dùng mô hình thuê bao hoặc dịch vụ tùy chỉnh, lịch sử trò chuyện, mã liên quan và kết quả công cụ được gửi tới OpenAI hoặc dịch vụ đã chọn bằng tài khoản/khóa tương ứng. Chuyển tài khoản ChatGPT sẽ hỏi xác nhận và áp dụng ngay không cần khởi động lại (kết quả công cụ đang chạy vẫn trả về tài khoản đã yêu cầu), trong khi chuyển tài khoản Google dùng **Chuyển và khởi động lại**. Tắt tính năng hoặc khôi phục bản gốc vẫn giữ mục cục bộ: xóa ChatGPT trong Regravity để ngắt kết nối. Xóa tài khoản Google đã lưu sẽ xóa bản sao cục bộ trong Regravity; đăng xuất trong Antigravity để kết thúc phiên Google hiện tại.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="Danh sách tài khoản Google đã lưu với huy hiệu gói ULTRA, PRO, FREE và thanh hạn mức theo nhóm mô hình"></a>
  <br>
  <sub>Tài khoản Google đã lưu kèm huy hiệu gói đăng ký và tổng quan hạn mức theo nhóm mô hình (đã bật ẩn thông tin tài khoản).</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Công tắc nhà cung cấp khi đã ẩn thông tin tài khoản"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Chọn nhiều mô hình để trò chuyện"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Menu chọn mô hình trò chuyện và thanh điều chỉnh mức suy luận"></a><br>
        <sub>Menu chọn mô hình trò chuyện và thanh điều chỉnh mức suy luận</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Chú giải chế độ nhanh của GPT-6.2 Sol hiển thị tốc độ gấp đôi và mức sử dụng hạn mức cao hơn"></a><br>
        <sub>Chú giải chế độ nhanh của GPT-6.2 Sol hiển thị tốc độ gấp đôi và mức sử dụng hạn mức cao hơn</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Cài đặt Orchestrator: Gemini 4 Neon lập kế hoạch, GPT-6.2 Sol thực thi"></a><br>
        <sub>Cài đặt Orchestrator: Gemini 4 Neon lập kế hoạch, GPT-6.2 Sol thực thi</sub>
      </p>
    </td>
  </tr>
</table>

### Mức dùng phiên và quản lý phiên cục bộ

Cả hai mục này đều tích hợp sẵn trong Regravity và đọc dữ liệu Antigravity cục bộ ở chế độ chỉ đọc — không cần vá ứng dụng hay khởi động lại:

- **Mức dùng phiên** — Quét cơ sở dữ liệu hội thoại cục bộ để tổng hợp tổng số token, tỷ lệ trúng bộ nhớ đệm, biểu đồ nhiệt hoạt động, xu hướng hằng ngày và phân tích theo mô hình lẫn không gian làm việc.
- **Quản lý phiên** — Tìm kiếm toàn văn trên tiêu đề, tin nhắn và mã nguồn; lọc theo không gian làm việc và sắp xếp (gần đây nhất, cũ nhất, nhóm theo dự án, dung lượng, số tin nhắn); trình đọc hội thoại có khối suy nghĩ thu gọn được, tự gom các bước gọi công cụ liên tiếp và công tắc **Hiện công cụ** (cũng áp dụng khi sao chép hoặc xuất `.md`); đánh dấu từng tin nhắn hoặc cả phiên kèm ghi chú tìm kiếm được; và dọn dẹp từng phiên hoặc hàng loạt vào Thùng rác Windows.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Bảng điều khiển mức dùng phiên với tổng số token, biểu đồ nhiệt hoạt động và xu hướng hằng ngày"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Kho lưu trữ phiên cục bộ ở chế độ tối với dấu trang, khối suy nghĩ và công tắc hiện công cụ"></a>
  <br>
  <sub>Bảng điều khiển mức dùng phiên (chế độ sáng) và trình đọc quản lý phiên cục bộ (chế độ tối).</sub>
</p>

## PowerShell

Chạy các lệnh trong thư mục chứa `regravity.exe`.

Các lệnh bật hoặc tắt nhà cung cấp cũng chuyển giao diện Antigravity sang tiếng Anh. Để giữ tiếng Việt, hãy thay `en` bằng `vi`.

| Thao tác | Lệnh |
| --- | --- |
| Liệt kê ngôn ngữ | `.\regravity.exe locales` |
| Áp dụng tiếng Việt | `.\regravity.exe apply --locale vi` |
| Tiếng Anh và chỉ số phiên | `.\regravity.exe apply --locale en --session-metrics` |
| Tiếng Anh và thanh trượt mức suy luận | `.\regravity.exe apply --locale en --effort-slider` |
| Tiếng Anh và thanh trạng thái nổi | `.\regravity.exe apply --locale en --floating-hud` |
| Bật nhà cung cấp và mô hình | `.\regravity.exe apply --locale en --account-models` |
| Tắt nhà cung cấp và mô hình | `.\regravity.exe apply --locale en --account-models=false` |
| Bật khôi phục ngữ cảnh sau khi nén | `.\regravity.exe rehydrate --enable` |
| Tắt khôi phục ngữ cảnh sau khi nén | `.\regravity.exe rehydrate --disable` |
| Xuất chẩn đoán đã ẩn thông tin cá nhân (JSON) | `.\regravity.exe doctor` |
| Xem trạng thái | `.\regravity.exe status` |
| Khôi phục bản gốc | `.\regravity.exe restore` |
| Xem mọi tùy chọn | `.\regravity.exe --help` |

Để biên dịch từ mã nguồn trên Windows, cần PowerShell 7, Go 1.26.3+ và Wails v2 CLI. Chạy `.\build.ps1 -Target gui` trong thư mục dự án. Tệp kết quả nằm ở `build/bin/regravity.exe`.

Nếu công cụ báo thiếu WebView2 khi khởi động, hãy cài [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) rồi mở lại công cụ.

## Giấy phép

Regravity là công cụ độc lập do cộng đồng duy trì, không trực thuộc hay được Google hoặc Antigravity xác nhận. Google Antigravity và các nhãn hiệu liên quan thuộc về chủ sở hữu tương ứng. Công cụ dành cho mục đích cá nhân và học tập; hãy tuân thủ điều khoản sử dụng của phần mềm liên quan.

[Giấy phép MIT](../../LICENSE)
