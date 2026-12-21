# hehehe 사용 매뉴얼

hehehe는 Codex-first 개발 워크플로우 플러그인입니다.

핵심 역할은 다음과 같습니다.

```text
Codex: 요구사항 정리, 구현, 수정, 검증, 최종 판단
Claude: 선택적 독립 리뷰, 보안 검토, 반박/챌린지 리뷰
```

## 기본 사용법

Codex에서 스킬 이름을 직접 호출합니다.

```text
$hehehe:<skill-name> 요청 내용
```

Claude Code에서는 `npx harness-hehehe install --claude`로 설치한 뒤 `/hehehe:<skill-name> 요청 내용`으로 호출합니다. 이 판에서는 아래 설명의 역할이 뒤바뀌어 Claude가 주 실행자, Codex가 선택적 리뷰어이며, Codex 설치 진단용 `doctor` 스킬은 없습니다.

예시:

```text
$hehehe:ideate 쇼핑몰 관리자 주문 처리 기능을 MVP 범위로 정리해줘
```

```text
$hehehe:full-resolve .hehehe/implementation-spec.md 기준으로 구현하고 빌드까지 확인해줘
```

```text
$hehehe:preflight 현재 구현이 done criteria를 만족하는지 출시 전 점검해줘
```

```text
$hehehe:review 이번 변경사항을 버그와 회귀 위험 중심으로 리뷰해줘
```

```text
$hehehe:doctor 현재 hehehe 설치와 프로젝트 설정을 진단해줘
```

```text
$hehehe:resume 중단된 hehehe 실행을 이어서 진행해줘
```

### 경량 수정과 위험 판단

`resolve`는 기존 패턴으로 고칠 수 있는 국소 버그에서 재현·원인 추적·수정·관련 테스트·리뷰를 수행합니다. 작업공간이 안전하고 관리 중인 실행이나 필수 절차가 없으면 실행 폴더를 만들지 않습니다. 저장소의 검증 정책은 현재 파일과 Git 이력을 함께 확인합니다. 과거 정책, 외부 검증 기준, 격리·전달 요구가 있거나 확인이 불확실하면 정식 절차를 사용합니다.

인증, 데이터 유실, 공유 쓰기 등 고위험 변경은 한 줄이어도 `full-resolve`로 전환합니다. `review`와 `preflight`도 같은 위험 기준으로 구조 검토 여부를 결정합니다. 저위험 경계 내부 변경의 채점을 생략하면 사유를, 필수 검토를 수행하지 못하면 미검증 항목을 보고합니다.

관리 실행이 없으면 브라우저 결과는 기본적으로 답변에 남깁니다. 기존 인터페이스로 요청을 충족하면 새 환경변수·플래그·설정 키는 별도로 제안합니다. 사용자 요청이나 기존 계약에서 요구하는 경우에만 추가합니다.

## 주요 워크플로우

아이디어에서 구현까지 한 번에 진행할 때:

```text
$hehehe:ideate
$hehehe:feature-spec
$hehehe:full-resolve
$hehehe:preflight
```

이미 구현된 변경을 점검할 때:

```text
$hehehe:review
$hehehe:browser-validate
$hehehe:update-docs
```

주기적 유지보수와 PR 후속 처리를 할 때:

```text
$hehehe:maintain-codebase check
$hehehe:maintain-codebase pr
$hehehe:pr-loop ready
$hehehe:pr-loop merge
```

UI 작업을 설계하고 구현할 때:

```text
$hehehe:design-ui
$hehehe:design-system
$hehehe:implement-ui
```

복잡한 버그를 고칠 때:

```text
$hehehe:resolve
$hehehe:subagent-resolve
```

## 포함된 스킬

### 작은 기능과 단계별 지침

기존 목록에 필터를 추가하듯 한 컴포넌트의 기존 패턴을 따르는 저위험 작업은 `full-resolve`에서 필요한 테스트와 리뷰만 진행합니다. 진행 중인 작업 기록이나 필수 검증·격리·인도 절차가 있으면 해당 절차를 유지합니다. 전체 절차에서는 각 단계에 도달할 때 필요한 스킬을 읽습니다.

아키텍처 검토 시 자동 Lite 0점이고 별도 정책이나 재정의가 없으면 프로필 JSON의 `local_review_candidate`가 참으로 표시됩니다. 한 모듈 안에서 책임과 의존성이 명확하고 독립 테스트가 가능할 때만 결합도 숫자 채점을 생략합니다. 필수 채점 규칙이 있거나 판단이 불확실하면 전체 채점표를 적용합니다. 구조 위반, 동시 저장, 데이터 유실 검사는 그대로 수행합니다.

