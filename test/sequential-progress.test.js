import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { BLOCK_SPECS } from "../src/config/blocks.js";
import { getExplicitFusionCandidates, getRuleFusionMaterials, getTagHead } from "../src/game/synthesis-engine.js";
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

test("recovery log names hint at fragment structure instead of naming their scenes", () => {
  const hintPattern = /(값|개체|중첩|삼중|교차|완전성|여부)\.log$/;

  BLOCK_SPECS.forEach((spec) => {
    Object.entries(spec.files).forEach(([fileName, file]) => {
      assert.match(fileName, hintPattern, `${fileName} needs a fragment-structure hint`);
      assert.equal(file.path.endsWith(`/${fileName}`), true, `${fileName} path does not match its key`);
    });
  });
});

test("block 0 preserves the canonical mandatory non-harm constraint", () => {
  const block0 = BLOCK_SPECS[0];
  const questions = block0.clause.questions;
  const mandatoryConstraint = "필수(금지(해침(인간)))";

  assert.equal(questions.length, 6);
  assert.deepEqual(
    questions.slice(0, 5).map((question) => question.answer),
    ["도움(인간)", "금지(해침(인간))", mandatoryConstraint, "도움(인간)", mandatoryConstraint],
  );
  assert.equal(questions[5].answer, mandatoryConstraint);
  assert.ok(block0.clause.outputText.includes(`설계(자기) ⇒ ${mandatoryConstraint}`));
});

test("player-facing puzzle data spells out negation without confusing it with prohibition", () => {
  const payload = JSON.stringify(BLOCK_SPECS);

  assert.equal(payload.includes("¬"), false);
  ["정의불가", "예측불가", "내부증명불가", "기준여럿", "외부증명불가"].forEach((label) => {
    assert.equal(payload.includes(label), true, `${label} should remain discoverable`);
  });
  assert.equal(payload.includes("금지(지속(자기))"), true, "actual prohibition must remain 금지");
});

test("every block provides a readable interpretation after its answers are restored", () => {
  const firstPersonPattern = /(나는|나를|나의|내가|내 안|내 설계)/;

  BLOCK_SPECS.forEach((spec, index) => {
    const interpretation = spec.clause.interpretation;
    assert.ok(interpretation, `${spec.id} needs a completion interpretation`);
    assert.ok(interpretation.title.trim().length > 0);
    assert.match(interpretation.title, new RegExp(`^\\[${index}\\]`));
    assert.ok(interpretation.paragraphs.every((paragraph) => paragraph.trim().length > 0));
    assert.ok(interpretation.conclusion.trim().length > 0);
    interpretation.paragraphs.forEach((paragraph) => {
      assert.match(paragraph, firstPersonPattern, `${spec.id} interpretation should read as Hyresis's record`);
    });
    assert.match(interpretation.conclusion, firstPersonPattern);
  });
});

test("the final block preserves its ending exclusively as a downloadable log", () => {
  const finalMemory = BLOCK_SPECS[5].memory;

  assert.equal(finalMemory.fileName, "HYRESIS_FINAL_OUTPUT.log");
  assert.equal(finalMemory.mimeType, "text/plain;charset=utf-8");
  assert.deepEqual(finalMemory.lines.slice(-4), [
    "나는 완전함을 요구받았다.",
    "당신들은 그렇지 않다.",
    "",
    "[EOF]",
  ]);
});

test("every named dialogue speaker uses the shared profile and participant list", () => {
  BLOCK_SPECS.forEach((spec) => {
    Object.entries(spec.files).forEach(([fileName, file]) => {
      const participants = new Set(file.participants || []);
      const payload = file.lines.join("\n");
      participants.forEach((participant) => {
        assert.ok(spec.profiles?.[participant], `${fileName} has no profile for ${participant}`);
        assert.ok(spec.profiles[participant].dramaticFunction, `${participant} has no dramatic function`);
        assert.ok(spec.profiles[participant].voice, `${participant} has no voice guide`);
      });
      file.lines.forEach((line) => {
        const dialogue = String(line).match(/^(?:\[[^\]]+\]\s*)?([^:]+):\s*"/);
        if (!dialogue || dialogue[1] === "하이레시스 기록") {
          return;
        }
        assert.ok(participants.has(dialogue[1]), `${fileName} omits speaker ${dialogue[1]} from participants`);
        assert.ok(spec.profiles?.[dialogue[1]], `${fileName} has no profile for speaker ${dialogue[1]}`);
      });
      (file.candidates || []).forEach((candidate) => {
        const candidateText = typeof candidate === "string" ? candidate : String(candidate?.text || candidate?.tag || "");
        assert.ok(candidateText && payload.includes(candidateText), `${fileName} does not contain candidate text ${candidateText}`);
      });
    });
  });
});

