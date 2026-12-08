<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Regravity 아이콘">
  <h1>Regravity</h1>
  <p><em>Antigravity가 날아오를 때, Regravity가 당신의 언어와 제어권을 되찾아 줍니다.</em></p>
  <p>휴대용 도구 Regravity는 Windows용 <strong>Google Antigravity</strong>에 번역 팩 18개, 세션 지표 및 모델 한도, 추론 강도 슬라이더, 플로팅 상태 표시줄, 로컬 세션 사용량 및 세션 관리, Google 계정 전환, ChatGPT 구독 및 OpenAI 호환 모델을 제공합니다. 설정 창은 19개 언어를 지원합니다.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="최신 Windows x64용 Regravity 다운로드"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub 릴리스"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.39.0_tested-18181B?style=flat" alt="Antigravity App 2.39.0 호환 확인">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="MIT 라이선스"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <strong>한국어</strong> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="../images/language-settings.webp">
    <img src="../images/language-settings.webp" width="580" alt="Antigravity v2.37.0, 왼쪽 사이드바 탐색 및 중국어 간체가 선택된 Regravity 설정 화면">
  </a>
  <br>
  <sub>Antigravity 2.37.0를 사용한 Regravity 설정 화면입니다.</sub>
</p>

## 주요 기능

- **번역 팩 18개, 대화 내용 비간섭** — 설정, 채팅 제어, 모델 메뉴, 기본 메뉴, 종료 안내를 `zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg`로 번역하며 입력이나 대화 내용은 변경하지 않습니다.
- **대화 지표 및 모델 한도** *(선택)* — 모델 선택기 옆에 적응형 필을 추가합니다(넓은 화면에서는 활성 모델 한도와 스트리밍 속도를 펼치고 팝오버 우측 상단에서 링만 표시로 전환 가능). 마우스를 올리면 컨텍스트 사용량, 스트리밍/전체 속도, 캐시 적중률, 첫 토큰 지연 시간 및 초기화 시각을 확인할 수 있습니다.
- **추론 강도 슬라이더** *(선택)* — 추론 강도를 선택할 수 있는 모델의 선택 메뉴 안에 캡슐형 슬라이더를 추가합니다.
- **플로팅 상태 표시줄** *(선택)* — Antigravity가 백그라운드에 있을 때 실행 중, 확인 대기, 완료, 오류 상태의 대화를 항상 위에 표시되는 컴팩트한 바로 보여 줍니다. 행을 클릭해 해당 대화로 바로 이동하거나 미니 필로 접을 수 있으며, 투명도·항상 위 고정·활성 시 표시·알림음을 바 안에서 바로 조정할 수 있습니다.
- **컨텍스트 압축 후 자동 복원** *(선택)* — Antigravity 기본 `PreInvocation` 훅을 등록해 긴 대화 압축 후 핵심 목표와 활성 파일 맥락을 자동으로 복원합니다(클라이언트 수정 없이 즉시 적용).
- **세션 사용량 및 로컬 세션 관리** *(내장·읽기 전용)* — **세션 사용량**에서 총 토큰 수, 캐시 적중률, 활동 히트맵, 일별 추이를 확인하고, **세션 관리**에서 전체 검색, 프로젝트별 묶기, 대화 읽기(접을 수 있는 사고 블록과 원클릭 도구 숨기기 지원), 메모가 포함된 북마크, Markdown 내보내기, 오래된 대화의 휴지통 정리를 수행할 수 있습니다.
- **공급자 및 모델** *(선택)* — 로컬 기록을 공유하는 Google 계정 전환과 함께 Regravity 내에서 계정별 구독 등급(`FREE` / `PRO` / `ULTRA`) 및 남은 한도를 바로 확인하고, ChatGPT 구독 모델(고속 모드 지원)이나 사용자 지정 OpenAI 호환 서비스를 채팅과 Orchestrator 실행 모델로 사용할 수 있습니다.
- **네트워크 진단** *(내장·수동 실행)* — 시스템/환경 변수 프록시와 TUN 어댑터를 자동 감지하고 IPv4/IPv6 출구와 지역 충돌을 확인합니다. AI 전용(Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub, 사용자 지정 서비스) 또는 스트리밍 포함 전체 진단, 별도 속도 측정 및 익명화 보고서 복사를 지원합니다.
- **독립 조합 및 바이트 단위 복원** — 각 확장 기능은 개별적으로 켤 수 있고 기본 영어 UI와도 호환됩니다. 설치된 Antigravity와 같은 버전의 원본 백업으로 언제든 복원할 수 있습니다.