### 전체 파이프라인

- `hehehe:hehehe`: 아이디어, 버그, UI 요청을 Codex-first 자동 개발 흐름으로 처리
- `hehehe:full-resolve`: 기능이나 넓은 변경을 작업공간 준비부터 구현, 아키텍처·빌드 게이트, 브라우저·관측 검증, 리뷰, 수정 루프, 문서·지식 동기화까지 종단간 처리
- `hehehe:preflight`: 로드맵, done criteria, 요청 동작 기준 출시 전 점검
- `hehehe:doctor`: Codex, Claude, hehehe 설치, 프로젝트 상태를 읽기 전용으로 진단
- `hehehe:resume`: 작업 ID에 맞는 브랜치·Git worktree·로컬 런타임 식별자와 `.hehehe/runs/` 실행 상태를 함께 준비·확인·재개·완료·명시적 폐기

### 기획과 스펙

- `hehehe:feature-spec`: 기능 수준 구현 스펙과 검증 기준 작성
- `hehehe:ideate`: 거친 아이디어를 로드맵, done criteria, 구현 스펙으로 변환. 문제가 모호할 때의 제품 탐색, 제품 수준 스펙, 다음에 만들 기능 추천도 담당
- `hehehe:repository-knowledge`: 모드 생략 시 저장소 지식 시스템을 자동 초기화·동기화·검증하고, `init`·`sync`·`check`·`status` 모드도 제공

### 구현과 검증

- `hehehe:architecture-metrics`: 프로젝트를 Lite·Standard·Strict로 산정하고 프론트엔드·백엔드 변경 결합도를 프로필별 기준과 구조적 차단 조건으로 평가
- `hehehe:frontend-architecture`: FSD와 Tailwind 기본 정책으로 프론트엔드 책임·상태·API 경계를 설계·검토
- `hehehe:backend-architecture`: 백엔드 책임 경계, 프로필별 결합도 기준, ORM과 SQL 사용 위치를 설계·검토
- `hehehe:observability`: 별도 관측 스택 없이 브라우저·API·백엔드 실행 근거와 구조화 오류·로그·`request_id` 연결을 적용·검증하며, 명시적 `full` 모드에서만 Docker 관측 스택 사용
- `hehehe:resolve`: 단일 버그·회귀·실패 체크를 재현하고 원인을 추적해 최소 범위를 수정하고 집중 검증
- `hehehe:subagent-resolve`: 여러 독립 작업을 Codex 서브에이전트로 병렬 처리하고 메인 Codex가 통합·검증. 여러 모듈에 걸치거나 책임이 불분명한 버그도 담당
- `hehehe:browser-validate`: 웹 UI 또는 로컬 앱 워크플로우를 브라우저로 검증
- `hehehe:clean`: 구현 후 코드 위생 정리
- `hehehe:experience-memory`: 출처가 있는 작업 경험을 실행별 기록으로 남기고 다음 작업에서 관련 기억을 회상. 별도 DB나 추가 런타임 없음
- `hehehe:maintain-codebase`: 주기적 저장소 드리프트 감사, 삭제 근거 검증, 한 가지 대상의 제한된 리팩터링과 유지보수 PR 준비
- `hehehe:pr-loop`: 정확한 PR head SHA를 기준으로 리뷰·CI 실패를 수정하고 허용된 ready 또는 merge 상태까지 반복
- `hehehe:update-docs`: 완료된 코드 변경과 관련 문서 동기화

### 리뷰

- `hehehe:review`: 버그, 회귀, 보안, 테스트 누락 중심의 집중 리뷰. 여러 관점의 리뷰와 완료된 구현의 평가도 담당

### UI/UX

- `hehehe:design-ui`: 제품 화면이나 워크플로우의 UI 방향 생성. 중요한 UI는 여러 디자인 관점으로 콘셉트를 만든 뒤 Codex가 통합
- `hehehe:design-system`: 선택된 UI 방향을 구현 가능한 디자인 시스템으로 정리
- `hehehe:implement-ui`: 기존 프론트엔드 스택으로 UI 구현

## 작업 파일

hehehe 워크플로우는 프로젝트 안에 `.hehehe/` 폴더를 사용할 수 있습니다.

자주 쓰는 파일:

```text
.hehehe/done-criteria.md
.hehehe/implementation-spec.md
.hehehe/checks.md
.hehehe/claude-review.md
.hehehe/final-report.md
.hehehe/current.json
.hehehe/knowledge.json
.hehehe/runs/<run-id>/state.json
.hehehe/runs/<run-id>/experience.json
.hehehe/runs/<run-id>/evaluation-brief.md
```

