<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity cất cánh; Regravity đưa mọi thứ trở lại ngôn ngữ và quyền kiểm soát của bạn.</em></p>
  <p><strong>Chuyển đổi mô hình trong Google Antigravity, tiếp tục công việc từ Codex / Claude Code / Cursor / OpenCode và giữ lại các quyết định quan trọng xuyên suốt các cuộc trò chuyện.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Tải bản Regravity mới nhất cho Windows x64"></a>
    <a href="#plugin-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Plugin Antigravity đa nền tảng không cần vá ứng dụng"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Các bản phát hành trên GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Đã kiểm tra với Antigravity App 2.43.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Giấy phép MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <strong>Tiếng Việt</strong> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Bắt đầu nhanh](#bắt-đầu-nhanh) · [Điều khiển trò chuyện](#điều-khiển-trò-chuyện) · [Tài khoản và mô hình](#tài-khoản-và-mô-hình) · [Phiên và mạng](#phiên-và-mạng) · [Plugin](#plugin-antigravity) · [Cập nhật và khôi phục](#cập-nhật-và-khôi-phục)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#tài-khoản-và-mô-hình">Chọn Gemini, ChatGPT hoặc Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Menu chọn mô hình trò chuyện và thanh trượt mức suy luận"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#plugin-antigravity">Tiếp tục phiên Codex ngay trong Antigravity</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Tiếp tục phiên Codex trong Antigravity với bản tóm tắt bàn giao"></a><br>
      <strong><a href="#điều-khiển-trò-chuyện">Chỉ mang các mục đã ghim sang cuộc trò chuyện mới</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Bảng ghim tin nhắn trong chat với chế độ Luôn chèn/Lượt tới 1x, ghim tùy chỉnh và Chat mới kèm ghim"></a>
    </td>
  </tr>
</table>

## Bắt đầu nhanh

Chọn cách cài đặt phù hợp với nền tảng của bạn — cả hai cùng dùng chung dữ liệu ghim và ghi chú cục bộ, và phối hợp gọn gàng trên Windows:

| Cách dùng | Nền tảng | Phù hợp nhất cho |
| --- | --- | --- |
| **[Plugin không vá ứng dụng](#plugin-antigravity)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Tiếp tục phiên Codex / Claude Code / Cursor / OpenCode, xem phiên và ghi chú cục bộ, phân tích mức dùng, kiểm tra mạng, hook hỗ trợ ghi nhớ & an toàn cùng công cụ gọi trong chat — bền vững qua các bản cập nhật mà không chỉnh sửa ứng dụng. |
| **[Ứng dụng Windows (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 ngôn ngữ giao diện, vòng hạn mức, thanh trượt mức suy luận, ghim tin nhắn trong chat, thanh trạng thái nổi, chuyển nhiều tài khoản Google, ChatGPT/nhà cung cấp tùy chỉnh và điều phối mô hình trực tiếp. |
| **Ứng dụng + Plugin đồng hành** *(Khuyên dùng trên Windows)* | Windows x64 | Đầy đủ tiện ích Windows cộng thêm quyền truy cập trực tiếp bằng Skill + MCP vào ghim và ghi chú ngay trong chat, tự động tránh trùng lặp hook. |

**Trên Windows (`regravity.exe`)**: [Tải regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) và chạy trực tiếp:

1. **Kiểm tra thư mục cài đặt.** Nếu Antigravity nằm ở đường dẫn tùy chỉnh, nhấn **Thay đổi vị trí**.
2. Mở **Tính năng**. Nút **Bật tất cả** chỉ áp dụng cho **Mô hình và phiên**. Trong **Tùy chọn giao diện**, chọn con trỏ chuột hoặc giữ mặc định của hệ thống. Chọn ngôn ngữ trong **Bản dịch nâng cao** để bật tính năng này. Với 15 ngôn ngữ tích hợp sẵn, Regravity bổ sung bản dịch cho menu, khay hệ thống, hộp thoại và các phần còn thiếu, đồng thời chỉnh lại câu chữ khi ngôn ngữ khớp với Antigravity. Với `ar`, `bg`, `hu`, hãy giữ Antigravity ở **English**. Các lớp phủ vẫn theo ngôn ngữ giao diện hiện tại khi tắt bản dịch. Nội dung nhập và lịch sử trò chuyện không thay đổi.
3. Thoát hẳn Antigravity, kể cả ở khay hệ thống, rồi nhấn **Áp dụng và khởi động lại**. Khi Antigravity mở lại, bạn có thể đóng Regravity. Các thiết lập trong **Có hiệu lực ngay** không cần khởi động lại.

**Tiếp tục công việc từ công cụ lập trình khác (mọi nền tảng)**: Cài đặt [plugin không vá ứng dụng](#plugin-antigravity), bật **Phiên bên ngoài** trong **Tính năng**, rồi mở mục **Bên ngoài** để duyệt ở chế độ chỉ đọc các phiên cục bộ từ Codex, Claude Code, Cursor hoặc OpenCode. Nhấn **Đính kèm vào chat** (hoặc mở **`•••`** để chọn **Sao chép để tiếp tục** / **Chat mới** / **Xuất**; môi trường không hỗ trợ đính kèm sẽ hiển thị trực tiếp nút **Sao chép để tiếp tục**) để mang bản tóm tắt bàn giao gọn gàng vào Antigravity.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Các tính năng được nhóm theo yêu cầu khởi động lại, bản dịch nâng cao và con trỏ chuột"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Bảng chỉ số phiên và hạn mức mô hình còn lại mở phía trên vòng tròn cạnh bộ chọn mô hình"></a>
</p>

<p align="center"><sub>Cửa sổ cài đặt trên Antigravity 2.43.0 · Chỉ số phiên và vòng hạn mức mô hình</sub></p>

## Điều khiển trò chuyện

Giữ hạn mức, mức suy luận, các quyết định quan trọng và tác vụ nền luôn trong tầm tay khi trò chuyện. Bật các mục này trong phần **Tính năng** của `regravity.exe`:

| Tính năng | Cách sử dụng |
| --- | --- |
| **Chỉ số phiên** | Di chuột vào vòng tròn cạnh bộ chọn mô hình để xem hạn mức 5 giờ/theo tuần, giờ đặt lại, mức dùng ngữ cảnh, tốc độ và tỷ lệ trúng bộ nhớ đệm. |
| **Thanh trượt mức suy luận** | Mở bộ chọn mô hình và kéo thanh trượt để chuyển trực tiếp các mức suy luận được hỗ trợ. |
| **Ghim tin nhắn trong chat** | Nhấn biểu tượng ghim trên bất kỳ tin nhắn nào (hoặc bôi đen một đoạn) để ghim lên thanh nhảy bên trái; mở bảng ghim để nhảy tới đúng đoạn văn, nhấn `+` để tạo ghim tùy chỉnh, nhấn **Chèn** một lần cho **Lượt tới 1×** hoặc nhấn thêm lần nữa cho **Luôn chèn**, hay nhấn **Chat mới kèm ghim** để chỉ mang các mục đã ghim đi tiếp. |
| **Thanh trạng thái nổi** | Giữ một thanh gọn luôn hiển thị trên cùng khi làm việc ở cửa sổ khác; nhấn vào bất kỳ tác vụ hay yêu cầu chờ duyệt nào để quay thẳng về đúng cuộc trò chuyện đó. |
| **Hỗ trợ ghi nhớ sau nén** | Hoạt động ngay không cần khởi động lại: sau khi hội thoại dài được nén, tự động khôi phục mục tiêu gần đây, các bước đang làm và quy tắc đã ghim ở lượt kế tiếp. |
| **Rào chắn an toàn** | Hoạt động ngay không cần khởi động lại: hỏi xác nhận trước khi chạy lệnh terminal nguy hiểm hoặc truy cập `.env` và khóa riêng tư. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Thanh trạng thái nổi ở chế độ sáng với viên thuốc mini thu gọn và chế độ tối mở ngăn cài đặt trực tiếp"></a>

## Tài khoản và mô hình

Quản lý nhiều tài khoản Google, kết nối gói ChatGPT hoặc các API tương thích OpenAI/Anthropic, và thiết lập dự phòng tự động hay phân luồng tiết kiệm từ một giao diện duy nhất.

> [!IMPORTANT]
> Các tính năng chỉnh sửa ứng dụng (dịch giao diện, lớp phủ chat, chuyển tài khoản và mô hình ngoài) nhắm tới bản dựng Windows đã xác minh — hiện là **Antigravity 2.43.0**. Các chế độ xem chỉ đọc và plugin vẫn hoạt động bình thường qua các bản cập nhật ứng dụng.

- **Tài khoản Google**: Đăng nhập trong Antigravity, rồi nhấn **Lưu tài khoản hiện tại** trong **Tài khoản Google**. Lưu nhiều tài khoản để so sánh hạn mức trực tiếp song song và chuyển nhanh bằng **Chuyển và khởi động lại** mà không mất dự án hay lịch sử cục bộ.
- **ChatGPT & dịch vụ tùy chỉnh**: Trong **Nhà cung cấp và mô hình**, đăng nhập ChatGPT, quét cổng mô hình nội bộ hoặc thêm điểm cuối tương thích OpenAI/Anthropic. Chọn mô hình trực tiếp trong danh sách, kiểm tra kết nối, bật/tắt **Fast mode** và tùy chọn bật chạy trong Orchestrator.
- **Điều phối mô hình**: Trong **Điều phối mô hình**, bật **Tự động dự phòng chat chính** để tự động chuyển sang mô hình dự phòng khi gặp giới hạn tốc độ hoặc lỗi, và **Phân luồng tác vụ phụ tiết kiệm** để chuyển các lượt tìm hiểu chỉ đọc hay tạo tiêu đề/tóm tắt sang mô hình nhẹ hơn. Thay đổi lưu tức thì mà không cần khởi động lại Antigravity.
- **Ẩn thông tin riêng tư**: Bật **Ẩn thông tin tài khoản** ở góc dưới bên trái trước khi chụp màn hình để che đường dẫn, tài khoản, địa chỉ dịch vụ và nhật ký.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Danh sách tài khoản Google đã lưu với huy hiệu ULTRA, PRO, FREE và vòng hạn mức theo nhóm mô hình"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Công tắc nhà cung cấp và chọn mô hình trực tiếp khi đã ẩn thông tin tài khoản"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Bảng điều phối mô hình với chuỗi dự phòng tự động, phân luồng tác vụ phụ và hoạt động trực tiếp"></a>
</p>

<p align="center"><sub>Điều phối mô hình: tự động dự phòng chat chính và phân luồng tác vụ phụ tiết kiệm (hiệu lực ngay không cần khởi động lại)</sub></p>

<details>
<summary>Ảnh chụp Fast mode và bộ chọn mô hình Orchestrator</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Chú giải chế độ nhanh của GPT-6.2 Sol: tốc độ 2× và mức dùng cao hơn"></a><br>
        <sub>Chú giải chế độ nhanh cho GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Cài đặt Orchestrator: Gemini 4 Neon lập kế hoạch và GPT-6.2 Sol thực thi"></a><br>
        <sub>Orchestrator: Gemini 4 Neon lập kế hoạch, GPT-6.2 Sol thực thi</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Phiên và mạng

Các công cụ này hoạt động mà không cần vá Antigravity — ngay trong `regravity.exe` hoặc trực tiếp bên trong Antigravity qua plugin bên dưới.

- **Phiên trò chuyện**: Tìm kiếm toàn văn hội thoại cục bộ, bật/tắt khối suy nghĩ và công cụ, sao chép tóm tắt bàn giao, xuất Markdown hoặc chuyển an toàn các phiên cũ vào Thùng rác của hệ điều hành.
- **Ghi chú cục bộ**: Chuyển sang trang con **Ghi chú** để tạo, tìm kiếm, chỉnh sửa và sao chép các ghi chú Markdown tái sử dụng (kèm dấu thời gian, phiên nguồn và dự án), chuyển mọi mục ghim thành ghi chú trong một cú nhấp (**Lưu thành ghi chú**) và để Antigravity đọc hoặc lưu ghi chú ngay trong chat qua Regravity Skill.
- **Mức dùng phiên**: Kiểm tra tổng số token, tỷ lệ trúng bộ nhớ đệm, chi phí API ước tính, biểu đồ nhiệt hoạt động hằng ngày, phân tách theo mô hình/không gian làm việc và cảnh báo sức khỏe bộ nhớ đệm.
- **Kiểm tra mạng**: Kiểm tra định tuyến proxy/TUN, thông tin đầu ra **IPv4 / IPv6** (khu vực, ISP, ASN) và khả năng kết nối với Antigravity cùng các dịch vụ AI. So sánh địa chỉ đầu ra của ChatGPT, Claude và Cloudflare, kiểm tra rò rỉ **UDP/STUN và DNS/ECS thượng nguồn** khi cần, đo tốc độ và sao chép báo cáo đã ẩn dữ liệu nhạy cảm. Khi chỉ định proxy, hệ thống bỏ qua phép thử DNS hệ thống và UDP. Phép thử STUN qua IPv4 tùy chọn có thể làm lộ địa chỉ IP công cộng và không kiểm tra WebRTC của trình duyệt. Nếu không có phản hồi thì chưa thể kết luận.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Kho lưu trữ phiên cục bộ ở chế độ tối với dấu trang, thẻ Ghi chú, khối suy nghĩ và công tắc lệnh gọi công cụ"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Trang Ghi chú cục bộ ở chế độ tối với tìm kiếm, thẻ dự án/phiên, Markdown và thao tác sao chép/mở phiên"></a>
</p>

<p align="center"><sub>Kho lưu trữ phiên và Ghi chú cục bộ độc lập (chuyển ghim thành ghi chú chỉ với một cú nhấp và truy cập qua Skill)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Tổng số token, xu hướng hằng ngày và mức dùng theo mô hình"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Kiểm tra mạng hiển thị proxy và vùng IPv4/IPv6 đã che, đo tốc độ và trạng thái kết nối dịch vụ AI"></a>
</p>

<p align="center"><sub>Phân tích mức dùng phiên · Kiểm tra mạng và đo tốc độ</sub></p>

## Plugin Antigravity

- **Trên Windows dùng `regravity.exe`**: Đây là **cầu nối Skill + MCP** giúp Antigravity tìm kiếm, đọc và cập nhật trực tiếp các **ghim hội thoại** (kể cả ghim không chèn tự động) và **ghi chú cục bộ** ngay trong chat. Hãy bật **Plugin đồng hành Regravity (Skill + MCP)** trong **Tính năng** (hoặc nhấn **Cài đặt Skill & MCP** trong **Phiên → Ghi chú**). Các tệp plugin chưa bị sửa sẽ tự động đồng bộ khi Regravity cập nhật, còn mọi chỉnh sửa cục bộ của bạn được giữ nguyên cho đến khi bạn chọn ghi đè (kèm sao lưu vào Thùng rác).
- **Trên macOS / Linux / cài đặt không vá ứng dụng** (**Antigravity 2.39+** và **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md) hoạt động độc lập như phiên bản đầy đủ không cần vá ứng dụng (thanh bên 5 thẻ + hook nền + Skill/MCP). Tải `regravity-plugin-v<version>.zip` từ [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) và giải nén vào thư mục plugin của Antigravity, hoặc dán câu lệnh bên dưới vào bất kỳ khung chat Antigravity nào để tự động cài đặt hoặc cập nhật:

```text
Hãy cài đặt (hoặc cập nhật) plugin Regravity giúp tôi: kiểm tra máy đã có Node.js 22.5+, chỉ tải thư mục plugins/regravity từ https://github.com/wadewu-ml/regravity vào thư mục plugin toàn cục của Antigravity (~/.gemini/config/plugins/regravity trên macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity trên Windows), dọn tệp tạm và không sửa thủ công ~/.gemini/config/config.json. Xác nhận plugin cùng máy chủ MCP regravity_studio đã sẵn sàng rồi gửi tôi liên kết [Regravity](customization://regravity).
```

Sau khi bật, bạn có thể yêu cầu Antigravity ngay trong chat: *"Tìm thiết kế xác thực trong ghi chú cục bộ của tôi"*, *"Lưu quyết định này thành ghi chú cục bộ"*, *"Ghim quy tắc này vào phiên hiện tại"* hoặc *"Kiểm tra kết nối mạng tới các dịch vụ AI"*. Xem **[Hướng dẫn Plugin Regravity](../../plugins/regravity/README.md)** để biết cách cài thủ công và bảng so sánh tính năng.

## Cập nhật và khôi phục

- **Cập nhật**: Kiểm tra mục **Cài đặt** khi có chấm xanh, hoặc thay thế tệp `regravity.exe`. Sau khi Antigravity cập nhật, mở lại Regravity để khôi phục ngôn ngữ và tính năng chỉ với một cú nhấp.
- **Khôi phục**: Thoát Antigravity và chọn **Cài đặt → Khôi phục bản gốc** (giữ nguyên tệp `resources/app.asar.clean-backup`). Các hook hiệu lực tức thì và plugin đồng hành đều có thể tắt độc lập trong **Tính năng**.

<details>
<summary>Lệnh CLI, biên dịch từ mã nguồn và khắc phục sự cố</summary>

Bỏ qua `--locale` để giữ thiết lập dịch hiện tại. Dùng `--locale en` để theo ngôn ngữ của Antigravity hoặc chọn gói trong danh sách do `.\regravity.exe locales` hiển thị.

| Tác vụ | Lệnh |
| --- | --- |
| Liệt kê ngôn ngữ | `.\regravity.exe locales` |
| Áp dụng tiếng Việt | `.\regravity.exe apply --locale vi` |
| Áp dụng tiện ích khung chat | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Bật / tắt mô hình | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook hỗ trợ ghi nhớ | `.\regravity.exe rehydrate --enable` / `--disable` |
| Plugin đồng hành | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Trạng thái / chẩn đoán / khôi phục | `.\regravity.exe status` / `doctor` / `restore` |

- **Biên dịch từ mã nguồn** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.
- **Thiếu WebView2 khi khởi động**: Cài đặt [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) rồi mở lại `regravity.exe`.

</details>

---

## Miễn trừ trách nhiệm

1. Đây là dự án không chính thức do cộng đồng duy trì và không liên kết, được bảo trợ hay ủy quyền bởi Google hoặc Antigravity.
2. Google Antigravity và các nhãn hiệu liên quan thuộc quyền sở hữu của chủ sở hữu tương ứng.
3. Công cụ này được cung cấp cho mục đích cá nhân và học tập. Vui lòng đảm bảo tuân thủ các điều khoản dịch vụ của phần mềm liên quan.

[Giấy phép MIT](../../LICENSE) · [Ghi nhận đóng góp dịch thuật và giấy phép](../../assets/patches/TRANSLATION-NOTICES.txt)
