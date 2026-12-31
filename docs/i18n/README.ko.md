<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity가 날아오를 때, Regravity가 당신의 언어와 제어권을 되찾아 줍니다.</em></p>
  <p><strong>Google Antigravity에서 모델을 전환하고, Codex / Claude Code / Cursor / OpenCode 작업을 이어가며, 핵심 결정을 여러 채팅에 걸쳐 유지하세요.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="최신 Windows x64용 Regravity 다운로드"></a>
    <a href="#antigravity-플러그인"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="크로스 플랫폼 패치 없는 Antigravity 플러그인"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 릴리스"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Antigravity App 2.43.0 호환 확인">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 라이선스"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <strong>한국어</strong> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[빠른 시작](#빠른-시작) · [채팅 기능](#채팅-기능) · [계정 및 모델](#계정-및-모델) · [세션 및 노트](#세션-및-네트워크) · [플러그인](#antigravity-플러그인) · [업데이트 및 복원](#업데이트-및-복원)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#계정-및-모델">Gemini, ChatGPT, Claude 전환</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="채팅 모델 선택 메뉴와 추론 강도 슬라이더"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#antigravity-플러그인">Antigravity에서 Codex 세션 이어가기</a></strong><br>
      <sub>플러그인 · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="인계 요약으로 Antigravity에서 Codex 세션 이어가기"></a><br>
      <strong><a href="#채팅-기능">고정한 내용만으로 새 채팅 시작</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="대화 내 메시지 핀 팝오버: 점프 레일, 항상/다음 1회 주입 필, 사용자 지정 핀, 핀으로 새 대화"></a>
    </td>
  </tr>
</table>

## 빠른 시작

사용 중인 플랫폼에 맞는 구성을 선택하세요. 두 방식 모두 동일한 로컬 핀과 노트를 공유하며 Windows에서는 깔끔하게 함께 작동합니다.

