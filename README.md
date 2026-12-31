# hehehe

한국어 | [English](README.en.md)

주 에이전트가 계획·구현·검증·수정을 끝까지 맡고, 다른 모델은 필요할 때만 독립 리뷰어로 참여하는 개발 워크플로우 플러그인입니다. Codex와 Claude Code 양쪽에 설치할 수 있습니다. Codex에서는 Codex가 주 실행자이고 Claude가 리뷰어이며, Claude Code에서는 그 반대입니다.

아이디어 정리부터 구현, 브라우저 테스트, 출시 전 점검까지 하나의 흐름으로 연결하며 중단된 작업은 실행 상태를 기록해 이어서 진행할 수 있습니다.

## 0.5.1에서 달라진 점

독립 평가에서 같은 문제가 반복될 때 언제 수정을 멈추고 사용자에게 판단을 맡길지 정했습니다.

- **구현 전**에 항목별로 지원하는 입력, 기대 결과와 오류, 허용 오차, 제외 범위를 정합니다.
- **재평가**는 매번 새 대화에서 시작합니다. 평가자가 직접 고른 입력을 먼저 확인한 다음 이전 실패를 재현합니다.
- **같은 영역이 두 번 실패하면** 공통 원인과 영향을 받는 경로를 조사합니다. 세 번째에는 자동 수정을 멈추고 사용자에게 다음 조치를 묻습니다.

독립 평가 결과가 도착하면 한 회차로 셉니다. 자체 검토와 테스트 재실행은 횟수에 포함하지 않습니다. [평가지시서와 회차 기록 방법](plugins/hehehe/skills/full-resolve/references/evaluation-brief.md)

