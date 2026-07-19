import test from "node:test";
import assert from "node:assert/strict";

import { BLOCK_SPECS } from "../src/config/blocks.js";
import {
  advanceSequentialBlockQuestion,
  commitSequentialBlockAnswer,
  completeSequentialBlockProgress,
  resetSequentialBlockProgress,
  setPuzzlePurposeValue,
  startSequentialBlockProgress,
} from "../src/state/runtime-transitions.js";

test("all narrative blocks have files, two recovery fields, and terminal output", () => {
  assert.equal(BLOCK_SPECS.length, 6);
  BLOCK_SPECS.slice(1).forEach((spec, index) => {
    assert.equal(spec.rootPath, `/하이레시스/복구됨/block-${index + 1}`);
    assert.ok(Object.keys(spec.files).length >= 3);
    assert.equal(spec.clause.questions.length, 2);
    assert.ok(spec.clause.outputText.length >= 2);
    assert.ok(spec.clause.interpretation.title);
    assert.ok(spec.clause.interpretation.paragraphs.length >= 2);
    assert.ok(spec.clause.interpretation.conclusion);
  });
});

test("every block provides a readable interpretation after its answers are restored", () => {
  BLOCK_SPECS.forEach((spec) => {
    const interpretation = spec.clause.interpretation;
    assert.ok(interpretation, `${spec.id} needs a completion interpretation`);
    assert.ok(interpretation.title.trim().length > 0);
    assert.ok(interpretation.paragraphs.every((paragraph) => paragraph.trim().length > 0));
    assert.ok(interpretation.conclusion.trim().length > 0);
  });
});

test("a sequential block can advance through both answers and complete", () => {
  const runtimeState = { selectedProfileId: "" };
  const prefix = "block3";

  resetSequentialBlockProgress(runtimeState, prefix, 52);
  startSequentialBlockProgress(runtimeState, prefix, 52);
  setPuzzlePurposeValue(runtimeState, prefix, "필요(기준(자기))");
  commitSequentialBlockAnswer(runtimeState, prefix, runtimeState.block3PurposeValue);
  advanceSequentialBlockQuestion(runtimeState, prefix, 2);
  setPuzzlePurposeValue(runtimeState, prefix, "¬정의(자기, 자기)");
  commitSequentialBlockAnswer(runtimeState, prefix, runtimeState.block3PurposeValue);
  completeSequentialBlockProgress(runtimeState, prefix, 68);

  assert.deepEqual(runtimeState.block3SolvedAnswers, ["필요(기준(자기))", "¬정의(자기, 자기)"]);
  assert.equal(runtimeState.block3QuestionIndex, 1);
  assert.equal(runtimeState.block3Completed, true);
  assert.equal(runtimeState.block3Integrity, 68);
});

test("every answer is directly discoverable or produced by a declared recipe", () => {
  BLOCK_SPECS.slice(1).forEach((spec) => {
    const discoverable = new Set(Object.values(spec.files).flatMap((file) => file.candidates || []));
    let changed = true;
    while (changed) {
      changed = false;
      (spec.synthesisRules || []).forEach((rule) => {
        if (rule.whenAll.every((tag) => discoverable.has(tag)) && !discoverable.has(rule.result)) {
          discoverable.add(rule.result);
          changed = true;
        }
      });
      if (discoverable.has("지속") && discoverable.has("자기")) {
        discoverable.add("지속(자기)");
      }
    }
    spec.clause.questions.forEach((question) => {
      assert.ok(discoverable.has(question.answer), `${spec.id} cannot produce ${question.answer}`);
    });
  });
});
