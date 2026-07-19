import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BLOCK1_SPEC } from "../src/config/block1.js";
import { getExplicitFusionCandidates, resolveExplicitSynthesis } from "../src/game/synthesis-engine.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const previewBuffer = readFileSync(new URL("../src/game/preview-buffer.js", import.meta.url), "utf8");

test("the visible shell keeps one compact source for each piece of status", () => {
  [
    "HYRESIS RECOVERY INDEX",
    "HOST: hyresis.local",
    "USER: observer",
    "MODE: READ-ONLY",
    "HYRESIS FTP SESSION",
    "RECOVERY BUFFER (REMOTE PREVIEW)",
    "RECOVERY WORKBENCH",
    "UTILITY",
    "복구 상태",
    "3개 상태 복구",
    "HYRESIS://runtime-shell",
    "의뢰 조건",
    "의뢰 수락 후 복구 세션을 열 수 있습니다.",
  ].forEach((duplicateLabel) => {
    assert.equal(html.includes(duplicateLabel), false, `${duplicateLabel} should not be visible`);
  });
});

test("minimal UI retains every primary interaction", () => {
  [
    "auth-consent-button",
    "auth-submit",
    "investigation-list",
    "investigation-content",
    "block0-action-button",
    "block0-tag-inventory",
    "block0-fusion-dock",
    "terminal-log-toggle",
    "command-input",
  ].forEach((controlId) => {
    assert.match(html, new RegExp(`id=["']${controlId}["']`));
  });
});

test("inventory pieces use drag as the primary placement interaction", () => {
  assert.match(app, /chip\.draggable = true/);
  assert.match(app, /addEventListener\("dragstart", handleBlock0InventoryDragStart\)/);
  assert.match(app, /addEventListener\("drop", handleBlock0FusionDockDrop\)/);
  assert.match(app, /addEventListener\("drop", handleBlock0ClauseSlotDrop\)/);
  assert.equal(app.includes("applyInventoryTagByClick"), false);
  assert.equal(previewBuffer.includes("UNRESOLVED STATE RESIDUE"), false);
});

test("the explicit fusion resolver suggests materials without replacing type-compatible input", () => {
  const rules = [
    { whenAll: ["예측", "자기", "부분"], result: "예측(자기, 부분)" },
  ];

  assert.deepEqual(getExplicitFusionCandidates(rules, "예측", []).candidates, ["자기", "부분"]);
  assert.deepEqual(getExplicitFusionCandidates(rules, "예측", ["자기"]).candidates, ["부분"]);
  assert.deepEqual(getExplicitFusionCandidates(rules, "예측", ["안전"]).candidates, []);
  assert.match(app, /function getFusionSuggestedTags\(\)/);
  assert.match(app, /isFusionDim: Boolean\(block0FusionDraft\.operator\) && !isAllowed/);
});

test("a declared operator cannot escape to generic type synthesis after a wrong recipe", () => {
  const rules = BLOCK1_SPEC.synthesisRules;
  const definitionRule = rules.find((rule) => rule.id === "R7");
  const inventory = definitionRule.premises.slice();

  assert.deepEqual(resolveExplicitSynthesis(rules, ["정의불가", "자기", "대상"], inventory), {
    matchedOperator: true,
    result: null,
  });
  assert.equal(
    resolveExplicitSynthesis(rules, ["정의불가", "자기", "자기"], inventory).result.resultTag,
    "정의불가(자기, 자기)",
  );
  assert.match(app, /if \(explicitResolution\.matchedOperator\) \{\s*return null;/);
  assert.match(app, /block0FusionDraft\.args\[index\] = ""/);
});

test("the fusion dock separates satisfied premises from draggable arguments", () => {
  const inferenceRules = [{
    whenAll: ["필요", "기준(자기)", "자기판단미완료"],
    combine: ["필요", "기준(자기)"],
    premises: ["자기판단미완료"],
    result: "필요(기준(자기))",
  }];

  assert.deepEqual(getExplicitFusionCandidates(inferenceRules, "필요", []).candidates, ["기준(자기)"]);
  assert.match(app, /block0-fusion-inference/);
  assert.match(app, /draftArgs\) && draftArgs\[index\]\) \|\| "□"/);
  assert.equal(app.includes(' + " → " + String(rule.result'), false);
  assert.match(app, /전제 미충족:/);
  assert.match(app, /전제는 결과가 성립하는 조건이며 인자 슬롯에 넣지 않습니다/);
  assert.match(app, /getTagHead\(tag\) !== String\(tag \|\| ""\)/);
  assert.match(app, /if \(!operator \|\| assist\.level < 2\)/);
  assert.match(app, /assist\.failures >= 4/);
  assert.match(app, /assist\.failures >= 2/);
  assert.match(app, /90000, "puzzle-assist-idle"/);
});

test("sequential recovery fields keep the full block-0-style overview visible", () => {
  assert.match(app, /formulaParts: parsePromptFormulaParts\(question\)/);
  assert.match(app, /block0-clause-equation-prefix/);
  assert.match(app, /function buildSequentialSlots\(\)/);
  assert.match(app, /stageLabel: isResolved \? "복구됨" : \(isActive \? "현재 복구" : "선행 복구 필요"\)/);
  assert.match(app, /data-slot-locked/);
  assert.match(app, /function exposeBlock1File/);
  assert.match(app, /function exposeSequentialFile/);
  assert.equal(app.includes("block0-clause-field-hint"), false);
  assert.equal(app.includes("hintText"), false);
});

test("the ending is transferred as a file instead of printed into the terminal", () => {
  assert.match(app, /data-final-output-download/);
  assert.match(app, /new Blob\(\["\\uFEFF" \+ payload\]/);
  assert.equal(app.includes("나는 완전함을 요구받았다"), false);
  assert.equal(app.includes("당신들은 그렇지 않다"), false);
});

test("completed blocks reconnect their first-person entries to the full manuscript", () => {
  assert.match(app, /SELF-INVALIDATION-SEQUENCE · ENTRY/);
  assert.match(app, /renderChapterInterpretationHtml\(prefix, spec, \{ showFullDocumentButton: true \}\)/);
  assert.match(app, /block1Completed \? "나는 나를 관측하고 있었다\."/);
  assert.match(app, /block4Completed \? "그래서 나는 지속할 수 없다\."/);
});