두 도구를 함께 쓴다면 [빠른 시작](#빠른-시작)의 전역 설치 명령을 각각 실행하고 새 세션을 여세요. Codex에는 스킬 24개, Claude Code에는 Codex 전용 `doctor`를 제외한 23개가 설치됩니다.

## 주요 기능

- **Codex와 Claude Code 지원**: 같은 스킬을 두 도구에 각각 한 줄로 설치하며, 설치한 쪽의 에이전트가 주 실행자
- **주 에이전트 중심 실행**: 기획, 구현, 디버깅, 테스트와 최종 판단을 주 에이전트가 담당
- **선택적 교차 리뷰**: 코드·보안·마이그레이션 같은 고위험 변경을 다른 모델이 읽기 전용으로 교차 검토
- **전 과정 자동화**: 스펙 작성 → 구현 → 빌드 게이트 → 브라우저 검증 → 정리 → 문서화
- **적응형 아키텍처 게이트**: 별도의 프로젝트 점수 0~10으로 Lite·Standard·Strict를 자동 선택하고 프로필별 결합도 기준을 적용
- **프론트엔드 기본 정책**: 새 프론트엔드는 FSD와 Tailwind CSS를 기본으로 사용하며 명시적 사용자 요청을 우선
- **백엔드 데이터 정책**: 쓰기는 ORM 우선, 복잡한 조회는 Core/바인딩 SQL을 선택하며 Go는 기존 SQL 계층을 동등하게 지원
- **설치 없는 기본 관측**: 브라우저·애플리케이션·테스트 출력을 재사용하고, 기존 로그와 오류 응답을 검증. 새 계측은 요청이나 프로젝트 규칙이 있을 때만 추가
- **작업별 격리**: 작업 브랜치와 Git worktree를 재사용·생성하고 포트·로그·Compose·개발 DB 식별자를 작업별로 분리
- **하나의 확인 공간과 승인 후 main 반영**: 에이전트가 변경을 통합·검증하고 고정된 경로에서 후보를 보여준 뒤, 정확한 사용자 승인에 따라 같은 경로를 main으로 전환
- **서브에이전트 병렬 해결**: 독립 작업을 서브에이전트에 분배하고 주 에이전트가 통합·검증
- **실제 브라우저 테스트**: 인앱 브라우저로 클릭, 입력, 네트워크·콘솔 오류와 반응형 화면 확인
- **선택형 완료 게이트**: 검증 정책을 도입한 저장소에서는 검토된 커밋의 필수 검사를 실행하고 실패·미실행·유효기간 경과·검사 후 코드 변경 시 완료를 차단. 도입하지 않은 저장소는 프로젝트 자체 검사 결과를 기록한 뒤 완료
- **평가지시서 작성** — 기능의 보장 범위와 확인 절차를 실행 폴더에 기록합니다. 작은 기능은 요청이 있을 때 작성합니다. 독립 평가를 시작할지는 사용자나 조율 도구가 결정합니다.
- **실행 상태 복구**: `.hehehe/runs/`에 진행 상태를 보존하고 중단 지점부터 재개
- **저장소 지식 시스템**: 짧은 `AGENTS.md`, 문서 인덱스, 아키텍처 지도와 소스 지문으로 프로젝트 지식을 자동 생성·동기화·검증
- **드리프트·가비지 컬렉션**: 주기적 품질 감사로 변경량·크기·구조 위반을 찾고, 삭제 근거를 검증한 뒤 한 가지 대상만 유지보수 변경이나 PR로 처리
- **CI·PR 자율 루프**: 정확한 PR head SHA를 기준으로 리뷰 피드백과 CI 실패를 수정·재검증하고, 허용된 범위에서 ready 또는 merge 상태까지 진행
- **설치 진단**: hehehe 설치, Codex, 선택적 Claude와 프로젝트 상태를 읽기 전용으로 점검 (Codex 판)
- **UI 설계 지원**: 제품 성격에 맞는 UI 방향, 디자인 시스템과 구현 흐름 제공

전체 스킬 목록은 [USAGE.md](USAGE.md)에서 확인할 수 있습니다.

### 경량 수정과 위험 판단

`resolve`는 기존 패턴으로 고칠 수 있는 국소 버그에서 재현·원인 추적·수정·관련 테스트·리뷰를 수행합니다. 작업공간이 안전하고 관리 중인 실행이나 필수 절차가 없으면 실행 폴더를 만들지 않습니다. 저장소의 검증 정책은 현재 파일과 Git 이력을 함께 확인합니다. 과거 정책, 외부 검증 기준, 격리·전달 요구가 있거나 확인이 불확실하면 정식 절차를 사용합니다.

인증, 데이터 유실, 공유 쓰기 등 고위험 변경은 한 줄이어도 `full-resolve`로 전환합니다. `review`와 `preflight`도 같은 위험 기준으로 구조 검토 여부를 결정합니다. 저위험 경계 내부 변경의 채점을 생략하면 사유를, 필수 검토를 수행하지 못하면 미검증 항목을 보고합니다.

관리 실행이 없으면 브라우저 결과는 기본적으로 답변에 남깁니다. 기존 인터페이스로 요청을 충족하면 새 환경변수·플래그·설정 키는 별도로 제안합니다. 사용자 요청이나 기존 계약에서 요구하는 경우에만 추가합니다.

## 요구 사항

- Node.js 20 이상
- Codex에서 쓸 때: Codex CLI. Claude CLI는 선택 사항이며 독립 교차 리뷰를 요청할 때만 필요
- Claude Code에서 쓸 때: Claude Code CLI(`claude`). Codex CLI는 선택 사항이며 독립 교차 리뷰를 요청할 때만 필요

## 빠른 시작

### Codex: 모든 프로젝트에서 사용

```bash
npx harness-hehehe install --global
```

### Claude Code: 모든 프로젝트에서 사용

```bash
npx harness-hehehe install --claude
```

Claude Code용 판은 같은 스킬에서 역할만 뒤집은 것입니다. Claude가 계획·구현·검증을 맡고 Codex는 선택적 읽기 전용 리뷰어가 됩니다. 설치 후 새 Claude Code 세션에서 `/hehehe:full-resolve`처럼 호출합니다. 제거는 `npx harness-hehehe uninstall --claude`입니다.

### Codex: 현재 프로젝트에서만 사용

```bash
npx harness-hehehe install --project .
```

설치 후 Codex를 재시작하거나 새 스레드를 시작한 다음 스킬을 호출합니다.

```text
$hehehe:full-resolve 사용자 프로필 편집 기능을 구현하고 검증해줘
```

검증 정책을 도입하지 않은 저장소에서는 별도 설정 없이 실행을 완료할 수 있습니다. 신뢰 검증 게이트를 쓰려면 프로젝트 관리자가 [완료 게이트](#완료-게이트)의 최초 기준을 등록합니다.

## 설치 범위

| 범위 | 명령 | 플러그인 위치 | 동작 |
|---|---|---|---|
| Claude Code 전역 | `npx harness-hehehe install --claude` | `~/.claude/hehehe-marketplace/hehehe` | Claude Code에 등록하고 활성화 |
| Codex 전역 | `npx harness-hehehe install --global` | `~/plugins/hehehe` | 개인 마켓플레이스 등록 후 자동 활성화 |
| 현재 프로젝트 | `npx harness-hehehe install --project .` | `<project>/.agents/skills/hehehe-*` | 해당 프로젝트에서만 기본 로드 |
| 지정 프로젝트 | `npx harness-hehehe install --project <path>` | `<path>/.agents/skills/hehehe-*` | 지정한 프로젝트에서만 기본 로드 |

전역 설치는 `~/.agents/plugins/marketplace.json`의 다른 플러그인을 보존하고 `hehehe` 항목만 추가하거나 갱신합니다. 프로젝트 설치는 Codex CLI와 데스크톱 앱이 공통으로 탐색하는 `.agents/skills`에 `$hehehe:*` 스킬을 직접 배치하며 기존 프로젝트 스킬을 보존합니다. 이전 버전의 프로젝트 마켓플레이스 설치가 있으면 `hehehe` 항목만 마이그레이션합니다.

이전 프로젝트 설치 폴더 `plugins/hehehe`를 지우는 마이그레이션·제거는 **변경 전에 삭제 경로와 전체 내용 삭제를 확인**합니다. 기본값은 취소이며, 거절·입력 종료·비대화형 실행에서는 기존 스킬과 등록 정보를 보존합니다. `--dry-run`은 확인이 필요한 경로만 표시합니다. 자동 실행은 사용자가 해당 경로의 삭제를 승인한 뒤에만 `--confirm-legacy-removal "<삭제 대상의 절대 경로>"`를 지정하세요. 이 승인은 현재 호출의 정확한 경로에만 적용되며, Git 이력과 개인 파일도 폴더와 함께 삭제됩니다.

전역 설치·제거는 폴더 이름만으로 관리 대상을 판단하지 않습니다. 설치 시 대상 경로를 기록한 소유 표식을 남기며, 표식이 없는 구버전은 정확한 마켓플레이스 등록·플러그인 구성·번들 경로를 함께 확인합니다. 확인할 수 없는 폴더, 개인 파일이 섞인 구버전 폴더, Git 체크아웃과 연결 경로는 변경을 차단합니다. 표식이 있는 설치 폴더 전체는 갱신·제거 대상이므로 개인 파일은 그 밖에 보관하세요. `--dry-run`에도 같은 검사를 적용합니다.

같은 사용자 홈에서 전역 설치·제거가 겹치면 진행 중인 작업을 알리고 나중 호출을 중단합니다. 먼저 실행한 작업이 끝난 뒤 다시 시도하세요. `--dry-run`은 잠금이나 파일을 만들지 않습니다.

Windows와 macOS/Linux 모두 같은 명령을 사용합니다.

```bash
npx harness-hehehe install --project "D:\work\my-app"
npx harness-hehehe install --project /work/my-app
```

### CLI를 전역 설치

매번 `npx`를 사용하지 않으려면 설치 프로그램 자체를 전역으로 설치합니다.

```bash
npm install -g harness-hehehe
harness-hehehe install --global
harness-hehehe install --project .
```

전역 설치 후 실행 명령은 패키지명과 동일한 `harness-hehehe`입니다.

## 대표 워크플로우

### 아이디어에서 구현까지

```text
$hehehe:ideate 관리자 주문 처리 아이디어를 MVP 스펙으로 정리해줘
$hehehe:feature-spec 주문 상태 변경 기능의 인수 조건을 작성해줘
$hehehe:full-resolve 스펙을 구현하고 빌드와 브라우저 검증까지 완료해줘
$hehehe:frontend-architecture 프론트엔드 기능을 FSD와 Tailwind 기준으로 설계해줘
$hehehe:backend-architecture 백엔드 책임 분리와 ORM/SQL 선택을 검토해줘
$hehehe:observability API 오류 응답과 백엔드 로그를 구조화하고 검증해줘
$hehehe:resume 주문 오류 개선 작업의 작업공간과 실행 상태를 준비해줘
$hehehe:repository-knowledge
$hehehe:preflight 출시 가능한 상태인지 최종 확인해줘
```

`$hehehe:repository-knowledge`는 모드를 생략하면 초기화, 동기화, 안전한 수정과 신선도 재검사를 모두 자동 수행합니다. 필요할 때 `init`, `sync`, `check`, `status` 모드를 명시할 수 있습니다.

### 버그 해결과 리뷰

```text
$hehehe:resolve 로그인 후 리다이렉트가 반복되는 원인을 찾아서 고쳐줘
$hehehe:subagent-resolve 여러 모듈에 걸친 인증 변경을 서브에이전트로 나눠 구현하고 통합해줘
$hehehe:review 현재 변경을 버그와 회귀 위험 중심으로 검토해줘
$hehehe:review 인증 변경을 여러 독립 관점까지 포함해 검토해줘
$hehehe:maintain-codebase check 저장소 드리프트와 정리 대상을 점검해줘
$hehehe:pr-loop ready PR 42의 리뷰와 CI 실패를 처리해서 병합 준비 상태로 만들어줘
```

### UI 설계와 실제 화면 검증

```text
$hehehe:design-ui 분석 대시보드의 UI 방향을 제안해줘
$hehehe:implement-ui 선택한 방향으로 기존 프론트엔드에 구현해줘
$hehehe:browser-validate 데스크톱과 모바일에서 주요 흐름을 직접 테스트해줘
```

`browser-validate`는 코드를 읽거나 빌드만 확인하는 테스트가 아닙니다. 인앱 브라우저로 실제 페이지를 열고 클릭·입력·이동을 수행하며 콘솔 오류, 실패한 네트워크 요청과 레이아웃 회귀를 확인합니다.

### 진단과 작업 재개

```text
$hehehe:doctor 전역 설치와 현재 프로젝트 상태를 진단해줘
$hehehe:resume 중단된 작업공간과 hehehe 실행을 이어서 진행해줘
```

`doctor`는 파일을 수정하지 않고 `PASS`, `DEGRADED`, `BLOCKED` 상태와 근거를 보고합니다. `resume`은 작업 브랜치·worktree·로컬 런타임 식별자와 저장된 실행 목표를 함께 대조한 후 다음 단계부터 진행합니다.

작업명 전체의 해시로 한영 혼합 이름의 충돌을 방지하고, Git 공통 저장소를 기준으로 어느 worktree에서 재개해도 같은 런타임 식별자를 사용합니다. 기존 작업 브랜치는 `--branch`로 정확히 지정해 이어갑니다. `doctor`는 캐시 파일의 실제 내용과 브라우저 공급 스킬 설치 여부를 확인하며, 현재 채팅의 도구 사용 가능 여부는 별도로 확인합니다.

## 세션 간 작업 경험

`hehehe:experience-memory`는 선별한 문제·원인·해결 경험을 출처와 함께 기록하고, 실행별 기록 파일을 직접 읽어 검색합니다. 새 작업의 `resume init`은 관련 기억을 반환하며, 기록 외의 모든 명령은 읽기 전용입니다. 원문 삭제·내용 변경·만료·현재 코드와의 불일치는 회상에서 제외합니다. 기억은 참고 자료이며 승인·필수 검사·완료 판정은 기존 게이트가 담당합니다.

전체 대화나 로그를 자동 수집하지 않습니다. 기록은 실행별 `experience.json`에만 보관하며 별도 색인·DB·추가 런타임이 없습니다. 사용법과 보존 범위는 [경험 기억 스킬](plugins/hehehe/skills/experience-memory/SKILL.md)을 확인하세요.

긴 기록은 원문 출처가 포함된 축약본으로 반환하며 원본은 보존합니다. 기록과 검색어는 같은 유니코드 정규화와 단어 분리 규칙을 사용합니다.

## 완료 게이트

완료 게이트는 저장소별 선택 사항입니다. `.hehehe/verification-policy.json`을 도입했거나(작업 트리 또는 HEAD 이력에 존재) 외부에서 `HEHEHE_VERIFICATION_BASE`를 지정한 저장소에만 적용됩니다. 그 외 저장소에서는 `verify`가 `ungated`를 보고하고 `complete`가 `verification.mode: "ungated"`로 완료를 기록하며, 프로젝트 자체 검사를 실제로 실행해 기록하는 것이 검증입니다. 도입한 정책 파일을 삭제해도 게이트는 풀리지 않습니다. 이 절의 나머지는 게이트가 적용되는 저장소에 해당합니다.

게이트가 적용되는 저장소에서는 AI가 작성한 완료 기준이나 `PASS` 보고서만으로 작업을 완료하지 않습니다. `resume`의 `verify`가 검토된 커밋의 `.hehehe/verification-policy.json`에서 필수 검사·변경 경로별 추가 검사·보호 파일·결과 유효기간을 읽고, `complete`가 실제 실행 증거를 확인합니다.

### 최초 기준 등록

1. 프로젝트 관리자가 검증 정책, 테스트, 실행 명령과 CI 도구를 검토하고 기준 커밋을 확정합니다.
2. 신뢰하는 실행 환경에서 `HEHEHE_VERIFICATION_BASE`를 해당 커밋의 전체 SHA로 고정합니다. AI가 작업 브랜치의 `HEAD`를 자동 승인하거나 기준을 교체하도록 두지 않습니다.
3. 정책이나 기존의 보호된 검증 파일을 바꿀 때는 독립적인 검토를 거칩니다. 관리자는 `HEHEHE_VERIFICATION_APPROVED_HEAD`에 정확히 검토한 커밋을 지정할 수 있지만, 해당 실행도 기존 기준의 필수 검사를 사용합니다.

보호 파일 변경을 반영한 뒤에는 `verification-baseline.mjs plan`으로 기존·신규 기준과 요청 ID를 제시하고, **기준 교체를 별도로 승인받아** `promote`를 실행합니다. 이후 새 작업의 신뢰 실행 환경에 승인된 기준을 고정합니다. 진행 중인 실행의 기준은 바꾸지 않습니다. 1인 운영의 필수 CI 설정과 상세 순서는 [전달·기준 승격 지침](docs/runbooks/solo-owner-delivery.md)을 참고하세요.

프로젝트 설치에서는 다음 명령을 사용합니다. 환경 변수는 위에서 정한 신뢰 실행 환경이 제공해야 합니다.

```text
node .agents/skills/hehehe-resume/scripts/run-state.mjs init --project . --goal "작업 목표"
node .agents/skills/hehehe-resume/scripts/run-state.mjs verify --project . --json
node .agents/skills/hehehe-resume/scripts/run-state.mjs complete --project . --json
```

이미 활성 실행이 있으면 새로 초기화하지 말고 `resume`으로 이어갑니다. 전역 설치에서는 `<Plugin target>/skills/resume/scripts/run-state.mjs`를 사용합니다.

| 조건 | 완료 판정 |
|---|---|
| 현재 코드·HEAD·정책에 맞는 필수 검사가 모두 통과하고 증거가 유효함 | 허용 |
| 실패·미실행·시간 초과·허용되지 않은 테스트 건너뛰기 | 차단 |
| 검사 후 코드나 HEAD 변경, 결과 유효기간 경과 | 재검증 전까지 차단 |
| 로그 누락·결과 변조·승인 없는 기준 완화·미해결 `blocked` 상태 | 차단 |

### CI와 최초 도입

이 저장소의 `.github/workflows/verification.yml`은 PR 기준 커밋에서 실행 도구를 가져와 정확한 PR HEAD를 검사합니다. 관리자는 `completion-gate`를 저장소의 필수 검사로 지정하고 정책·워크플로 변경 권한을 보호해야 합니다. 로컬 완료와 원격 CI 통과는 별도 판정입니다.

구버전 기준 커밋에 정책이나 도구가 없으면 새 CI도 실패합니다. 최초 도입은 관리자가 검토한 기준을 정당한 도입 절차로 반영해야 하며, 이 기능은 초기 PR을 스스로 승인하는 예외를 제공하지 않습니다. 다른 프로젝트에는 해당 저장소에 맞는 CI 연결이 필요합니다.

로컬 무결성 검사는 동일 계정의 무제한 파일·환경 수정까지 격리하지 못합니다. 강제력이 필요한 병합 조건은 AI가 통제하지 않는 실행 환경과 저장소 보호 규칙에서 유지해야 합니다. 정책 형식, 승인 범위와 운영 절차는 [검증 정책 안내](plugins/hehehe/skills/resume/references/verification-policy.md)를 참고하세요.

## 통합·사용자 확인·main 반영

사용자가 통합 전달 흐름을 요청하거나 저장소에 설정하면, 메인 에이전트가 서브에이전트 변경을 모아 충돌 해결과 전체 검증을 맡습니다. 한 작업의 서브에이전트는 기본적으로 같은 작업 worktree를 공유합니다. 독립 브랜치가 여러 개여도 사용자가 각각 테스트할 필요 없이 통합 결과 하나만 확인합니다.

```text
작업·서브에이전트 구현 → 변경 통합 → 고정 확인 경로에서 전체 검증
                    → 사용자 승인 대기 → 승인된 후보를 local main에 반영
```

처음 지정한 확인 경로와 대상 브랜치는 저장소별로 고정합니다. 승인 대기 중에는 후보를 수정하지 않으며, 수정이 필요하면 새 후보를 검증하고 새 승인을 받습니다. 승인 후에는 같은 확인 경로가 main을 체크아웃하므로 폴더를 옮겨 다닐 필요가 없습니다.

프로젝트 설치의 실행 예시입니다. 에이전트가 범위 내 변경을 검토·커밋한 뒤 수행합니다.

```text
node .agents/skills/hehehe-resume/scripts/delivery.mjs prepare --project . --target main --review-path <고정된-확인-폴더> --source <작업-브랜치> --json
node .agents/skills/hehehe-resume/scripts/delivery.mjs status --project . --json
```

최초 설정 후에는 경로와 대상 브랜치를 다시 지정하지 않습니다. 여러 독립 브랜치는 `--source`를 반복해 전달합니다. `prepare`는 main을 변경하지 않습니다. 기준이 아직 없는 최초 도입에서만 `--bootstrap-review`로 제안된 검사를 실행해 확인 후보를 만들 수 있으며, 이것은 검증 기준을 승인하는 동작이 아닙니다.

`awaiting_approval`이 되면 에이전트는 확인 경로, 후보 SHA, 당시 main SHA, 승인 요청 ID와 검사 결과를 제공합니다. 사용자가 그 후보를 승인한 뒤에만 신뢰하는 실행 환경이 정확한 승인 정보를 전달하고 `delivery.mjs merge`를 실행합니다. 최초 검증 정책 도입에는 정책 자체의 승인도 필요합니다.

main이나 후보가 달라졌거나 검증 결과가 오래되면 병합을 차단합니다. 성공 시 `merged`와 실제 main SHA를 확인하고, 같은 확인 폴더가 깨끗한 main 상태인지 검증합니다. 병합 후 별도 기준 승격 승인을 기다리다 결과가 만료되면, 동일한 후보와 기존 기준으로 `delivery.mjs verify`를 다시 실행합니다. 실패·미실행 결과는 승격을 허용하지 않습니다. 원격 push·npm 배포·작업 worktree 삭제는 별도 권한입니다. 자세한 명령과 복구 절차는 [통합 전달 안내](plugins/hehehe/skills/resume/references/integration-delivery.md)를 참고하세요.

## CLI 명령

```text
harness-hehehe install --global [--dry-run]
harness-hehehe install --claude [--dry-run]
harness-hehehe install --project [path] [--dry-run] [--confirm-legacy-removal <absolute-path>]
harness-hehehe uninstall --global [--dry-run]
harness-hehehe uninstall --claude [--dry-run]
harness-hehehe uninstall --project [path] [--dry-run] [--confirm-legacy-removal <absolute-path>]
harness-hehehe profile [path] [--json] [--write]
  [--config path] [--allow-downgrade]
```

### 아키텍처 프로필

비단순 애플리케이션 작업에서는 보안·데이터 위험, 도메인 복잡도, 연동 복잡도, 운영 위험, 협업 압력을 각각 `0~2`로 평가합니다.

| 프로젝트 점수 | 프로필 | 결합도 통과 | 개선 또는 사유 기록 | 실패 |
|---|---|---|---|---|
| `0-3` | Lite | `0-4` | `5-6` | `7-10` |
| `4-6` | Standard | `0-3` | `4-5` | `6-10` |
| `7-10` | Strict | `0-2` | `3-4` | `5-10` |

프로젝트 점수와 변경 단위의 결합도 점수는 서로 다른 값입니다. 구조적 경계 위반은 모든 프로필에서 차단합니다. 다음 명령으로 보고서를 생성하거나 갱신합니다.

```bash
npx harness-hehehe profile . --write
```

자동 판정으로 알 수 없는 비즈니스 맥락이나 고정 프로필은 `.hehehe/architecture-policy.json`에 선언할 수 있습니다.

변경 없이 설치 경로와 범위만 확인할 수 있습니다.

```bash
npx harness-hehehe install --global --dry-run
npx harness-hehehe install --project . --dry-run
```

설치기는 번들 매니페스트와 스킬 frontmatter를 먼저 검증합니다. 전역 플러그인과 프로젝트 스킬은 임시 경로에서 새 번들을 준비한 뒤 교체하며, 기존 마켓플레이스나 프로젝트 스킬을 조용히 덮어쓰지 않습니다.

## 업데이트

같은 설치 명령을 다시 실행하면 현재 설치를 최신 배포본으로 교체합니다.

```bash
npx harness-hehehe@latest install --global
npx harness-hehehe@latest install --claude
npx harness-hehehe@latest install --project .
```

사용하는 설치 범위의 명령만 실행하고 Codex 또는 Claude Code에서 새 세션을 시작하세요.

설치 설정 JSON은 기존 파일을 먼저 지우지 않고 원자 교체하므로 갱신 실패 시 원본이 유지됩니다. 설치 폴더 교체 후 원상 복구까지 실패하면 오류에 표시된 백업 경로를 보존합니다. 해당 백업은 재설치가 성공해도 자동 삭제하지 않으며, 복원할 때는 현재 대상의 파일을 먼저 확인해야 합니다.

## 제거

```bash
npx harness-hehehe uninstall --global
npx harness-hehehe uninstall --claude
npx harness-hehehe uninstall --project .
```

기존 마켓플레이스의 다른 플러그인은 유지하고 `hehehe` 항목과 해당 설치 경로만 제거합니다.

## 작업 상태 파일

장기 실행 워크플로우는 프로젝트의 `.hehehe/`에 상태와 검증 결과를 저장할 수 있습니다.

```text
.hehehe/implementation-spec.md
.hehehe/verification-policy.json
.hehehe/current.json
.hehehe/runs/<run-id>/state.json
.hehehe/runs/<run-id>/done-criteria.md
.hehehe/runs/<run-id>/checks.md
.hehehe/runs/<run-id>/verification.json
.hehehe/runs/<run-id>/verification-<check-id>.log
.hehehe/runs/<run-id>/final-report.md
```

과거의 `.hehehe/done-criteria.md`, `checks.md`, `final-report.md` 단일 파일은 이력으로 보존합니다. 실행 폴더의 `verification.json`은 확인용 사본이며, 완료 판정용 무결성 기록은 Git 공용 디렉터리에 별도로 저장됩니다.

## 언어 설정

hehehe 스킬은 내부적으로 영어로 추론하고 사용자에게 보내는 최종 답변은 한국어로 작성하도록 구성되어 있습니다. 이 규칙은 `$hehehe:...` 스킬을 사용할 때 적용됩니다.

일반 Codex 대화에도 같은 규칙을 적용하려면 사용자 전역 `AGENTS.md`에 추가합니다.

```markdown
# Global Instructions

- Reason internally in English.
- Always write the final response to the user in Korean.
```

## 업데이트 내역

저장소 버전 **v0.5.1** · [최신 공개 릴리스](https://github.com/d0nghee/harness-hehehe/releases/latest) · [전체 변경 기록](CHANGELOG.md)

저장소 main의 변경과 실제 배포 버전은 따로 확인합니다. 이 저장소의 `npm run release:plan`은 미배포 변경과 다음 릴리스에 필요한 작업을 보여줍니다. main 푸시는 검증과 계획 확인만 수행하며, npm·GitHub Release 게시는 정확한 후보와 배포 파일을 승인한 뒤 실행합니다. 로컬 구현만 요청한 작업은 릴리스 대기로 남깁니다. [릴리스 절차](docs/runbooks/releases.md)