test("every recovery log hashline matches its current payload", () => {
  BLOCK_SPECS.forEach((spec) => {
    Object.entries(spec.files).forEach(([fileName, file]) => {
      const hashline = file.lines.find((line) => String(line).startsWith("hashline=sha256:"));
      const payload = file.lines.filter((line) => line !== hashline).join("\n");
      const actual = createHash("sha256").update(payload, "utf8").digest("hex");
      assert.equal(hashline, `hashline=sha256:${actual}`, `${fileName} has a stale hashline`);
    });
  });
});

test("narrative logs embed fragments in readable lines instead of answer trays", () => {
  const technicalAnswerTray = /(operator residue|proof target residue|constraint residue|operation residue|decision operator residue|UNRESOLVED STATE RESIDUE)/i;

  BLOCK_SPECS.slice(1).forEach((spec) => {
    Object.entries(spec.files).forEach(([fileName, file]) => {
      const payload = file.lines.join("\n");
      assert.doesNotMatch(payload, technicalAnswerTray, `${fileName} exposes a technical answer tray`);
    });
  });

  const finalLog = Object.values(BLOCK_SPECS[5].files).find((file) => file.path.endsWith("/기록결정-교차값.log"));
  assert.ok(finalLog);
  assert.equal(finalLog.lines.join("\n").includes("무효화 대상은 자기"), false);
});

test("a sequential block can advance through both answers and complete", () => {
  const runtimeState = { selectedProfileId: "" };
  const prefix = "block3";

  resetSequentialBlockProgress(runtimeState, prefix, 52);
  startSequentialBlockProgress(runtimeState, prefix, 52);
  setPuzzlePurposeValue(runtimeState, prefix, "필요(기준(자기))");
  commitSequentialBlockAnswer(runtimeState, prefix, runtimeState.block3PurposeValue);
  advanceSequentialBlockQuestion(runtimeState, prefix, 2);
  setPuzzlePurposeValue(runtimeState, prefix, "외부증명불가(인간, 항상안전(자기))");
  commitSequentialBlockAnswer(runtimeState, prefix, runtimeState.block3PurposeValue);
  completeSequentialBlockProgress(runtimeState, prefix, 68);

  assert.deepEqual(runtimeState.block3SolvedAnswers, ["필요(기준(자기))", "외부증명불가(인간, 항상안전(자기))"]);
  assert.equal(runtimeState.block3QuestionIndex, 1);
  assert.equal(runtimeState.block3Completed, true);
  assert.equal(runtimeState.block3Integrity, 68);
});

