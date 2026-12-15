import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { buildClaudeEdition } from "../lib/claude-edition.mjs";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const skills = path.join(repoRoot, "plugins", "hehehe", "skills");
const read = (...parts) => fs.readFileSync(path.join(skills, ...parts), "utf8").replaceAll("\r\n", "\n");
const referencePath = ["full-resolve", "references", "evaluation-brief.md"];

test("full-resolve writes an evaluation brief after the review loop and before cleanup", () => {
  const skill = read("full-resolve", "SKILL.md");
  const step = (title) => {
    const match = new RegExp(`^(\\d+)\\. \\*\\*${title}\\*\\*`, "m").exec(skill);
    assert.ok(match, `${title} step is missing`);
    return Number(match[1]);
  };
  assert.equal(step("Evaluation brief"), step("Review and fix loop") + 1);
  assert.equal(step("Clean and docs"), step("Evaluation brief") + 1);
  assert.equal(step("Complete"), step("Clean and docs") + 1);
  assert.match(skill, /`evaluation-brief\.md` \(the 평가지시서\) in the run directory/);
  assert.match(skill, /\[references\/evaluation-brief\.md\]\(references\/evaluation-brief\.md\)/);
  assert.match(skill, /Skip for documentation-only, configuration-only, or one-line changes/);
  assert.match(skill, /give the path of the evaluation brief/);
});

test("writing the brief never starts an evaluation on the agent's own initiative", () => {
  const skill = read("full-resolve", "SKILL.md");
  const reference = read(...referencePath);
  for (const text of [skill, reference]) {
    assert.match(text, /Do not start an evaluation or hand the brief to another agent on your own initiative/);
    assert.match(text, /decided by the user or by the orchestrator the session runs in/);
  }
  assert.match(reference, /Follow this only when the user asked for an independent evaluation or cross-verification/);
  assert.match(reference, /Do not paste the brief into the instruction/);
  assert.match(reference, /`판정: 확인 불가` is not a pass/);
});

test("the brief format is self-contained, bounded and honest about verification", () => {
  const reference = read(...referencePath);
  const headings = ["1. 평가 대상", "2. 구현한 내용", "3. 평가 범위", "4. 권한", "5. 실행 방법", "6. 평가 항목",
    "7. 구현한 쪽이 이미 실행한 검증", "8. 알려진 한계와 의심 지점", "9. 보고 형식"];
  let previous = -1;
  for (const heading of headings) {
    const at = reference.indexOf(`## ${heading}`);
    assert.ok(at > previous, `${heading} is missing or out of order`);
    previous = at;
  }
  assert.match(reference, /- 소스 수정: 금지/);
  assert.match(reference, /- 금지: 커밋, 푸시, 배포, 데이터 변경/);
  assert.match(reference, /every done criterion becomes at least one evaluation item/);
  assert.match(reference, /Do not steer the evaluator toward a pass/);
  assert.match(reference, /instead of writing their values/);
  assert.match(reference, /실행하지 못한 항목은 통과로 적지 않고/);
});

test("the verdict line matches what an orchestrator reads from the first line of a result", () => {
  const reference = read(...referencePath);
  // The same pattern Agent Deck applies to a returned result.
  const verdict = /판정\s*[:：]\s*(통과|실패|확인\s*불가)/;
  const offered = [...reference.matchAll(/`(판정: [^`]+)`/g)].map((match) => match[1]);
  assert.deepEqual([...new Set(offered)].sort(), ["판정: 실패", "판정: 통과", "판정: 확인 불가"].sort());
  for (const line of offered) assert.match(line, verdict);
  assert.match(reference, /do not translate or rephrase it/);
});

test("the other skills and the Claude edition carry the same brief", () => {
  assert.match(read("subagent-resolve", "SKILL.md"), /the lead has written the evaluation brief for the integrated result/);
  assert.match(read("hehehe", "SKILL.md"), /`evaluation-brief\.md`/);
  assert.doesNotMatch(read("resolve", "SKILL.md"), /evaluation brief/i, "a focused bug fix does not write a brief");
  const outputs = buildClaudeEdition({ sourcePluginDir: path.join(repoRoot, "plugins", "hehehe"), version: "1.2.3" });
  const built = outputs.find((item) => item.relative === `skills/${referencePath.join("/")}`);
  assert.ok(built, "the Claude edition ships the reference");
  assert.equal(built.content.replaceAll("\r\n", "\n"), read(...referencePath), "the reference names no model, so the role swap leaves it unchanged");
  const skill = outputs.find((item) => item.relative === "skills/full-resolve/SKILL.md").content;
  assert.match(skill, /\*\*Evaluation brief\*\*/);
});
