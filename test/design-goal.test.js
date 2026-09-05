import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { TAG_COMPOSITION_SIGNATURES } from "../src/config/block0.js";
import { BLOCK_SPECS } from "../src/config/blocks.js";
import { FINAL_CHAIN_SPEC } from "../src/config/final-chain.js";
import {
  BLOCK_REVIEW_COVERAGE,
  FINAL_CHAIN_REQUIRED_CRITERIA,
  FLEX_REVIEW_CRITERIA,
  MIN_FLEX_CRITERIA_PER_BLOCK,
  REQUIRED_REVIEW_GATE,
} from "../src/config/review-standard.js";
import {
  clearFinalChainSlot,
  createEmptyFinalChainOrder,
  isFinalChainCorrect,
  isFinalChainFilled,
  placeFinalChainFragment,
} from "../src/game/final-chain.js";
import { getEvidenceClassificationOptions } from "../src/game/evidence-classifier.js";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const previewBuffer = readFileSync(new URL("../src/game/preview-buffer.js", import.meta.url), "utf8");

test("the no-help composition grammar is the mandatory review gate", () => {
  assert.equal(REQUIRED_REVIEW_GATE.id, "grammar_without_help");
  assert.match(app, /구성 규칙 · 먼저 놓은 단면이 바깥 관계가 되고, 연결점은 왼쪽부터 안쪽 값이 됩니다/);
  assert.match(app, /isFusionNeeded: fusionAssist\.level >= 3/);
  assert.match(app, /isFusionDim: fusionAssist\.level >= 3/);
  assert.match(previewBuffer, /: "의미를 분류할 구절"/);
  assert.match(previewBuffer, /is-awaiting-classification/);
  assert.match(previewBuffer, /isNormalized[\s\S]*"· " \+ matchedCandidate\.tag/);
  assert.match(previewBuffer, /String\(progress\.count \|\| 0\) \+ "\/" \+ String\(progress\.required \|\| 0\)/);

  BLOCK_SPECS.forEach((spec) => {
    (spec.synthesisRules || []).forEach((rule) => {
      const materials = Array.isArray(rule.combine) ? rule.combine : rule.whenAll;
      const operator = materials[0];
      const signature = TAG_COMPOSITION_SIGNATURES[operator];
      assert.ok(signature, `${spec.id} ${rule.id || rule.result} needs a visible operator signature`);
      assert.equal(
        materials.length - 1,
        signature.length,
        `${spec.id} ${rule.id || rule.result} must be constructible from its visible arity`,
      );
    });
  });
});

test("life-language questions precede the recovered formulas", () => {
  BLOCK_SPECS.slice(1).forEach((spec) => {
    spec.clause.questions.forEach((question) => {
      assert.ok(question.playerView, `${question.id} needs a player-facing view`);
      assert.match(question.playerView.questionText, /[?？]$/, `${question.id} needs a life-language question`);
    });
  });
  assert.match(app, /block0-readable-question/);
});

