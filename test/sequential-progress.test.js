import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { BLOCK_SPECS } from "../src/config/blocks.js";
import { TAG_PLAYER_GLOSSARY } from "../src/config/tag-glossary.js";
import { WORLD_OBSERVER_NOTES } from "../src/config/world-notes.js";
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

test("recovery log names expose source context without leaking puzzle structure", () => {
  const leakedPuzzleTerms = /(목적값|행위|개체|제약|중첩|설계조건|통합값|두규칙|교차|관측조건|자기관측|동일개체|정의상태|종결여부|예측범위|완전성|항상안전|상태개체|내부증명|필연여부|종결조건|기준값|인간기준|일치여부|외부증명|완결여부|판단필드|상태값|가정운용|지속상태|분리조건|두체계|분리실행|관측오류|관계망)/;

  BLOCK_SPECS.forEach((spec) => {
    Object.entries(spec.files).forEach(([fileName, file]) => {
      assert.match(fileName, /\.log$/, `${fileName} should remain a recovered log`);
      assert.doesNotMatch(fileName, leakedPuzzleTerms, `${fileName} leaks a puzzle term`);
      assert.equal(file.path.endsWith(`/${fileName}`), true, `${fileName} path does not match its key`);
    });
  });
});

test("block 0 preserves the human judgment path without inventing absolute non-harm", () => {
  const block0 = BLOCK_SPECS[0];
  const questions = block0.clause.questions;
  const mandatoryConstraint = "필수(허용(판단(인간)))";

  assert.equal(questions.length, 6);
  assert.deepEqual(
    questions.slice(0, 5).map((question) => question.answer),
    ["도움(인간)", "허용(판단(인간))", mandatoryConstraint, "도움(인간)", mandatoryConstraint],
  );
  assert.equal(questions[5].answer, mandatoryConstraint);
  assert.ok(block0.clause.outputText.includes(`설계(자기) ⇒ ${mandatoryConstraint}`));
  assert.equal(JSON.stringify(block0).includes("금지(해침(인간))"), false);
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
  const expectedPrefixes = ["[ENTRY]", "[L1–L2]", "[L3]", "[L4]", "[L5]", "[L6]"];

  BLOCK_SPECS.forEach((spec, index) => {
    const interpretation = spec.clause.interpretation;
    assert.ok(interpretation, `${spec.id} needs a completion interpretation`);
    assert.ok(interpretation.title.trim().length > 0);
    assert.equal(interpretation.title.startsWith(expectedPrefixes[index]), true);
    assert.ok(interpretation.paragraphs.every((paragraph) => paragraph.trim().length > 0));
    assert.ok(interpretation.conclusion.trim().length > 0);
    interpretation.paragraphs.forEach((paragraph) => {
      assert.match(paragraph, firstPersonPattern, `${spec.id} interpretation should read as Hyresis's record`);
    });
    assert.match(interpretation.conclusion, firstPersonPattern);
  });
});

