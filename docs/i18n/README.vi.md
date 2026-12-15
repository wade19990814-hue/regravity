<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity cất cánh; Regravity đưa mọi thứ trở lại ngôn ngữ và quyền kiểm soát của bạn.</em></p>
  <p>Bộ công cụ mở rộng cho <strong>Google Antigravity</strong>: ứng dụng Windows mang lại 18 bản dịch giao diện, hạn mức ngay trong khung chat, thanh trượt mức độ suy luận, thanh trạng thái nổi, chuyển tài khoản và mô hình ngoài/điều phối — kèm plugin đa nền tảng không cần vá cho Phiên, Mức dùng, Kiểm tra mạng và rào chắn an toàn.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Tải bản Regravity mới nhất cho Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Các bản phát hành trên GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Đã kiểm tra với Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Giấy phép MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <strong>Tiếng Việt</strong> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Bắt đầu nhanh](#bắt-đầu-nhanh) · [Điều khiển trò chuyện](#điều-khiển-trò-chuyện) · [Tài khoản và mô hình](#tài-khoản-và-mô-hình) · [Phiên và mạng](#phiên-và-mạng) · [Plugin](#plugin-antigravity) · [Cập nhật và khôi phục](#cập-nhật-và-khôi-phục) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Menu chọn mô hình trò chuyện và thanh trượt mức suy luận"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Bảng chỉ số phiên và hạn mức mô hình còn lại mở phía trên vòng tròn cạnh bộ chọn mô hình"></a>
</p>

<p align="center"><sub>Menu chọn mô hình trò chuyện và thanh trượt mức suy luận · Chỉ số phiên và hạn mức mô hình</sub></p>

## Bắt đầu nhanh

> [!TIP]
> **Hai cách sử dụng Regravity (dùng riêng hoặc cài song song không xung đột):**
> - **Công cụ `regravity.exe` trên máy tính (Windows x64, bên dưới)** — áp dụng một lần các nâng cấp cấp ứng dụng (18 ngôn ngữ giao diện, vòng hạn mức trong khung chat, thanh trượt suy luận, thanh nổi, chuyển tài khoản Google, mô hình bên ngoài và điều phối), kèm sẵn công cụ phiên & mạng độc lập. Có thể đóng `regravity.exe` sau khi áp dụng.
> - **[Plugin Regravity](#plugin-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — plugin không vá tệp, chạy trực tiếp trong thanh bên và khung phụ của Antigravity (Phiên, Mức dùng & kiểm tra bộ nhớ đệm, Kiểm tra mạng & đo tốc độ, công cụ Agent, ghi nhớ sau nén và rào chắn an toàn); tự giữ nguyên khi cập nhật Antigravity.

[Tải regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) cho **Windows x64** và chạy trực tiếp, không cần cài đặt. Cửa sổ thiết lập hỗ trợ 19 ngôn ngữ ở góc dưới bên trái.

1. **Kiểm tra thư mục.** Nếu cần, dùng **Thay đổi vị trí** để chọn thư mục chứa `Antigravity.exe`.
2. **Chọn thiết lập.** Chọn một trong 18 bản dịch tại mục **Ngôn ngữ** hoặc giữ tiếng Anh. Trong **Tính năng**, chỉ bật những tiện ích bạn muốn. Bản dịch giữ nguyên câu lệnh và lịch sử trò chuyện.
3. **Lưu công việc** và thoát Antigravity. Nhấn **Áp dụng thay đổi**. Khi Antigravity mở lại, bạn có thể đóng Regravity.

> [!WARNING]
> Nếu Antigravity vẫn còn ở khay hệ thống, hãy thoát hẳn từ khay. **Buộc thoát và thử lại** có thể làm gián đoạn phiên đang chạy và mất các chỉnh sửa chưa lưu.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Cửa sổ cài đặt Regravity hiển thị Antigravity v2.40.0, thanh điều hướng bên trái và tiếng Trung giản thể đã chọn"></a>
</p>

<p align="center"><sub>Cửa sổ cài đặt trên Antigravity 2.40.0</sub></p>

## Điều khiển trò chuyện

| Bật trong Tính năng | Cách sử dụng |
| --- | --- |
| **Chỉ số phiên** | Di chuột vào vòng tròn cạnh bộ chọn mô hình để xem hạn mức 5 giờ, hạn mức tuần và giờ đặt lại. Sau khi gọi mô hình, kiểm tra mức dùng ngữ cảnh, tốc độ, tỷ lệ trúng bộ nhớ đệm và độ trễ token đầu tiên. |
| **Thanh trượt mức suy luận** | Mở menu mô hình, kéo đến mức được hỗ trợ rồi thả tay để áp dụng. |
| **Thanh trạng thái nổi** | Theo dõi hội thoại chạy nền, nhận biết yêu cầu chờ duyệt và nhấp vào một dòng để quay lại. Có thể thu gọn thanh hoặc chỉnh độ mờ và âm báo trong ngăn cài đặt. |
| **Hỗ trợ ghi nhớ sau nén** | Sau khi cuộc trò chuyện dài bị nén, lần gọi tiếp theo được bổ sung một bản tóm tắt một lần gồm yêu cầu, bước đang làm, lỗi gần đây, tệp liên quan và trạng thái Git hiện có. |

Ba tùy chọn đầu vá `app.asar` khi nhấn **Áp dụng thay đổi**. **Hỗ trợ ghi nhớ sau nén** có hiệu lực ngay không cần khởi động lại: đăng ký hook `PreInvocation` trong `~/.gemini/config/hooks.json` (dùng Node.js, Python 3 hoặc PowerShell), tự lọc khóa bí mật và giới hạn ở 16 KiB (để tắt nếu không muốn đưa thông tin không gian làm việc vào ngữ cảnh). Nếu cài thêm [Plugin Regravity](#plugin-antigravity), cả hai tự chia sẻ trạng thái và không chèn trùng lặp.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Thanh trạng thái nổi ở chế độ sáng với viên thuốc mini thu gọn và chế độ tối mở ngăn cài đặt trực tiếp"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Bộ chọn mô hình với mức suy luận đặt ở mức cao"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Bộ chọn mô hình với mức suy luận đặt ở mức cao nhất"></a>
</p>

<p align="center"><sub>So sánh mức suy luận cao và cao nhất</sub></p>

## Tài khoản và mô hình

> [!IMPORTANT]
> Các tính năng vá ứng dụng (dịch giao diện, tiện ích khung chat, chuyển tài khoản Google và mô hình bên ngoài) yêu cầu bản dựng Antigravity đã xác minh (hiện là **2.41.1** trên Windows x64). Hãy hoãn cập nhật nếu bạn phụ thuộc vào mô hình ngoài hoặc chuyển tài khoản cho đến khi có bản Regravity tương ứng; các công cụ không vá (Phiên, Mức dùng, Mạng, Ghi nhớ sau nén và [Plugin Regravity](#plugin-antigravity)) vẫn hoạt động bình thường sau khi cập nhật.

- **Tài khoản Google**: Đăng nhập trong Antigravity rồi nhấn **Lưu tài khoản hiện tại** tại mục **Tài khoản Google**. Dùng **Thêm tài khoản Google** để thêm nhiều tài khoản dùng chung dự án và lịch sử cục bộ, xem gói `FREE`/`PRO`/`ULTRA` cùng hạn mức, và chuyển đổi qua **Chuyển và khởi động lại**.
- **ChatGPT & dịch vụ tùy chỉnh**: Trong **Nhà cung cấp và mô hình**, đăng nhập ChatGPT, nhấn **Quét máy cục bộ** (`扫描本机`) để tìm cổng mô hình nội bộ hoặc thêm dịch vụ (**Chat Completions**, **Responses** hay **Anthropic Messages**). Chọn mô hình, kiểm tra bằng **Kiểm tra mục đã chọn**, bật **Fast mode** và tùy chọn Orchestrator.
- **Điều phối mô hình**: Trong **Điều phối mô hình** (`模型调度`), **tự động dự phòng chat chính** (chuyển khi 429/hết hạn mức/5xx, tùy chọn luân chuyển tài khoản ChatGPT, chuỗi riêng theo mô hình và thời gian nghỉ) cùng **phân luồng tác vụ phụ tiết kiệm** (tác tử tìm hiểu chỉ đọc và tiêu đề/tóm tắt chạy nền, tùy chỉnh mức suy luận riêng và tự quay về mô hình gốc khi lỗi) hoạt động độc lập.
- **Quyền riêng tư & dọn dẹp**: Mỗi nhà cung cấp có công tắc độc lập; khi tắt vẫn giữ nguyên khóa và lựa chọn đã lưu. **Ẩn thông tin tài khoản** giúp che đường dẫn, tài khoản, URL, địa chỉ IP và nhật ký trên toàn ứng dụng.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Danh sách tài khoản Google đã lưu với huy hiệu ULTRA, PRO, FREE và vòng hạn mức theo nhóm mô hình"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Công tắc nhà cung cấp và chọn mô hình trực tiếp khi đã ẩn thông tin tài khoản"></a>
</p>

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

Các công cụ chỉ đọc này hoạt động trực tiếp trong cửa sổ `regravity.exe` mà không cần vá Antigravity — hoặc chạy ngay bên trong Antigravity thông qua [Plugin Regravity](#plugin-antigravity).

- **Mức dùng phiên** hiển thị tổng token, tỷ lệ trúng bộ nhớ đệm, hoạt động theo ngày và mức dùng theo mô hình. Lọc các cuộc trò chuyện gần đây theo không gian làm việc hoặc từ khóa.
- **Quản lý phiên** tìm kiếm lịch sử cục bộ. Đọc Markdown, thu gọn khối suy nghĩ và lệnh gọi công cụ, đánh dấu kèm ghi chú, xuất ra Markdown hoặc chuyển phiên cũ vào Thùng rác.
- **Kiểm tra mạng** đối chiếu cấu hình proxy và khu vực IPv4/IPv6. Chạy kiểm tra dịch vụ AI hoặc kèm các trang phát trực tuyến, đo tốc độ và độ trễ dao động, rồi sao chép báo cáo đã ẩn thông tin nhạy cảm.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Bảng tổng quan mức dùng phiên với thống kê token, biểu đồ nhiệt hoạt động và xu hướng hằng ngày"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Kho lưu trữ phiên cục bộ ở chế độ tối với dấu trang, khối suy nghĩ và công tắc lệnh gọi công cụ"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Kiểm tra mạng hiển thị proxy và vùng IPv4/IPv6 đã che, đo tốc độ và trạng thái kết nối dịch vụ AI"></a>
</p>

## Plugin Antigravity

Trên **Windows, macOS và Linux** (**Antigravity 2.39+** với **Node.js 22.5+**), plugin độc lập không vá tệp tại [`plugins/regravity`](../../plugins/regravity/README.md) mở ngay từ thanh bên trái hoặc khung phụ (`+`) của Antigravity mà không sửa `app.asar`:

- **Bảng 4 tab & công cụ Agent**: Duyệt **Phiên** cục bộ (ghi chú dấu trang, đính kèm viên thuốc bàn giao vào khung chat, xuất `.md` vào `~/Downloads`), xem **Mức dùng & sức khỏe bộ nhớ đệm**, chạy **Kiểm tra mạng & đo tốc độ Cloudflare**, hoặc nhờ Agent tra cứu ngay trong chat (`~115 tokens` khi chờ).
- **Hook bật/tắt tức thì**: Chuyển đổi **Hỗ trợ ghi nhớ sau nén** (bật mặc định), **Nhắc hoàn thành tác vụ dài** và **Xác nhận lệnh nguy hiểm / tệp nhạy cảm** không cần khởi động lại (`0 ms` chi phí khi tắt).

**Cài đặt hoặc cập nhật một chạm bằng Agent (dán câu lệnh này vào khung chat Antigravity):**

```text
Hãy cài đặt (hoặc cập nhật) plugin Regravity giúp tôi: kiểm tra máy đã có Node.js 22.5+, chỉ tải thư mục plugins/regravity từ https://github.com/wadewu-ml/regravity vào thư mục plugin toàn cục của Antigravity (~/.gemini/config/plugins/regravity trên macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity trên Windows), dọn tệp tạm và không sửa thủ công ~/.gemini/config/config.json. Xác nhận plugin cùng máy chủ regravity_studio đã sẵn sàng rồi gửi tôi liên kết [Regravity](customization://regravity).
```

Xem **[Hướng dẫn Plugin Regravity](../../plugins/regravity/README.md)** để biết cách cài thủ công và bảng so sánh với `regravity.exe`.

## Cập nhật và khôi phục

- **Cập nhật** từ **Cài đặt** khi xuất hiện chấm xanh, hoặc thay thế trực tiếp tệp thực thi. Sau khi cập nhật ứng dụng hoặc công cụ, mở lại Regravity và nhấn **Áp dụng lại**. Mở cửa sổ thiết lập cũng tự làm mới tính năng hỗ trợ ghi nhớ sau nén đang bật.
- **Khôi phục** bằng cách lưu công việc, thoát Antigravity rồi chọn **Cài đặt → Khôi phục bản gốc**. Hãy giữ nguyên `resources/app.asar.clean-backup`. Để gỡ hook hỗ trợ ghi nhớ sau nén, hãy tắt riêng tính năng này trong **Tính năng**.

## PowerShell

Có thể thay `en` bằng bất kỳ mã ngôn ngữ nào từ lệnh `.\regravity.exe locales`.

| Tác vụ | Lệnh |
| --- | --- |
| Liệt kê mã ngôn ngữ | `.\regravity.exe locales` |
| Áp dụng tiếng Việt | `.\regravity.exe apply --locale vi` |
| Bật chỉ số / thanh trượt / thanh nổi | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Bật / tắt nhà cung cấp | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Hỗ trợ ghi nhớ sau nén | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Trạng thái / chẩn đoán / khôi phục | `.\regravity.exe status` / `doctor` / `restore` |

- **Biên dịch từ mã nguồn** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Khắc phục sự cố

- **Thiếu WebView2 khi khởi động** — Cài đặt [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) rồi chạy lại `regravity.exe`.

---

## Miễn trừ trách nhiệm

1. Đây là dự án không chính thức do cộng đồng duy trì và không liên kết, được bảo trợ hay ủy quyền bởi Google hoặc Antigravity.
2. Google Antigravity và các nhãn hiệu liên quan thuộc quyền sở hữu của chủ sở hữu tương ứng.
3. Công cụ này được cung cấp cho mục đích cá nhân và học tập. Vui lòng đảm bảo tuân thủ các điều khoản dịch vụ của phần mềm liên quan.

[Giấy phép MIT](../../LICENSE) · [Ghi nhận đóng góp dịch thuật và giấy phép](../../assets/patches/TRANSLATION-NOTICES.txt)