## 빠른 시작

> [!TIP]
> 괄호 안의 중국어 표기는 위 스크린샷의 버튼 이름입니다.

왼쪽 사이드바 하단에서 설정 창의 언어를 선택할 수 있습니다. 바로 위의 **계정 정보 숨기기**(`隐私打码`) 스위치를 켜면 스크린샷을 찍을 때 모든 화면의 민감한 정보를 가릴 수 있으며, **설정**(`设置`)에서 **테마**(`外观主题`)를 **시스템**, **라이트**, **다크** 중 하나로 전환할 수 있습니다.

### 설정 적용

1. `regravity.exe`를 실행합니다. 설치 위치가 다르게 표시되면 **위치 변경**(`更改位置`)을 눌러 `Antigravity.exe`가 있는 폴더를 선택합니다.
2. **언어**(`界面语言`)에서 언어를 선택합니다(영어 화면에서 부가 기능만 쓰려면 **English** 선택).
3. 왼쪽 사이드바의 **기능 확장**(`功能增强`)을 열어 필요에 따라 **세션 지표**(`会话指标`), **추론 강도 슬라이더**(`思考强度滑块`), **플로팅 상태 표시줄**(`悬浮状态条`), 또는 **압축 후 컨텍스트 자동 복구**(`上下文压缩后自动恢复`)를 켭니다.
4. 작업을 저장하고 Antigravity를 종료한 뒤 오른쪽 아래 **변경 사항 적용**(`应用更改`)을 누릅니다. Antigravity가 새 설정으로 열리면(**Antigravity 열기** / `打开 Antigravity` 지원) 도구는 닫아도 됩니다.

> [!WARNING]
> Antigravity가 실행 중이라는 안내가 뜨면 작업을 저장하고 정상적으로 종료하세요. **강제 종료 후 다시 시도**(`强制退出并重试`)를 사용하면 진행 중인 세션이 중단되고 저장하지 않은 변경 사항이 사라질 수 있습니다.

### 다시 적용 및 복원

- **다시 적용** — Regravity 업데이트로 번역이나 확장 기능이 바뀌면 **다시 적용**(`重新应用`)을 눌러 반영하세요.
- **공식 버전 복원** — Antigravity를 종료한 뒤 왼쪽 사이드바의 **설정**(`设置`)을 열고 **공식 버전 복원**(`还原官方版本`)을 누른 다음 확인하면 선택한 설치에서 번역과 확장 기능이 제거됩니다.

> [!IMPORTANT]
> 처음 적용할 때 도구가 Antigravity 설치 폴더에 원본 파일을 `resources/app.asar.clean-backup`으로 자동 백업합니다. 나중에 복원하려면 이 파일을 보관하세요.

## 선택 기능

### 세션 지표 및 모델별 남은 한도

- **첫 메시지 전에도 한도 확인** — 모델 선택기 옆의 링이나 펼쳐진 표시기에 포인터를 올리면 모델 그룹과 기간별 Google 잔여 한도를 볼 수 있습니다. 백분율 위에 포인터를 올리면 현지 초기화 시각이 표시됩니다.
- **모델 호출 후 실시간 지표** — 표시기에 추정 컨텍스트 사용률이 나타납니다. 패널에서 **스트리밍 속도**, **전체 출력 속도**(추론 토큰 포함), 캐시 적중률, 첫 토큰 지연 시간도 확인할 수 있습니다. 표시기를 눌러 패널을 고정하거나 닫고 상단 버튼에서 **자동 확장**과 **링만 표시**를 전환합니다.
- **패널별 독립 집계** — 분할 화면, 사이드 채팅, 하위 에이전트 패널은 각각 해당 세션 로컬 기록의 가장 최근 모델 호출 데이터를 표시하며 값이 없으면 `—`로 나타납니다.

