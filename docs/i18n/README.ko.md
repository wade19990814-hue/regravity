<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><strong>Google Antigravity에서 Gemini와 ChatGPT를 전환하고 채팅창에서 남은 한도를 확인하세요.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="최신 Windows x64용 Regravity 다운로드"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 릴리스"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Antigravity App 2.40.0 호환 확인">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 라이선스"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <strong>한국어</strong> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[빠른 시작](#빠른-시작) · [채팅 기능](#채팅-기능) · [계정 및 모델](#계정-및-모델) · [세션 및 네트워크](#세션-및-네트워크) · [업데이트 및 복원](#업데이트-및-복원) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="채팅 모델 선택 메뉴와 추론 강도 슬라이더"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="모델 선택기 옆 원형 표시기 위에 열린 세션 지표 및 모델 잔여 한도 패널"></a>
</p>

<p align="center"><sub>채팅 모델 선택 메뉴와 추론 강도 슬라이더 · 대화 지표 및 모델 남은 한도</sub></p>

## 빠른 시작

**Windows x64**용 [regravity.exe를 다운로드](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)해 설치 없이 바로 실행하세요. 설정 창은 왼쪽 아래에서 19개 언어로 전환할 수 있습니다.

1. **설치 폴더를 확인합니다.** 경로가 다르면 **위치 변경**을 눌러 `Antigravity.exe`가 있는 폴더를 선택하세요.
2. **언어와 기능을 고릅니다.** **언어**에서 한국어 등 18개 번역 중 하나를 고르거나 영어를 그대로 유지합니다. 번역은 프롬프트와 대화 기록을 건드리지 않습니다. **기능 확장**에서 원하는 기능만 켭니다.
3. **작업을 저장하고 Antigravity를 종료**한 뒤 **변경사항 적용**을 클릭합니다. Antigravity가 다시 열리면 Regravity는 닫아도 됩니다.

> [!WARNING]
> 창을 닫은 뒤에도 Antigravity가 시스템 트레이에 남아 있다면 트레이에서 종료하세요. **강제 종료 후 다시 시도**는 진행 중인 세션을 중단시키고 저장하지 않은 편집 내용을 잃을 수 있습니다.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Antigravity v2.40.0, 왼쪽 사이드바 탐색 및 중국어 간체가 선택된 Regravity 설정 창"></a>
</p>

<p align="center"><sub>Antigravity 2.40.0 설정 창</sub></p>

## 채팅 기능

| 기능 확장에서 켜기 | 사용 위치 |
| --- | --- |
| **세션 지표** | 모델 선택기 옆 원형 표시기에 마우스를 올리면 5시간 및 주간 한도와 초기화 시각을 볼 수 있습니다. 호출 후에는 컨텍스트 사용률, 속도, 캐시 적중률, 첫 토큰 지연 시간도 확인합니다. |
| **추론 강도 슬라이더** | 모델 선택기를 열고 지원하는 단계로 드래그한 뒤 놓으면 바로 적용됩니다. |
| **플로팅 상태 표시줄** | 백그라운드 대화와 승인 요청을 확인하고 행을 클릭해 해당 대화로 돌아갑니다. 표시줄을 접거나 서랍에서 투명도와 알림음을 조절할 수 있습니다. |
| **압축 후 기억 보조** | 긴 대화가 압축된 직후 다음 호출에 사용자 요청, 진행 중인 단계, 최근 오류, 관련 파일, 사용 가능한 Git 상태 요약을 한 번 보충합니다. |

**압축 후 기억 보조**는 켜는 즉시 적용됩니다. Node.js, Python 3 또는 PowerShell을 사용해 `~/.gemini/config/hooks.json`에 `PreInvocation` 훅을 등록합니다. 요약은 일반적인 비밀 키를 걸러내며 기본 한도는 16 KiB입니다. 작업 공간 정보를 모델 컨텍스트에 넣지 않으려면 꺼 두세요. macOS·Linux 또는 클라이언트를 패치하지 않고 쓰고 싶은 Windows 환경에서는 패치 없는 Antigravity 2.39+ 단독 플러그인 [Regravity Memory Aid](../../plugins/regravity-memory-aid/README.md)를 바로 설치할 수 있습니다.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="라이트 모드의 플로팅 상태 표시줄과 접힌 미니 필, 그리고 인라인 설정 서랍이 열린 다크 모드"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="추론 강도가 높음으로 설정된 모델 선택 메뉴"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="추론 강도가 최고로 설정된 모델 선택 메뉴"></a>
</p>

<p align="center"><sub>추론 강도 높음과 최고 비교 보기</sub></p>

## 계정 및 모델

> [!IMPORTANT]
> Google 계정 전환과 외부 모델 연동에는 검증된 Antigravity 빌드(현재 Windows x64 **2.40.0**)가 필요합니다. 두 기능을 사용 중이라면 호환되는 Regravity 릴리스가 나올 때까지 Antigravity 업데이트를 보류하세요.

