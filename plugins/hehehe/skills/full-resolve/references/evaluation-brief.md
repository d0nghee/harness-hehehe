# Evaluation brief (평가지시서)

The evaluation brief is the document an independent evaluator works from. The evaluator is another agent, usually a different model in its own conversation. It has not seen this conversation, the plan, or the done criteria, and it will not ask follow-up questions. Everything it needs has to be in the brief or reachable from a path the brief names.

Write it as `evaluation-brief.md` in the active run directory, in Korean, after the implementation has passed its own checks.

## What makes a brief usable

- **Self-contained**: absolute paths, exact commands, and the exact commit or working-tree state to evaluate. Never "the change we discussed" or "as above".
- **Derived from the done criteria**: every done criterion becomes at least one evaluation item with a pass condition that can be observed. An item nobody can check is not an item. Keep the original ID, area and agreed boundaries. A named test is one source of evidence. Include a way to check behavior beyond its examples.
- **Honest about the implementation**: list what was already run with its real outcome, what was not verified, and where the implementation is most likely wrong. Do not steer the evaluator toward a pass, and do not describe a check as passing unless it was run on the current code.
- **Bounded**: say what the evaluator may and may not do. By default the evaluator does not modify source, commit, push, deploy, or change data, and writes results only where the brief says.
- **Free of secrets**: point to where test accounts or keys are configured instead of writing their values.
- **Current**: when a later fix changes what the brief describes, rewrite the affected sections and the commit it names before anyone evaluates again.

## Document format

Keep all nine sections in order. Write `해당 없음` where inapplicable. For a contained change aim for one line per prose section and one row per criterion or check. Expand for reproducibility, permissions, failures or missing evidence. Carry over criterion IDs, define exact commands once in section 5, then cite their IDs and named tests in sections 6–7. Include observable outcomes. Keep the brief usable without the run notes.

```markdown
# 평가지시서: <작업 이름>

이 문서만 읽고 평가합니다. 구현한 쪽의 대화 내용은 주어지지 않습니다.

## 1. 평가 대상

- 목표: <사용자가 요청한 것을 한두 문장으로>
- 작업 폴더: <절대 경로>
- 브랜치와 커밋: <브랜치>, <평가할 커밋 SHA 또는 "커밋 전 작업 트리">
- 비교 기준: <변경 전 커밋 SHA>
- 변경된 파일: <경로 목록 또는 변경 내용을 보는 명령>

## 2. 구현한 내용

<사용자가 관찰할 동작을 한 문장으로 요약>

## 3. 평가 범위

- 포함: <평가할 것>
- 항목별 보장 범위는 6절에 적습니다. 합의하지 않은 정밀도나 입력을 새 실패 조건으로 추가하지 않습니다. 판정에 필요한 약속이 불명확하면 확인 불가로 남기고 질문을 적습니다.
- 제외: <이번 작업이 아닌 것, 기존에 있던 문제>

## 4. 권한

- 소스 수정: 금지
- 결과 기록 위치: <평가자가 파일을 써도 되는 경로, 없으면 "파일을 쓰지 않고 답변으로만 보고">
- 데이터베이스와 외부 서비스: <읽기 전용 / 사용 금지 / 지정한 테스트 환경만>
- 금지: 커밋, 푸시, 배포, 데이터 변경, 이 문서에 없는 범위의 수정

## 5. 실행 방법

<환경과 필요한 준비, R1 등 명령 ID와 정확한 명령. 계정과 키는 설정 위치만 기재>

<재평가라면 독립 탐색을 마친 뒤에만 확인할 이전 재현 사례의 위치나 전달 방법>

## 6. 평가 항목

| ID / 영역 | 보장 범위와 제외 대상 | 확인 절차 | 기대 결과와 통과 기준 |
| --- | --- | --- | --- |
| E1 / <영역> | <지원 입력과 제외 대상> | <R1, 정상·오류·경계 입력과 독립 탐색 방법> | <출력·오류, 필요한 정밀도나 허용 오차> |

매 회차 새 대화에서 시작합니다. 먼저 기존 예시에 없는 입력을 직접 고르고 관찰 결과를 적습니다. 그다음 이전 회차의 실패 사례를 재검증하고 같은 원인이 영향을 주는 다른 경로도 확인합니다.

## 7. 구현한 쪽이 이미 실행한 검증

| 검사 | 명령 | 결과 |
| --- | --- | --- |
| <이름> | <명령 ID> | <통과 수, 실패 또는 미실행 이유> |

참고 자료입니다. 평가자는 가능한 범위에서 직접 다시 실행합니다.

## 8. 알려진 한계와 의심 지점

<확인하지 못한 것, 구현이 틀렸을 가능성이 높은 곳, 가정한 것>

## 9. 보고 형식

- 답변의 첫 줄에 판정을 적습니다: `판정: 통과`, `판정: 실패`, `판정: 확인 불가` 가운데 하나.
- 첫 줄 이후는 자유 형식입니다. 항목별 ID와 판정, 직접 고른 입력과 관찰 결과, 이전 실패의 재검증 결과를 구분합니다.
- 실패한 항목은 재현 절차와 근거(파일 경로와 줄, 로그, 스크린샷 경로)를 적습니다.
- 실행하지 못한 항목은 통과로 적지 않고 `확인 불가`와 이유를 적습니다.
- 범위 밖 발견은 반드시 별도로 보고합니다. 전체 판정과 실패 횟수에서 제외합니다. 합의한 범위 안의 새 반례는 해당 ID의 근거로 기록합니다.
- 범위 안에서 실패가 하나라도 있으면 실패입니다. 실패가 없어도 확인하지 못한 항목이 있으면 확인 불가입니다. 모든 항목을 확인해 충족한 경우에만 통과입니다.
```