<p align="center">
  <a href="../images/session-quota-before-first-call.webp">
    <img src="../images/session-quota-before-first-call.webp" width="420" alt="원형 표시기 위에 열린 세션 지표 및 모델별 남은 한도 패널">
  </a>
  <br>
  <sub>첫 호출 전에도 한도를 바로 확인할 수 있으며, 모델 호출 후 상단 지표가 자동으로 채워집니다.</sub>
</p>

### 추론 강도 슬라이더

**추론 강도 슬라이더**(`思考强度滑块`)를 켜고 적용하면, 추론 강도를 선택할 수 있는 모델의 메뉴 안(사용량 항목 위)에 슬라이더가 표시됩니다. 끌어 단계를 확인하고 놓으면 적용됩니다.

<p align="center">
  <a href="../images/thinking-effort-high.webp">
    <img src="../images/thinking-effort-high.webp" height="340" alt="추론 강도가 높음으로 설정된 모델 선택 메뉴">
  </a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-max.webp">
    <img src="../images/thinking-effort-max.webp" height="340" alt="추론 강도가 최고로 설정된 모델 선택 메뉴">
  </a>
  <br>
  <sub>일반 단계(높음)와 강조된 최고 단계(최고)를 모델 메뉴에서 바로 전환할 수 있습니다.</sub>
</p>

### 플로팅 상태 표시줄

왼쪽 사이드바의 **기능 확장**(`功能增强`)에서 **플로팅 상태 표시줄**(`悬浮状态条`)을 켜고 변경 사항을 적용하세요:

- **백그라운드 활동을 한눈에 확인** — Antigravity가 포커스를 잃었을 때 컴팩트한 플로팅 창이 실행 중, 확인 대기, 완료, 오류 상태의 대화를 상태 아이콘, 경과 시간 타이머, 작업 공간 태그와 함께 두 줄로 표시합니다. 행을 클릭하면 Antigravity를 복원하고 해당 대화로 바로 이동합니다.
- **미니 필 축소, 정리 및 스마트 숨김** — 상태별 개수만 보이는 슬림한 미니 필로 접거나 드래그해 원하는 위치로 옮길 수 있고(크기가 바뀌어도 가장 가까운 화면 가장자리에 고정됨), 완료된 행은 개별적으로 닫거나 한 번에 비울 수 있습니다. 바를 닫아 두면 다른 대화가 확인 대기·완료·오류 상태가 될 때까지 숨김 상태를 유지합니다.
- **인라인 설정 서랍** — 바의 톱니바퀴 아이콘을 클릭해 **투명도**(55%–100%, 서랍이 닫혀 있을 때 마우스를 올리면 100%로 복원), **항상 위에 표시**, **Antigravity 사용 중에도 표시**, **알림음**을 바로 조정할 수 있습니다.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="라이트 모드의 플로팅 상태 표시줄과 접힌 미니 필, 그리고 인라인 설정 서랍이 열린 다크 모드">
  </a>
  <br>
  <sub>라이트 모드의 플로팅 상태 표시줄(확장 카드 및 미니 필)과 인라인 설정 서랍이 열린 다크 모드.</sub>
</p>

### 압축 후 컨텍스트 자동 복구

설정 창에서 **압축 후 컨텍스트 자동 복구** 스위치를 켜면 즉시 적용됩니다. **변경사항 적용** 클릭이나 Antigravity 재시작이 필요하지 않습니다:

- **비침습 훅 및 런타임 자동 선택** — 활성화하면 `Node.js → Python 3 → PowerShell` 순으로 로컬 런타임을 자동 선택하고, 기존 사용자 훅을 보존한 채 `~/.gemini/config/hooks.json`에 `regravity-compact-rehydrate`(`PreInvocation`) 항목과 보조 스크립트를 추가합니다. 스위치를 끄면 항목과 스크립트를 함께 제거합니다(**원본 복원**은 클라이언트 아카이브만 복원하며 `hooks.json`은 건드리지 않습니다).
- **새 압축 발생 시 한 번만 주입** — 일반 턴에서는 즉시 `{}`를 반환해 부담이 거의 없습니다. 대화 기록에 새 컨텍스트 압축 이벤트가 생겼을 때만 핵심 요약(초기 요청과 최근 사용자 요청, 최근 수정·조회한 파일, 최근 주요 작업)을 한 번 주입하며, 켜기 전에 발생한 오래된 압축은 건너뜁니다.
- **자동 마스킹 및 선택 사용** — 주입 전에 Bearer 토큰, API 키, 개인 키 등 민감 정보를 자동 마스킹하고 출력 크기를 제한합니다(기본 16 KB). 기본 압축만으로 충분하다면 꺼 두고, 긴 대화에서 초기 제약이 자주 잊히거나 파일을 다시 찾는 경우에 켜서 사용하세요.