- **Google 계정**: Antigravity 안에서 로그인한 뒤 **Google 계정**(`Google 账号`)에서 **현재 계정 저장**을 클릭합니다. **Google 계정 추가**로 로컬 프로젝트와 대화 기록을 공유하는 계정을 더 추가하고, `FREE`/`PRO`/`ULTRA` 등급과 한도를 확인한 뒤 **전환 후 다시 시작**으로 전환하세요.
- **ChatGPT 및 사용자 지정 서비스**: **공급자 및 모델**(`供应商和模型`)에서 ChatGPT에 로그인하거나 사용자 지정 OpenAI 호환 서비스(**Chat Completions** 또는 **Responses**, 로컬 루프백 게이트웨이 포함)를 추가합니다. 모델을 고르고 **선택한 모델 테스트**로 일괄 검증하며, 지원되는 ChatGPT 모델의 **고속 모드** 전환과 공급자 유형별 Orchestrator 실행 활성화도 가능합니다.
- **개별 스위치 및 개인정보 보호**: 각 공급자는 독립된 스위치를 가지며, 꺼 두어도 저장된 키와 모델 선택은 유지됩니다. 사이드바 하단의 **계정 정보 숨기기**(`隐私打码`)는 앱 전체에서 경로, 계정, URL, IP 주소, 로그를 가립니다.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="ULTRA, PRO, FREE 배지와 모델 그룹별 원형 한도 표시가 있는 저장된 Google 계정 목록"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="계정 정보를 가린 공급자 스위치 및 인라인 모델 선택"></a>
</p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 고속 모드 툴팁: 2배 속도 및 더 많은 사용량"></a><br>
        <sub>GPT-6.2 Sol 고속 모드 툴팁: 2배 속도 및 더 많은 사용량</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 설정: Gemini 4 Neon이 계획하고 GPT-6.2 Sol이 실행"></a><br>
        <sub>Orchestrator 설정: Gemini 4 Neon이 계획하고 GPT-6.2 Sol이 실행</sub>
      </p>
    </td>
  </tr>
</table>

## 세션 및 네트워크

이 세 가지 도구는 Antigravity를 패치하지 않고도 Regravity 안에서 바로 작동합니다.

- **세션 사용량**은 총 토큰 수, 캐시 적중률, 일별 활동과 모델별 사용량을 보여 줍니다. 최근 대화를 작업 공간이나 키워드로 필터링할 수 있습니다.
- **세션 관리**는 로컬 기록 전체 검색을 지원합니다. Markdown 읽기, 사고 블록 및 도구 호출 접기, 메모가 포함된 북마크, Markdown 내보내기, 오래된 세션의 휴지통 이동이 가능합니다.
- **네트워크 진단**은 프록시 설정과 IPv4/IPv6 출구 지역을 비교합니다. AI 서비스만 점검하거나 스트리밍 사이트를 포함해 검사하고, 속도와 지터를 별도로 측정한 뒤 민감 정보가 제거된 보고서를 복사할 수 있습니다.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="토큰 요약, 활동 히트맵, 일별 추이가 표시된 세션 사용량 대시보드"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="북마크, 사고 블록, 도구 호출 토글이 있는 다크 모드의 로컬 세션 관리"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="마스킹된 프록시·IPv4/IPv6 출구 지역, 속도 측정, AI 서비스 연결 상태를 보여 주는 네트워크 진단"></a>
</p>

## 업데이트 및 복원

- **업데이트**: 파란 점이 나타나면 **설정**에서 업데이트하거나 실행 파일을 교체하세요. 클라이언트나 도구를 업데이트한 뒤에는 Regravity를 다시 열어 **다시 적용**을 클릭합니다. 설정 창을 열면 활성화된 압축 후 기억 보조 스크립트도 새로 고쳐집니다.
- **복원**: 작업을 저장하고 Antigravity를 종료한 뒤 **설정 → 원본 복원**을 선택하세요. 설치 폴더의 `resources/app.asar.clean-backup` 파일은 그대로 유지해야 합니다. 압축 후 기억 보조 훅을 제거하려면 **기능 확장**에서 별도로 끄세요.

## PowerShell

`en` 자리에 `.\regravity.exe locales`에 표시되는 언어 코드를 넣어 사용할 수 있습니다.

| 작업 | 명령 |
| --- | --- |
| 언어 코드 목록 보기 | `.\regravity.exe locales` |
| 한국어 적용 | `.\regravity.exe apply --locale ko` |
| 영어 유지 + 지표 / 슬라이더 / HUD 적용 | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| 공급자 활성화 / 비활성화 | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| 압축 후 기억 보조 켜기 / 끄기 | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| 상태 / 진단 / 복원 | `.\regravity.exe status` / `doctor` / `restore` |

- **소스에서 빌드** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## 문제 해결

- **시작 시 WebView2 누락 안내** — [Microsoft Edge WebView2 런타임](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download)을 설치한 뒤 `regravity.exe`를 다시 실행하세요.

---

## 면책 조항

1. 본 프로젝트는 커뮤니티에서 유지 관리하는 비공식 도구이며 Google 또는 Antigravity와 제휴, 보증 또는 승인 관계가 없습니다.
2. Google Antigravity 및 관련 상표는 각 권리자에게 귀속됩니다.
3. 본 도구는 개인 및 교육 목적으로 제공됩니다. 관련 소프트웨어의 이용 약관을 준수하여 사용하시기 바랍니다.

[MIT 라이선스](../../LICENSE) · [번역 출처 및 라이선스](../../assets/patches/TRANSLATION-NOTICES.txt)
