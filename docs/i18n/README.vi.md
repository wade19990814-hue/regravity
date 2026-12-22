<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Đổi mô hình trong Google Antigravity, tiếp tục công việc từ công cụ khác và giữ lại các quyết định quan trọng khi mở cuộc trò chuyện mới.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Tải bản Regravity mới nhất cho Windows x64"></a>
    <a href="#plugin-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Các bản phát hành trên GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Đã kiểm tra với Antigravity App 2.42.0">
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
      <strong><a href="#plugin-antigravity">Sao chép tóm tắt từ Codex sang cuộc trò chuyện mới</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Sao chép tóm tắt từ Codex sang cuộc trò chuyện mới"></a><br>
      <strong><a href="#điều-khiển-trò-chuyện">Mở cuộc trò chuyện chỉ với nội dung đã ghim</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Bảng ghim tin nhắn trong chat với chế độ Luôn chèn/Lượt tới 1x, ghim tùy chỉnh và Chat mới kèm ghim"></a>
    </td>
  </tr>
</table>

## Bắt đầu nhanh

Regravity có hai dạng hoạt động độc lập hoặc song song với nhau:
- **[Plugin Antigravity](#plugin-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — chạy trực tiếp bên trong Antigravity mà không chỉnh sửa ứng dụng, nên vẫn tiếp tục hoạt động qua các bản cập nhật.
- **`regravity.exe` (Windows x64)** — cửa sổ thiết lập chạy trực tiếp để dịch giao diện, thêm tiện ích khung chat, chuyển tài khoản Google, kết nối mô hình ngoài và xem phiên/mạng. Áp dụng xong có thể đóng lại.

[Tải regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) và chạy trực tiếp (hỗ trợ 19 ngôn ngữ thiết lập ở menu góc dưới bên trái):

1. **Xác nhận thư mục cài đặt.** Nhấn **Thay đổi vị trí** nếu bạn cài Antigravity ở thư mục tùy chỉnh.
2. **Chọn ngôn ngữ và tính năng.** Chọn một ngôn ngữ trong **Ngôn ngữ** (hoặc giữ tiếng Anh) và bật các tùy chọn bạn muốn trong **Tính năng**. Bản dịch chỉ đổi chữ trên giao diện, không bao giờ đụng tới câu lệnh hay lịch sử trò chuyện.
3. **Thoát Antigravity và áp dụng.** Lưu công việc, thoát hẳn Antigravity rồi nhấn **Áp dụng thay đổi**. Khi Antigravity mở lại, bạn có thể đóng Regravity.

> [!WARNING]
> Nếu Antigravity thu nhỏ vào khay hệ thống khi đóng, hãy thoát hẳn từ khay trước. **Buộc thoát và thử lại** có thể ngắt phiên đang chạy và làm mất nội dung chưa lưu.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Cửa sổ cài đặt Regravity hiển thị Antigravity v2.42.0, thanh điều hướng bên trái và tiếng Trung giản thể đã chọn"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Bảng chỉ số phiên và hạn mức mô hình còn lại mở phía trên vòng tròn cạnh bộ chọn mô hình"></a>
</p>

<p align="center"><sub>Cửa sổ cài đặt trên Antigravity 2.42.0 · Chỉ số phiên và hạn mức mô hình</sub></p>

## Điều khiển trò chuyện

| Tính năng | Công dụng |
| --- | --- |
| **Chỉ số phiên** | Di chuột vào vòng tròn cạnh bộ chọn mô hình để xem hạn mức 5 giờ và theo tuần, giờ đặt lại, mức dùng ngữ cảnh, tốc độ và tỷ lệ trúng bộ nhớ đệm. |
| **Thanh trượt mức suy luận** | Chỉnh trực tiếp mức suy luận được hỗ trợ ngay trong menu chọn mô hình. |
| **Thanh trạng thái nổi** | Theo dõi tác vụ chạy nền và yêu cầu chờ duyệt trên thanh gọn luôn hiển thị trên cùng; nhấp vào bất kỳ dòng nào để quay lại ngay cuộc trò chuyện. |
| **Ghim tin nhắn trong chat** | Ghim tin nhắn, đoạn bôi đen hoặc ghim tùy chỉnh lên thanh nhảy để tới đúng đoạn văn; trong bảng ghim, nhấp nút chèn một lần cho lượt tiếp theo và nhấp thêm lần nữa để giữ mọi lượt, hoặc mở chat mới chỉ mang theo các ghim. |
| **Hỗ trợ ghi nhớ sau nén** | Sau khi hội thoại dài được nén, tự động khôi phục mục tiêu gần đây, các bước đang làm, quy tắc đã ghim và ngữ cảnh không gian làm việc ở lượt tiếp theo. |
| **Rào chắn an toàn** | Hỏi xác nhận trước khi chạy lệnh terminal nguy hiểm hoặc truy cập tệp nhạy cảm như `.env` và khóa riêng tư. |

Bốn tính năng đầu tiên áp dụng cùng nhau khi bạn nhấn **Áp dụng thay đổi**. **Hỗ trợ ghi nhớ sau nén** và **Rào chắn an toàn** có hiệu lực ngay không cần khởi động lại, và tự động tránh chạy trùng nếu bạn cũng bật plugin Antigravity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Thanh trạng thái nổi ở chế độ sáng với viên thuốc mini thu gọn và chế độ tối mở ngăn cài đặt trực tiếp"></a>

## Tài khoản và mô hình

> [!IMPORTANT]
> Các tính năng chỉnh sửa ứng dụng (dịch giao diện, tiện ích khung chat, chuyển tài khoản và mô hình ngoài) nhắm tới bản dựng Windows đã xác minh — hiện là **Antigravity 2.42.0**. Nếu bạn phụ thuộc vào chúng, hãy đợi bản phát hành Regravity tương thích trước khi cập nhật Antigravity. Các công cụ chỉ đọc và plugin vẫn hoạt động bình thường qua các bản cập nhật ứng dụng.

- **Tài khoản Google**: Đăng nhập trong Antigravity, sau đó nhấn **Lưu tài khoản hiện tại** trong **Tài khoản Google**. Thêm tài khoản khác để xem hạn mức song song và chuyển đổi bằng **Chuyển và khởi động lại** mà vẫn giữ nguyên dự án và lịch sử cục bộ.
- **ChatGPT & dịch vụ tùy chỉnh**: Trong **Nhà cung cấp và mô hình**, đăng nhập ChatGPT, quét các cổng mô hình nội bộ hoặc thêm điểm cuối tương thích OpenAI và Anthropic. Chọn mô hình trực tiếp trong danh sách, kiểm tra kết nối, bật/tắt **Fast mode** trên các mô hình ChatGPT được hỗ trợ và tùy chọn cho phép chạy trong Orchestrator.
- **Điều phối mô hình**: Trong **Điều phối mô hình**, thiết lập **Tự động dự phòng chat chính** để tự chuyển sang mô hình dự phòng khi gặp giới hạn tốc độ hoặc lỗi, và **Phân luồng tác vụ phụ tiết kiệm** để đẩy các tác vụ tìm hiểu chỉ đọc hay tạo tiêu đề/tóm tắt nền sang mô hình nhẹ hơn mà không ảnh hưởng hội thoại chính.
- **Công tắc & quyền riêng tư**: Có thể tắt bất kỳ nhà cung cấp nào mà không mất khóa hay mô hình đã chọn. **Ẩn thông tin tài khoản** sẽ che đường dẫn, tài khoản, địa chỉ và nhật ký trước khi bạn chụp màn hình.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Danh sách tài khoản Google đã lưu với huy hiệu ULTRA, PRO, FREE và vòng hạn mức theo nhóm mô hình"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Công tắc nhà cung cấp và chọn mô hình trực tiếp khi đã ẩn thông tin tài khoản"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Bảng điều phối mô hình với chuỗi dự phòng tự động, phân luồng tác vụ phụ và hoạt động trực tiếp"></a>
</p>

<p align="center"><sub>Điều phối mô hình: dự phòng tự động & tiết kiệm cho tác vụ phụ (không cần khởi động lại)</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Chú giải chế độ nhanh của GPT-6.2 Sol: tốc độ 2× và mức dùng cao hơn"></a><br>
        <sub>Chú giải chế độ nhanh của GPT-6.2 Sol: tốc độ 2× và mức dùng cao hơn</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Cài đặt Orchestrator: Gemini 4 Neon lập kế hoạch và GPT-6.2 Sol thực thi"></a><br>
        <sub>Cài đặt Orchestrator: Gemini 4 Neon lập kế hoạch và GPT-6.2 Sol thực thi</sub>
      </p>
    </td>
  </tr>
</table>

## Phiên và mạng

Các công cụ này hoàn toàn chỉ đọc và hoạt động ngay trong `regravity.exe` mà không cần sửa Antigravity — hoặc ngay bên trong Antigravity qua plugin bên dưới.

- **Mức dùng phiên**: Xem tổng số token, tỷ lệ trúng bộ nhớ đệm, chi phí API ước tính, hoạt động hằng ngày, phân tách theo mô hình/không gian làm việc và cảnh báo sức khỏe bộ nhớ đệm.
- **Phiên trò chuyện & Ghi chú cục bộ**: Tìm kiếm toàn văn hội thoại cục bộ, bật/tắt khối suy nghĩ và công cụ, xuất Markdown hoặc đưa phiên cũ vào Thùng rác. Trang con **Ghi chú** lưu ghi chú cục bộ (kèm thời gian, ID/tiêu đề phiên và dự án), chuyển ghim thành ghi chú trong một lần nhấp và cho phép Antigravity đọc/lưu trực tiếp qua Regravity Skill & MCP.
- **Kiểm tra mạng**: Kiểm tra định tuyến proxy/TUN và khu vực đầu ra IPv4/IPv6, kiểm tra khả năng truy cập các dịch vụ AI, đo tốc độ theo nhu cầu và sao chép báo cáo chẩn đoán đã ẩn thông tin nhạy cảm.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Kho lưu trữ phiên cục bộ ở chế độ tối với dấu trang, khối suy nghĩ và công tắc lệnh gọi công cụ"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Trang Ghi chú cục bộ ở chế độ tối với tìm kiếm, thẻ dự án/phiên, Markdown và thao tác sao chép/mở phiên"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Bảng tổng quan mức dùng phiên với thống kê token, biểu đồ nhiệt hoạt động và xu hướng hằng ngày"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Kiểm tra mạng hiển thị proxy và vùng IPv4/IPv6 đã che, đo tốc độ và trạng thái kết nối dịch vụ AI"></a>
</p>

## Plugin Antigravity

Dành cho **Windows, macOS và Linux** (**Antigravity 2.39+** và **Node.js 22.5+**), [`plugins/regravity`](../../plugins/regravity/README.md) đưa **Quản lý phiên & Ghi chú**, **Phiên bên ngoài** (Codex, Claude Code, Cursor, OpenCode), **Mức dùng**, **Kiểm tra mạng**, **Tính năng** cùng các công cụ gọi trực tiếp trong chat (bao gồm đọc và lưu mục ghim, ghi chú) vào ngay thanh bên và khung phụ của Antigravity mà không chỉnh sửa ứng dụng.

- **Trên Windows dùng `regravity.exe`**: Bạn có thể bật trực tiếp **Plugin đồng hành & Skill** trong mục **Tính năng** (tùy chọn bật thủ công; các chỉnh sửa cục bộ luôn được giữ lại, và tự động cập nhật các tệp chưa sửa là tùy chọn).
- **Cài độc lập / macOS / Linux**: Tải `regravity-plugin-v<version>.zip` từ [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) và giải nén vào thư mục plugin của Antigravity, hoặc dán câu lệnh bên dưới vào bất kỳ khung chat Antigravity nào để tự động cài đặt hoặc cập nhật:

```text
Hãy cài đặt (hoặc cập nhật) plugin Regravity giúp tôi: kiểm tra máy đã có Node.js 22.5+, chỉ tải thư mục plugins/regravity từ https://github.com/wadewu-ml/regravity vào thư mục plugin toàn cục của Antigravity (~/.gemini/config/plugins/regravity trên macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity trên Windows), dọn tệp tạm và không sửa thủ công ~/.gemini/config/config.json. Xác nhận plugin cùng máy chủ regravity_studio đã sẵn sàng rồi gửi tôi liên kết [Regravity](customization://regravity).
```

Xem **[Hướng dẫn Plugin Regravity](../../plugins/regravity/README.md)** để biết cách cài thủ công và so sánh với `regravity.exe`.

## Cập nhật và khôi phục

- **Cập nhật**: Kiểm tra mục **Cài đặt** khi có chấm xanh, hoặc thay thế tệp `regravity.exe`. Sau khi Antigravity cập nhật, chỉ cần mở lại Regravity để khôi phục ngôn ngữ và thiết lập tính năng trước đó chỉ bằng một cú nhấp.
- **Khôi phục**: Lưu công việc, thoát Antigravity rồi chọn **Cài đặt → Khôi phục bản gốc**. Giữ nguyên tệp `resources/app.asar.clean-backup`. Các hook hiệu lực tức thì và plugin đồng hành đều có thể tắt riêng trong mục **Tính năng**.

<details>
<summary>Lệnh PowerShell, biên dịch từ mã nguồn & khắc phục sự cố</summary>

Thay `en` bằng bất kỳ mã ngôn ngữ nào trong danh sách `.\regravity.exe locales`.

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
