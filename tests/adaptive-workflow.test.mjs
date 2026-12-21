import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { buildClaudeEdition } from "../lib/claude-edition.mjs";

// The Claude Code edition is generated from the Codex source, so every rule is
// checked in both: a role swap or rewrite must not drop one of them.
const sourcePluginDir = fileURLToPath(new URL("../plugins/hehehe", import.meta.url));
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const claudeFiles = new Map(
  buildClaudeEdition({ sourcePluginDir, version }).map(item => [item.relative, item.content.toString()]),
);
const editions = {
  codex: name => readFileSync(new URL(`../plugins/hehehe/skills/${name}/SKILL.md`, import.meta.url), "utf8"),
  claude: name => {
    const text = claudeFiles.get(`skills/${name}/SKILL.md`);
    assert.ok(text, `Claude edition is missing ${name}`);
    return text;
  },
};

for (const [edition, skill] of Object.entries(editions)) {
  test(`${edition}: triage precedes pipeline loading and preserves mandatory verification`, () => {
    const [routing, pipeline] = skill("full-resolve").split("## Pipeline");
    assert.match(routing, /Load each skill or reference only when its step applies/);
    assert.match(routing, /Preserve trusted verification and delivery rules on every path/);
    assert.match(routing, /High Risk.*shared writes, concurrency.*public API contracts/);
    assert.match(routing, /verification policies.*prior adoption.*supplied base/);
    assert.match(routing, /If unsure, use the pipeline/);
    assert.match(routing, /Small without a required pipeline[\s\S]*focused tests and required checks.*review scope.*Skip architecture scoring.*then stop/);
    assert.match(pipeline, /Never skip for High Risk/);
    assert.match(routing, /High Risk work is never Small/);
    assert.match(pipeline, /load the matching skill and run the profile instead of recording the gate from memory/);
    assert.match(pipeline, /Evaluation brief.*a short diff does not make High Risk work Small.*For High Risk work, other feature work or explicit requests/);
    assert.match(pipeline, /verify and complete the run/);
  });

  test(`${edition}: direct implementation routes preserve scope and root cause rules`, () => {
    for (const name of ["hehehe", "full-resolve", "resolve"]) {
      assert.match(skill(name), /Fix the root cause within scope.*Do not add unrequested features/);
    }
  });

  test(`${edition}: automatic backend work cannot mandate new instrumentation`, () => {
    for (const name of ["full-resolve", "backend-architecture", "observability"]) {
      assert.match(skill(name), /Add instrumentation only when requested or required by the project contract/);
      assert.doesNotMatch(skill(name), /apply the minimum contract to changed boundaries|apply .*observability.* in automatic mode/);
    }
    assert.match(skill("observability"), /does not require new headers, structured logs/);
  });

  test(`${edition}: standalone and inline reviews cover repeated calls and shared writes`, () => {
    for (const name of ["review", "full-resolve"]) {
      assert.match(skill(name), /repeated calls and independent instances.*concurrent writes across instances for lost updates/);
      assert.match(skill(name), /only for a boundary the code cannot own, such as separate processes/);
    }
    assert.match(skill("full-resolve"), /A write reported as successful must not be lost.*serialize their writes or reject the second user/);
    assert.match(skill("review"), /loss of a write that was reported as successful as a defect/);
  });
}

test("the Claude edition leads with Claude in the changed skills", () => {
  assert.match(editions.claude("full-resolve"), /optionally ask Codex for a narrow independent review/);
  assert.doesNotMatch(editions.claude("full-resolve"), /ask Claude for a narrow independent review/);
});

// Each skill must also work in standalone, namespaced project installs.
// Treat full-resolve as the canonical source and reject drift in either edition.
const source = editions.codex("full-resolve");
function sharedText(start, end) {
  const begin = source.indexOf(start);
  const finish = source.indexOf(end, begin);
  assert.ok(begin >= 0 && finish > begin, start);
  return source.slice(begin, finish + end.length);
}
const risk = sharedText("**High Risk** takes precedence", "however few lines or files it touches.");
const scope = sharedText("If the requested interface", "extra public controls.");
const policy = sharedText("Check for an active run", "failed check as uncertain.");

for (const [edition, skill] of Object.entries(editions)) {
  test(`${edition}: every independent route uses the same risk and scope rules`, () => {
    for (const name of ["full-resolve", "resolve", "review", "preflight"]) {
      assert.ok(skill(name).includes(risk), name);
    }
    for (const name of ["full-resolve", "resolve", "hehehe"]) {
      assert.ok(skill(name).includes(scope), name);
    }
    assert.match(scope, /environment variables.*only if requested or required by an existing contract/);
    assert.match(risk, /auth.*data loss.*shared writes.*concurrency.*public API contracts/);
    assert.match(skill("review"), /flag unrequested environment variables/);
  });

  test(`${edition}: focused fixes check eligibility before skipping setup`, () => {
    for (const name of ["resolve", "full-resolve"]) assert.ok(skill(name).includes(policy));
    assert.match(policy, /HEHEHE_VERIFICATION_BASE.*on disk.*git log .*HEAD -- .hehehe\/verification-policy.json/);
    assert.match(policy, /--full-history.*GIT_NO_REPLACE_OBJECTS=1.*--is-shallow-repository.*info\/grafts/);
    assert.match(skill("full-resolve"), /focused repair only when no High Risk trigger applies/);
    assert.match(skill("resolve"), /route High Risk work to `hehehe:full-resolve`.*low-risk repair.*skip step 1.*uncertain.*start at step 1/);
    assert.match(skill("full-resolve"), /fresh, parseable.*Never substitute an inferred profile/);
  });

  test(`${edition}: verify review evidence without creating unmanaged artifacts`, () => {
    for (const name of ["review", "preflight", "architecture-metrics", "backend-architecture", "frontend-architecture"]) {
      assert.match(skill(name), /For read-only review, report in the reply only/, name);
      assert.doesNotMatch(skill(name), /PREFLIGHT-REPORT\.md|^Record in `checks\.md`/m, name);
    }
    for (const name of ["review", "preflight"]) {
      assert.match(skill(name), /High Risk application changes.*architecture-metrics.*report the gap as unverified.*low-risk local changes.*explain why/i);
    }
    assert.match(skill("review"), /For every review, even when scoring is skipped/);
    assert.match(skill("architecture-metrics"), /read-only review, omit `--write`/);
    assert.match(skill("browser-validate"), /Without an active run, report directly.*only when the user or repository explicitly requires one/);
    assert.doesNotMatch(skill("browser-validate"), /BROWSER-RESULTS\.md/);
  });
}