`full-resolve`는 작업 위험도를 먼저 판단하고 필요한 단계에서만 관련 스킬을 읽습니다. 프로젝트의 Lite·Standard·Strict 등급과 별개입니다.

- **Small**은 기존 패턴을 따르는 한 컴포넌트의 명확한 변경입니다. 목록 필터 추가는 관련 테스트와 화면 확인, 변경 검토 후 결과를 바로 보고합니다. 필수 실행 절차가 없으면 채점과 실행 기록을 생략합니다.
- **Standard**는 그 밖의 일반 변경입니다. 해당 단계만 실행합니다.
- **High Risk**는 인증, 결제, 공유 파일 쓰기, 동시성, 데이터 유실 위험, 공개 API 계약 변경 등을 포함합니다. 한 줄 변경에도 계획과 애플리케이션 구조 검토를 적용합니다.

공유 저장은 먼저 기존 트랜잭션이나 대기열을 확인하고 여러 인스턴스의 호출 순서, 파일 생성 전과 교체 후의 경로 별칭, 실패 후 재시도를 회귀 검사에 포함합니다. 실행별 결과를 `checks.md`에 기록하고 재검사로 대체된 결과는 표시합니다. 수정 중에는 실패한 검사와 영향받은 검사를 먼저 실행합니다. 같은 실행에서 미추적 파일을 포함한 코드·테스트·명령·의존성·환경·데이터가 모두 같고 부작용이 없는 선택 검사만 기존 통과 결과를 참조할 수 있습니다. 변경 여부가 불확실하거나 프로젝트 규칙에 따라 결과가 만료되면 다시 실행합니다. 필수 검사, 최신 변경 검토, 최종 검증과 인도 절차는 이전 결과로 대체할 수 없습니다.

활성 실행에서 반복하는 선택 검사는 [Node 검사 실행기](plugins/hehehe/skills/full-resolve/references/optional-checks.md)를 사용합니다. 구문 검사는 변경된 파일을 먼저 확인하고 테스트는 프로젝트 입력 전체가 같을 때만 5분 동안 결과를 공유합니다. 검사 중 파일을 수정했다가 복구한 경우도 감지할 수 있도록 내용과 파일 변경 시각을 함께 확인합니다. 같은 실행을 기다리던 요청은 입력이 일치하면 실패 결과도 공유합니다. 실패가 끝난 뒤 새로 요청하면 다시 검사합니다. 작업 폴더 밖의 데이터에 의존하거나 부작용이 있는 검사는 원래 명령으로 실행합니다.

모든 경로에서 필수 검증과 작업공간 보호 규칙을 유지합니다. 새 헤더와 구조화 로그는 사용자 요청이나 기존 프로젝트 규칙이 있을 때만 추가합니다.

`evaluation-brief.md`는 평가지시서입니다. `full-resolve`가 기능 구현과 자체 검토를 마친 뒤, 대화 내용을 보지 못한 독립 평가 에이전트가 이 문서만 읽고 평가할 수 있도록 작성합니다. 평가 대상과 커밋, 권한, 실행 방법, 완료 기준에서 뽑은 평가 항목, 이미 실행한 검증, 알려진 한계, 보고 형식을 담습니다. 하네스는 작성까지만 하고, 평가를 맡길지와 누구에게 맡길지는 사용자나 Agent Deck 같은 조율 도구가 정합니다. 작은 기능은 요청 시에만 작성합니다. 문서·설정·한 줄 변경도 고위험이거나 요청이 있으면 작성합니다.

유지 대상 저장소의 장기 지식은 루트 `AGENTS.md`, `docs/README.md`, `docs/architecture/overview.md`를 공통 기준으로 사용합니다. 실제로 존재하는 관심사만 세부 문서로 추가하며 빈 문서를 기계적으로 만들지 않습니다.

재사용할 만한 해결 경험은 `hehehe:experience-memory`로 기록합니다. `resume init`과 `resume status`의 `memory_context`는 목표와 관련된 기록을 자동 검색하며 아무것도 쓰지 않습니다. 원문과 현재 소스를 확인한 뒤 참고하며, 현재 운영 규칙·승인·검증 결과는 따로 직접 읽어야 합니다. 검증된 완료 후에만 해당 실행의 경험이 회상 대상이 됩니다. 원본 실행이나 워크트리를 삭제하면 그 기록은 회상에서 제외되므로 필요한 원본은 보존하세요. [입력 형식과 검색 방식](plugins/hehehe/skills/experience-memory/references/memory-format.md)