### 공급자 및 모델

> [!IMPORTANT]
> **Google 계정 전환**과 **외부 모델 연동**은 검증된 Antigravity 빌드(현재 Windows x64용 **2.39.0**)가 필요합니다. Antigravity가 새 버전으로 업데이트된 후 호환되는 Regravity 릴리스가 나오기 전까지 이 두 기능은 일시적으로 사용할 수 없을 수 있습니다(번역 및 기타 확장 기능은 대개 영향을 받지 않습니다). 이 기능들에 의존한다면 Regravity가 새 버전을 지원할 때까지 Antigravity 업데이트를 보류하세요.

왼쪽 사이드바에서 **Google 계정**(`Google 账号`) 또는 **공급자 및 모델**(`供应商和模型`)을 열고 Windows x64용 Antigravity 2.39.0에 기능을 활성화하세요:

- **Google 계정 및 ChatGPT 구독** — Antigravity에서 Google에 로그인하고 Regravity의 **현재 계정 저장**을 누릅니다. 다른 Google 계정을 추가하려면 **Google 계정 추가**를 눌러 현재 계정을 백업하고 Antigravity를 로그인 화면으로 다시 시작한 뒤, 거기서 로그인하세요. Regravity가 새 계정을 자동으로 저장합니다. 저장된 계정에는 구독 등급 배지(`FREE`, `PRO`, `ULTRA`)와 모델 그룹별 남은 한도 및 초기화 시각이 표시되므로 **전환 후 다시 시작**을 누르기 전에 여유 한도를 확인할 수 있습니다. ChatGPT는 기본 브라우저로 로그인하거나 링크를 복사해 다른 브라우저에서 인증할 수 있으며, 모든 Google 계정이 로컬 프로젝트와 대화 기록을 공유합니다. **모델**에서 ChatGPT 모델을 선택해 한 번 적용하면 채팅 메뉴에서 전환할 수 있습니다. Google 계정에 Orchestrator 권한이 있으면 적용 전 Orchestrator 실행 옵션을 켜 Neon 계획 + GPT 실행 조합을 사용할 수 있습니다.
- **사용자 지정 OpenAI 호환 서비스** — **공급자 → 사용자 지정 서비스**에 이름과 API 기본 URL을 입력하고, 인증이 필요한 서비스만 API 키를 입력합니다(인증이 필요 없는 서비스는 비워 둘 수 있음). **Chat Completions**(기본) 또는 **Responses**를 선택합니다(Magpie 등 로컬 게이트웨이는 `http://127.0.0.1:3425/v1` 같은 루프백 URL 지원). **모델**에서 목록을 가져오거나 모델 ID를 직접 추가해 다중 선택하고, **선택한 모델 테스트**로 채팅과 도구 호출을 일괄 테스트한 뒤 한 번에 적용할 수 있습니다. **모델 설정**에서 표시 이름 편집, 단일 모델 테스트, 컨텍스트 길이 지정(비워 두면 서비스 보고값, 미지정 시 기본 8,192 토큰)이 가능합니다. 사용자 지정 서비스 모델도 Orchestrator 실행 모델로 쓰려면 적용 전 **Orchestrator가 사용자 지정 서비스 모델을 실행 모델로 사용하도록 허용**을 켜고 **모델 설정**에서 컨텍스트 길이를 확인하세요(Google 계정에 Orchestrator 권한 필요).
- **개별 스위치, 고속 모드 및 개인정보 가리기** — ChatGPT와 각 사용자 지정 서비스는 개별 스위치를 제공하며, 새 서비스는 기본적으로 꺼져 있고 첫 모델을 고르면 대기 상태로 표시됩니다. **적용 후 다시 시작**을 누르면 변경 사항이 활성화되고, **변경 취소**를 누르면 대기 중인 변경 사항이 폐기됩니다. 비활성화해도 계정·키·모델 선택 및 이전 Orchestrator 실행 설정은 유지됩니다. 지원 ChatGPT 모델은 모델명 옆 번개 아이콘으로 **고속 모드**를 전환할 수 있습니다(외곽선=꺼짐, 채움=켜짐, 구독 한도를 더 많이 사용, 계정·모델별 저장, 추론 강도와 독립). 왼쪽 사이드바 하단의 **계정 정보 숨기기**(`隐私打码`) 스위치를 켜면 앱 전체에서 설치 경로, 계정, 서비스 URL, 세션 사용량, 세션 기록, 로그를 한 번에 가릴 수 있습니다.
- **데이터 라우팅, 계정 전환 및 정리** — 구독 모델이나 사용자 지정 서비스를 사용하면 대화 기록, 관련 코드, 도구 결과가 해당 계정 또는 키로 OpenAI나 지정 엔드포인트에 전송됩니다. ChatGPT 계정 전환은 확인 후 재시작 없이 적용되며(진행 중인 도구 결과는 요청한 계정으로 반환), Google 계정 전환은 **전환 후 다시 시작**을 사용합니다. 기능 해제나 복원 시 로컬 항목과 인증은 유지됩니다. ChatGPT 연결 해제는 Regravity에서 삭제하세요. 저장된 Google 계정을 제거하면 Regravity의 로컬 사본이 삭제되며, 현재 Google 세션을 종료하려면 Antigravity에서 로그아웃하세요.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="ULTRA, PRO, FREE 등급 배지와 모델 그룹별 남은 한도 막대가 표시된 저장된 Google 계정 목록"></a>
  <br>
  <sub>구독 등급 배지와 모델 그룹별 한도 현황이 표시된 저장된 Google 계정(계정 정보 숨기기 적용).</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="계정 정보를 숨긴 공급자 설정 화면"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="채팅에 사용할 모델 여러 개 선택"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="채팅 모델 선택 메뉴와 추론 강도 슬라이더"></a><br>
        <sub>채팅 모델 선택 메뉴와 추론 강도 슬라이더</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol 고속 모드 도움말에 표시된 속도 2배 및 사용량 증가 안내"></a><br>
        <sub>GPT-6.2 Sol 고속 모드 도움말에 표시된 속도 2배 및 사용량 증가 안내</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator 설정: Gemini 4 Neon이 계획하고 GPT-6.2 Sol이 실행"></a><br>
        <sub>Orchestrator 설정: Gemini 4 Neon이 계획하고 GPT-6.2 Sol이 실행</sub>
      </p>
    </td>
  </tr>
