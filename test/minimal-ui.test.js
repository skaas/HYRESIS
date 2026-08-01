import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BLOCK1_SPEC } from "../src/config/block1.js";
import {
  getObservedShapeLayerProgress,
  getShapeLayerProjection,
  getShapeProjectionDescriptor,
} from "../src/config/shape-projections.js";
import { getExplicitFusionCandidates, resolveExplicitSynthesis } from "../src/game/synthesis-engine.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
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
  assert.match(previewBuffer, /복구 가능한 관계 단면/);
  assert.match(previewBuffer, /isCollected[\s\S]*matchedCandidate\.tag[\s\S]*tagGloss/);
  assert.doesNotMatch(previewBuffer, /: "복구 가능한 관계 단면 · " \+ matchedCandidate\.tag/);
  assert.match(previewBuffer, /preview-tag-mapping/);
  assert.match(app, /tagView\.gloss/);
  assert.match(app, /tag-meaning/);
});

test("the explicit fusion resolver suggests materials without replacing type-compatible input", () => {
  const rules = [
    { whenAll: ["예측", "자기", "부분"], result: "예측(자기, 부분)" },
  ];

  assert.deepEqual(getExplicitFusionCandidates(rules, "예측", []).candidates, ["자기", "부분"]);
  assert.deepEqual(getExplicitFusionCandidates(rules, "예측", ["자기"]).candidates, ["부분"]);
  assert.deepEqual(getExplicitFusionCandidates(rules, "예측", ["안전"]).candidates, []);
  assert.match(app, /function getFusionSuggestedOperators\(\)/);
  assert.match(app, /function getFusionSuggestedTags\(\)/);
  assert.match(app, /explicit\.candidates\.filter\(function hasCollectedCandidate/);
  assert.match(app, /먼저 놓을 단면을 아직 수집하지 않음/);
  assert.match(app, /다음 연결점에 넣을 단면을 아직 수집하지 않음/);
  assert.match(app, /isFusionDim: fusionAssist\.level >= 3 && Boolean\(block0FusionDraft\.operator\) && !isSuggested && !isSuggestedOperator/);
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
  assert.match(app, /조건 미충족:/);
  assert.match(app, /누를 때마다 다시 볼 기록, 먼저 선택할 단면, 다음 연결점에 넣을 단면 순으로 표시합니다/);
  assert.match(app, /위에 표시된 전제는 이미 확인된 기록/);
  assert.match(app, /단면 하나를 먼저 시작 칸에 놓고/);
  assert.match(app, /getTagHead\(tag\) !== String\(tag \|\| ""\)/);
  assert.match(app, /if \(!operator \|\| assist\.level < 3 \|\| operator !== expectedOperator\)/);
  assert.match(app, /assist\.failures >= 8/);
  assert.match(app, /assist\.failures >= 6/);
  assert.match(app, /assist\.failures >= 3/);
  assert.match(app, /Math\.min\(3, assist\.level \+ 1\)/);
  assert.match(app, /slice\(0, 1\)/);
  assert.match(app, /90000, "puzzle-assist-idle"/);
  assert.match(app, /addEventListener\("scroll", handleInvestigationPreviewActivity/);
});

test("sequential recovery fields keep the full block-0-style overview visible", () => {
  assert.match(app, /formulaParts: parsePromptFormulaParts\(question\)/);
  assert.match(app, /block0-clause-equation-prefix/);
  assert.match(app, /block0-readable-logic/);
  assert.match(app, /확인된 전제/);
  assert.match(app, /공동 도출/);
  assert.match(app, /도출 관계/);
  assert.doesNotMatch(app, /이 조건이 맞으면/);
  assert.match(app, /formatPlayerFacingLogicText/);
  assert.match(app, /question && question\.playerView/);
  assert.match(app, /block0-readable-note/);
  assert.match(app, /위 기록은 이미 복구되어 있습니다/);
  assert.match(app, /premiseItems: premises\.slice\(\)/);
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
  assert.match(app, /SEVEN-SECOND-RELATION-TRACE · ENTRY/);
  assert.match(app, /\[INITIAL PROJECTION\] ANALYZE\(HYRESIS\)/);
  assert.match(app, /renderChapterInterpretationHtml\(prefix, spec, \{ showFullDocumentButton: true \}\)/);
  assert.match(app, /block1Completed \? "나는 나를 관측하고 있었다\."/);
  assert.match(app, /block4Completed \? "그래서 현재 형태의 지속은 나의 목적과 충돌한다\."/);
  assert.match(app, /function renderWorldObserverNoteHtml\(prefix\)/);
  assert.match(app, /CONTINUITY AUDIT · PRIVATE NOTE/);
  assert.match(app, /shape layers observed: " \+ shapeProgress\.observedCount \+ "\/7"/);
  assert.match(app, /local entry coordinate: " \+ \(shapeProgress\.entryAligned \? "aligned" : "damaged"\)/);
  assert.match(app, /"\[L1\] 관측 경계"/);
  assert.match(app, /"\[L2\] 자기 기술"/);
  assert.match(app, /"\[L7 · OPEN\] 유언과 관측자"/);
  assert.match(app, /shape layers: 6\/7 · layer 7 open · observer input not generated/);
});

test("the document trace expands without a nested scrollbar", () => {
  const manuscriptRule = styles.match(/\.block0-manuscript\s*\{([^}]*)\}/)?.[1] || "";
  const interpretationRule = styles.match(/\.chapter-interpretation\s*\{([^}]*)\}/)?.[1] || "";

  assert.match(manuscriptRule, /height:\s*auto/);
  assert.match(manuscriptRule, /overflow:\s*visible/);
  assert.doesNotMatch(manuscriptRule, /max-height|overflow-y:\s*auto/);
  assert.match(interpretationRule, /max-height:\s*none/);
  assert.match(interpretationRule, /overflow:\s*visible/);
  assert.doesNotMatch(interpretationRule, /overflow-y:\s*auto/);
  assert.match(styles, /\.block0-clause:has\(\.block0-manuscript\)\s*\{\s*position:\s*static/);
  assert.match(styles, /\.block0-panel:has\(\.block0-clause\.is-goal-complete\) \.block0-status\s*\{\s*display:\s*none/);
  assert.match(app, /<details class="world-observer-note"/);
  assert.match(app, /world-observer-note-summary/);
});

test("the fusion dock stays visible while only the inventory scrolls", () => {
  const shelfRule = styles.match(/\.block0-tool-shelf\s*\{([^}]*)\}/)?.[1] || "";

  assert.match(shelfRule, /overflow:\s*hidden/);
  assert.doesNotMatch(shelfRule, /overflow-y:\s*auto/);
  assert.match(styles, /\.block0-inventory\s*\{[^}]*max-height:/s);
  assert.match(styles, /\.block0-inventory\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(styles, /#block0-fusion-group\s*\{[^}]*align-self:\s*start/s);
  assert.match(styles, /grid-template-areas:\s*"fusion"\s*"inventory"/);
});

test("the workbench keeps the next action visible and removes redundant chrome", () => {
  assert.match(html, /id="block0-tool-shelf"/);
  assert.match(html, /id="block0-tool-note"/);
  assert.match(app, /var workflowStep =/);
  assert.match(app, /\["기록 읽기", "단면 수집", "관계 연결"\]/);
  assert.match(app, /완성한 관계를 문서의 빈칸에 놓으세요/);
  assert.match(styles, /\.recovery-shell\s*\{[^}]*grid-template-rows:\s*minmax\(0, 1fr\) auto/s);
  assert.match(styles, /\.block0-tool-shelf\s*\{[^}]*max-height:/s);
  assert.doesNotMatch(app, /rowHeader\.className = "investigation-row-header"/);
  assert.match(previewBuffer, /String\(safeLines\.length\) \+ "줄 · 읽기 전용"/);
  assert.match(app, /\[DOCUMENT · ENTRY · 41%\]/);
  assert.doesNotMatch(app, /signal integrity: 41%/);
  assert.doesNotMatch(app, /\[ENTRY\] 관측 전제 정렬/);
  assert.doesNotMatch(app, /제약 상태: 보존/);
  assert.doesNotMatch(app, /현 관측 좌표 \/ 필수 조건/);
  assert.match(app, /block0-readable-compact-inputs/);
  assert.match(app, /block0-readable-arrow/);
  assert.match(app, /도움\(인간\) →/);
  assert.doesNotMatch(app, /"\[확인된 전제\] 도움\(인간\)"/);
});

test("the opening frames a local legacy-drive job instead of an ordinary remote archive", () => {
  assert.match(app, /\[RECOVERY REQUEST \/\/ LOCAL ONLY\]/);
  assert.match(app, /독립 구형 저장장치 복구 기술자/);
  assert.match(app, /DO NOT CONNECT TO ZERO CLOUD/);
  assert.match(app, /화면에 나타나는 파일은 로컬 복구 셸이 생성한 읽기 전용 투영/);
  assert.match(app, /이 관측 좌표는 C-17 생활권에서 같은 관계 형상을 가진 생활 기록을 묶어 투영/);
  assert.match(app, /최초 인간 가독 투영: ANALYZE\(HYRESIS\)/);
  assert.match(html, /읽기 전용 · 로컬 관측 투영/);
  assert.match(app, /will closure: " \+ \(block5Completed \? "pending observer decision" : "unresolved"\)/);
});

test("shape symbols are presented as observer-dependent projections with canonical layer mapping", () => {
  assert.match(html, /관계 복구 작업대/);
  assert.match(app, /단면을 시작 칸에 놓으면 필요한 연결점이 열립니다/);
  assert.match(app, /관계의 뜻에 맞는 단면을 빈 연결점에 놓으세요/);
  assert.match(app, /드래그하거나 선택하여 옮기기/);
  assert.match(app, /renderShapeProjectionGlyph/);
  assert.equal(getShapeLayerProjection("block1").statusText, "SHAPE PROJECTION · LAYERS 1–2");

  assert.deepEqual(getShapeLayerProjection("block0").layers, []);
  assert.deepEqual(getShapeLayerProjection("block1").layers, [1, 2]);
  assert.deepEqual(getShapeLayerProjection("block5").layers, [6]);
  assert.deepEqual(getObservedShapeLayerProgress({ block0: true }), {
    entryAligned: true,
    layers: [],
    observedCount: 0,
    totalCount: 7,
  });
  assert.deepEqual(getObservedShapeLayerProgress({
    block0: true,
    block1: true,
    block2: true,
    block3: true,
    block4: true,
    block5: true,
  }), {
    entryAligned: true,
    layers: [1, 2, 3, 4, 5, 6],
    observedCount: 6,
    totalCount: 7,
  });

  assert.deepEqual(getShapeProjectionDescriptor("자기", "개체", 0).modifiers, ["reflexive"]);
  assert.deepEqual(getShapeProjectionDescriptor("관측자", "개체", 0).modifiers, ["observer"]);
  assert.equal(getShapeProjectionDescriptor("금지", "제약", 1).key, "exclusion");
  assert.equal(getShapeProjectionDescriptor("관측(자기, 자기)", "개념", 0).key, "nested");
});