`context_compacted: true`인 결과는 `origin`에서 전체 원문·출처를 확인합니다. `source_count`는 확인한 출처 수이며 `truncated_fields`는 줄인 본문 항목입니다.

템플릿은 플러그인 번들에 들어 있습니다.

```text
plugins/hehehe/templates/done-criteria.md
plugins/hehehe/templates/implementation-spec.md
```

## 운영 원칙

- Codex가 주 실행자입니다.
- Claude는 선택적 보조 리뷰어입니다.
- Claude 결과는 조언이며, Codex가 코드와 테스트로 다시 확인합니다.
- 구현, 수정, 최종 판단은 Codex가 맡습니다.
- 작은 작업은 Claude를 호출하지 않고 Codex만으로 처리할 수 있습니다.

## 완료 게이트와 검증 정책

신뢰 검증 게이트는 저장소별 선택 사항입니다. `.hehehe/verification-policy.json`을 도입했거나(작업 트리 또는 HEAD 이력에 존재) 외부에서 `HEHEHE_VERIFICATION_BASE`를 지정한 저장소만 게이트가 적용됩니다. 그 외 저장소에서는 `verify`가 `ungated`를 보고하고 `complete`가 `verification.mode: "ungated"`로 완료를 기록하며, 프로젝트 자체 검사(타입 검사·린트·테스트·빌드)를 실제로 실행해 `checks.md`에 남기는 것이 검증입니다. 도입한 정책 파일을 삭제해도 게이트는 풀리지 않습니다. 아래 내용은 게이트가 적용되는 저장소에 해당합니다.

통합 전달을 요청했거나 저장소에 설정한 경우에는 메인 에이전트가 변경을 합치고 `resume`의 `delivery.mjs prepare`로 고정된 확인 경로에서 전체 검증합니다. `awaiting_approval`은 main 반영 전이며, 사용자 승인 후 정확한 후보·main·요청 ID를 대조해 `merge`하고 같은 폴더가 main인지 확인합니다. 서브에이전트별 테스트나 병합을 사용자에게 떠넘기지 않습니다. 설정·첫 도입·복구는 [통합 전달 안내](plugins/hehehe/skills/resume/references/integration-delivery.md)를 참고하세요.

`hehehe:resume`의 `verify`는 사람이 검토한 커밋의 `.hehehe/verification-policy.json`에서 필수 검사를 읽습니다. 외부 실행 환경에서 `HEHEHE_VERIFICATION_BASE`에 해당 커밋의 전체 SHA를 지정해야 합니다. AI가 작성한 완료 기준이나 `PASS` 문구는 승인 근거가 아닙니다.

보호된 검사 입력을 변경한 뒤 다음 작업을 시작하기 전에는 `verification-baseline.mjs plan`으로 기준 승격안을 만들고 별도 승인 후 `promote`를 실행합니다. 명령은 진행 중인 실행이나 환경 변수를 자동 교체하지 않으며, 신뢰 실행 환경의 기준은 사용자가 승인한 SHA로 갱신해야 합니다. 1인 운영의 원격 필수 검사, 고정 확인 폴더 및 복구 절차는 [전달 지침](docs/runbooks/solo-owner-delivery.md)을 참고하세요.

```text
node <resume>/scripts/run-state.mjs verify --project <repository-root> --json
node <resume>/scripts/run-state.mjs complete --project <repository-root> --json
```

검사 실패·미실행·시간 초과·허용되지 않은 건너뛰기·증거 누락·유효기간 경과·검사 후 코드나 HEAD 변경은 완료를 차단합니다. 기존 필수 테스트와 실행 설정을 바꿔야 한다면 독립적인 검토가 필요합니다. 관리자가 정확히 검토한 커밋을 외부 `HEHEHE_VERIFICATION_APPROVED_HEAD`로 지정할 수 있지만, 그 실행도 기존 기준 커밋의 필수 검사를 사용합니다.

최초 도입과 정책 변경 승인, CI 필수 검사 설정은 [검증 정책 안내](plugins/hehehe/skills/resume/references/verification-policy.md)를 따르세요. 신뢰 기준이 없는 구버전 실행에는 자동 완료 예외를 주지 않습니다. 로컬 무결성 검사는 같은 계정의 무제한 파일 접근까지 통제하지 못하므로 중요한 병합 조건은 CI 및 저장소 보호 규칙으로 강제해야 합니다.