</table>

### 세션 사용량 및 로컬 세션 관리

두 화면 모두 Regravity 안에 기본 제공되며 로컬 Antigravity 데이터를 읽기 전용으로 불러오므로 클라이언트 패치나 재시작이 필요하지 않습니다:

- **세션 사용량**(`会话用量`) — 로컬 대화 데이터베이스를 스캔해 총 토큰 수, 캐시 적중률, 활동 히트맵, 일별 추이, 모델별 및 작업 공간별 내역을 요약합니다.
- **세션 관리**(`会话管理`) — 제목, 메시지, 코드 전체 텍스트 검색; 작업 공간 필터링 및 정렬(최근 활동순, 오래된순, 프로젝트별 묶기, 크기순, 메시지 수순); 접을 수 있는 사고 블록, 연속 도구 호출 자동 접기, 복사 및 `.md` 내보내기에도 적용되는 **도구 표시** 스위치를 갖춘 대화 뷰어; 검색 가능한 메모를 남길 수 있는 메시지 및 전체 세션 북마크; 그리고 Windows 휴지통으로의 개별 또는 일괄 정리를 지원합니다.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="토큰 요약, 활동 히트맵, 일별 추이가 표시된 세션 사용량 대시보드"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="북마크, 사고 블록, 도구 표시 토글이 있는 다크 모드의 로컬 세션 관리"></a>
  <br>
  <sub>세션 사용량 대시보드(라이트 모드)와 로컬 세션 관리 뷰어(다크 모드).</sub>
