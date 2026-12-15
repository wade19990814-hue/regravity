<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity가 날아오를 때, Regravity가 당신의 언어와 제어권을 되찾아 줍니다.</em></p>
  <p><strong>Google Antigravity</strong> 확장 스위트: Windows 데스크톱 도구로 18개 UI 번역, 채팅 내 할당량, 추론 강도 슬라이더, 플로팅 상태 바, 계정 전환 및 외부 모델/라우팅을 제공하며, 크로스 플랫폼 무패치 플러그인으로 세션 관리, 사용량·캐시 진단, 네트워크 검사 및 안전 가드레일을 지원합니다.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="최신 Windows x64용 Regravity 다운로드"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub 릴리스"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Antigravity App 2.41.1 호환 확인">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT 라이선스"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <strong>한국어</strong> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[빠른 시작](#빠른-시작) · [채팅 기능](#채팅-기능) · [계정 및 모델](#계정-및-모델) · [세션 및 네트워크](#세션-및-네트워크) · [플러그인](#antigravity-플러그인) · [업데이트 및 복원](#업데이트-및-복원) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="채팅 모델 선택 메뉴와 추론 강도 슬라이더"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="모델 선택기 옆 원형 표시기 위에 열린 세션 지표 및 모델 잔여 한도 패널"></a>
</p>

<p align="center"><sub>채팅 모델 선택 메뉴와 추론 강도 슬라이더 · 대화 지표 및 모델 남은 한도</sub></p>

## 빠른 시작