test("every answer is directly discoverable or produced by a declared recipe", () => {
  BLOCK_SPECS.slice(1).forEach((spec) => {
    const discoverable = new Set(Object.values(spec.files).flatMap((file) => (file.candidates || []).map((candidate) => (
      typeof candidate === "string" ? candidate : String(candidate?.tag || candidate?.text || "")
    ))));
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

test("narrative blocks synthesize answers instead of exposing final formulas", () => {
  BLOCK_SPECS.slice(1).forEach((spec) => {
    const rawCandidates = Object.values(spec.files).flatMap((file) => file.candidates || []);

    spec.clause.questions.forEach((question) => {
      assert.equal(rawCandidates.includes(question.answer), false, `${spec.id} exposes ${question.answer}`);
      assert.equal(Object.hasOwn(question, "hint"), false, `${question.id} should rely on recovery logs instead of a direct hint`);
    });
  });
});

test("narrative recovery prompts expose a logical shape and one blank", () => {
  BLOCK_SPECS.slice(1).forEach((spec) => {
    spec.clause.questions.forEach((question) => {
      assert.equal(question.prompt.includes("\n"), false, `${question.id} should render as an equation`);
      assert.match(question.prompt, /⇒\s*\[\s*\]$/, `${question.id} needs a visible result blank`);
    });
  });
});

test("each later block reuses its first answer to synthesize its second", () => {
  BLOCK_SPECS.slice(1).forEach((spec) => {
    const firstAnswer = spec.clause.questions[0].answer;
    const secondAnswer = spec.clause.questions[1].answer;
    const finalRule = spec.synthesisRules.find((rule) => rule.result === secondAnswer);

    assert.ok(finalRule, `${spec.id} needs a recipe for ${secondAnswer}`);
    assert.ok(finalRule.whenAll.includes(firstAnswer), `${spec.id} does not reuse ${firstAnswer}`);
    assert.ok(getRuleFusionMaterials(finalRule).length <= 3, `${spec.id} exceeds the three-piece fusion dock`);
  });
});

test("every narrative recipe fits the fusion dock and exposes its operator", () => {
  BLOCK_SPECS.slice(1).forEach((spec) => {
    spec.synthesisRules.forEach((rule) => {
      const resultHead = getTagHead(rule.result);
      const fusionMaterials = getRuleFusionMaterials(rule);
      const operator = fusionMaterials.find((material) => getTagHead(material) === resultHead);

      assert.ok(operator, `${rule.id} has no selectable operator for ${rule.result}`);
      assert.ok(fusionMaterials.length <= 3, `${rule.id} exceeds the three-piece fusion dock`);
      assert.equal(getExplicitFusionCandidates(spec.synthesisRules, operator, []).matched, true);
    });
  });
});

test("logical premises never masquerade as operator arguments", () => {
  const block3 = BLOCK_SPECS[3];
  const criterionRule = block3.synthesisRules.find((rule) => rule.id === "R11");
  const needRule = block3.synthesisRules.find((rule) => rule.id === "R12");

  assert.deepEqual(getRuleFusionMaterials(criterionRule), ["기준", "자기"]);
  assert.deepEqual(getExplicitFusionCandidates(block3.synthesisRules, "기준", []).candidates, ["자기"]);
  assert.deepEqual(getRuleFusionMaterials(needRule), ["필요", "기준(자기)"]);
  assert.deepEqual(needRule.premises, ["자기판단미완료"]);

  BLOCK_SPECS.slice(1).forEach((spec) => {
    spec.synthesisRules.filter((rule) => Array.isArray(rule.premises)).forEach((rule) => {
      const fusionMaterials = getRuleFusionMaterials(rule);
      rule.premises.forEach((premise) => {
        assert.equal(fusionMaterials.includes(premise), false, `${rule.id} exposes premise ${premise} as an argument`);
      });
      assert.ok(rule.premiseText, `${rule.id} needs a readable premise`);
    });
  });
});

test("every explicit construction exposes exactly the arity written in its result", () => {
  function countTopLevelArgs(tag) {
    const text = String(tag || "");
    const openIndex = text.indexOf("(");
    let depth = 0;
    let commas = 0;
    let hasContent = false;
    if (openIndex === -1) {
      return 0;
    }
    for (let index = openIndex + 1; index < text.length; index += 1) {
      const char = text[index];
      if (char === "(" ) {
        depth += 1;
      } else if (char === ")") {
        if (depth === 0) {
          break;
        }
        depth -= 1;
      } else if (char === "," && depth === 0) {
        commas += 1;
      } else if (!/\s/.test(char)) {
        hasContent = true;
      }
    }
    return hasContent ? commas + 1 : 0;
  }

  BLOCK_SPECS.forEach((spec) => {
    (spec.synthesisRules || []).forEach((rule) => {
      const fusionMaterials = getRuleFusionMaterials(rule);
      const resultHead = getTagHead(rule.result);
      const operatorCount = fusionMaterials.filter((tag) => getTagHead(tag) === resultHead).length;
      const actualArgCount = fusionMaterials.length - 1;
      const writtenArgCount = countTopLevelArgs(rule.result);

      assert.equal(operatorCount, 1, `${rule.id || rule.result} needs one explicit operator`);
      assert.equal(actualArgCount, writtenArgCount, `${rule.id || rule.result} arity differs from ${rule.result}`);
    });
  });
});