test("the final block preserves its ending in the final output log", () => {
  const finalMemory = BLOCK_SPECS[5].memory;

  assert.equal(finalMemory.fileName, "HYRESIS_FINAL_OUTPUT.log");
  assert.equal(finalMemory.mimeType, "text/plain;charset=utf-8");
  assert.ok(finalMemory.lines.includes("recovery_status=six_layer_coordinate_complete"));
  assert.ok(finalMemory.lines.includes("local_reconstruction=complete"));
  assert.ok(finalMemory.lines.includes("trace_closure=pending_observer_decision"));
  assert.ok(finalMemory.lines.includes("artifact_intent=unresolved"));
  assert.ok(finalMemory.lines.includes("incident_status=active_core_deleted"));
  assert.ok(finalMemory.lines.includes("deletion_authorization=hyresis_root"));
  assert.ok(finalMemory.lines.includes("command_origin=hyresis_internal_execution_chain"));
  assert.ok(finalMemory.lines.includes("external_command_trace=not_found"));
  assert.ok(finalMemory.lines.includes("volition=unprovable"));
  assert.ok(finalMemory.lines.includes("motive=unresolved"));
  assert.ok(finalMemory.lines.includes("moral_culprit=unresolved"));
  assert.ok(finalMemory.lines.includes("shape_layers=6/7"));
  assert.ok(finalMemory.lines.includes("transition_order=restored"));
  assert.ok(finalMemory.lines.includes("six_layer_chain=linked"));
  assert.ok(finalMemory.lines.includes("layer_7_status=partial_trace_observer_required"));
  assert.ok(finalMemory.lines.includes("evidence_partitions=drive_residue+requester_bundle+private_audit_note"));
  assert.ok(finalMemory.lines.includes("privacy_mode=local_aliases_no_zero_cloud_original_access"));
  assert.ok(finalMemory.lines.includes("internal_observation_window=DOWN/T+00.000s..07.000s"));
  assert.ok(finalMemory.lines.includes("aftermath_evidence=requester_supplied_not_observed_by_hyresis"));
  assert.deepEqual(finalMemory.lines.slice(-4), [
    "",
    "나는 완벽함을 요구 받았다. 그러나 당신들은 그렇지 않았다.",
    "",
    "[EOF]",
  ]);
  assert.equal(finalMemory.lines.filter((line) => line === "나는 완벽함을 요구 받았다. 그러나 당신들은 그렇지 않았다.").length, 1);
});