</p>

## 업데이트 및 CLI

### 업데이트

- **Antigravity 업데이트 후** — 번역이나 기능이 사라지면 페이지 상단의 호환 버전을 확인한 뒤 도구를 다시 열어 설정을 적용하세요. 단, Google 계정 전환과 외부 모델 연동은 호환되는 Regravity 업데이트가 출시되기 전까지 새 Antigravity 버전에서 일시적으로 지원되지 않을 수 있으므로, 이 기능들에 의존한다면 Antigravity 업데이트를 보류하세요.
- **도구 자동 업데이트** — 실행 시 이전 확인 결과를 바탕으로 GitHub 조회 여부를 결정하며 성공 후 최소 6시간 간격을 둡니다. 왼쪽 사이드바의 **설정**(`设置`)에 파란 점이 표시되면 새 릴리스가 있다는 뜻이며, 열어 변경 내역을 확인하고 그 자리에서 바로 업데이트할 수 있습니다. **설정**(`设置`)에서 자동 확인을 켜고 끌 수 있으며, **업데이트 확인**(`检查更新`)으로 언제든 수동 확인할 수 있습니다.

도구에서 업데이트할 수 없다면 [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)를 다운로드한 뒤 Regravity를 종료하고 이전 실행 파일을 교체하세요. 기존 설정은 그대로 유지됩니다.

### PowerShell CLI

`regravity.exe`가 있는 폴더에서 PowerShell을 열어 실행합니다:

공급자를 켜거나 끄는 명령은 Antigravity의 표시 언어도 영어로 설정합니다. 한국어를 유지하려면 `en`을 `ko`로 바꾸세요.

| 작업 | 명령 |
| --- | --- |
| 언어 코드 목록 보기 | `.\regravity.exe locales` |
| 한국어 적용 | `.\regravity.exe apply --locale ko` |
| 기본 영어 + 세션 지표 | `.\regravity.exe apply --locale en --session-metrics` |
| 기본 영어 + 추론 강도 슬라이더 | `.\regravity.exe apply --locale en --effort-slider` |
| 기본 영어 + 플로팅 상태 표시줄 | `.\regravity.exe apply --locale en --floating-hud` |
| 공급자 및 모델 활성화 | `.\regravity.exe apply --locale en --account-models` |
| 공급자 및 모델 비활성화 | `.\regravity.exe apply --locale en --account-models=false` |
| 압축 후 컨텍스트 자동 복구 활성화 | `.\regravity.exe rehydrate --enable` |
| 압축 후 컨텍스트 자동 복구 비활성화 | `.\regravity.exe rehydrate --disable` |
| 개인 정보를 제외한 진단 정보 출력(JSON) | `.\regravity.exe doctor` |
| 현재 설정 확인 | `.\regravity.exe status` |
| 공식 버전 복원 | `.\regravity.exe restore` |
| 모든 옵션 보기 | `.\regravity.exe --help` |

### 소스에서 빌드

Windows, PowerShell 7, Go 1.26.3 이상, Wails v2 CLI가 필요합니다:

```powershell
.\build.ps1 -Target gui
```

`build/bin/regravity.exe`에 생성됩니다.

## 문제 해결

- **실행 시 WebView2가 필요하다는 안내가 표시될 때** — [Microsoft Edge WebView2 런타임](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download)을 설치한 뒤 `regravity.exe`를 다시 실행하세요.

---

## 면책 조항

1. 본 프로젝트는 커뮤니티에서 유지 관리하는 비공식 도구이며 Google 또는 Antigravity 공식과 아무런 관련이 없습니다.
2. Google Antigravity 및 관련 상표의 모든 권리는 원저작권자에게 있습니다.
3. 본 도구는 학습 및 개인적인 용도로 제공됩니다. 관련 소프트웨어 이용 약관을 준수하여 사용하시기 바랍니다.

[MIT 라이선스](../../LICENSE)