> [!TIP]
> **두 가지 사용 방식(단독 사용 또는 충돌 없는 동시 설치 가능):**
> - **`regravity.exe` 데스크톱 설정 도구(Windows x64, 아래 안내)** — 18개 UI 번역, 채팅 내 잔여 한도 링, 추론 강도 슬라이더, 플로팅 상태 표시줄, Google 다중 계정 전환, 외부 모델 및 라우팅을 한 번의 적용으로 활성화하며(적용 후 창을 닫아도 됨), 독립 실행형 세션·네트워크 도구도 포함합니다.
> - **[Regravity 플러그인](#antigravity-플러그인)(Windows / macOS / Linux, Antigravity 2.39+)** — 패치 없이 Antigravity 왼쪽 사이드바와 보조 패널 안에서 바로 동작하며(세션 관리, 사용량·캐시 진단, 네트워크·속도 측정, Agent 도구, 압축 후 기억 보조, 안전 가드레일), 클라이언트 업데이트 후에도 그대로 유지됩니다.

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

위의 세 가지 항목은 **변경사항 적용** 시 `app.asar`에 패치를 기록합니다. **압축 후 기억 보조**는 재시작 없이 즉시 적용되며 Node.js, Python 3 또는 PowerShell로 `~/.gemini/config/hooks.json`에 전역 `PreInvocation` 훅을 등록합니다(일반적인 비밀 키를 자동 제거하며 기본 상한은 16 KiB입니다. 작업 공간 정보를 컨텍스트에 넣지 않으려면 꺼 두세요). 아래의 [Regravity 플러그인](#antigravity-플러그인)과 함께 설치해도 상태를 공유해 중복 주입되지 않습니다.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="라이트 모드의 플로팅 상태 표시줄과 접힌 미니 필, 그리고 인라인 설정 서랍이 열린 다크 모드"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="추론 강도가 높음으로 설정된 모델 선택 메뉴"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="추론 강도가 최고로 설정된 모델 선택 메뉴"></a>
</p>

<p align="center"><sub>추론 강도 높음과 최고 비교 보기</sub></p>

## 계정 및 모델

> [!IMPORTANT]
> 클라이언트를 패치하는 기능(UI 번역, 채팅 오버레이, Google 계정 전환 및 외부 모델)에는 검증된 Antigravity 빌드(현재 Windows x64 **2.41.1**)가 필요합니다. 외부 모델이나 계정 전환에 의존하는 경우 호환 릴리스가 나올 때까지 업데이트를 보류하세요. 패치 없는 도구(세션, 사용량, 네트워크 진단, 기억 보조 및 [Regravity 플러그인](#antigravity-플러그인))는 클라이언트 업데이트 후에도 계속 작동합니다.

- **Google 계정**: Antigravity 안에서 로그인한 뒤 **Google 계정**(`Google 账号`)에서 **현재 계정 저장**을 클릭합니다. **Google 계정 추가**로 로컬 프로젝트와 대화 기록을 공유하는 계정을 더 추가하고, `FREE`/`PRO`/`ULTRA` 등급과 한도를 확인한 뒤 **전환 후 다시 시작**으로 전환하세요.
- **ChatGPT 및 사용자 지정 서비스**: **공급자 및 모델**(`供应商和模型`)에서 ChatGPT에 로그인하거나, **로컬 스캔**(`扫描本机`)으로 로컬 루프백 서버를 찾거나, 사용자 지정 서비스(**Chat Completions**, **Responses**, **Anthropic Messages**)를 추가합니다. 모델을 고르고 **선택한 모델 테스트**로 일괄 검증하며, 지원되는 ChatGPT 모델의 **고속 모드** 전환과 Orchestrator 실행 활성화도 가능합니다.
- **모델 라우팅**: **모델 라우팅**(`模型调度`)에서 **메인 대화 자동 대체**(429·할당량 소진·5xx 시 순차 전환, ChatGPT 계정 순환, 모델별 규칙 및 쿨다운)와 **하위 작업 절약 라우팅**(읽기 전용 리서치 서브에이전트 및 백그라운드 제목·요약 분리 라우팅, 작업별 추론 강도 설정 및 오류 시 원래 모델 자동 복귀)이 서로 독립적으로 동작합니다.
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

이 세 가지 읽기 전용 도구는 패치 없이 `regravity.exe` 창에서 바로 사용하거나, 아래 [Regravity 플러그인](#antigravity-플러그인)을 통해 Antigravity 내부에서 직접 사용할 수 있습니다.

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

## Antigravity 플러그인

**Windows, macOS, Linux**(**Antigravity 2.39+** 및 **Node.js 22.5+**)에서는 `app.asar`를 수정하지 않는 단독 플러그인 [`plugins/regravity`](../../plugins/regravity/README.md)를 왼쪽 사이드바나 채팅 보조 패널(`+` 메뉴)에서 바로 열 수 있습니다.

- **4탭 워크스페이스 및 Agent 도구**: 로컬 **세션 관리**(북마크 메모, 채팅 입력창에 인계 알약 첨부, `~/Downloads`로 `.md` 내보내기), **사용량 및 캐시 건강 점검**, **네트워크 진단 및 Cloudflare 속도 측정**을 제공하며 채팅에서 Agent에게 바로 요청할 수도 있습니다(유휴 컨텍스트 약 `115 tokens`).
- **즉시 적용되는 훅 스위치**: **압축 후 기억 보조**(기본 켜짐), **장시간 작업 완료 알림**, **위험 명령어·민감 파일 보호**를 재시작 없이 전환합니다(꺼진 항목은 오버헤드 `0 ms`).

**Antigravity Agent 원클릭 설치·업데이트(아래 프롬프트를 채팅에 붙여넣어 전송):**

```text
Regravity 플러그인을 설치(또는 업데이트)해 주세요: Node.js 22.5+ 설치 여부를 확인한 뒤 https://github.com/wadewu-ml/regravity 에서 plugins/regravity 디렉터리만 가져와 전역 Antigravity 플러그인 폴더(macOS/Linux는 ~/.gemini/config/plugins/regravity, Windows는 %USERPROFILE%\.gemini\config\plugins\regravity)에 설치하고 임시 파일은 정리해 주세요. ~/.gemini/config/config.json 은 직접 수정하지 말고, 플러그인과 regravity_studio 서버가 준비되었는지 확인한 뒤 [Regravity](customization://regravity) 관리 링크를 알려 주세요.
```

수동 설치 경로와 `regravity.exe` 기능 비교표는 **[Regravity Plugin Guide](../../plugins/regravity/README.md)**를 참고하세요.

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