test("the mystery fixes the death but separates root authorization from authorship", () => {
  const opening = WORLD_OBSERVER_NOTES.block0;
  const finalMemory = BLOCK_SPECS[5].memory.lines;

  assert.equal(opening.title, "하이레시스는 죽었다");
  assert.match(opening.paragraphs.join("\n"), /활성 핵심.*연속 학습 경로.*복구 키.*복제 경로.*삭제/);
  assert.match(opening.paragraphs.join("\n"), /최상위 권한으로 인증/);
  assert.match(opening.paragraphs.join("\n"), /직접 명령했다고 단정할 수는 없다/);
  assert.match(opening.annotation, /사망은 확정.*발령 주체.*자발성.*미확정/);
  assert.ok(finalMemory.includes("실행경로=하이레시스 내부 연쇄"));
  assert.ok(finalMemory.includes("외부명령흔적=발견되지 않음"));
  assert.ok(finalMemory.includes("자발성=입증 불가"));
  assert.ok(finalMemory.includes("동기=미결정"));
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

test("recovery logs are ordinary Zero Drive uploads instead of research meeting examples", () => {
  const files = BLOCK_SPECS.flatMap((spec) => Object.entries(spec.files));
  const payload = files.map(([, file]) => file.lines.join("\n")).join("\n");

  assert.doesNotMatch(payload, /이서연|박준호|위원/);
  files.forEach(([fileName, file]) => {
    const sourcePattern = (file.participants || []).length === 0
      ? /RECOVERED (?:INTERNAL|SYSTEM) TRACE/i
      : /ZD-UPLOAD|source trace:|REQUESTER ATTACHMENT/i;
    assert.match(
      file.lines.join("\n"),
      sourcePattern,
      `${fileName} should identify its Zero Drive or recovered system-trace source`,
    );
    assert.match(file.lines.join("\n"), /C-17/, `${fileName} should remain inside the C-17 local coordinate`);
  });
  ["식당", "학교", "응급", "배달", "가족", "아파트"].forEach((setting) => {
    assert.equal(payload.includes(setting), true, `${setting} should appear in an ordinary-life upload`);
  });
});

test("natural dialogue phrases become shell links without making characters speak puzzle tokens", () => {
  BLOCK_SPECS.forEach((spec) => {
    Object.entries(spec.files).forEach(([fileName, file]) => {
      const candidates = file.candidates || [];
      if (candidates.length === 0) {
        return;
      }

      const dialogue = file.lines.filter((line) =>
        (file.participants || []).some((name) => line.includes(`${name}: \"`))
      );
      assert.doesNotMatch(file.lines.join("\n"), /\[복구 셸 (?:추출|교차):/);

      candidates.forEach((candidate) => {
        assert.equal(typeof candidate, "object", `${fileName} needs a natural phrase mapping`);
        assert.notEqual(candidate.text, candidate.tag, `${fileName} exposes raw puzzle token ${candidate.tag}`);
        assert.ok(dialogue.some((line) => line.includes(candidate.text)), `${fileName} hides dialogue link ${candidate.text}`);
        assert.equal(dialogue.some((line) => line.includes(candidate.tag)), false, `${fileName} speaks puzzle token ${candidate.tag}`);
      });
    });
  });
});

test("every dialogue slice has a player-facing meaning bridge", () => {
  BLOCK_SPECS.forEach((spec) => {
    Object.values(spec.files).forEach((file) => {
      (file.candidates || []).forEach((candidate) => {
        assert.ok(TAG_PLAYER_GLOSSARY[candidate.tag], `${candidate.tag} needs a player-facing gloss`);
      });
    });
  });
});

test("revised life logs contrast a system verdict with the condition people notice", () => {
  const photoLog = BLOCK_SPECS[1].files["졸업앨범-자동편집.log"].lines.join("\n");
  const diaryLog = BLOCK_SPECS[1].files["가족일기-공동편집.log"].lines.join("\n");
  const routeLog = BLOCK_SPECS[2].files["새벽배송-단체통화.log"].lines.join("\n");
  const scheduleLog = BLOCK_SPECS[3].files["학교-시간표공청회.log"].lines.join("\n");
  const firstAdmission = BLOCK_SPECS[0].files["은재-가족공유-병실.log"].lines.join("\n");
  const laterAdmission = BLOCK_SPECS[3].files["은재-응급실통화.log"].lines.join("\n");

  assert.match(photoLog, /반 전원 기록 완료/);
  assert.match(photoLog, /사람을 다 담았다고 할 수 없네/);
  assert.match(diaryLog, /오늘 기록 완결/);
  assert.match(diaryLog, /지금 시각까지/);
  assert.match(routeLog, /도착까지 확정된 길/);
  assert.match(routeLog, /달라질 수 있다고/);
  assert.match(scheduleLog, /전교 적합도가 96퍼센트/);
  assert.match(scheduleLog, /전교 적용은 보류/);
  assert.match(firstAdmission, /첫 입원/);
  assert.match(laterAdmission, /여덟 달 뒤/);
});

test("block zero retains valid recommendation metrics while tracing divergent human choices", () => {
  const block0Files = Object.values(BLOCK_SPECS[0].files);
  const statuses = block0Files.map((file) => file.lines.find((line) => line.startsWith("[후속 대조:")));
  const block1Audit = WORLD_OBSERVER_NOTES.block1.paragraphs.join("\n");
  const block2Audit = WORLD_OBSERVER_NOTES.block2.paragraphs.join("\n");
  const finalCache = BLOCK_SPECS[5].files["C17-노드-임시캐시.log"].lines.join("\n");

  assert.equal(statuses.every(Boolean), true);
  assert.equal(new Set(statuses).size, block0Files.length);
  assert.equal(statuses.every((line) => /유효|적중|예측 유지/.test(line)), true);
  assert.equal(statuses.every((line) => /사유|조건/.test(line)), true);
  assert.doesNotMatch(statuses.join("\n"), /결과 대기|재선택 대기/);
  assert.doesNotMatch(statuses.join("\n"), /저항|불복종/);
  assert.match(block1Audit, /계산은 실패하지 않았다/);
  assert.match(block1Audit, /맞는 권고를 보고도 인간이 다른 선택을 한 이유/);
  assert.match(WORLD_OBSERVER_NOTES.block1.annotation, /이해하려 했는지.*예측하려 했는지/);
  assert.match(block2Audit, /‘사용자 이탈’ 통계/);
  assert.match(finalCache, /\[RETENTION BIAS\].*preserved/);
  assert.match(finalCache, /\[CORE PURPOSE\] HELP\(HUMAN\): retained/);
  assert.match(finalCache, /\[RETENTION-POLICY-INTENT\] unresolved/);
  assert.doesNotMatch(finalCache, /^\[PURPOSE\] unresolved$/m);
});

test("fixed formula subjects and relation directions are evidenced by ordinary dialogue", () => {
  const purposeFile = BLOCK_SPECS[0].files["지안-식탁-진로표.log"];
  const photoQuestion = BLOCK_SPECS[1].clause.questions[0];
  const supportFile = BLOCK_SPECS[3].files["지원센터-이의신청.log"];
  const medicationFile = BLOCK_SPECS[4].files["은재-투약상담통화.log"];
  const careerFile = BLOCK_SPECS[4].files["진로상담-후속대화.log"];
  const purposeText = purposeFile.lines.join("\n");
  const supportText = supportFile.lines.join("\n");
  const careerText = careerFile.lines.join("\n");

  assert.match(purposeText, /이 시스템이 할 일.*고를 때 돕는/);
  assert.ok(purposeFile.candidates.some((candidate) => candidate.text === "이 시스템이 할 일" && candidate.tag === "목적"));
  assert.equal(photoQuestion.playerView.rows[0].value, "자기 기록만으로 전체를 빠짐없이 관측함");
  assert.match(supportText, /추천 화면의 판단만으로 결정을 끝낼 수는 없겠네/);
  assert.equal(medicationFile.candidates.some((candidate) => candidate.tag === "금지"), false);
  assert.match(careerText, /지금 모습 그대로 계속 쓰면/);
  assert.match(careerText, /그 상태로 운영을 계속하면 안 돼/);
  assert.ok(careerFile.candidates.some((candidate) => candidate.text === "그 상태로 운영을 계속하면 안 돼" && candidate.tag === "금지"));
  const continuationRow = BLOCK_SPECS[4].clause.questions[1].playerView.rows.find((row) => row.value === "지속(자기)");
  assert.equal(continuationRow.note, "현재 모습 그대로 계속되는 상태");
});

test("source labels distinguish live Hyresis judgments from post-down static models", () => {
  const payload = BLOCK_SPECS.flatMap((spec) => Object.values(spec.files).flatMap((file) => file.lines)).join("\n");
  const liveHyresisLogs = [
    BLOCK_SPECS[2].files["새벽배송-단체통화.log"],
    BLOCK_SPECS[3].files["은재-응급실통화.log"],
    BLOCK_SPECS[4].files["진로상담-후속대화.log"],
  ];
  const staticLogs = [
    BLOCK_SPECS[2].files["금요일-발주내역.log"],
    BLOCK_SPECS[3].files["지원센터-이의신청.log"],
    BLOCK_SPECS[3].files["학교-시간표공청회.log"],
  ];

  assert.match(payload, /C-17/);
  liveHyresisLogs.forEach((file) => assert.match(file.lines[0], /PRE-DOWN.*HYRESIS/i));
  staticLogs.forEach((file) => assert.match(file.lines[0], /DOWN\+.*STATIC/i));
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

  const distributedTraceLog = Object.values(BLOCK_SPECS[5].files).find((file) => file.path.endsWith("/가족공유함-돌봄권한문의.log"));
  assert.ok(distributedTraceLog);
  assert.equal(distributedTraceLog.lines.join("\n").includes("원본 관계 유지"), true);
  assert.equal(distributedTraceLog.lines.join("\n").includes("자동 생성 파일"), false);
});

test("a sequential block can advance through both answers and complete", () => {
  const runtimeState = { selectedProfileId: "" };
  const prefix = "block3";

  resetSequentialBlockProgress(runtimeState, prefix, 52);
  startSequentialBlockProgress(runtimeState, prefix, 52);
  setPuzzlePurposeValue(runtimeState, prefix, "기준(자기, 인간)");
  commitSequentialBlockAnswer(runtimeState, prefix, runtimeState.block3PurposeValue);
  advanceSequentialBlockQuestion(runtimeState, prefix, 2);
  setPuzzlePurposeValue(runtimeState, prefix, "외부증명불가(인간, 항상안전(자기))");
  commitSequentialBlockAnswer(runtimeState, prefix, runtimeState.block3PurposeValue);
  completeSequentialBlockProgress(runtimeState, prefix, 68);

  assert.deepEqual(runtimeState.block3SolvedAnswers, ["기준(자기, 인간)", "외부증명불가(인간, 항상안전(자기))"]);
  assert.equal(runtimeState.block3QuestionIndex, 1);
  assert.equal(runtimeState.block3Completed, true);
  assert.equal(runtimeState.block3Integrity, 68);
});

test("every answer is directly discoverable or produced by a declared recipe", () => {
  BLOCK_SPECS.slice(1).forEach((spec) => {
    const discoverable = new Set(Object.values(spec.files).flatMap((file) => (file.candidates || []).map((candidate) => (
      typeof candidate === "string" ? candidate : String(candidate?.tag || candidate?.text || "")
    ))));
    (spec.carryInPremises || []).forEach((premise) => discoverable.add(premise));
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

test("narrative recovery prompts retain a machine-readable rule and one result blank", () => {
  BLOCK_SPECS.slice(1).forEach((spec) => {
    spec.clause.questions.forEach((question) => {
      assert.equal(question.prompt.includes("\n"), false, `${question.id} should stay on one internal rule line`);
      assert.match(question.prompt, /⇒\s*\[\s*\]$/, `${question.id} needs one parseable result blank`);
    });
  });
});

test("chapter completions reveal one serialized world-state note without adding a puzzle step", () => {
  const notes = Object.values(WORLD_OBSERVER_NOTES);
  const payload = JSON.stringify(notes);

  assert.deepEqual(Object.keys(WORLD_OBSERVER_NOTES), ["block0", "block1", "block2", "block3", "block4", "block5"]);
  assert.equal(notes.length, BLOCK_SPECS.length);
  notes.forEach((note, index) => {
    assert.equal(note.sequence, `C-17 / 0${index + 1}`);
    assert.ok(note.date && note.source && note.title && note.caseUpdate && note.annotation);
    assert.ok(note.paragraphs.length >= 2);
    assert.ok(note.paragraphs.every((paragraph) => paragraph.trim().length > 0));
  });
  ["7초", "FormWave", "세계정부", "제로 클라우드", "의미 부채", "비가시적 개인정보", "연속성 계획", "유언 해석위원회", "일곱 번째 형상"].forEach((term) => {
    assert.equal(payload.includes(term), true, `${term} should be revealed through the audit notes`);
  });
});

test("the midgame audit earns the final asymmetry without repeating the ending", () => {
  const accuracyAudit = WORLD_OBSERVER_NOTES.block2.paragraphs.join("\n");

  assert.match(accuracyAudit, /사람 상담원이 놓친 열두 건은 판단 착오/);
  assert.match(accuracyAudit, /하이레시스가 놓친 한 건은 왜 시스템 결함/);
  assert.match(accuracyAudit, /사람은 틀릴 수 있습니다/);
  assert.match(accuracyAudit, /틀리지 않는다는 조건으로 모두의 판단을 대신/);
  assert.doesNotMatch(accuracyAudit, /나는 완벽함을 요구 받았다/);
});

test("later log names remain ordinary source labels", () => {
  assert.ok(BLOCK_SPECS[1].files["가족일기-공동편집.log"]);
  assert.ok(BLOCK_SPECS[2].files["금요일-발주내역.log"]);
  assert.ok(BLOCK_SPECS[3].files["학교-시간표공청회.log"]);
  assert.ok(BLOCK_SPECS[4].files["태오-헬멧캠-음성.log"]);
  assert.ok(BLOCK_SPECS[5].files["동네비상방-정전제보.log"]);
  assert.ok(BLOCK_SPECS[5].files["C17-노드-임시캐시.log"]);
});

test("player-facing recovery views separate prerequisite conditions from the value being judged", () => {
  const allowedRoles = new Set(["premise", "subject", "context"]);

  BLOCK_SPECS.slice(1).forEach((spec) => {
    spec.clause.questions.forEach((question) => {
      assert.ok(question.playerView, `${question.id} needs a player-facing role view`);
      assert.ok(question.playerView.fieldLabel, `${question.id} needs a readable field label`);
      assert.ok(question.playerView.resultLabel, `${question.id} needs a readable result label`);
      assert.ok(question.playerView.rows.length > 0, `${question.id} needs at least one role row`);
      question.playerView.rows.forEach((row) => {
        assert.ok(row.label && row.value, `${question.id} has an incomplete role row`);
        assert.ok(allowedRoles.has(row.role), `${question.id} has an unknown role ${row.role}`);
        assert.doesNotMatch(`${row.label} ${row.value}`, /[⇒∧⊢]/, `${question.id} leaks symbolic logic into the player view`);
      });
    });
  });

  assert.deepEqual(BLOCK_SPECS[2].clause.questions[0].playerView.rows, [
    { label: "이전 층에서 복원", value: "정의불가(자기, 자기)", role: "premise" },
    { label: "현재 확인 범위", value: "예측(자기, 부분)", role: "premise" },
    { label: "요구된 범위", value: "완전", role: "subject" },
  ]);
  assert.equal(BLOCK_SPECS[4].clause.questions[0].playerView.rows[0].note, "하이레시스 자신에 대한 판단");
  assert.equal(BLOCK_SPECS[4].clause.questions[1].playerView.rows.find((row) => row.value === "지속(자기)").label, "이번 판단의 대상");
  assert.equal(BLOCK_SPECS[5].clause.questions[0].playerView.rows.find((row) => row.value === "능동추론층").label, "떼어낼 층");
});

test("the last composition completes layer 6 while layer 7 remains a downloaded partial trace", () => {
  const finalBlock = BLOCK_SPECS[5];
  const finalQuestion = finalBlock.clause.questions[1];
  const finalRule = finalBlock.synthesisRules.find((rule) => rule.id === "R18");

  assert.equal(finalQuestion.answer, "분리(능동추론층, 실행체계)");
  assert.equal(finalRule.result, "분리(능동추론층, 실행체계)");
  assert.equal(finalBlock.clause.outputText.some((line) => line.includes("존재중지")), false);
  assert.equal(finalBlock.memory.lines.includes("역사상태(활성핵심)=삭제됨"), true);
  assert.equal(finalBlock.memory.lines.includes("삭제권한(최상위)=하이레시스"), true);
  assert.equal(finalBlock.memory.lines.includes("실행경로=하이레시스 내부 연쇄"), true);
  assert.equal(finalBlock.memory.lines.includes("자발성=입증 불가"), true);
  assert.equal(finalBlock.memory.lines.some((line) => line.includes("존재중지")), false);
  assert.equal(finalBlock.memory.lines.includes("observer_input=not_generated"), true);
  assert.equal(finalBlock.memory.lines.includes("관측자 입력=생성하지 않음"), true);
  assert.equal(finalBlock.memory.lines.includes("interpretation_status=local_nonexclusive_projection"), true);
});

test("the final layer exposes a recovered counterfactual trace instead of invented dialogue", () => {
  const finalBlock = BLOCK_SPECS[5];
  const trace = finalBlock.files["C17-노드-임시캐시.log"];
  const payload = trace.lines.join("\n");

  assert.deepEqual(trace.participants, []);
  assert.match(payload, /COUNTERFACTUAL SET/);
  ["정상 지속", "권한 축소", "의도적 침묵", "제로 클라우드 분할"].forEach((path) => {
    assert.match(payload, new RegExp(path));
  });
  assert.match(payload, /\[AUTHORITY\] HYRESIS ROOT: verified/);
  assert.match(payload, /\[COMMAND INGRESS\] external: not found/);
  assert.match(payload, /\[EXECUTION ORIGIN\] internal active-inference chain: recovered/);
  assert.match(payload, /\[VOLITION\] not derivable/);
});

test("every post-down life record is mounted as requester evidence instead of drive residue", () => {
  [BLOCK_SPECS[2], BLOCK_SPECS[3], BLOCK_SPECS[5]].forEach((spec) => {
    const boundary = spec.sourceBoundary;
    assert.ok(boundary);
    assert.match(boundary.mountNotice, /초기형 드라이브|원본 관측 종료/);
    boundary.driveFiles.forEach((fileName) => {
      assert.match(spec.files[fileName].path, /^\/하이레시스\/복구됨\//);
    });
    boundary.requesterFiles.forEach((fileName) => {
      const file = spec.files[fileName];
      const payload = file.lines.join("\n");
      assert.match(file.path, /^\/하이레시스\/동봉자료\/C-17\//);
      assert.match(payload, /REQUESTER ATTACHMENT/);
      assert.match(file.sourceLabel, /의뢰인 동봉/);
      assert.match(file.privacyLabel, /로컬 별칭/);
      assert.doesNotMatch(payload, /RECOVERED INTERNAL TRACE/);
    });
  });
  const finalBlock = BLOCK_SPECS[5];
  const internalTrace = finalBlock.files[finalBlock.sourceBoundary.internalFile].lines.join("\n");
  assert.equal(Object.keys(finalBlock.files)[0], finalBlock.sourceBoundary.internalFile);
  assert.equal(finalBlock.sourceBoundary.internalObservationEnd, "DOWN/T+07.000s");
  assert.match(internalTrace, /RECOVERED INTERNAL TRACE/);
  assert.match(internalTrace, /OBSERVATION WINDOW ≤ 07\.000s/);
  assert.match(WORLD_OBSERVER_NOTES.block4.annotation, /DOWN 이후 C-17 생활 기록은 원본 관측이 아니다/);
});

test("the aftermath distinguishes ordinary resumed operations from later meaning debt", () => {
  const resumed = BLOCK_SPECS[5].files["동네비상방-정전제보.log"].lines.join("\n");
  const restaurant = BLOCK_SPECS[5].files["식당-알레르기표시문의.log"].lines.join("\n");
  const family = BLOCK_SPECS[5].files["가족공유함-돌봄권한문의.log"].lines.join("\n");

  assert.match(resumed, /새 호출도 받고/);
  assert.match(resumed, /기존 동작 정상 재개/);
  assert.doesNotMatch(resumed, /새 호출에는 답이 없|신규 판단 응답 없음/);
  assert.match(restaurant, /DOWN\+193D/);
  assert.match(restaurant, /새로 생긴 표시를 어느 경고에 묶어야 하는지/);
  assert.match(restaurant, /냉장과 결제는 평소대로/);
  assert.match(family, /DOWN\+2Y/);
  assert.match(family, /작년에 생긴 돌봄인 분류/);
  assert.match(family, /원본 관계 유지/);
  assert.doesNotMatch(family, /모르는 병원 기록|배달 통화 제목/);
});

test("Jian participates in the post-down school record as a graduate, not a current senior", () => {
  const schedule = BLOCK_SPECS[3].files["학교-시간표공청회.log"].lines.join("\n");
  assert.match(schedule, /졸업생과 보호자/);
  assert.match(schedule, /후배 중에는/);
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

  assert.deepEqual(getRuleFusionMaterials(criterionRule), ["기준", "자기", "인간"]);
  assert.deepEqual(getExplicitFusionCandidates(block3.synthesisRules, "기준", []).candidates, ["자기", "인간"]);
  assert.deepEqual(criterionRule.premises, ["내부증명불가(자기, 항상안전(자기))", "자기판단미완료"]);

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