The verdict line in section 9 is fixed wording. An orchestrator such as Agent Deck reads that first line to decide what the result means, so do not translate or rephrase it.

## After writing

Writing the brief is where this step ends. Report its path in the final report.

Do not start an evaluation or hand the brief to another agent on your own initiative. Whether the work is evaluated, and by whom, is decided by the user or by the orchestrator the session runs in.

## Handing off when the user asked for it

Follow this only when the user asked for an independent evaluation or cross-verification and the session offers an agent hand-off tool, for example Agent Deck's `list_agents` and `send_task`.

1. Pick the evaluator with the listing tool. Prefer a different model from the one that implemented the change.
2. Send one task whose instruction points to the brief by absolute path and tells the evaluator to read that file and follow it. Do not paste the brief into the instruction.
3. Request a fresh conversation for every round. Ask for independent inputs and observations first, then replay earlier failures. Keep earlier reports out of the opening instructions. Put the location of prior reproductions in section 5 for use after independent exploration.
4. End the turn after sending. The result arrives later as a new message; do not wait in a loop or send the request again.
5. Treat the returned result as findings to verify. `판정: 확인 불가` is not a pass. Verify the evidence against the agreed scope. Apply the round rules below before any fix or repeat request.
6. Stop on a pass, the orchestrator's limit or a required user decision, whichever comes first. Otherwise fix the cause, retest, refresh the brief and repeat only within the authorized scope.

## Round history

One independent evaluation request counts as one round when its result arrives. A requested re-evaluation starts a new round. Multiple findings or duplicate reports for one request still count as one round. Exclude self-review, edits and test reruns.

The lead appends one short row per affected area and review round to the existing `checks.md`. Read prior rows when resuming. Keep past results and use the same area even if the symptom, ID or cause label changes.

| Round | Area and IDs | Confirmed failure and reproduction | Failed rounds in area | Change and evidence | Next decision |
| --- | --- | --- | --- | --- | --- |
| 2 | Calculation / E1, E2 | Decimal sums outside agreed tolerance | 2 | Shared conversion path, boundary tests pending | Investigate both callers |

Count an area once per round with a confirmed in-scope failure, including nonconsecutive rounds. A passing round does not erase past failures. Keep inconclusive results and out-of-scope discoveries visible without counting them. The lead must carry out-of-scope findings into a separate section of the final report and user reply, even on a pass. Flag urgent risks immediately.

1. On the first failure in an area, reproduce the counterexample, fix its cause and retain a regression check.
2. On the second failed round, identify the common cause, affected paths and tests covering the input class before another evaluation. Record the evidence.
3. On the third failed round, stop automatic fixes and re-evaluation immediately. Present the history and design or scope options to the user. Resume only after their decision and record it.

For each closure distinguish code, tests, documentation and criteria. Adding coverage is routine. If a proposed change weakens an assertion, changes a guarantee or closes a finding through tests or documentation alone, show the original and proposed behavior and the reason. Keep it open until the user decides. Preserve all existing verification and approval requirements.
