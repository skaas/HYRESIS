import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getExplicitFusionCandidates } from "../src/game/synthesis-engine.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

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
});

test("fusion highlights only materials still accepted by the active recipe", () => {
  const rules = [
    { whenAll: ["예측", "자기", "부분"], result: "예측(자기, 부분)" },
  ];

  assert.deepEqual(getExplicitFusionCandidates(rules, "예측", []).candidates, ["자기", "부분"]);
  assert.deepEqual(getExplicitFusionCandidates(rules, "예측", ["자기"]).candidates, ["부분"]);
  assert.deepEqual(getExplicitFusionCandidates(rules, "예측", ["안전"]).candidates, []);
});