| 구성 | 플랫폼 | 추천 용도 |
| --- | --- | --- |
| **[패치 없는 플러그인](#antigravity-플러그인)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Codex / Claude Code / Cursor / OpenCode 세션 이어가기, 로컬 세션·노트 탐색, 사용량 분석, 네트워크 진단, 기억 보조·안전 훅, 채팅 도구 — 클라이언트 패치 없이 업데이트 후에도 유지됩니다. |
| **[Windows 앱 (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18개 UI 번역, 한도 링, 추론 강도 슬라이더, 대화 내 메시지 핀, 플로팅 상태 표시줄, Google 다중 계정 전환, ChatGPT/사용자 지정 공급자, 실시간 모델 라우팅. |
| **앱 + 컴패니언 플러그인** *(Windows 권장)* | Windows x64 | 전체 Windows 데스크톱 제어 기능에 더해 채팅 안에서 Skill + MCP로 핀과 노트에 직접 접근하며 훅 중복 실행을 자동으로 방지합니다. |

**Windows (`regravity.exe`)에서 시작하기**: [regravity.exe 다운로드](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) 후 바로 실행하세요.

1. **설치 폴더를 확인합니다.** Antigravity가 사용자 지정 경로에 설치되어 있다면 **위치 변경**을 클릭하세요.
2. **기능 확장** 메뉴를 엽니다. **모두 켜기** 버튼은 **모델 및 세션** 항목에만 적용됩니다. **인터페이스 설정** 메뉴에서 마우스 포인터를 선택하거나 시스템 기본값을 유지하세요. **향상된 번역** 메뉴에서 언어를 선택하면 번역이 켜집니다. 기본 제공 언어 15개는 Antigravity의 표시 언어와 일치하는 동안에만 메뉴, 시스템 트레이, 대화 상자 등의 미번역 문구를 보완하고 표현을 다듬습니다. `ar`, `bg`, `hu` 사용 시 Antigravity를 **English**로 유지하세요. 번역을 꺼도 오버레이는 현재 표시 언어를 따릅니다. 입력 내용과 대화 기록은 변경되지 않습니다.
3. 시스템 트레이에서도 Antigravity를 완전히 종료한 뒤 **적용 후 다시 시작** 버튼을 누르세요. 다시 열리면 Regravity를 닫아도 됩니다. **즉시 적용** 항목은 재시작할 필요가 없습니다.

**다른 코딩 도구에서 작업 이어가기 (모든 플랫폼)**: [패치 없는 플러그인](#antigravity-플러그인)을 설치하고 **기능 확장**에서 **외부 세션**을 켠 뒤 **외부 세션** 탭을 열면 로컬 Codex, Claude Code, Cursor, OpenCode 세션을 읽기 전용으로 탐색할 수 있습니다. **채팅에 첨부**를 클릭하거나 **`•••`** 메뉴에서 **복사하여 이어가기** / **새 채팅** / **내보내기**를 선택해(첨부를 지원하지 않는 호스트에서는 **복사하여 이어가기**가 바로 표시됨) 깔끔한 인계 요약을 Antigravity로 가져오세요.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · 재시작 필요 여부에 따라 구분한 기능과 향상된 번역 및 마우스 포인터 설정"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="모델 선택기 옆 원형 표시기 위에 열린 세션 지표 및 모델 잔여 한도 패널"></a>
</p>

<p align="center"><sub>Antigravity 2.43.0 설정 창 · 대화 지표 및 모델 남은 한도</sub></p>

## 채팅 기능

대화하는 동안 한도, 추론 강도, 중요한 결정, 백그라운드 작업을 손닿는 곳에 두세요. `regravity.exe`의 **기능 확장**에서 원하는 항목을 켤 수 있습니다.

| 기능 | 사용 방법 |
| --- | --- |
| **세션 지표** | 모델 선택기 옆 원형 표시기에 마우스를 올려 5시간·주간 한도, 초기화 시각, 컨텍스트 사용량, 속도, 캐시 적중률을 확인합니다. |
| **추론 강도 슬라이더** | 모델 선택기를 열고 슬라이더를 드래그해 지원하는 추론 강도를 바로 전환합니다. |
| **대화 내 메시지 핀** | 아무 메시지의 핀 아이콘을 클릭(또는 텍스트 선택)해 왼쪽 점프 레일에 고정합니다. 핀 패널을 열어 정확한 문단으로 이동하거나 `+`로 사용자 지정 핀을 추가하고, **주입**을 한 번 클릭해 **다음 1×**, 다시 클릭해 **항상**으로 설정하거나 **핀으로 새 채팅**을 눌러 핀만 다음 대화로 가져갑니다. |
| **플로팅 상태 표시줄** | 다른 창에서 작업하는 동안에도 항상 위에 떠 있는 작은 상태 표시줄을 유지하고, 작업이나 승인 대기 항목을 클릭해 해당 채팅으로 바로 이동합니다. |
| **압축 후 기억 보조** | 재시작 없이 즉시 작동: 긴 대화가 압축된 다음 턴에 최근 목표, 진행 중인 단계, 고정된 규칙을 자동으로 복원합니다. |
| **안전 가드레일** | 재시작 없이 즉시 작동: 위험한 터미널 명령을 실행하거나 `.env`·개인 키에 접근하기 전에 확인을 요청합니다. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="라이트 모드의 플로팅 상태 표시줄과 접힌 미니 필, 그리고 인라인 설정 서랍이 열린 다크 모드"></a>

## 계정 및 모델

하나의 작업 공간에서 여러 Google 계정을 관리하고, ChatGPT 구독이나 OpenAI/Anthropic 호환 API를 연결하며, 자동 장애 조치와 비용 절감 라우팅을 구성하세요.

> [!IMPORTANT]
> 클라이언트 패치 기능(UI 번역, 채팅 오버레이, 계정 전환, 외부 모델)은 검증된 Windows 빌드(현재 **Antigravity 2.43.0**)를 대상으로 합니다. 읽기 전용 보기와 플러그인은 클라이언트 업데이트 후에도 계속 작동합니다.

- **Google 계정**: Antigravity에서 로그인한 뒤 **Google 계정**에서 **현재 계정 저장**을 클릭하세요. 여러 계정을 저장해 실시간 한도를 나란히 비교하고, 로컬 프로젝트와 대화 기록을 유지한 채 **전환 후 다시 시작**으로 전환할 수 있습니다.
- **ChatGPT 및 사용자 지정 서비스**: **공급자 및 모델**에서 ChatGPT에 로그인하거나 로컬 모델 게이트웨이를 스캔하고, OpenAI·Anthropic 호환 엔드포인트를 추가하세요. 인라인 모델 선택, 연결 테스트, **고속 모드** 전환, 선택적 Orchestrator 실행을 지원합니다.
- **모델 라우팅**: **모델 라우팅**에서 요청 한도 초과나 오류 시 예비 모델로 자동 전환하는 **메인 대화 자동 대체**와 읽기 전용 리서치나 제목·요약 호출을 가벼운 모델로 보내는 **하위 작업 절약 라우팅**을 켜세요. 변경 사항은 Antigravity를 재시작하지 않고 즉시 적용됩니다.
- **개인정보 가리기**: 스크린샷을 찍기 전에 왼쪽 아래의 **계정 정보 숨기기**를 켜서 경로, 계정, 서비스 주소, 로그를 한 번에 가리세요.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="ULTRA, PRO, FREE 배지와 모델 그룹별 원형 한도 표시가 있는 저장된 Google 계정 목록"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="계정 정보를 가린 공급자 스위치 및 인라인 모델 선택"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="모델 라우팅 화면: 메인 채팅 자동 폴백 체인, 서브태스크 절약 라우팅, 실시간 활동"></a>
</p>

<p align="center"><sub>모델 라우팅: 메인 대화 자동 대체 및 하위 작업 절약 라우팅(재시작 불필요)</sub></p>

<details>
<summary>고속 모드 및 Orchestrator 모델 선택기 스크린샷</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 고속 모드 툴팁: 2배 속도 및 더 많은 사용량"></a><br>
        <sub>GPT-6.2 Sol 고속 모드 툴팁</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 설정: Gemini 4 Neon이 계획하고 GPT-6.2 Sol이 실행"></a><br>
        <sub>Orchestrator: Gemini 4 Neon 계획, GPT-6.2 Sol 실행</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## 세션 및 네트워크

이 도구들은 Antigravity를 패치하지 않고 작동하며, `regravity.exe` 안에서 쓰거나 아래 플러그인을 통해 Antigravity 내부에서 바로 열 수 있습니다.

- **세션 관리**: 로컬 대화를 전문 검색하고, 사고·도구 블록 표시를 전환하며, 인계 요약 복사, Markdown 내보내기 또는 오래된 세션의 OS 휴지통 이동을 안전하게 처리합니다.
- **로컬 노트**: **노트** 하위 페이지로 전환해 타임스탬프·원본 세션·프로젝트 정보가 담긴 재사용 가능한 Markdown 노트를 작성·검색·편집·복사하세요. 고정한 항목은 원클릭(**노트로 저장**)으로 노트로 변환할 수 있으며, Regravity Skill을 통해 Antigravity가 채팅에서 직접 노트를 읽고 저장할 수 있습니다.
- **세션 사용량**: 총 토큰 수, 캐시 적중률, 예상 API 비용, 일별 활동 히트맵, 모델·작업 공간별 분석, 캐시 상태 알림을 확인합니다.
- **네트워크 진단**: 프록시/TUN 경로와 **IPv4 / IPv6** 출구 정보(지역, ISP, ASN), Antigravity 및 AI 서비스 연결 상태를 확인합니다. ChatGPT, Claude, Cloudflare의 출구 주소를 비교하고 필요할 때 **UDP/STUN 및 상위 DNS/ECS** 누출 검사나 속도 측정을 실행할 수 있습니다. 보고서는 민감한 정보를 가린 상태로 복사할 수 있습니다. 프록시를 직접 지정하면 시스템 DNS 및 UDP 검사를 건너뜁니다. 선택 사항인 IPv4 STUN 검사는 공인 IP 주소를 노출할 수 있으며 브라우저 WebRTC는 검사하지 않습니다. 응답이 없으면 결과를 판단할 수 없습니다.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="북마크, 노트 탭, 사고 블록, 도구 호출 토글이 있는 다크 모드의 로컬 세션 관리"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="다크 모드 로컬 노트 페이지: 검색, 프로젝트/세션 태그, Markdown 본문, 복사 및 이동 동작"></a>
</p>

<p align="center"><sub>세션 아카이브 및 독립 로컬 노트(원클릭 핀-노트 변환 및 Skill 연동)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="토큰 요약, 일별 추이 및 모델별 사용량"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="마스킹된 프록시·IPv4/IPv6 출구 지역, 속도 측정, AI 서비스 연결 상태를 보여 주는 네트워크 진단"></a>
</p>

<p align="center"><sub>세션 사용량 분석 · 네트워크 진단 및 속도 테스트</sub></p>

## Antigravity 플러그인

- **Windows에서 `regravity.exe`와 함께 사용**: Antigravity가 채팅 안에서 직접 **대화 핀**(주입되지 않은 핀 포함)과 **로컬 노트**를 검색·읽기·업데이트할 수 있게 해 주는 **Skill + MCP 브리지**입니다. **기능 확장**에서 **Regravity 컴패니언 플러그인(Skill + MCP)**을 켜거나 **세션 → 노트** 안에서 **Skill 및 MCP 설치**를 클릭하세요. 수정하지 않은 플러그인 파일은 Regravity 업데이트 시 자동으로 동기화되며, 로컬에서 편집한 파일은 사용자가 덮어쓰기를 선택할 때까지 보존됩니다(덮어쓰기 전 휴지통으로 백업).
- **macOS / Linux / 패치 없는 단독 구성**(**Antigravity 2.39+** 및 **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md)는 5탭 사이드바 + 백그라운드 훅 + Skill/MCP를 갖춘 완전한 패치 없는 단독 에디션으로 작동합니다. [GitHub Releases](https://github.com/wadewu-ml/regravity/releases)에서 `regravity-plugin-v<version>.zip`을 받아 Antigravity 플러그인 폴더에 압축을 풀거나, 아래 프롬프트를 아무 Antigravity 채팅에 붙여넣어 자동으로 설치 또는 업데이트하세요.

```text
Regravity 플러그인을 설치(또는 업데이트)해 주세요: Node.js 22.5+ 설치 여부를 확인한 뒤 https://github.com/wadewu-ml/regravity 에서 plugins/regravity 디렉터리만 가져와 전역 Antigravity 플러그인 폴더(macOS/Linux는 ~/.gemini/config/plugins/regravity, Windows는 %USERPROFILE%\.gemini\config\plugins\regravity)에 설치하고 임시 파일은 정리해 주세요. ~/.gemini/config/config.json 은 직접 수정하지 말고, 플러그인과 regravity_studio 서버가 준비되었는지 확인한 뒤 [Regravity](customization://regravity) 관리 링크를 알려 주세요.
```

활성화되면 채팅에서 바로 *"내 로컬 노트에서 인증 설계 검색해 줘"*, *"이 결정을 로컬 노트로 저장해 줘"*, *"이 규칙을 현재 세션에 고정해 줘"*, *"내 AI 네트워크 연결 상태 확인해 줘"*라고 요청할 수 있습니다. 수동 설치 방법과 기능 비교는 **[Regravity Plugin Guide](../../plugins/regravity/README.md)**를 참고하세요.

## 업데이트 및 복원

- **업데이트**: 파란 점이 나타나면 **설정**에서 확인하거나 `regravity.exe`를 교체하세요. Antigravity 업데이트 후에도 Regravity를 다시 열면 이전 언어와 기능 설정을 원클릭으로 복구할 수 있습니다.
- **복원**: Antigravity를 종료한 뒤 **설정 → 원본 복원**을 선택하세요(`resources/app.asar.clean-backup`은 그대로 유지). 즉시 적용 훅과 컴패니언 플러그인은 **기능 확장**에서 개별적으로 끌 수 있습니다.

<details>
<summary>CLI 명령, 소스 빌드 및 문제 해결</summary>

`--locale` 옵션을 생략하면 현재 번역 설정을 유지합니다. Antigravity의 언어를 따르려면 `--locale en` 옵션을 사용하거나 `.\regravity.exe locales` 명령으로 표시되는 목록에서 언어 팩을 선택하세요.

| 작업 | 명령 |
| --- | --- |
| 언어 목록 보기 | `.\regravity.exe locales` |
| 한국어 적용 | `.\regravity.exe apply --locale ko` |
| 채팅 오버레이 적용 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| 외부 모델 켜기 / 끄기 | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| 기억 보조 훅 | `.\regravity.exe rehydrate --enable` / `--disable` |
| 컴패니언 플러그인 | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| 상태 / 진단 / 복원 | `.\regravity.exe status` / `doctor` / `restore` |

- **소스에서 빌드** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.
- **시작 시 WebView2 누락**: [Microsoft Edge WebView2 런타임](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download)을 설치한 뒤 `regravity.exe`를 다시 실행하세요.

</details>

---

## 면책 조항

1. 본 프로젝트는 커뮤니티에서 유지 관리하는 비공식 도구이며 Google 또는 Antigravity와 제휴, 보증 또는 승인 관계가 없습니다.
2. Google Antigravity 및 관련 상표는 각 권리자에게 귀속됩니다.
3. 본 도구는 개인 및 교육 목적으로 제공됩니다. 관련 소프트웨어의 이용 약관을 준수하여 사용하시기 바랍니다.

[MIT 라이선스](../../LICENSE) · [번역 출처 및 라이선스](../../assets/patches/TRANSLATION-NOTICES.txt)