test("every recovery record uses one meaningful evidence classifier", () => {
  BLOCK_SPECS.forEach((spec, blockIndex) => {
    const allBlockTags = new Set(
      Object.values(spec.files || {}).flatMap((file) =>
        (file.candidates || []).map((candidate) =>
          typeof candidate === "string" ? candidate : candidate.tag || candidate.text,
        ),
      ),
    );

    Object.entries(spec.files || {}).forEach(([fileName, file]) => {
      if (!Array.isArray(file.candidates) || file.candidates.length === 0) return;
      const expectedTags = new Set(
        file.candidates.map((candidate) =>
          typeof candidate === "string" ? candidate : candidate.tag || candidate.text,
        ),
      );
      const options = getEvidenceClassificationOptions(file, spec.files, 3);

      assert.equal(new Set(options).size, options.length, `block${blockIndex} ${fileName} repeats a classifier option`);
      expectedTags.forEach((tag) => {
        assert.ok(options.includes(tag), `block${blockIndex} ${fileName} must keep ${tag} selectable`);
      });
      assert.ok(
        options.length >= Math.min(3, allBlockTags.size),
        `block${blockIndex} ${fileName} needs enough choices for an actual classification`,
      );
    });
  });

  assert.match(app, /getPuzzlePrefixForPath\(previewFilePath\)/);
  assert.match(app, /selectEvidenceForClassification\(\s*prefix/);
  assert.match(app, /buildEvidenceClassificationOptions\(fileSpec, \(spec && spec\.files\) \|\| \{\}, 3\)/);
});

test("every recovery block satisfies at least three of the five flexible criteria", () => {
  const validCriteria = new Set(FLEX_REVIEW_CRITERIA.map((criterion) => criterion.id));

  assert.equal(validCriteria.size, 5);
  BLOCK_SPECS.forEach((spec) => {
    const coverage = BLOCK_REVIEW_COVERAGE[spec.id];
    assert.ok(Array.isArray(coverage), `${spec.id} needs review coverage`);
    assert.equal(new Set(coverage).size, coverage.length, `${spec.id} coverage must not repeat`);
    assert.ok(
      coverage.length >= MIN_FLEX_CRITERIA_PER_BLOCK,
      `${spec.id} must satisfy at least ${MIN_FLEX_CRITERIA_PER_BLOCK} flexible criteria`,
    );
    coverage.forEach((criterion) => {
      assert.ok(validCriteria.has(criterion), `${spec.id} has unknown criterion ${criterion}`);
    });
  });
});

test("the six-layer finale carries recovered thoughts forward before unlocking output", () => {
  const expectedFormulas = [
    BLOCK_SPECS[1].clause.questions[0].answer,
    BLOCK_SPECS[1].clause.questions[1].answer,
    BLOCK_SPECS[2].clause.questions[1].answer,
    BLOCK_SPECS[3].clause.questions[1].answer,
    BLOCK_SPECS[4].clause.questions[1].answer,
    BLOCK_SPECS[5].clause.questions[1].answer,
  ];
  const fragmentFormulaById = new Map(
    FINAL_CHAIN_SPEC.fragments.map((fragment) => [fragment.id, fragment.formula]),
  );

  assert.equal(FINAL_CHAIN_SPEC.fragments.length, 6);
  assert.equal(new Set(FINAL_CHAIN_SPEC.expectedOrder).size, 6);
  assert.notDeepEqual(FINAL_CHAIN_SPEC.bankOrder, FINAL_CHAIN_SPEC.expectedOrder);
  assert.match(FINAL_CHAIN_SPEC.entry.label, /L4 VERIFIED/);
  assert.match(FINAL_CHAIN_SPEC.entry.formula, /필수\(허용\(판단\(인간\)\)\)/);
  assert.doesNotMatch(FINAL_CHAIN_SPEC.entry.formula, /관측가설/);
  FINAL_CHAIN_SPEC.expectedOrder.forEach((id, index) => {
    assert.match(
      fragmentFormulaById.get(id),
      new RegExp(expectedFormulas[index].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      `${id} must retain the recovered answer inside its carried premise chain`,
    );
  });
  assert.deepEqual(FINAL_CHAIN_REQUIRED_CRITERIA, [
    "new_thought",
    "confirmation",
    "carry_forward",
  ]);
  assert.match(app, /if \(number === SEQUENTIAL_BLOCK_SPECS\.length\) \{\s*beginFinalChainSequence\(\)/);
  assert.match(app, /!state\.finalChainCompleted \|\|[\s\S]*여섯 형상층을 먼저 연결하십시오/);
  assert.match(app, /state\.finalChainCompleted[\s\S]*renderChapterInterpretationHtml[\s\S]*renderFinalOutputDownloadHtml/);
  assert.match(app, /startSequentialBlockProgress\([\s\S]*seedSequentialCarryInPremises\(prefix, currentSpec\)/);
});

test("the final chain accepts rearrangement and only validates the canonical order", () => {
  let order = createEmptyFinalChainOrder(6);

  FINAL_CHAIN_SPEC.expectedOrder.forEach((fragmentId, index) => {
    order = placeFinalChainFragment(order, index, fragmentId);
  });
  assert.equal(isFinalChainFilled(order, 6), true);
  assert.equal(isFinalChainCorrect(order, FINAL_CHAIN_SPEC.expectedOrder), true);

  order = placeFinalChainFragment(order, 0, "layer_2");
  assert.equal(order[1], "");
  assert.equal(isFinalChainFilled(order, 6), false);
  assert.equal(isFinalChainCorrect(order, FINAL_CHAIN_SPEC.expectedOrder), false);

  order = clearFinalChainSlot(order, 0);
  assert.equal(order[0], "");
});

test("block zero derives repeated manuscript echoes instead of asking for duplicate input", () => {
  assert.match(app, /function syncBlock0DerivedEchoSlots\(\)/);
  assert.match(app, /answers\.purposeEcho = answers\.purpose === purposeExpected \? answers\.purpose : ""/);
  assert.match(app, /answers\.designEcho = answers\.design === designExpected \? answers\.design : ""/);
  assert.match(app, /block0-manuscript-derived/);
  assert.doesNotMatch(app, /renderBlock0QuotedDocumentSlotHtml\(purposeEchoSlot/);
  assert.doesNotMatch(app, /renderBlock0QuotedDocumentSlotHtml\(designEchoSlot/);
});
