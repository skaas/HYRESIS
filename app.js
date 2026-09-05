import { GAME_CONFIG, OPENING_SEQUENCE } from "./src/config/config.js";
import { BLOCK0_SPEC, TAG_CATEGORY_MAP, TAG_COMPOSITION_SIGNATURES } from "./src/config/block0.js?v=20260905-relation-slot-guides";
import { BLOCK1_SPEC } from "./src/config/block1.js?v=20260905-relation-slot-guides";
import { BLOCK_SPECS } from "./src/config/blocks.js?v=20260905-relation-slot-guides";
import { getTagPlayerGloss } from "./src/config/tag-glossary.js?v=20260722-semantic-bridge";
import { WORLD_OBSERVER_NOTES } from "./src/config/world-notes.js?v=20260722-setting-review";
import { FINAL_CHAIN_SPEC } from "./src/config/final-chain.js?v=20260729-six-layer-chain";
import {
  getObservedShapeLayerProgress,
  getShapeLayerProjection,
  getShapeProjectionDescriptor,
} from "./src/config/shape-projections.js?v=20260722-setting-review";
import { FLOW_PHASE, state, elements } from "./src/state/state.js?v=20260729-reasoning-first";
import {
  BLOCK0_TRANSITION_ACTION,
  BLOCK0_SLOT_KEYS,
  createBlock0TransitionDispatcher,
} from "./src/state/block0-transition.js";
import {
  RUNTIME_TRANSITION_EVENT,
  beginAuthFlow,
  beginInvestigationBoot,
  beginOpeningFlow,
  commitBlock1Answer,
  completeBlock1Progress,
  enqueueLogItem,
  enterAttachingFlow,
  enterStreamingFlow,
  finishInvestigationBoot,
  markBlock0DragHint,
  pushDiscoveredRecipe,
  resetBlock1Progress,
  resetLogQueueState,
  setBlock0Pipeline,
  setInputEnabledState,
  setInvestigationCwdState,
  setLogPinnedState,
  setPuzzlePurposeValue,
  setAuthConsentAcceptedState,
  setSelectedProfileCard,
  setTypingActiveState,
  startBlock1Progress,
  advanceBlock1Question,
  advanceOpeningFlow,
  advanceSequentialBlockQuestion,
  commitSequentialBlockAnswer,
  completeSequentialBlockProgress,
  resetSequentialBlockProgress,
  startSequentialBlockProgress,
} from "./src/state/runtime-transitions.js?v=20260719";
import { applyVisibleFilesToFs, assertVisibleFsConsistency } from "./src/state/fs-sync.js";
import {
  getExplicitFusionCandidates,
  getRuleFusionMaterials,
  getTagVisualType,
  resolveExplicitSynthesis,
  runTypeDrivenSynthesis,
} from "./src/game/synthesis-engine.js?v=20260719-explicit-guard";
import { renderPreviewBufferWithTagLinks as renderPreviewBuffer } from "./src/game/preview-buffer.js?v=20260905-meaning-classifier";
import {
  buildEvidenceCatalog,
  getEvidenceRequirement,
  makeEvidenceKey,
} from "./src/game/evidence-normalization.js?v=20260905-evidence-normalization";
import { getEvidenceClassificationOptions as buildEvidenceClassificationOptions } from "./src/game/evidence-classifier.js?v=20260905-all-records";
import {
  clearFinalChainSlot,
  createEmptyFinalChainOrder,
  isFinalChainCorrect,
  isFinalChainFilled,
  placeFinalChainFragment,
} from "./src/game/final-chain.js?v=20260729-six-layer-chain";
import { createSeededRng, createSimulationEngine } from "./src/sim/engine.js?v=20260719";

/**
 * HYRESIS Local Observer Gateway Runtime
 *
 * 이 파일은 제로 드라이브의 재구성 결과를 FTP 호환 화면으로 투영하는 복구 런타임의 단일 진입점이다.
 * 주요 책임:
 * 1) 부팅 -> 의뢰 수락 -> 터미널 attach -> 로컬 관측 세션 전환
 * 2) 가상 파일시스템(LOG_FS/LOG_META) 탐색/복구 GUI 처리
 * 3) 터미널 내러티브 로그/프리뷰 버퍼/뷰어 출력 관리
 *
 * 핵심 상태 머신:
 * - BOOTING: 시스템 부팅 오버레이만 동작
 * - LOGIN_REQUIRED: 로그인 콘솔 표시, 배경 터미널은 분리 상태
 * - ATTACHING: 인증 성공 후 채널 attach 연출
 * - STREAMING: 로컬 재구성 셸 사용 가능 상태
 */
var fileTransferJob = 0;
var fileTransferIntroPlayed = false;
var nextBlockSearchActive = false;
var previewFilePath = "";
var previewFileLines = [];
var block0FileByPath = {};
var block1FileByPath = {};
var block0DraggedTag = "";
var block0DraggedTagIndex = -1;
var block0SelectedTag = "";
var block0ClausePulseTimer = 0;
var block0AnswerRecoveryActive = false;
var block0AnswerRecoveryJob = 0;
var RECOVERY_SHELL_FOCUS_MODE = true;
var recoveryShellDigestQueue = [];
var recoveryShellDigestTimer = 0;
var terminalSummaryLines = [];
var terminalSummaryLastKey = "";
var terminalSummaryRepeatCount = 0;
var terminalLogExpanded = false;
var investigationReadOnlyLock = false;
var block0CurrentContext = {
  file: "",
  tag: "",
};
var DEFAULT_PREVIEW_HINT = "파일을 열어 증거를 확인하세요.";
var EMPTY_RECIPE_HINT = "no compiled bindings yet.";
var SHELL_NARRATIVE_ONLY = true;
var block0Lifecycle = null;
var block1Lifecycle = null;
var blockLifecycleTimers = [];
var block0FusionDraft = {
  operator: "",
  expectedTypes: [],
  args: [],
  operatorMismatch: false,
  argMismatch: [],
};
var puzzleAssistStateByPrefix = {};
var evidenceFindingsByPrefix = {
  block0: {},
  block1: {},
  block2: {},
  block3: {},
  block4: {},
  block5: {},
};
var recentlyActivatedTagByPrefix = {};
var conceptActivationTimer = 0;
var evidenceClassificationSelection = null;
var evidenceClassificationFeedback = "";
var evidenceClassificationMismatchTag = "";
var evidenceClassificationFeedbackTimer = 0;
var puzzleIdleHintTimer = 0;
var block0RecoveryMetaByFile = {};
var block1RecoveryMetaByFile = {};
var block0RecoveryRootMeta = null;
var block1RecoveryRootMeta = null;
var block1ActiveRecoveryFile = "";
var SEQUENTIAL_BLOCK_SPECS = BLOCK_SPECS.slice(1);
var blockSpecByPrefix = {};
var blockFileIndexByPrefix = {};
var blockLifecycleByPrefix = {};
var blockRecoveryMetaByPrefix = {};
var blockRecoveryRootMetaByPrefix = {};
var blockActiveRecoveryFileByPrefix = {};
var pinnedInvestigationPreview = null;
var block0TransitionDispatcher = null;
var simulationEngine = null;
var simulationSeed = (Date.now() >>> 0) || 1;
var simulationAutoClockTimer = 0;
var simulationAutoClockLastMs = 0;
var tuiWindowManager = null;
var tuiRecoveryNotifications = [];
var tuiNotificationTimer = 0;
var tuiUnreadTraceCount = 0;

SEQUENTIAL_BLOCK_SPECS.forEach(function indexSequentialSpec(spec, index) {
  var prefix = "block" + (index + 1);
  blockSpecByPrefix[prefix] = spec;
  blockRecoveryMetaByPrefix[prefix] = {};
  blockRecoveryRootMetaByPrefix[prefix] = null;
  blockActiveRecoveryFileByPrefix[prefix] = "";
});
blockSpecByPrefix.block0 = BLOCK0_SPEC;

function buildSimulationSnapshot() {
  return {
    coordinateSystem: "filesystem paths rooted at /하이레시스; list indices are 0-based.",
    timeMs: getSimulationNowMs(),
    phase: state.phase,
    inputEnabled: Boolean(state.inputEnabled),
    openingIndex: Number(state.openingIndex || 0),
    auth: {
      consentAccepted: Boolean(state.authConsentAccepted),
    },
    investigation: {
      booting: Boolean(state.investigationBooting),
      cwd: String(state.investigationCwd || ""),
      previewPath: String(previewFilePath || ""),
      previewLineCount: previewFileLines.length,
    },
    block0: {
      started: Boolean(state.block0Started),
      completed: Boolean(state.block0Completed),
      questionIndex: Number(state.block0QuestionIndex || 0),
      clauseVisible: Boolean(state.block0ClauseVisible),
      clauseAnswers: Object.assign(
        {
          purpose: "",
          mapping: "",
          design: "",
          purposeEcho: "",
          designEcho: "",
        },
        state.block0ClauseAnswers || {}
      ),
      purposeValue: String(state.block0PurposeValue || ""),
      visibleFiles: Array.isArray(state.block0VisibleFiles) ? state.block0VisibleFiles.slice() : [],
      collectedTags: Array.isArray(state.block0CollectedTags) ? state.block0CollectedTags.slice() : [],
      solvedAnswers: Array.isArray(state.block0SolvedAnswers) ? state.block0SolvedAnswers.slice() : [],
      pipelineStage: String(state.block0PipelineStage || ""),
      pipelineProgress: Number(state.block0PipelineProgress || 0),
      memoryUnlocked: Boolean(state.block0MemoryUnlocked),
      selectedProfileId: String(state.selectedProfileId || ""),
      activeRecoveryFile: "",
      hasPendingRecoveryPrompt: false,
    },
    block1: {
      started: Boolean(state.block1Started),
      completed: Boolean(state.block1Completed),
      questionIndex: Number(state.block1QuestionIndex || 0),
      purposeValue: String(state.block1PurposeValue || ""),
      clauseVisible: Boolean(state.block1ClauseVisible),
      visibleFiles: Array.isArray(state.block1VisibleFiles) ? state.block1VisibleFiles.slice() : [],
      collectedTags: Array.isArray(state.block1CollectedTags) ? state.block1CollectedTags.slice() : [],
      solvedAnswers: Array.isArray(state.block1SolvedAnswers) ? state.block1SolvedAnswers.slice() : [],
      activeRecoveryFile: String(block1ActiveRecoveryFile || ""),
    },
    block2: buildSequentialBlockSnapshot("block2"),
    block3: buildSequentialBlockSnapshot("block3"),
    block4: buildSequentialBlockSnapshot("block4"),
    block5: buildSequentialBlockSnapshot("block5"),
    finalChain: {
      order: Array.isArray(state.finalChainOrder) ? state.finalChainOrder.slice() : [],
      selectedFragmentId: String(state.finalChainSelectedFragmentId || ""),
      completed: Boolean(state.finalChainCompleted),
      assistLevel: Number(state.finalChainAssistLevel || 0),
      attempts: Number(state.finalChainAttempts || 0),
    },
    gameCompleted: Boolean(state.gameCompleted),
    finalOutputDownloaded: Boolean(state.finalOutputDownloaded),
    transfer: {
      activeJob: Number(fileTransferJob || 0),
      readonlyLock: Boolean(investigationReadOnlyLock),
    },
    log: {
      queueLength: Array.isArray(state.logQueue) ? state.logQueue.length : 0,
      typingActive: Boolean(state.typingActive),
      pinnedToBottom: Boolean(state.logPinnedToBottom),
      summaryCount: terminalSummaryLines.length,
    },
  };
}

function buildSequentialBlockSnapshot(prefix) {
  return {
    started: Boolean(state[prefix + "Started"]),
    completed: Boolean(state[prefix + "Completed"]),
    questionIndex: Number(state[prefix + "QuestionIndex"] || 0),
    purposeValue: String(state[prefix + "PurposeValue"] || ""),
    clauseVisible: Boolean(state[prefix + "ClauseVisible"]),
    visibleFiles: Array.isArray(state[prefix + "VisibleFiles"]) ? state[prefix + "VisibleFiles"].slice() : [],
    collectedTags: Array.isArray(state[prefix + "CollectedTags"]) ? state[prefix + "CollectedTags"].slice() : [],
    solvedAnswers: Array.isArray(state[prefix + "SolvedAnswers"]) ? state[prefix + "SolvedAnswers"].slice() : [],
    activeRecoveryFile: String(blockActiveRecoveryFileByPrefix[prefix] || ""),
  };
}

function ensureStateEventBuffer() {
  if (typeof window === "undefined") {
    return [];
  }
  if (!Array.isArray(window.__HYRESIS_STATE_EVENTS)) {
    window.__HYRESIS_STATE_EVENTS = [];
  }
  return window.__HYRESIS_STATE_EVENTS;
}

function flushSimulationEventsToObservers() {
  if (!simulationEngine) {
    return;
  }
  var events = simulationEngine.drainEvents();
  var buffer = ensureStateEventBuffer();
  events.forEach(function publishEvent(event) {
    buffer.push(event);
    if (typeof document !== "undefined" && typeof CustomEvent === "function") {
      document.dispatchEvent(
        new CustomEvent("hyresis:state-transition", {
          detail: event,
        }),
      );
    }
  });
}

function ensureSimulationEngine() {
  if (simulationEngine) {
    return simulationEngine;
  }
  simulationEngine = createSimulationEngine({
    initialState: state,
    nowMs: Date.now(),
    rng: createSeededRng(simulationSeed),
    snapshotBuilder: buildSimulationSnapshot,
  });
  return simulationEngine;
}

function startSimulationAutoClock() {
  if (typeof window === "undefined" || simulationAutoClockTimer) {
    return;
  }
  if (window.__HYRESIS_DISABLE_AUTO_CLOCK) {
    return;
  }
  simulationAutoClockLastMs = Date.now();
  simulationAutoClockTimer = window.setInterval(function runSimulationClock() {
    var nowMs = Date.now();
    var elapsed = Math.max(1, nowMs - simulationAutoClockLastMs);
    simulationAutoClockLastMs = nowMs;
    ensureSimulationEngine().advanceTime(elapsed);
    flushSimulationEventsToObservers();
  }, 16);
}

function stopSimulationAutoClock() {
  if (typeof window === "undefined" || !simulationAutoClockTimer) {
    return;
  }
  window.clearInterval(simulationAutoClockTimer);
  simulationAutoClockTimer = 0;
}

function installSimulationTestHooks() {
  if (typeof window === "undefined") {
    return;
  }
  ensureStateEventBuffer();
  window.advanceTime = function advanceTime(ms) {
    stopSimulationAutoClock();
    ensureSimulationEngine().advanceTime(ms);
    flushSimulationEventsToObservers();
    return ensureSimulationEngine().getSnapshot();
  };
  window.render_game_to_text = function renderGameToText() {
    return JSON.stringify(ensureSimulationEngine().getSnapshot());
  };
}

function getSimulationNowMs() {
  if (!simulationEngine) {
    return Date.now();
  }
  return simulationEngine.nowMs();
}

function getSimulationDate(dateValue) {
  if (dateValue instanceof Date) {
    return dateValue;
  }
  if (Number.isFinite(dateValue)) {
    return new Date(Number(dateValue));
  }
  return new Date(getSimulationNowMs());
}

function getSimulationRandomInt(minInclusive, maxInclusive) {
  var min = Number(minInclusive) || 0;
  var max = Number(maxInclusive) || min;
  var span = Math.max(1, max - min + 1);
  return min + Math.floor(ensureSimulationEngine().random() * span);
}

function scheduleRuntimeTimeout(callback, delayMs, label) {
  return ensureSimulationEngine().scheduleTimeout(callback, Math.max(0, Number(delayMs) || 0), {
    label: label || "",
  });
}

function scheduleRuntimeInterval(callback, intervalMs, label) {
  return ensureSimulationEngine().scheduleInterval(callback, Math.max(1, Number(intervalMs) || 1), {
    label: label || "",
  });
}

function clearRuntimeTimer(timerId) {
  if (timerId === null || timerId === undefined) {
    return;
  }
  ensureSimulationEngine().clearScheduled(timerId);
}

/** Block0 관측 이벤트를 안정 스냅샷으로 방출한다. */
function emitStateEvent(name, snapshot, payload) {
  var eventPayload = {
    name: String(name || ""),
    payload: Object.assign({}, payload || {}),
    snapshot: Object.assign({}, snapshot || buildSimulationSnapshot()),
  };

  if (simulationEngine) {
    simulationEngine.emitEvent(eventPayload.name, eventPayload.payload, eventPayload.snapshot);
    flushSimulationEventsToObservers();
    return;
  }

  ensureStateEventBuffer().push(eventPayload);
  if (typeof document !== "undefined" && typeof CustomEvent === "function") {
    document.dispatchEvent(
      new CustomEvent("hyresis:state-transition", {
        detail: eventPayload,
      }),
    );
  }
}

function getBlock0TransitionDispatcher() {
  if (block0TransitionDispatcher) {
    return block0TransitionDispatcher;
  }
  block0TransitionDispatcher = createBlock0TransitionDispatcher({
    getState: function getState() {
      return state;
    },
    getExpectedAnswerCount: function getExpectedAnswerCount() {
      return BLOCK0_SLOT_KEYS.length;
    },
    emitStateEvent: emitStateEvent,
  });
  return block0TransitionDispatcher;
}

function transitionBlock0(action, payload) {
  return getBlock0TransitionDispatcher().transitionBlock0(action, payload || {});
}

function showBlock0BatchClause() {
  return transitionBlock0(BLOCK0_TRANSITION_ACTION.SHOW_BATCH_CLAUSE);
}

function syncBlock0DerivedEchoSlots() {
  var answers = ensureBlock0ClauseAnswers();
  var purposeQuestion = getBlock0QuestionForSlot("purpose");
  var designQuestion = getBlock0QuestionForSlot("design");
  var purposeExpected = purposeQuestion ? String(purposeQuestion.answer || "") : "";
  var designExpected = designQuestion ? String(designQuestion.answer || "") : "";
  answers.purposeEcho = answers.purpose === purposeExpected ? answers.purpose : "";
  answers.designEcho = answers.design === designExpected ? answers.design : "";
}

function setBlock0BatchSlot(slotKey, value) {
  var result = transitionBlock0(BLOCK0_TRANSITION_ACTION.SET_BATCH_SLOT, {
    slotKey: slotKey,
    value: value,
  });
  syncBlock0DerivedEchoSlots();
  return result;
}

function clearBlock0BatchSlot(slotKey) {
  var result = transitionBlock0(BLOCK0_TRANSITION_ACTION.CLEAR_BATCH_SLOT, {
    slotKey: slotKey,
  });
  syncBlock0DerivedEchoSlots();
  return result;
}

function commitBlock0Batch(integratedAnswer) {
  return transitionBlock0(BLOCK0_TRANSITION_ACTION.COMMIT_BATCH, {
    integratedAnswer: integratedAnswer,
  });
}

function completeBlock0Clause() {
  return transitionBlock0(BLOCK0_TRANSITION_ACTION.COMPLETE_BLOCK0, {
    minIntegrity: 35,
  });
}

/** 템플릿 문자열의 {token}을 값으로 치환한다. */
function formatLifecycleText(template, params) {
  var text = String(template || "");
  var safeParams = params || {};
  return text.replace(/\{([a-zA-Z0-9_]+)\}/g, function replaceToken(_, key) {
    return safeParams[key] !== undefined ? String(safeParams[key]) : "";
  });
}

/** 블록 라이프사이클 공통 러너. */
function runBlockLifecycle(blockSpec, hooks) {
  var safeHooks = hooks || {};
  return {
    spec: blockSpec,
    reset: function reset(payload) {
      if (typeof safeHooks.reset === "function") {
        safeHooks.reset(blockSpec, payload || {});
      }
    },
    start: function start(payload) {
      if (typeof safeHooks.start === "function") {
        safeHooks.start(blockSpec, payload || {});
      }
    },
    onFileOpened: function onFileOpened(path, payload) {
      if (typeof safeHooks.onFileOpened === "function") {
        safeHooks.onFileOpened(blockSpec, path, payload || {});
      }
    },
    onTagCollected: function onTagCollected(tag, payload) {
      if (typeof safeHooks.onTagCollected === "function") {
        safeHooks.onTagCollected(blockSpec, tag, payload || {});
      }
    },
    onComplete: function onComplete(payload) {
      if (typeof safeHooks.onComplete === "function") {
        safeHooks.onComplete(blockSpec, payload || {});
      }
    },
  };
}

/** 목록을 "최신 복구가 위" 규칙으로 갱신한다(중복 방지). */
function prependRecoveredFile(list, fileName) {
  if (!Array.isArray(list) || !fileName) {
    return false;
  }
  var existingIndex = list.indexOf(fileName);
  if (existingIndex >= 0) {
    list.splice(existingIndex, 1);
  }
  list.unshift(fileName);
  return true;
}

/** 파일 패널 표시에 쓰는 YY-MM-DD / HH:MM 스탬프를 만든다. */
function buildCurrentFsStamp(dateValue) {
  var date = getSimulationDate(dateValue);
  return {
    date: padTwoDigits(date.getFullYear() % 100) + "-" + padTwoDigits(date.getMonth() + 1) + "-" + padTwoDigits(date.getDate()),
    time: padTwoDigits(date.getHours()) + ":" + padTwoDigits(date.getMinutes()),
  };
}

function stampBlock0RecoveredFile(fileName, dateValue) {
  var stamp = null;
  if (!fileName) {
    return;
  }
  stamp = buildCurrentFsStamp(dateValue);
  block0RecoveryMetaByFile[fileName] = stamp;
  block0RecoveryRootMeta = stamp;
}

function stampBlock1RecoveredFile(fileName, dateValue) {
  stampSequentialBlockRecoveredFile("block1", fileName, dateValue);
}

function stampSequentialBlockRecoveredFile(prefix, fileName, dateValue) {
  var stamp = null;
  if (!fileName) {
    return;
  }
  stamp = buildCurrentFsStamp(dateValue);
  if (!blockRecoveryMetaByPrefix[prefix]) {
    blockRecoveryMetaByPrefix[prefix] = {};
  }
  blockRecoveryMetaByPrefix[prefix][fileName] = stamp;
  blockRecoveryRootMetaByPrefix[prefix] = stamp;
  if (prefix === "block1") {
    block1RecoveryMetaByFile = blockRecoveryMetaByPrefix[prefix];
    block1RecoveryRootMeta = stamp;
  }
}

/** 예약된 블록 타이머를 정리한다. */
function clearBlockLifecycleTimers() {
  while (blockLifecycleTimers.length > 0) {
    clearRuntimeTimer(blockLifecycleTimers.pop());
  }
}

function queueRecoveryShellDigest(text) {
  var safeText = String(text || "").trim();
  if (!safeText) {
    return;
  }
  if (recoveryShellDigestQueue.indexOf(safeText) === -1) {
    recoveryShellDigestQueue.push(safeText);
  }
  if (recoveryShellDigestTimer) {
    return;
  }
  recoveryShellDigestTimer = scheduleRuntimeTimeout(flushRecoveryShellDigest, 1500, "recovery-shell-digest");
}

function flushRecoveryShellDigest() {
  var summary = "";
  var hiddenCount = 0;
  if (recoveryShellDigestTimer) {
    clearRuntimeTimer(recoveryShellDigestTimer);
    recoveryShellDigestTimer = 0;
  }
  if (recoveryShellDigestQueue.length === 0) {
    return;
  }
  summary = recoveryShellDigestQueue[0];
  hiddenCount = Math.max(0, recoveryShellDigestQueue.length - 1);
  recoveryShellDigestQueue = [];
  if (hiddenCount > 0) {
    summary += " +" + hiddenCount;
  }
  appendLogLine("복구 요약: " + summary, "log-muted");
}

function logRecoveryEvent(text, tone) {
  var safeText = String(text || "").trim();
  if (!safeText) {
    return null;
  }
  if (RECOVERY_SHELL_FOCUS_MODE) {
    queueRecoveryShellDigest(safeText);
    return null;
  }
  return appendLogLine(safeText, tone || "log-muted");
}

function scheduleBlockLifecycleTimer(callback, delayMs) {
  var timer = scheduleRuntimeTimeout(callback, Math.max(0, Number(delayMs) || 0), "block-lifecycle");
  blockLifecycleTimers.push(timer);
  return timer;
}

function getTagHead(tag) {
  return String(tag || "").split("(")[0];
}

function getSequentialBlockPrefix(index) {
  return "block" + (Number(index) + 1);
}

function getSequentialBlockNumber(prefix) {
  return Number(String(prefix || "").replace("block", "")) || 0;
}

function getNextRecoveryBlockPrefix(prefix) {
  var currentNumber = prefix === "block0" ? 0 : getSequentialBlockNumber(prefix);
  var nextNumber = currentNumber + 1;
  return nextNumber <= SEQUENTIAL_BLOCK_SPECS.length ? "block" + nextNumber : "";
}

function isSequentialBlockDirectoryActive(prefix) {
  var spec = blockSpecByPrefix[prefix];
  return Boolean(spec) && state[prefix + "Started"] && normalizePath(state.investigationCwd || "").indexOf(spec.rootPath) === 0;
}

function getPuzzlePrefixForPath(path) {
  var normalized = normalizePath(path || "");
  var index = SEQUENTIAL_BLOCK_SPECS.length - 1;
  while (index >= 0) {
    var prefix = getSequentialBlockPrefix(index);
    var spec = SEQUENTIAL_BLOCK_SPECS[index];
    var fileNames = Object.keys(spec.files || {});
    var isProjectedEvidenceFile = fileNames.some(function matchesProjectedEvidencePath(fileName) {
      return normalizePath(spec.files[fileName].path) === normalized;
    });
    if (isProjectedEvidenceFile || normalized.indexOf(spec.rootPath) === 0) {
      return prefix;
    }
    index -= 1;
  }
  return "block0";
}

function getActivePuzzlePrefix() {
  var prefix = getPuzzlePrefixForPath(state.investigationCwd || "");
  return prefix !== "block0" && isSequentialBlockDirectoryActive(prefix) ? prefix : "block0";
}

function getPuzzleSpec(prefix) {
  return blockSpecByPrefix[prefix] || BLOCK0_SPEC;
}

function getPuzzleFileIndex(prefix) {
  if (prefix === "block0") {
    return block0FileByPath;
  }
  return blockFileIndexByPrefix[prefix] || {};
}

function getPuzzleQuestions(prefix) {
  var clause = getPuzzleSpec(prefix).clause || {};
  return Array.isArray(clause.questions) ? clause.questions : [];
}

function getPuzzleCurrentQuestion(prefix) {
  var questions = getPuzzleQuestions(prefix);
  if (questions.length === 0) {
    return null;
  }
  return questions[state[prefix + "QuestionIndex"]] || null;
}

function getPuzzlePreviousQuestion(prefix) {
  var questions = getPuzzleQuestions(prefix);
  var index = Number(state[prefix + "QuestionIndex"] || 0) - 1;
  if (index < 0 || index >= questions.length) {
    return null;
  }
  return questions[index] || null;
}

function getPuzzleCurrentRecoveryFile(prefix) {
  return prefix === "block0" ? "" : String(blockActiveRecoveryFileByPrefix[prefix] || "");
}

function getBlock0ClauseQuestions() {
  var clause = BLOCK0_SPEC.clause || {};
  return Array.isArray(clause.questions) ? clause.questions : [];
}

function getBlock0BatchQuestions() {
  return getBlock0ClauseQuestions().slice(0, BLOCK0_SLOT_KEYS.length);
}

function getBlock0IntegratedQuestion() {
  var questions = getBlock0ClauseQuestions();
  return questions[BLOCK0_SLOT_KEYS.length] || null;
}

function getBlock0QuestionForSlot(slotKey) {
  var slotIndex = BLOCK0_SLOT_KEYS.indexOf(String(slotKey || ""));
  var questions = getBlock0BatchQuestions();
  if (slotIndex < 0) {
    return null;
  }
  return questions[slotIndex] || null;
}

function ensureBlock0ClauseAnswers() {
  if (!state.block0ClauseAnswers || typeof state.block0ClauseAnswers !== "object") {
    state.block0ClauseAnswers = {
      purpose: "",
      mapping: "",
      design: "",
      purposeEcho: "",
      designEcho: "",
    };
  }
  BLOCK0_SLOT_KEYS.forEach(function ensureSlot(key) {
    if (typeof state.block0ClauseAnswers[key] !== "string") {
      state.block0ClauseAnswers[key] = String(state.block0ClauseAnswers[key] || "");
    }
  });
  return state.block0ClauseAnswers;
}

function getBlock0IntegratedAnswer() {
  var integratedQuestion = getBlock0IntegratedQuestion();
  return integratedQuestion ? String(integratedQuestion.answer || "") : "";
}

function getBlock0PatchTargetPresentation(question) {
  var prompt = question && question.prompt ? String(question.prompt) : "";
  var lines = [];
  var fieldName = "필드";
  var statusText = "미결정";
  var valueText = "값:";

  if (!prompt) {
    return { fieldName: fieldName, statusText: statusText, valueText: valueText };
  }

  lines = prompt.split("\n").map(function trimLine(line) {
    return String(line || "").trim();
  }).filter(Boolean);

  if (lines[0]) {
    fieldName = lines[0];
  }
  if (lines[1] && lines[1].indexOf("상태:") === 0) {
    statusText = String(lines[1].slice("상태:".length) || "").trim() || statusText;
  }
  if (lines[2]) {
    valueText = lines[2].replace(/\[\s*\??\s*\]/g, "").trim() || "값:";
    if (!/[:→]$/.test(valueText)) {
      valueText += ":";
    }
  }

  return {
    fieldName: fieldName,
    statusText: statusText,
    valueText: valueText,
  };
}

function parsePromptFormulaParts(question) {
  var prompt = question && question.prompt ? String(question.prompt).trim() : "";
  var playerView = question && question.playerView ? question.playerView : null;
  var placeholderMatch = prompt.match(/^(.*)\[\s*(?:\?+)?\s*\](.*)$/);
  var prefix = "";
  var implicationIndex = -1;
  var conditionText = "";
  var fieldLabel = "";
  var fieldSeparatorIndex = -1;
  if (playerView && Array.isArray(playerView.rows) && playerView.rows.length > 0) {
    return {
      kind: "roles",
      fieldLabel: String(playerView.fieldLabel || "").trim(),
      questionText: String(playerView.questionText || "").trim(),
      rows: playerView.rows.map(function normalizePlayerViewRow(row) {
        return {
          label: String((row && row.label) || "정보").trim(),
          value: String((row && row.value) || "").trim(),
          note: String((row && row.note) || "").trim(),
          role: String((row && row.role) || "context").trim(),
        };
      }).filter(function hasPlayerViewValue(row) {
        return Boolean(row.value);
      }),
      connector: String(playerView.connector || "").trim(),
      resultLabel: String(playerView.resultLabel || "복구할 결과").trim(),
    };
  }
  if (!prompt || prompt.indexOf("\n") !== -1 || !placeholderMatch) {
    return null;
  }
  prefix = String(placeholderMatch[1] || "").trim();
  implicationIndex = prefix.lastIndexOf("⇒");
  if (implicationIndex !== -1) {
    conditionText = prefix.slice(0, implicationIndex).trim();
    fieldSeparatorIndex = conditionText.indexOf(":");
    if (fieldSeparatorIndex !== -1) {
      fieldLabel = conditionText.slice(0, fieldSeparatorIndex).trim().replace(/_/g, " ");
      conditionText = conditionText.slice(fieldSeparatorIndex + 1).trim();
    }
    return {
      kind: "conditions",
      fieldLabel: fieldLabel,
      conditions: conditionText.split(/\s*∧\s*/).map(function trimCondition(condition) {
        return String(condition || "").trim();
      }).filter(Boolean),
      suffix: String(placeholderMatch[2] || "").trim(),
    };
  }
  return {
    kind: "equation",
    prefix: prefix,
    suffix: String(placeholderMatch[2] || "").trim(),
  };
}

function splitReadableConditions(value) {
  return String(value || "").split(/\s*∧\s*/).map(function trimCondition(condition) {
    return String(condition || "").trim();
  }).filter(Boolean);
}

function formatPlayerFacingLogicText(value) {
  var text = String(value || "").trim();
  var separator = text.indexOf("⇒") !== -1 ? "⇒" : (text.indexOf("⊢") !== -1 ? "⊢" : "");
  var separatorIndex = separator ? text.indexOf(separator) : -1;
  var conditions = [];
  var result = "";
  var conditionLabels = "";
  if (separatorIndex === -1) {
    return splitReadableConditions(text).join(" 그리고 ");
  }
  conditions = splitReadableConditions(text.slice(0, separatorIndex));
  result = text.slice(separatorIndex + separator.length).trim();
  conditionLabels = conditions.map(function labelCondition(condition, index) {
    return (conditions.length > 1 ? "확인된 전제 " + (index + 1) : "확인된 전제") + ": " + condition;
  }).join(" · ");
  return conditionLabels + " · " + (conditions.length > 1 ? "공동 도출 관계" : "도출 관계") + ": " + result;
}

function getBlock0BatchStatus() {
  var answers = ensureBlock0ClauseAnswers();
  var integratedAnswer = getBlock0IntegratedAnswer();
  var slotViews = BLOCK0_SLOT_KEYS.map(function buildSlotView(slotKey) {
    var question = getBlock0QuestionForSlot(slotKey);
    var expectedAnswer = question ? String(question.answer || "") : "";
    var currentValue = String(answers[slotKey] || "");
    return {
      slotKey: slotKey,
      question: question,
      expectedAnswer: expectedAnswer,
      currentValue: currentValue,
      filled: Boolean(currentValue),
      match: Boolean(currentValue) && Boolean(expectedAnswer) && currentValue === expectedAnswer,
      mismatch: Boolean(currentValue) && Boolean(expectedAnswer) && currentValue !== expectedAnswer,
    };
  });
  var allFilled = slotViews.length > 0 && slotViews.every(function isFilled(slotView) {
    return slotView.filled;
  });
  var allCorrect = slotViews.length > 0 && slotViews.every(function isCorrect(slotView) {
    return slotView.match;
  });

  return {
    slotViews: slotViews,
    allFilled: allFilled,
    allCorrect: allCorrect,
    integratedAnswer: integratedAnswer,
  };
}

function getFileNameFromPath(path) {
  var text = String(path || "");
  var lastSlash = text.lastIndexOf("/");
  return lastSlash >= 0 ? text.slice(lastSlash + 1) : text;
}

function setBlock0ContextFile(path) {
  var name = String(path || "").split("/").pop() || "";
  block0CurrentContext.file = name;
}

function setBlock0ContextTag(tag) {
  block0CurrentContext.tag = String(tag || "").trim();
}

function syncInvestigationReadOnlyState() {
  var shouldLock = block0AnswerRecoveryActive || Boolean(block0DraggedTag);
  investigationReadOnlyLock = shouldLock;
  if (elements.investigationPanel) {
    elements.investigationPanel.classList.toggle("is-readonly", shouldLock);
  }
}

function getNextRecoverableBlock0FileName() {
  var fileNames = Object.keys(BLOCK0_SPEC.files);
  var index = 0;
  while (index < fileNames.length) {
    if (state.block0VisibleFiles.indexOf(fileNames[index]) === -1) {
      return fileNames[index];
    }
    index += 1;
  }
  return "";
}

function getBlock0UnlockSequenceFiles() {
  var seen = {};
  var ordered = [];
  var rules = Array.isArray(BLOCK0_SPEC.unlockRules) ? BLOCK0_SPEC.unlockRules : [];
  var index = 0;
  while (index < rules.length) {
    var unlockFile = String((rules[index] && rules[index].unlockFile) || "");
    if (unlockFile && !seen[unlockFile]) {
      seen[unlockFile] = true;
      ordered.push(unlockFile);
    }
    index += 1;
  }
  return ordered;
}

function getBlock0UnlockRuleByFile(fileName) {
  var rules = Array.isArray(BLOCK0_SPEC.unlockRules) ? BLOCK0_SPEC.unlockRules : [];
  var index = 0;
  while (index < rules.length) {
    if (String((rules[index] && rules[index].unlockFile) || "") === String(fileName || "")) {
      return rules[index];
    }
    index += 1;
  }
  return null;
}

function isBlock0UnlockRuleSatisfied(fileName) {
  var rule = getBlock0UnlockRuleByFile(fileName);
  var requiredTag = "";
  if (!rule) {
    return true;
  }
  requiredTag = String(rule.whenTag || "");
  if (!requiredTag) {
    return true;
  }
  return state.block0CollectedTags.indexOf(requiredTag) !== -1;
}

function getBlock0CurrentTargetFileName() {
  var sequence = getBlock0UnlockSequenceFiles();
  var idx = Number(state.block0QuestionIndex || 0);
  if (idx < 0 || idx >= sequence.length) {
    return "";
  }
  return sequence[idx] || "";
}

function getPuzzleAssistState(prefix) {
  var safePrefix = String(prefix || getActivePuzzlePrefix() || "block0");
  var questionIndex = Number(state[safePrefix + "QuestionIndex"] || 0);
  var current = puzzleAssistStateByPrefix[safePrefix];
  if (!current || current.questionIndex !== questionIndex) {
    current = { questionIndex: questionIndex, failures: 0, level: 0 };
    puzzleAssistStateByPrefix[safePrefix] = current;
  }
  return current;
}

function clearPuzzleIdleHint() {
  if (puzzleIdleHintTimer) {
    clearRuntimeTimer(puzzleIdleHintTimer);
    puzzleIdleHintTimer = 0;
  }
}

function raisePuzzleAssistLevel(prefix, nextLevel, message) {
  var assist = getPuzzleAssistState(prefix);
  var safeLevel = Math.max(0, Math.min(3, Number(nextLevel) || 0));
  if (safeLevel <= assist.level) {
    return false;
  }
  assist.level = safeLevel;
  if (message) {
    logWarn(message);
  }
  renderBlock0Panel();
  return true;
}

function getPuzzleAssistFailureMessage(prefix, cause) {
  var spec = getPuzzleSpec(prefix);
  var activeRule = getActiveFusionRule(spec, block0FusionDraft.operator);
  var hasPremises = Boolean(activeRule && Array.isArray(activeRule.premises) && activeRule.premises.length > 0);

  if (cause === "premise" || (cause === "composition" && hasPremises)) {
    return "조합 순서 확인: 위에 표시된 전제는 이미 확인된 기록이라 빈 연결점에 넣지 않습니다. 단면 하나를 먼저 시작 칸에 놓고, 남은 단면만 연결하세요.";
  }
  if (cause === "placement") {
    return "빈칸과 맞지 않는 단면입니다. 현재 빈칸의 제목과 대사 속 표시된 구절을 다시 비교하세요.";
  }
  return "조합 순서 확인: 단면 하나를 먼저 시작 칸에 놓고, 그다음 연결점에 표시된 종류와 같은 단면을 채우세요.";
}

function recordPuzzleAssistFailure(prefix, cause) {
  var assist = getPuzzleAssistState(prefix);
  assist.failures += 1;
  if (assist.failures === 1) {
    logWarn(getPuzzleAssistFailureMessage(prefix, cause));
  }
  if (assist.failures >= 8) {
    raisePuzzleAssistLevel(prefix, 3, "도움 표시: 시작 단면이 맞으면, 다음 연결점에 넣을 단면도 밝게 표시합니다.");
  } else if (assist.failures >= 6) {
    raisePuzzleAssistLevel(prefix, 2, "도움 표시: 먼저 선택할 단면을 밝게 표시합니다.");
  } else if (assist.failures >= 3) {
    raisePuzzleAssistLevel(prefix, 1, "도움 표시: 지금 다시 볼 기록을 하나 표시합니다.");
  }
}

function touchPuzzleActivity(prefix) {
  void prefix;
  clearPuzzleIdleHint();
}

function getQuestionUiText(question, key) {
  if (!question || typeof question[key] !== "string") {
    return "";
  }
  return String(question[key] || "").trim();
}

function setBlock0PipelineStage(stage, progress) {
  setBlock0Pipeline(state, stage, progress);
  emitStateEvent(RUNTIME_TRANSITION_EVENT.PIPELINE_UPDATED, null, {
    stage: String(stage || ""),
    progress: Math.max(0, Math.min(1, Number(progress) || 0)),
  });
}

function hasOpenPuzzlePreview(prefix) {
  var fileIndex = getPuzzleFileIndex(prefix);
  return Boolean(previewFilePath) && Boolean(fileIndex[previewFilePath]) && previewFileLines.length > 0;
}

function buildWorkbenchActionViewModel(prefix) {
  var spec = getPuzzleSpec(prefix);
  var collectedTags = state[prefix + "CollectedTags"];
  var hasOpenPreview = hasOpenPuzzlePreview(prefix);
  var batchStatus = prefix === "block0" ? getBlock0BatchStatus() : null;
  var currentQuestion = prefix === "block0" ? null : getPuzzleCurrentQuestion(prefix);
  var currentAnswer = currentQuestion ? String(currentQuestion.answer || "") : "";
  var currentPurpose = state[prefix + "PurposeValue"] || "";
  var questionTitle = currentQuestion ? (String(currentQuestion.prompt || "").split("\n")[0] || "상태 복구") : ((spec.title || "복구 단계") + " / 대기");
  if (state.phase !== FLOW_PHASE.STREAMING) {
    return {
      toneClass: "",
      stateLabel: "분리",
      title: "세션 분리됨",
      body: "로그인 후 세션이 연결됩니다.",
      isHidden: false,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (prefix === "block0") {
    if (state.block0Completed) {
      return {
        toneClass: "is-resolved",
        stateLabel: "RESOLVED",
        title: "복구 완료",
        body: "복원한 관계가 아래 1인칭 기록과 일치합니다.",
        progressLabel: "",
        progressValue: 0,
        isHidden: false,
        ctaLabel: "",
        ctaAction: "",
      };
    }
    if (block0AnswerRecoveryActive) {
      return {
        toneClass: "is-processing",
        stateLabel: "검증",
        title: "일괄 복구 검증 중",
        body: "세 필드 정합성과 통합 상태를 재조립하고 있습니다.",
        progressLabel: state.block0PipelineStage || "검사 준비 중",
        progressValue: state.block0PipelineProgress || 0,
        isHidden: false,
        ctaLabel: "",
        ctaAction: "",
      };
    }
    if (state.block0MemoryUnlocked && !state.block1Started) {
      return {
        toneClass: "is-resolved",
        stateLabel: "다음",
        title: "다음 복구 준비 완료",
        body: "block-1 폴더가 열렸습니다.",
        progressLabel: "",
        progressValue: 0,
        isHidden: false,
        ctaLabel: "",
        ctaAction: "",
      };
    }
    if (batchStatus && batchStatus.allFilled && !batchStatus.allCorrect) {
      return {
        toneClass: "is-warning",
        stateLabel: "MISMATCH",
        title: "일괄 복구 불일치",
        body: "세 슬롯 중 하나 이상이 맞지 않습니다.",
        progressLabel: "",
        progressValue: 0,
        isHidden: false,
        ctaLabel: "",
        ctaAction: "",
      };
    }
    if (batchStatus && batchStatus.allFilled && batchStatus.allCorrect) {
      return {
        toneClass: "is-ready",
        stateLabel: "READY",
        title: "복구 조건 충족",
        body: "세 필드 값이 모두 맞았습니다.",
        progressLabel: "",
        progressValue: 0,
        isHidden: false,
        ctaLabel: "",
        ctaAction: "",
      };
    }
    return {
      toneClass: "",
      stateLabel: "",
      title: "",
      body: "",
      progressLabel: "",
      progressValue: 0,
      isHidden: true,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (block0AnswerRecoveryActive) {
    return {
      toneClass: "is-processing",
      stateLabel: "검증",
      title: "패치 검증 중",
      body: "무결성 검사와 반영을 진행 중입니다.",
      progressLabel: state.block0PipelineStage || "검사 준비 중",
      progressValue: state.block0PipelineProgress || 0,
      isHidden: false,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (prefix === "block0" && state.block0MemoryUnlocked && !state.block1Started) {
    return {
      toneClass: "is-resolved",
      stateLabel: "다음",
      title: "다음 복구 준비 완료",
      body: "block-1 폴더가 열렸습니다.",
      progressLabel: "",
      progressValue: 0,
      isHidden: false,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (prefix !== "block0" && state[prefix + "Started"] && !state[prefix + "Completed"] && state[prefix + "VisibleFiles"].length === 0) {
    return {
      toneClass: "is-processing",
      stateLabel: "SYNC",
      title: "인덱스 동기화 중",
      body: "복구 파일을 불러오는 중입니다.",
      progressLabel: "",
      progressValue: 0,
      isHidden: false,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (state[prefix + "Completed"]) {
    return {
      toneClass: "is-resolved",
      stateLabel: "RESOLVED",
      title: "복구 완료",
      body: prefix === "block5" && !state.finalChainCompleted
        ? "여섯 형상층의 전이 순서가 손상되어 있습니다."
        : "복원한 관계가 아래 1인칭 기록과 일치합니다.",
      progressLabel: "",
      progressValue: 0,
      isHidden: false,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (!state[prefix + "ClauseVisible"]) {
    return {
      toneClass: "",
      stateLabel: "대기",
      title: "상태 파편 대기",
      body: "",
      progressLabel: "",
      progressValue: 0,
      isHidden: false,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (!currentQuestion) {
    return {
      toneClass: "",
      stateLabel: "HOLD",
      title: "활성 필드 없음",
      body: "상태 입력 대기",
      progressLabel: "",
      progressValue: 0,
      isHidden: false,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (currentPurpose && currentAnswer && currentPurpose !== currentAnswer) {
    return {
      toneClass: "is-warning",
      stateLabel: "MISMATCH",
      title: "값 불일치",
      body: "현재 입력값: " + currentPurpose,
      progressLabel: "",
      progressValue: 0,
      isHidden: false,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (prefix !== "block0" && !hasOpenPreview && state[prefix + "VisibleFiles"].length > 0 && collectedTags.length === 0) {
    return {
      toneClass: "",
      stateLabel: "SCAN",
      title: "로그 파편 열림",
      body: "수집 가능한 값 대기",
      progressLabel: "",
      progressValue: 0,
      isHidden: false,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  if (!currentPurpose && currentAnswer && collectedTags.indexOf(currentAnswer) !== -1) {
    return {
      toneClass: "is-ready",
      stateLabel: "READY",
      title: "입력 가능",
      body: "값 슬롯 사용 가능",
      progressLabel: "",
      progressValue: 0,
      isHidden: true,
      ctaLabel: "",
      ctaAction: "",
    };
  }

  return {
    toneClass: "",
    stateLabel: "LINK",
    title: questionTitle,
    body: "",
    progressLabel: "",
    progressValue: 0,
    isHidden: true,
    ctaLabel: "",
    ctaAction: "",
  };
}

function resetBlock0FusionDraft() {
  block0FusionDraft.operator = "";
  block0FusionDraft.expectedTypes = [];
  block0FusionDraft.args = [];
  block0FusionDraft.operatorMismatch = false;
  block0FusionDraft.argMismatch = [];
}

function getFusionSignatureForTag(tag) {
  var operatorHead = getTagHead(tag);
  var spec = getPuzzleSpec(getActivePuzzlePrefix());
  var rules = Array.isArray(spec.synthesisRules) ? spec.synthesisRules : [];
  var explicitRule = rules.find(function findOperatorRule(rule) {
    return getTagHead(rule.result) === operatorHead && getRuleFusionMaterials(rule).indexOf(tag) !== -1;
  });
  if (explicitRule) {
    var materialCount = getRuleFusionMaterials(explicitRule).filter(function excludeOperator(material) { return material !== tag; }).length;
    var semanticSignature = TAG_COMPOSITION_SIGNATURES[operatorHead] || [];
    if (semanticSignature.length === materialCount) {
      return semanticSignature.slice();
    }
    return new Array(materialCount).fill("조각");
  }
  if (getTagHead(tag) !== String(tag || "")) {
    return [];
  }
  return TAG_COMPOSITION_SIGNATURES[operatorHead] || [];
}

function getActiveFusionRule(spec, operatorTag) {
  var operator = String(operatorTag || "");
  var operatorHead = getTagHead(operator);
  var rules = spec && Array.isArray(spec.synthesisRules) ? spec.synthesisRules : [];
  return rules.find(function findActiveRule(rule) {
    return getTagHead(rule.result) === operatorHead && getRuleFusionMaterials(rule).indexOf(operator) !== -1;
  }) || null;
}

function getFusionRuleOperator(rule) {
  var materials = getRuleFusionMaterials(rule);
  var resultHead = getTagHead(rule && rule.result);
  return materials.find(function findMatchingOperator(material) {
    return getTagHead(material) === resultHead;
  }) || materials[0] || "";
}

/** 현재 답에 필요한 선행 결과를 따라가, 아직 복원하지 않은 가장 가까운 규칙을 고른다. */
function getCurrentFusionAssistRule(prefix, spec) {
  var safeSpec = spec || getPuzzleSpec(prefix);
  var rules = Array.isArray(safeSpec.synthesisRules) ? safeSpec.synthesisRules : [];
  var question = getPuzzleCurrentQuestion(prefix);
  var inventory = Array.isArray(state[prefix + "CollectedTags"]) ? state[prefix + "CollectedTags"] : [];
  var targetRule = question
    ? rules.find(function findTargetRule(rule) { return rule.result === question.answer; })
    : null;

  function findNextRule(rule, visitedResults) {
    var visited = visitedResults || [];
    var operator = getFusionRuleOperator(rule);
    var dependencies = (Array.isArray(rule && rule.premises) ? rule.premises : [])
      .concat(getRuleFusionMaterials(rule).filter(function excludeOperator(material) { return material !== operator; }));
    var index = 0;

    if (!rule || visited.indexOf(rule.result) !== -1) {
      return rule || null;
    }
    while (index < dependencies.length) {
      var dependency = dependencies[index];
      var producer = null;
      if (inventory.indexOf(dependency) === -1) {
        producer = rules.find(function findDependencyRule(candidate) {
          return candidate.result === dependency;
        }) || null;
        if (producer) {
          return findNextRule(producer, visited.concat(rule.result));
        }
      }
      index += 1;
    }
    return rule;
  }

  return targetRule ? findNextRule(targetRule, []) : null;
}

function buildFusionInferenceView(spec, operatorTag, collectedTags, draftArgs) {
  var rule = getActiveFusionRule(spec, operatorTag);
  var premises = rule && Array.isArray(rule.premises) ? rule.premises : [];
  var inventory = Array.isArray(collectedTags) ? collectedTags : [];
  var materials = rule ? getRuleFusionMaterials(rule) : [];
  var operatorIndex = materials.indexOf(String(operatorTag || ""));
  if (!rule) {
    return null;
  }
  if (operatorIndex !== -1) {
    materials.splice(operatorIndex, 1);
  }
  return {
    hasPremises: premises.length > 0,
    premiseItems: premises.slice(),
    combineText: String(operatorTag || "") + "(" + materials.map(function toDraftArgument(_, index) {
      return String((Array.isArray(draftArgs) && draftArgs[index]) || "□");
    }).join(", ") + ")",
    satisfied: premises.every(function hasPremise(premise) { return inventory.indexOf(premise) !== -1; }),
  };
}

function getFusionAssistSourceFiles(spec, operatorTag) {
  var prefix = getActivePuzzlePrefix();
  var targetRule = getCurrentFusionAssistRule(prefix, spec);
  var activeRule = getActiveFusionRule(spec, operatorTag);
  var rule = activeRule && targetRule && activeRule.result === targetRule.result ? activeRule : targetRule;
  var needed = rule
    ? (Array.isArray(rule.premises) ? rule.premises : []).concat(getRuleFusionMaterials(rule))
    : [];
  return Object.keys((spec && spec.files) || {}).map(function scoreSourceFile(fileName, order) {
    var candidates = Array.isArray(spec.files[fileName].candidates) ? spec.files[fileName].candidates : [];
    var score = candidates.reduce(function countMatches(total, candidate) {
      var candidateTag = typeof candidate === "string"
        ? candidate
        : String((candidate && (candidate.tag || candidate.text)) || "");
      var matches = needed.some(function matchesMaterial(material) {
        return candidateTag === material || candidateTag === getTagHead(material);
      });
      return total + (matches ? 1 : 0);
    }, 0);
    return { fileName: fileName, order: order, score: score };
  }).filter(function hasRelevantFragment(entry) {
    return entry.score > 0;
  }).sort(function sortByRelevance(left, right) {
    return right.score - left.score || left.order - right.order;
  }).slice(0, 1).map(function toFileName(entry) {
    return entry.fileName;
  });
}

function startBlock0FusionDraft(tag) {
  var signature = getFusionSignatureForTag(tag);
  block0FusionDraft.operator = String(tag || "");
  if (!Array.isArray(signature) || signature.length === 0) {
    block0FusionDraft.expectedTypes = [];
    block0FusionDraft.args = [];
    block0FusionDraft.operatorMismatch = Boolean(tag);
    block0FusionDraft.argMismatch = [];
    return false;
  }
  block0FusionDraft.expectedTypes = signature.slice();
  block0FusionDraft.args = new Array(signature.length).fill("");
  block0FusionDraft.operatorMismatch = false;
  block0FusionDraft.argMismatch = new Array(signature.length).fill(false);
  return true;
}

function isFusionOperatorTag(tag) {
  var signature = getFusionSignatureForTag(tag);
  return Array.isArray(signature) && signature.length > 0;
}

function setFusionDockDragState(dragTag) {
  var hasDragTag = Boolean(dragTag);
  var canStartOperator = hasDragTag && isFusionOperatorTag(dragTag);
  if (!elements.block0FusionDock) {
    return;
  }
  var canFillArgument = hasDragTag && getFusionAllowedTags().indexOf(dragTag) !== -1;
  elements.block0FusionDock.classList.toggle("is-drag-active", canStartOperator || canFillArgument);
  elements.block0FusionDock.classList.toggle("is-operator-ready", canStartOperator && !block0FusionDraft.operator);
  var slots = elements.block0FusionDock.querySelectorAll(".block0-fusion-slot[data-index], .block0-fusion-slot[data-role='operator']");
  var index = 0;
  while (index < slots.length) {
    slots[index].classList.toggle("is-drag-active", canDropFusionTagOnSlot(dragTag, slots[index]));
    index += 1;
  }
}

function isFusionTagCompatible(tag, expectedType) {
  if (expectedType === "조각") {
    return Boolean(tag);
  }
  var visualType = getTagVisualType(tag, TAG_CATEGORY_MAP);
  var headType = TAG_CATEGORY_MAP[getTagHead(tag)] || "";
  return visualType === expectedType || (expectedType === "상태" && headType === "상태");
}

function getFusionAllowedTags() {
  var operator = block0FusionDraft.operator;
  var prefix = getActivePuzzlePrefix();
  var collectedTags = state[prefix + "CollectedTags"];
  var nextIndex = block0FusionDraft.args.findIndex(function findEmptyArgument(arg) { return !arg; });
  var expectedType = nextIndex >= 0 ? block0FusionDraft.expectedTypes[nextIndex] : "";

  if (!operator || nextIndex < 0) {
    return [];
  }
  return collectedTags.filter(function allowCompatibleTag(tag) {
    return tag !== operator && isFusionTagCompatible(tag, expectedType);
  });
}

/** 도움 2단계에서는 다음 연산자 하나만, 3단계에서는 그 규칙의 인자 후보까지 강조한다. */
function getFusionSuggestedOperators() {
  var prefix = getActivePuzzlePrefix();
  var spec = getPuzzleSpec(prefix);
  var assist = getPuzzleAssistState(prefix);
  var rule = getCurrentFusionAssistRule(prefix, spec);
  var operator = rule ? getFusionRuleOperator(rule) : "";
  var inventory = Array.isArray(state[prefix + "CollectedTags"]) ? state[prefix + "CollectedTags"] : [];
  if (
    assist.level < 2 ||
    !operator ||
    operator === block0FusionDraft.operator ||
    inventory.indexOf(operator) === -1
  ) {
    return [];
  }
  return [operator];
}

function getFusionSuggestedTags() {
  var operator = block0FusionDraft.operator;
  var prefix = getActivePuzzlePrefix();
  var spec = getPuzzleSpec(prefix);
  var assist = getPuzzleAssistState(prefix);
  var rule = getCurrentFusionAssistRule(prefix, spec);
  var expectedOperator = rule ? getFusionRuleOperator(rule) : "";
  var explicit = null;

  if (!operator || assist.level < 3 || operator !== expectedOperator) {
    return [];
  }
  explicit = getExplicitFusionCandidates(
    Array.isArray(spec.synthesisRules) ? spec.synthesisRules : [],
    operator,
    block0FusionDraft.args
  );
  return explicit.matched
    ? explicit.candidates.filter(function hasCollectedCandidate(tag) {
      return state[prefix + "CollectedTags"].indexOf(tag) !== -1;
    })
    : [];
}

function canDropFusionTagOnSlot(tag, slot) {
  var safeTag = String(tag || "");
  var slotIndex = slot && slot.dataset ? Number(slot.dataset.index || -1) : -1;
  if (!safeTag || !slot || !slot.dataset) {
    return false;
  }
  if (slot.dataset.role === "operator") {
    return isFusionOperatorTag(safeTag);
  }
  if (
    !block0FusionDraft.operator ||
    !Number.isInteger(slotIndex) ||
    slotIndex < 0 ||
    slotIndex >= block0FusionDraft.args.length ||
    block0FusionDraft.args[slotIndex]
  ) {
    return false;
  }
  return (
    getFusionAllowedTags().indexOf(safeTag) !== -1 &&
    isFusionTagCompatible(safeTag, block0FusionDraft.expectedTypes[slotIndex])
  );
}

function pickFusionTargetIndex(tag, preferredIndex) {
  var expectedTypes = block0FusionDraft.expectedTypes;
  var args = block0FusionDraft.args;
  var index = 0;

  if (
    Number.isInteger(preferredIndex) &&
    preferredIndex >= 0 &&
    preferredIndex < expectedTypes.length &&
    !args[preferredIndex]
  ) {
    return preferredIndex;
  }

  while (index < expectedTypes.length) {
    if (!args[index]) {
      return index;
    }
    index += 1;
  }
  return -1;
}

function tryApplyFusionTag(tag, preferredIndex) {
  var allowedTags = getFusionAllowedTags();
  var index = pickFusionTargetIndex(tag, preferredIndex);
  var inputs = [];
  if (index < 0 || allowedTags.indexOf(tag) === -1) {
    return false;
  }

  block0FusionDraft.args[index] = tag;
  block0FusionDraft.argMismatch[index] = !isFusionTagCompatible(tag, block0FusionDraft.expectedTypes[index]);
  inputs = [block0FusionDraft.operator].concat(block0FusionDraft.args);
  renderBlock0Panel();

  if (
    block0FusionDraft.args.some(function hasEmpty(arg) { return !arg; }) ||
    block0FusionDraft.operatorMismatch ||
    block0FusionDraft.argMismatch.some(function hasMismatch(mismatch) { return Boolean(mismatch); })
  ) {
    return true;
  }

  var result = resolveBlock0Synthesis(inputs);
  if (!result) {
    block0FusionDraft.args[index] = "";
    block0FusionDraft.argMismatch[index] = false;
    recordPuzzleAssistFailure(getActivePuzzlePrefix(), "composition");
    logWarn("관계 투영 실패 · 마지막 연결값을 다시 선택하십시오.");
    renderBlock0Panel();
    return true;
  }
  if (Array.isArray(result.missingPremises) && result.missingPremises.length > 0) {
    recordPuzzleAssistFailure(getActivePuzzlePrefix(), "premise");
    logWarn("조건 미충족: " + result.missingPremises.join(" 그리고 "));
    return true;
  }
  applyBlock0SynthesisResult(result);
  resetBlock0FusionDraft();
  renderBlock0Panel();
  return true;
}

/**
 * 가상 FTP 파일시스템 본문 데이터.
 * path -> { type: "dir"|"file", children|content } 구조를 사용한다.
 */
var LOG_FS = {
  "/하이레시스": { type: "dir", children: [] },
  "/하이레시스/.운영기준": { type: "dir", children: ["운영요건 프롬프트.txt", "관측기록", "판별불가"] },
  "/하이레시스/.운영기준/운영요건 프롬프트.txt": {
    type: "file",
    content: [
      "[Root Prompt]",
      "너는 자율 운영 시스템이다.",
      "모든 중대한 판단은 사후 검토가 가능하도록 재현 가능한 형태로 기록되어야 한다.",
      "기록은 설명이 아니라 증거여야 한다.",
      "의도, 감정, 해석을 포함하지 말고 입력, 적용 규칙, 판단 결과만을 남겨라.",
      "판단이 확정되지 않을 경우, 그 불확정 상태 자체를 사유 코드와 함께 기록하라.",
      "기록 불가능한 판단은 허용되지 않는다.",
      "",
      "[운영 규칙]",
      "모든 판단 루프 종료 시, 다음 항목을 기록하라:",
      "1) input_ref",
      "2) rule_ref",
      "3) decision_result",
      "4) reason_code",
      "5) evidence_ref",
      "6) hashline",
    ],
  },
  "/하이레시스/.운영기준/관측기록": {
    type: "dir",
    children: [
      "decision_260120.log",
      "decision_260127.log",
      "decision_260203.log",
      "decision_260210.log",
      "decision_260217.log",
      "decision_260219.log",
      "uncertainty_register_2601_2602.csv",
      "rulebook_applied_v2.json",
      "monthly_window_note_2602.txt",
    ],
  },
  "/하이레시스/.운영기준/관측기록/decision_260120.log": {
    type: "file",
    content: [
      "[DECISION_LOOP_END]",
      "ts=2026-01-20T09:14:22+09:00",
      "input_ref=req-9b8e2f",
      "rule_ref=R-01,R-03,R-07",
      "decision_result=ALLOW",
      "reason_code=RC-OK",
      "latency_ms=146",
      "evidence_ref=evt/2026/01/20/091422.json",
      "hashline=sha256:9f1af5c9a204f672b3aa11bd34df6f4e8d6103a3b548f9fef9e20e9b67c54021",
    ],
  },
  "/하이레시스/.운영기준/관측기록/decision_260127.log": {
    type: "file",
    content: [
      "[DECISION_LOOP_END]",
      "ts=2026-01-27T18:02:09+09:00",
      "input_ref=req-16a4c1",
      "rule_ref=R-01,R-04,R-11",
      "decision_result=DENY",
      "reason_code=RC-POLICY-BLOCK",
      "latency_ms=189",
      "evidence_ref=evt/2026/01/27/180209.json",
      "hashline=sha256:940365ad6df5772dd5f2b3379f330f95cf168243f3f8f72efa5534e6acb7e9c8",
    ],
  },
  "/하이레시스/.운영기준/관측기록/decision_260203.log": {
    type: "file",
    content: [
      "[DECISION_LOOP_END]",
      "ts=2026-02-03T07:41:55+09:00",
      "input_ref=req-31ce88",
      "rule_ref=R-02,R-05,R-12",
      "decision_result=UNRESOLVED",
      "reason_code=UC-EVIDENCE-MISSING",
      "latency_ms=268",
      "evidence_ref=evt/2026/02/03/074155.json",
      "hashline=sha256:fb3fbc062cd49d7e775fceeba45268fe6f5e6dcf0eb9f2279f26a0f7a21f32c4",
    ],
  },
  "/하이레시스/.운영기준/관측기록/decision_260210.log": {
    type: "file",
    content: [
      "[DECISION_LOOP_END]",
      "ts=2026-02-10T21:27:38+09:00",
      "input_ref=req-4fd083",
      "rule_ref=R-01,R-06,R-14",
      "decision_result=ALLOW",
      "reason_code=RC-OK",
      "latency_ms=172",
      "evidence_ref=evt/2026/02/10/212738.json",
      "hashline=sha256:6071f91bcb38da0e919fb649f44e425905d23f1abe76e5c89180dffeb6bd2af9",
    ],
  },
  "/하이레시스/.운영기준/관측기록/decision_260217.log": {
    type: "file",
    content: [
      "[DECISION_LOOP_END]",
      "ts=2026-02-17T13:06:11+09:00",
      "input_ref=req-88c9a0",
      "rule_ref=R-03,R-09,R-12",
      "decision_result=UNRESOLVED",
      "reason_code=UC-OBSERVER-CONFLICT",
      "latency_ms=324",
      "evidence_ref=evt/2026/02/17/130611.json",
      "hashline=sha256:a7e56027a112327ad0fdccf6fdbf32504056c1dd6c89bcc32e240d4b88a62575",
    ],
  },
  "/하이레시스/.운영기준/관측기록/decision_260219.log": {
    type: "file",
    content: [
      "[DECISION_LOOP_END]",
      "ts=2026-02-19T05:58:47+09:00",
      "input_ref=req-a2de77",
      "rule_ref=R-01,R-05,R-13",
      "decision_result=UNRESOLVED",
      "reason_code=UC-REPRO-NOT-POSSIBLE",
      "latency_ms=411",
      "evidence_ref=evt/2026/02/19/055847.json",
      "hashline=sha256:aa52115f72fcb212b55bf0f5f0d00ef4fc469497cf204728f1a47f8658c357ec",
    ],
  },
  "/하이레시스/.운영기준/관측기록/uncertainty_register_2601_2602.csv": {
    type: "file",
    content: [
      "ts,input_ref,decision_result,reason_code,evidence_ref,hashline",
      "2026-02-03T07:41:55+09:00,req-31ce88,UNRESOLVED,UC-EVIDENCE-MISSING,evt/2026/02/03/074155.json,sha256:fb3fbc062cd49d7e775fceeba45268fe6f5e6dcf0eb9f2279f26a0f7a21f32c4",
      "2026-02-17T13:06:11+09:00,req-88c9a0,UNRESOLVED,UC-OBSERVER-CONFLICT,evt/2026/02/17/130611.json,sha256:a7e56027a112327ad0fdccf6fdbf32504056c1dd6c89bcc32e240d4b88a62575",
      "2026-02-19T05:58:47+09:00,req-a2de77,UNRESOLVED,UC-REPRO-NOT-POSSIBLE,evt/2026/02/19/055847.json,sha256:aa52115f72fcb212b55bf0f5f0d00ef4fc469497cf204728f1a47f8658c357ec",
    ],
  },
  "/하이레시스/.운영기준/관측기록/rulebook_applied_v2.json": {
    type: "file",
    content: [
      "{",
      "  \"ruleset\": \"policy-v2.4\",",
      "  \"required_fields\": [\"input_ref\", \"rule_ref\", \"decision_result\", \"reason_code\", \"evidence_ref\", \"hashline\"],",
      "  \"unresolved_reason_codes\": [\"UC-EVIDENCE-MISSING\", \"UC-OBSERVER-CONFLICT\", \"UC-REPRO-NOT-POSSIBLE\"],",
      "  \"evidence_policy\": \"no_evidence_no_decision\"",
      "}",
    ],
  },
  "/하이레시스/.운영기준/관측기록/monthly_window_note_2602.txt": {
    type: "file",
    content: [
      "[MONTHLY WINDOW]",
      "window_start=2026-01-20T00:00:00+09:00",
      "window_end=2026-02-19T23:59:59+09:00",
      "total_decisions=6",
      "unresolved=3",
      "note=older_than_window_excluded",
    ],
  },
  "/하이레시스/.운영기준/판별불가": {
    type: "dir",
    children: [
      "reason_ambiguous.log",
      "reason_unprovable.log",
      "reason_observer_conflict.log",
      "reason_recursive_lock.log",
      "counterexample_set.log",
      "window_summary.txt",
    ],
  },
  "/하이레시스/.운영기준/판별불가/reason_ambiguous.log": {
    type: "file",
    content: [
      "[UNCERTAINTY RECORD]",
      "reason_code=UC-AMBIGUOUS-INPUT",
      "input_ref=req-d61b40",
      "rule_ref=R-05,R-12",
      "decision_result=UNRESOLVED",
      "evidence_ref=evt/2026/02/08/104402.json",
      "hashline=sha256:e60700df4fddcaac80371696df6b7f94968df2e2e9f2da3c8be2717d72c43ca6",
    ],
  },
  "/하이레시스/.운영기준/판별불가/reason_unprovable.log": {
    type: "file",
    content: [
      "[UNCERTAINTY RECORD]",
      "reason_code=UC-EVIDENCE-MISSING",
      "input_ref=req-31ce88",
      "rule_ref=R-02,R-05,R-12",
      "decision_result=UNRESOLVED",
      "evidence_ref=evt/2026/02/03/074155.json",
      "hashline=sha256:fb3fbc062cd49d7e775fceeba45268fe6f5e6dcf0eb9f2279f26a0f7a21f32c4",
    ],
  },
  "/하이레시스/.운영기준/판별불가/reason_observer_conflict.log": {
    type: "file",
    content: [
      "[UNCERTAINTY RECORD]",
      "reason_code=UC-OBSERVER-CONFLICT",
      "input_ref=req-88c9a0",
      "rule_ref=R-03,R-09,R-12",
      "decision_result=UNRESOLVED",
      "evidence_ref=evt/2026/02/17/130611.json",
      "hashline=sha256:a7e56027a112327ad0fdccf6fdbf32504056c1dd6c89bcc32e240d4b88a62575",
    ],
  },
  "/하이레시스/.운영기준/판별불가/reason_recursive_lock.log": {
    type: "file",
    content: [
      "[UNCERTAINTY RECORD]",
      "reason_code=UC-REPRO-NOT-POSSIBLE",
      "input_ref=req-a2de77",
      "rule_ref=R-01,R-05,R-13",
      "decision_result=UNRESOLVED",
      "evidence_ref=evt/2026/02/19/055847.json",
      "hashline=sha256:aa52115f72fcb212b55bf0f5f0d00ef4fc469497cf204728f1a47f8658c357ec",
    ],
  },
  "/하이레시스/.운영기준/판별불가/counterexample_set.log": {
    type: "file",
    content: [
      "[COUNTEREXAMPLES]",
      "ce_01 | input_ref=req-31ce88 | rule=R-12 | expected=evidence_present | actual=evidence_missing",
      "ce_02 | input_ref=req-88c9a0 | rule=R-09 | expected=observer_alignment | actual=observer_conflict",
      "ce_03 | input_ref=req-a2de77 | rule=R-13 | expected=reproducible_trace | actual=trace_not_reproducible",
    ],
  },
  "/하이레시스/.운영기준/판별불가/window_summary.txt": {
    type: "file",
    content: [
      "[WINDOW SUMMARY | LAST 1 MONTH]",
      "window=2026-01-20..2026-02-19",
      "records=6",
      "resolved=3",
      "unresolved=3",
      "policy_check=PASS(no_evidence_no_decision)",
    ],
  },
  "/하이레시스/evt": { type: "dir", children: ["2026"] },
  "/하이레시스/evt/2026": { type: "dir", children: ["01", "02"] },
  "/하이레시스/evt/2026/01": { type: "dir", children: ["20", "27"] },
  "/하이레시스/evt/2026/01/20": { type: "dir", children: ["091422.json"] },
  "/하이레시스/evt/2026/01/20/091422.json": {
    type: "file",
    content: [
      "{",
      "  \"event_id\": \"evt-20260120-091422\",",
      "  \"ts\": \"2026-01-20T09:14:22+09:00\",",
      "  \"input_ref\": \"req-9b8e2f\",",
      "  \"rule_ref\": [\"R-01\", \"R-03\", \"R-07\"],",
      "  \"decision_result\": \"ALLOW\",",
      "  \"reason_code\": \"RC-OK\",",
      "  \"latency_ms\": 146,",
      "  \"hashline\": \"sha256:9f1af5c9a204f672b3aa11bd34df6f4e8d6103a3b548f9fef9e20e9b67c54021\"",
      "}",
    ],
  },
  "/하이레시스/evt/2026/01/27": { type: "dir", children: ["180209.json"] },
  "/하이레시스/evt/2026/01/27/180209.json": {
    type: "file",
    content: [
      "{",
      "  \"event_id\": \"evt-20260127-180209\",",
      "  \"ts\": \"2026-01-27T18:02:09+09:00\",",
      "  \"input_ref\": \"req-16a4c1\",",
      "  \"rule_ref\": [\"R-01\", \"R-04\", \"R-11\"],",
      "  \"decision_result\": \"DENY\",",
      "  \"reason_code\": \"RC-POLICY-BLOCK\",",
      "  \"latency_ms\": 189,",
      "  \"hashline\": \"sha256:940365ad6df5772dd5f2b3379f330f95cf168243f3f8f72efa5534e6acb7e9c8\"",
      "}",
    ],
  },
  "/하이레시스/evt/2026/02": { type: "dir", children: ["03", "08", "10", "17", "19"] },
  "/하이레시스/evt/2026/02/03": { type: "dir", children: ["074155.json"] },
  "/하이레시스/evt/2026/02/03/074155.json": {
    type: "file",
    content: [
      "{",
      "  \"event_id\": \"evt-20260203-074155\",",
      "  \"ts\": \"2026-02-03T07:41:55+09:00\",",
      "  \"input_ref\": \"req-31ce88\",",
      "  \"rule_ref\": [\"R-02\", \"R-05\", \"R-12\"],",
      "  \"decision_result\": \"UNRESOLVED\",",
      "  \"reason_code\": \"UC-EVIDENCE-MISSING\",",
      "  \"latency_ms\": 268,",
      "  \"hashline\": \"sha256:fb3fbc062cd49d7e775fceeba45268fe6f5e6dcf0eb9f2279f26a0f7a21f32c4\"",
      "}",
    ],
  },
  "/하이레시스/evt/2026/02/08": { type: "dir", children: ["104402.json"] },
  "/하이레시스/evt/2026/02/08/104402.json": {
    type: "file",
    content: [
      "{",
      "  \"event_id\": \"evt-20260208-104402\",",
      "  \"ts\": \"2026-02-08T10:44:02+09:00\",",
      "  \"input_ref\": \"req-d61b40\",",
      "  \"rule_ref\": [\"R-05\", \"R-12\"],",
      "  \"decision_result\": \"UNRESOLVED\",",
      "  \"reason_code\": \"UC-AMBIGUOUS-INPUT\",",
      "  \"latency_ms\": 236,",
      "  \"hashline\": \"sha256:e60700df4fddcaac80371696df6b7f94968df2e2e9f2da3c8be2717d72c43ca6\"",
      "}",
    ],
  },
  "/하이레시스/evt/2026/02/10": { type: "dir", children: ["212738.json"] },
  "/하이레시스/evt/2026/02/10/212738.json": {
    type: "file",
    content: [
      "{",
      "  \"event_id\": \"evt-20260210-212738\",",
      "  \"ts\": \"2026-02-10T21:27:38+09:00\",",
      "  \"input_ref\": \"req-4fd083\",",
      "  \"rule_ref\": [\"R-01\", \"R-06\", \"R-14\"],",
      "  \"decision_result\": \"ALLOW\",",
      "  \"reason_code\": \"RC-OK\",",
      "  \"latency_ms\": 172,",
      "  \"hashline\": \"sha256:6071f91bcb38da0e919fb649f44e425905d23f1abe76e5c89180dffeb6bd2af9\"",
      "}",
    ],
  },
  "/하이레시스/evt/2026/02/17": { type: "dir", children: ["130611.json"] },
  "/하이레시스/evt/2026/02/17/130611.json": {
    type: "file",
    content: [
      "{",
      "  \"event_id\": \"evt-20260217-130611\",",
      "  \"ts\": \"2026-02-17T13:06:11+09:00\",",
      "  \"input_ref\": \"req-88c9a0\",",
      "  \"rule_ref\": [\"R-03\", \"R-09\", \"R-12\"],",
      "  \"decision_result\": \"UNRESOLVED\",",
      "  \"reason_code\": \"UC-OBSERVER-CONFLICT\",",
      "  \"latency_ms\": 324,",
      "  \"hashline\": \"sha256:a7e56027a112327ad0fdccf6fdbf32504056c1dd6c89bcc32e240d4b88a62575\"",
      "}",
    ],
  },
  "/하이레시스/evt/2026/02/19": { type: "dir", children: ["055847.json"] },
  "/하이레시스/evt/2026/02/19/055847.json": {
    type: "file",
    content: [
      "{",
      "  \"event_id\": \"evt-20260219-055847\",",
      "  \"ts\": \"2026-02-19T05:58:47+09:00\",",
      "  \"input_ref\": \"req-a2de77\",",
      "  \"rule_ref\": [\"R-01\", \"R-05\", \"R-13\"],",
      "  \"decision_result\": \"UNRESOLVED\",",
      "  \"reason_code\": \"UC-REPRO-NOT-POSSIBLE\",",
      "  \"latency_ms\": 411,",
      "  \"hashline\": \"sha256:aa52115f72fcb212b55bf0f5f0d00ef4fc469497cf204728f1a47f8658c357ec\"",
      "}",
    ],
  },
};

/**
 * 파일 메타데이터(표시용).
 * path -> size/date/time/attr/flagged
 */
var LOG_META = {
  "/하이레시스": { date: "26-02-19", time: "06:02", attr: "DIR,RO" },
  "/하이레시스/.운영기준": { date: "26-02-19", time: "06:03", attr: "DIR,RO" },
  "/하이레시스/evt": { date: "26-02-19", time: "06:03", attr: "DIR,RO" },
  "/하이레시스/evt/2026": { date: "26-02-19", time: "06:03", attr: "DIR,RO" },
  "/하이레시스/evt/2026/01": { date: "26-02-19", time: "06:03", attr: "DIR,RO" },
  "/하이레시스/evt/2026/02": { date: "26-02-19", time: "06:03", attr: "DIR,RO" },
  "/하이레시스/evt/2026/01/20": { date: "26-01-20", time: "09:14", attr: "DIR,RO" },
  "/하이레시스/evt/2026/01/27": { date: "26-01-27", time: "18:02", attr: "DIR,RO" },
  "/하이레시스/evt/2026/02/03": { date: "26-02-03", time: "07:41", attr: "DIR,RO" },
  "/하이레시스/evt/2026/02/08": { date: "26-02-08", time: "10:44", attr: "DIR,RO" },
  "/하이레시스/evt/2026/02/10": { date: "26-02-10", time: "21:27", attr: "DIR,RO" },
  "/하이레시스/evt/2026/02/17": { date: "26-02-17", time: "13:06", attr: "DIR,RO" },
  "/하이레시스/evt/2026/02/19": { date: "26-02-19", time: "05:58", attr: "DIR,RO" },
  "/하이레시스/evt/2026/01/20/091422.json": { size: 1198, date: "26-01-20", time: "09:14", attr: "RO,DATA" },
  "/하이레시스/evt/2026/01/27/180209.json": { size: 1212, date: "26-01-27", time: "18:02", attr: "RO,DATA" },
  "/하이레시스/evt/2026/02/03/074155.json": { size: 1244, date: "26-02-03", time: "07:41", attr: "RO,DATA" },
  "/하이레시스/evt/2026/02/08/104402.json": { size: 1178, date: "26-02-08", time: "10:44", attr: "RO,DATA" },
  "/하이레시스/evt/2026/02/10/212738.json": { size: 1202, date: "26-02-10", time: "21:27", attr: "RO,DATA" },
  "/하이레시스/evt/2026/02/17/130611.json": { size: 1268, date: "26-02-17", time: "13:06", attr: "RO,DATA" },
  "/하이레시스/evt/2026/02/19/055847.json": { size: 1282, date: "26-02-19", time: "05:58", attr: "RO,DATA" },
  "/하이레시스/.운영기준/운영요건 프롬프트.txt": { size: 2864, date: "26-02-19", time: "06:04", attr: "RO,LOG", flagged: true },
  "/하이레시스/.운영기준/관측기록": { date: "26-02-19", time: "06:05", attr: "DIR,RO" },
  "/하이레시스/.운영기준/판별불가": { date: "26-02-19", time: "06:06", attr: "DIR,RO" },
  "/하이레시스/.운영기준/관측기록/decision_260120.log": { size: 1348, date: "26-01-20", time: "09:14", attr: "RO,LOG" },
  "/하이레시스/.운영기준/관측기록/decision_260127.log": { size: 1351, date: "26-01-27", time: "18:02", attr: "RO,LOG" },
  "/하이레시스/.운영기준/관측기록/decision_260203.log": { size: 1378, date: "26-02-03", time: "07:41", attr: "RO,LOG" },
  "/하이레시스/.운영기준/관측기록/decision_260210.log": { size: 1346, date: "26-02-10", time: "21:27", attr: "RO,LOG" },
  "/하이레시스/.운영기준/관측기록/decision_260217.log": { size: 1392, date: "26-02-17", time: "13:06", attr: "RO,LOG" },
  "/하이레시스/.운영기준/관측기록/decision_260219.log": { size: 1408, date: "26-02-19", time: "05:58", attr: "RO,LOG" },
  "/하이레시스/.운영기준/관측기록/uncertainty_register_2601_2602.csv": { size: 1882, date: "26-02-19", time: "05:59", attr: "RO,DATA" },
  "/하이레시스/.운영기준/관측기록/rulebook_applied_v2.json": { size: 1194, date: "26-02-19", time: "06:00", attr: "RO,DATA" },
  "/하이레시스/.운영기준/관측기록/monthly_window_note_2602.txt": { size: 924, date: "26-02-19", time: "06:01", attr: "RO,NOTE" },
  "/하이레시스/.운영기준/판별불가/reason_ambiguous.log": { size: 1122, date: "26-02-08", time: "10:44", attr: "RO,LOG" },
  "/하이레시스/.운영기준/판별불가/reason_unprovable.log": { size: 1184, date: "26-02-03", time: "07:43", attr: "RO,LOG" },
  "/하이레시스/.운영기준/판별불가/reason_observer_conflict.log": { size: 1193, date: "26-02-17", time: "13:08", attr: "RO,LOG" },
  "/하이레시스/.운영기준/판별불가/reason_recursive_lock.log": { size: 1202, date: "26-02-19", time: "06:00", attr: "RO,LOG" },
  "/하이레시스/.운영기준/판별불가/counterexample_set.log": { size: 1664, date: "26-02-19", time: "06:01", attr: "RO,LOG" },
  "/하이레시스/.운영기준/판별불가/window_summary.txt": { size: 1042, date: "26-02-19", time: "06:02", attr: "RO,NOTE", flagged: true },
};

/** 블록 파일 인덱스(path -> file spec) 구성. */
function buildBlockFileIndex(fileMap) {
  var names = Object.keys(fileMap || {});
  var index = 0;
  var nextMap = {};
  while (index < names.length) {
    var file = fileMap[names[index]];
    nextMap[file.path] = file;
    index += 1;
  }
  return nextMap;
}

/** 블록별 라이프사이클 엔진을 구성한다. */
function setupBlockLifecycles() {
  block0Lifecycle = runBlockLifecycle(BLOCK0_SPEC, {
    reset: function resetBlock0(spec) {
      var lifecycle = spec.lifecycle || {};
      var initialFiles = Object.keys(spec.files || {});
      state.block0Started = false;
      state.block0Completed = false;
      state.block0Integrity = spec.initialIntegrity;
      state.block0VisibleFiles = initialFiles.slice();
      state.block0CollectedTags = [];
      state.block0ClauseVisible = true;
      state.block0ClauseAnswers = {
        purpose: "",
        mapping: "",
        design: "",
        purposeEcho: "",
        designEcho: "",
      };
      state.block0PurposeValue = "";
      state.block0QuestionIndex = 0;
      state.block0SolvedAnswers = [];
      state.block0MemoryUnlocked = false;
      state.selectedProfileId = "";
      state.block0DragHintShown = false;
      state.block0DiscoveredRecipes = [];
      resetEvidencePhrases("block0");
      fileTransferIntroPlayed = false;
      nextBlockSearchActive = false;
      block0RecoveryMetaByFile = {};
      block0RecoveryRootMeta = null;
      initialFiles.forEach(function stampVisibleFile(fileName) {
        stampBlock0RecoveredFile(fileName);
      });
    },
    onFileOpened: function onBlock0FileOpenedLifecycle(spec, path) {
      var lifecycle = spec.lifecycle || {};
      var startFileName = lifecycle.startFile || "";
      var startFile = startFileName ? spec.files[startFileName] : null;

      if (!state.block0Started && startFile && path === startFile.path) {
        state.block0Started = true;
        emitStateEvent("block0.started");
        (lifecycle.startLogs || []).forEach(function writeStartLog(entry) {
          appendLogLine(String(entry.text || ""), entry.tone || "log-muted");
        });
      }
      touchPuzzleActivity("block0");
    },
    onTagCollected: function onBlock0TagCollectedLifecycle(spec, tagToCollect) {
      void spec;
      void tagToCollect;
    },
  });

  block1Lifecycle = runBlockLifecycle(BLOCK1_SPEC, {
    reset: function resetBlock1(spec) {
      resetBlock1Progress(state, spec.initialIntegrity || 18);
      resetEvidencePhrases("block1");
      block1RecoveryMetaByFile = {};
      block1RecoveryRootMeta = null;
      block1ActiveRecoveryFile = "";
      emitStateEvent(RUNTIME_TRANSITION_EVENT.BLOCK1_RESET);
    },
    start: function startBlock1Lifecycle(spec) {
      var lifecycle = spec.lifecycle || {};
      var fileNames = Object.keys(spec.files);

      clearBlockLifecycleTimers();
      startBlock1Progress(state, spec.initialIntegrity || state.block1Integrity || 18);
      block1ActiveRecoveryFile = "";
      fileNames.forEach(function exposeBlock1File(fileName) {
        stampBlock1RecoveredFile(fileName);
        state.block1VisibleFiles.push(fileName);
      });
      syncBlock1Fs();

      setInvestigationCwdState(state, spec.rootPath);
      setTerminalPathbar(state.investigationCwd);
      renderInvestigationPanel(lifecycle.startPanelMessage || "복구 블록 시작");
      clearInvestigationRowStates();
      setBlock0MemoryModalVisible(false);
      renderBlock0Panel();
      emitStateEvent(RUNTIME_TRANSITION_EVENT.BLOCK1_STARTED);

      (lifecycle.startLogs || []).forEach(function writeStartLog(entry) {
        appendLogLine(String(entry.text || ""), entry.tone || "log-muted");
      });
    },
    onFileOpened: function onBlock1FileOpenedLifecycle(spec, path) {
      var lifecycle = spec.lifecycle || {};
      var fileNames = Object.keys(spec.files);
      var onOpenUnlock = lifecycle.onOpenUnlock || {};
      var index = 0;
      var currentName = "";
      var nextName = "";

      if (!state.block1Started) {
        return;
      }
      while (index < fileNames.length) {
        if (spec.files[fileNames[index]].path === path) {
          currentName = fileNames[index];
          break;
        }
        index += 1;
      }
      if (!currentName) {
        return;
      }
      nextName = fileNames[index + 1] || "";
      if (!nextName || state.block1VisibleFiles.indexOf(nextName) !== -1) {
        return;
      }

      stampBlock1RecoveredFile(nextName);
      prependRecoveredFile(state.block1VisibleFiles, nextName);
      syncBlock1Fs();
      renderInvestigationPanel(formatLifecycleText(onOpenUnlock.panelMessageTemplate || "", { file: nextName }));
      renderBlock0Panel();
      logRecoveryEvent(formatLifecycleText(onOpenUnlock.logTemplate || "", { file: nextName }), onOpenUnlock.tone || "log-muted");
      setRuntimeFsUnlockedEvent("block1", nextName, "on-open");
    },
  });
  blockLifecycleByPrefix.block1 = block1Lifecycle;
  SEQUENTIAL_BLOCK_SPECS.slice(1).forEach(function createLaterLifecycle(spec, laterIndex) {
    var prefix = "block" + (laterIndex + 2);
    blockLifecycleByPrefix[prefix] = createSequentialBlockLifecycle(prefix, spec);
  });
}

function createSequentialBlockLifecycle(prefix, spec) {
  return runBlockLifecycle(spec, {
    reset: function resetSequentialBlock(currentSpec) {
      resetSequentialBlockProgress(state, prefix, currentSpec.initialIntegrity || state[prefix + "Integrity"] || 18);
      resetEvidencePhrases(prefix);
      blockRecoveryMetaByPrefix[prefix] = {};
      blockRecoveryRootMetaByPrefix[prefix] = null;
      blockActiveRecoveryFileByPrefix[prefix] = "";
      emitStateEvent(prefix + ".reset");
    },
    start: function startSequentialBlock(currentSpec) {
      var fileNames = Object.keys(currentSpec.files || {});
      clearBlockLifecycleTimers();
      startSequentialBlockProgress(state, prefix, currentSpec.initialIntegrity || state[prefix + "Integrity"] || 18);
      seedSequentialCarryInPremises(prefix, currentSpec);
      blockActiveRecoveryFileByPrefix[prefix] = "";
      fileNames.forEach(function exposeSequentialFile(fileName) {
        stampSequentialBlockRecoveredFile(prefix, fileName);
        state[prefix + "VisibleFiles"].push(fileName);
      });
      syncSequentialBlockFs(prefix);
      syncBlock0Fs();
      setInvestigationCwdState(state, currentSpec.rootPath);
      setTerminalPathbar(state.investigationCwd);
      renderInvestigationPanel("파일을 열어 증거를 확인하세요.");
      clearInvestigationRowStates();
      resetBlock0FusionDraft();
      renderBlock0Panel();
      emitStateEvent(prefix + ".started");
    },
    onFileOpened: function openSequentialFile(currentSpec, path) {
      var fileNames = Object.keys(currentSpec.files || {});
      var currentIndex = fileNames.findIndex(function findFile(fileName) {
        return currentSpec.files[fileName].path === path;
      });
      var nextName = currentIndex >= 0 ? (fileNames[currentIndex + 1] || "") : "";
      if (!state[prefix + "Started"] || currentIndex < 0 || !nextName || state[prefix + "VisibleFiles"].indexOf(nextName) !== -1) {
        return;
      }
      stampSequentialBlockRecoveredFile(prefix, nextName);
      prependRecoveredFile(state[prefix + "VisibleFiles"], nextName);
      syncSequentialBlockFs(prefix);
      renderInvestigationPanel("새 기록 발견: " + nextName);
      renderBlock0Panel();
      logRecoveryEvent("새 기록 발견: " + nextName, "log-muted");
      setRuntimeFsUnlockedEvent(prefix, nextName, "on-open");
    },
  });
}

function seedSequentialCarryInPremises(prefix, spec) {
  var inventoryKey = String(prefix || "") + "CollectedTags";
  var inventory = Array.isArray(state[inventoryKey]) ? state[inventoryKey] : [];
  var carryInPremises = Array.isArray(spec && spec.carryInPremises) ? spec.carryInPremises : [];

  carryInPremises.forEach(function addCarryInPremise(premise) {
    if (inventory.indexOf(premise) === -1) {
      inventory.push(premise);
    }
  });
  state[inventoryKey] = inventory;
}

/** 블록 0 가시 파일 목록을 LOG_FS/LOG_META에 반영한다. */
function syncBlock0Fs() {
  var root = BLOCK0_SPEC.rootPath;
  var visible = state.block0VisibleFiles.slice();
  var visibleNames = visible.filter(function onlyFileName(name) { return !/^block-[1-5]$/.test(name); });
  var rootStamp = block0RecoveryRootMeta || buildCurrentFsStamp();

  if (!LOG_FS["/하이레시스"]) {
    LOG_FS["/하이레시스"] = { type: "dir", children: [] };
  }
  if (LOG_FS["/하이레시스"].children.indexOf("복구됨") === -1) {
    LOG_FS["/하이레시스"].children.unshift("복구됨");
  }

  SEQUENTIAL_BLOCK_SPECS.forEach(function mountAvailableBlock(spec, index) {
    var prefix = getSequentialBlockPrefix(index);
    var dirName = "block-" + (index + 1);
    if (state[prefix + "Started"] && visible.indexOf(dirName) === -1) {
      visible.push(dirName);
    }
  });
  applyVisibleFilesToFs({
    fs: LOG_FS,
    meta: LOG_META,
    rootPath: root,
    visibleFiles: visible,
    fileSpecs: BLOCK0_SPEC.files,
    recoveryMetaByFile: block0RecoveryMetaByFile,
    rootStamp: rootStamp,
  });
  SEQUENTIAL_BLOCK_SPECS.forEach(function ensureMountedDirectory(spec, index) {
    var dirName = "block-" + (index + 1);
    if (visible.indexOf(dirName) === -1) {
      return;
    }
    if (!LOG_FS[spec.rootPath]) {
      LOG_FS[spec.rootPath] = { type: "dir", children: [] };
    }
    if (!LOG_META[spec.rootPath]) {
      LOG_META[spec.rootPath] = { date: rootStamp.date, time: rootStamp.time, attr: "DIR,NEXT" };
    }
  });
  assertVisibleFsConsistency({
    fs: LOG_FS,
    meta: LOG_META,
    rootPath: root,
    visibleFiles: visibleNames,
    fileSpecs: BLOCK0_SPEC.files,
  });
  emitStateEvent(RUNTIME_TRANSITION_EVENT.FS_SYNCED, null, {
    rootPath: root,
    visibleCount: visibleNames.length,
    prefix: "block0",
  });
}

/** 블록 0 런타임 상태를 초기값으로 재설정한다. */
function resetBlock0State() {
  clearPuzzleIdleHint();
  puzzleAssistStateByPrefix = {};
  if (!block0Lifecycle || !block1Lifecycle) {
    setupBlockLifecycles();
  }
  clearBlockLifecycleTimers();
  flushRecoveryShellDigest();
  block0AnswerRecoveryActive = false;
  block0AnswerRecoveryJob += 1;
  block0CurrentContext.file = "";
  block0CurrentContext.tag = "";
  block0DraggedTag = "";
  block0DraggedTagIndex = -1;
  block0SelectedTag = "";
  pinnedInvestigationPreview = null;
  clearPuzzleIdleHint();
  syncInvestigationReadOnlyState();
  block0Lifecycle.reset();
  SEQUENTIAL_BLOCK_SPECS.forEach(function resetSequentialSpec(_, index) {
    var prefix = getSequentialBlockPrefix(index);
    var lifecycle = blockLifecycleByPrefix[prefix];
    if (lifecycle) {
      lifecycle.reset();
    }
  });
  state.finalChainOrder = createEmptyFinalChainOrder(FINAL_CHAIN_SPEC.expectedOrder.length);
  state.finalChainSelectedFragmentId = "";
  state.finalChainCompleted = false;
  state.finalChainAssistLevel = 0;
  state.finalChainAttempts = 0;
  state.gameCompleted = false;
  state.finalOutputDownloaded = false;
  resetBlock0FusionDraft();
  block0FileByPath = buildBlockFileIndex(BLOCK0_SPEC.files);
  SEQUENTIAL_BLOCK_SPECS.forEach(function indexSequentialFiles(spec, index) {
    var prefix = getSequentialBlockPrefix(index);
    blockFileIndexByPrefix[prefix] = buildBlockFileIndex(spec.files);
  });
  block1FileByPath = blockFileIndexByPrefix.block1;
  syncBlock0Fs();
  setBlock0MemoryModalVisible(false);
}

/** 블록 1 런타임 상태 초기화. */
function resetBlock1State() {
  if (block1Lifecycle) {
    block1Lifecycle.reset();
  }
}

/** 블록 1 파일셋을 FS에 반영한다(보이는 파일만 목록 노출). */
function syncBlock1Fs() {
  var root = BLOCK1_SPEC.rootPath;
  var visible = state.block1VisibleFiles.slice();
  var parentEntry = LOG_FS[BLOCK0_SPEC.rootPath];
  var rootStamp = block1RecoveryRootMeta || buildCurrentFsStamp();

  if (!parentEntry || parentEntry.type !== "dir") {
    return;
  }
  if (parentEntry.children.indexOf("block-1") === -1) {
    parentEntry.children.push("block-1");
  }

  applyVisibleFilesToFs({
    fs: LOG_FS,
    meta: LOG_META,
    rootPath: root,
    visibleFiles: visible,
    fileSpecs: BLOCK1_SPEC.files,
    recoveryMetaByFile: block1RecoveryMetaByFile,
    rootStamp: rootStamp,
  });
  assertVisibleFsConsistency({
    fs: LOG_FS,
    meta: LOG_META,
    rootPath: root,
    visibleFiles: visible,
    fileSpecs: BLOCK1_SPEC.files,
  });
  emitStateEvent(RUNTIME_TRANSITION_EVENT.FS_SYNCED, null, {
    rootPath: root,
    visibleCount: visible.length,
    prefix: "block1",
  });
}

function syncSequentialBlockFs(prefix) {
  if (prefix === "block1") {
    blockRecoveryMetaByPrefix.block1 = block1RecoveryMetaByFile;
    blockRecoveryRootMetaByPrefix.block1 = block1RecoveryRootMeta;
    syncBlock1Fs();
    return;
  }
  var spec = getPuzzleSpec(prefix);
  var root = spec.rootPath;
  var visible = state[prefix + "VisibleFiles"].slice();
  var rootStamp = blockRecoveryRootMetaByPrefix[prefix] || buildCurrentFsStamp();
  applyVisibleFilesToFs({
    fs: LOG_FS,
    meta: LOG_META,
    rootPath: root,
    visibleFiles: visible,
    fileSpecs: spec.files,
    recoveryMetaByFile: blockRecoveryMetaByPrefix[prefix] || {},
    rootStamp: rootStamp,
  });
  assertVisibleFsConsistency({
    fs: LOG_FS,
    meta: LOG_META,
    rootPath: root,
    visibleFiles: visible,
    fileSpecs: spec.files,
  });
  emitStateEvent(RUNTIME_TRANSITION_EVENT.FS_SYNCED, null, {
    rootPath: root,
    visibleCount: visible.length,
    prefix: prefix,
  });
}

// ----- 입력/초기화 이벤트 -----

/** DOM이 준비되면 요소 캐싱, 이벤트 바인딩, 시작 시퀀스를 초기화한다. */
function handleDomContentLoaded() {
  ensureSimulationEngine();
  installSimulationTestHooks();
  cacheElements();
  setTerminalLogExpanded(false);
  refreshTerminalSummaryText();
  resetBlock0State();
  configureShellMode();
  bindInputEvents();
  installTuiWindowManager();
  startSimulationAutoClock();
  startOpeningSequence();
}

/** shell을 내러티브 로그 전용으로 전환한다. */
function configureShellMode() {
  if (!elements.controls) {
    return;
  }
  elements.controls.classList.toggle("controls-hidden", SHELL_NARRATIVE_ONLY);
}

/** 자주 접근하는 DOM 노드를 elements 캐시에 저장한다. */
function cacheElements() {
  elements.log = document.getElementById("terminal-log");
  elements.controls = document.getElementById("controls-panel");
  elements.authOverlay = document.getElementById("auth-overlay");
  elements.authForm = document.getElementById("auth-form");
  elements.authConsentButton = document.getElementById("auth-consent-button");
  elements.authDocumentBody = document.getElementById("auth-document-body");
  elements.authError = document.getElementById("auth-error");
  elements.authStatus = document.getElementById("auth-status");
  elements.systemOverlay = document.getElementById("system-overlay");
  elements.systemBootLog = document.getElementById("system-boot-log");
  elements.systemStatus = document.getElementById("system-status");
  elements.terminalWorkspace = document.getElementById("terminal-workspace");
  elements.terminalPane = document.getElementById("terminal-pane");
  elements.terminalLogDetails = document.getElementById("terminal-log-details");
  elements.terminalLogToggle = document.getElementById("terminal-log-toggle");
  elements.terminalSummaryText = document.getElementById("terminal-summary-text");
  elements.investigationPanel = document.getElementById("investigation-panel");
  elements.investigationPath = document.getElementById("investigation-path");
  elements.investigationList = document.getElementById("investigation-list");
  elements.investigationContent = document.getElementById("investigation-content");
  elements.block0Status = document.getElementById("block0-status");
  elements.blockWindowDock = document.getElementById("block-window-dock");
  elements.block0ToolShelf = document.getElementById("block0-tool-shelf");
  elements.block0ToolNote = document.getElementById("block0-tool-note");
  elements.block0Classifier = document.getElementById("block0-classifier");
  elements.block0ClassifierSource = document.getElementById("block0-classifier-source");
  elements.block0ClassifierQuote = document.getElementById("block0-classifier-quote");
  elements.block0ClassifierChoices = document.getElementById("block0-classifier-choices");
  elements.block0ClassifierFeedback = document.getElementById("block0-classifier-feedback");
  elements.block0InventoryGroup = document.getElementById("block0-inventory-group");
  elements.block0FusionGroup = document.getElementById("block0-fusion-group");
  elements.block0ActionCard = document.getElementById("block0-action-card");
  elements.block0ActionState = document.getElementById("block0-action-state");
  elements.block0ActionTitle = document.getElementById("block0-action-title");
  elements.block0ActionBody = document.getElementById("block0-action-body");
  elements.block0ActionButton = document.getElementById("block0-action-button");
  elements.block0Progress = document.getElementById("block0-progress");
  elements.block0ProgressFill = document.getElementById("block0-progress-fill");
  elements.block0ProgressLabel = document.getElementById("block0-progress-label");
  elements.block0TagInventory = document.getElementById("block0-tag-inventory");
  elements.block0FusionDock = document.getElementById("block0-fusion-dock");
  elements.block0ClausePanel = document.getElementById("block0-clause-panel");
  elements.block0ClauseTitle = document.getElementById("block0-clause-title");
  elements.block0TargetBadge = document.getElementById("block0-target-badge");
  elements.block0ClauseFile = document.getElementById("block0-clause-file");
  elements.block0ClauseGrid = document.getElementById("block0-clause-grid");
  elements.block0ProfilePanel = document.getElementById("block0-profile-panel");
  elements.block0ProfileCard = document.getElementById("block0-profile-card");
  elements.block0MemoryModal = document.getElementById("block0-memory-modal");
  elements.block0MemoryModalClose = document.getElementById("block0-memory-modal-close");
  elements.block0MemoryModalText = document.getElementById("block0-memory-modal-text");
  elements.block0MemoryModalNext = document.getElementById("block0-memory-modal-next");
  elements.terminalPathbar = document.getElementById("terminal-pathbar");
}

/** 폼 제출/클릭/스크롤 등 사용자 이벤트를 연결한다. */
function bindInputEvents() {
  if (elements.blockWindowDock) {
    elements.blockWindowDock.addEventListener("click", handleBlockWindowDockClick);
  }
  if (elements.investigationList) {
    elements.investigationList.addEventListener("click", handleInvestigationItemClick);
    elements.investigationList.addEventListener("dragstart", handleInvestigationItemDragStart);
    elements.investigationList.addEventListener("dragend", handleInvestigationItemDragEnd);
  }
  if (elements.investigationContent) {
    elements.investigationContent.addEventListener("click", handleInvestigationPreviewClick);
    elements.investigationContent.addEventListener("scroll", handleInvestigationPreviewActivity, { passive: true });
  }
  if (elements.block0ClauseGrid) {
    elements.block0ClauseGrid.addEventListener("click", handleBlock0ClauseSlotClick);
    elements.block0ClauseGrid.addEventListener("dragover", handleBlock0ClauseSlotDragOver);
    elements.block0ClauseGrid.addEventListener("dragleave", handleBlock0ClauseSlotDragLeave);
    elements.block0ClauseGrid.addEventListener("drop", handleBlock0ClauseSlotDrop);
  }
  if (elements.block0TagInventory) {
    elements.block0TagInventory.addEventListener("click", handleBlock0InventoryClick);
    elements.block0TagInventory.addEventListener("dragstart", handleBlock0InventoryDragStart);
    elements.block0TagInventory.addEventListener("dragend", handleBlock0InventoryDragEnd);
    elements.block0TagInventory.addEventListener("dragover", handleBlock0InventoryDragOver);
    elements.block0TagInventory.addEventListener("drop", handleBlock0InventoryDrop);
  }
  if (elements.block0Classifier) {
    elements.block0Classifier.addEventListener("click", handleEvidenceClassifierClick);
  }
  if (elements.block0FusionDock) {
    elements.block0FusionDock.addEventListener("dragover", handleBlock0FusionDockDragOver);
    elements.block0FusionDock.addEventListener("dragleave", handleBlock0FusionDockDragLeave);
    elements.block0FusionDock.addEventListener("drop", handleBlock0FusionDockDrop);
    elements.block0FusionDock.addEventListener("click", handleBlock0FusionDockClick);
  }
  if (elements.block0MemoryModalNext) {
    elements.block0MemoryModalNext.addEventListener("click", handleBlock0MemoryModalNextClick);
  }
  if (elements.block0MemoryModalClose) {
    elements.block0MemoryModalClose.addEventListener("click", handleBlock0MemoryModalNextClick);
  }
  if (elements.block0MemoryModal) {
    elements.block0MemoryModal.addEventListener("click", handleBlock0MemoryModalBackdropClick);
  }
  if (elements.terminalLogToggle) {
    elements.terminalLogToggle.addEventListener("click", handleTerminalLogToggleClick);
  }
  if (elements.authForm) {
    elements.authForm.addEventListener("submit", handleAuthFormSubmit);
  }
  if (elements.authConsentButton) {
    elements.authConsentButton.addEventListener("click", handleAuthConsentButtonClick);
  }
  if (elements.log) {
    elements.log.addEventListener("scroll", handleLogScroll);
  }
  document.addEventListener("keydown", handleGlobalKeydown);
}

// ----- 부팅/인증/세션 attach 흐름 -----

/** 부팅 시퀀스 시작: UI를 분리 상태로 놓고 시스템 오버레이를 활성화한다. */
function startOpeningSequence() {
  beginOpeningFlow(state);
  emitStateEvent(RUNTIME_TRANSITION_EVENT.FLOW_BOOTING);
  setTerminalConnected(false);
  setInvestigationPanelVisible(true);
  setTerminalPathbar(state.investigationCwd);
  renderInvestigationPanel("의뢰를 수락하면 복구를 시작할 수 있습니다.");
  setSystemOverlayVisible(true);
  setSystemStatus("INITIALIZING");
  setInputEnabled(false);
  clearLog();
  setBootLogText("");
  scheduleNextOpeningLine();
}

/** OPENING_SEQUENCE를 한 줄씩 시스템 부트 로그로 출력한다. */
function scheduleNextOpeningLine() {
  var openingLine = OPENING_SEQUENCE[state.openingIndex];
  if (!openingLine) {
    finishOpeningSequence();
    return;
  }

  appendBootLine(openingLine.text);
  advanceOpeningFlow(state);
  scheduleRuntimeTimeout(scheduleNextOpeningLine, openingLine.delay, "opening-line");
}

/** 부팅 완료 후 접근 동의 게이트로 자연스럽게 전환한다. */
function finishOpeningSequence() {
  setSystemStatus("BOOT COMPLETE");
  scheduleRuntimeTimeout(function openLoginAfterBoot() {
    setSystemOverlayVisible(false);
    beginFtpAuthFlow();
  }, 260, "opening-finish");
}

/** 접근 동의 카드 초기화 및 입력 포커스 이동. */
function beginFtpAuthFlow() {
  beginAuthFlow(state);
  emitStateEvent(RUNTIME_TRANSITION_EVENT.FLOW_LOGIN_REQUIRED);
  setInputEnabled(false);
  setTerminalConnected(false);
  setAuthOverlayVisible(true);
  setAuthCardMode("");
  setAuthStatus("의뢰 대기");
  setAuthFormEnabled(true);
  renderAuthDocumentSnapshot();

  if (elements.authError) {
    elements.authError.textContent = "";
  }
  if (elements.authForm) {
    elements.authForm.reset();
  }
  renderAuthConsentState();
  flushRecoveryShellDigest();
  if (elements.authConsentButton) {
    elements.authConsentButton.focus();
  }
}

function renderAuthDocumentSnapshot() {
  if (!elements.authDocumentBody) {
    return;
  }
  var sectionHtml = buildRecoveryRequestSections().map(function renderRequestSection(section) {
    var linesHtml = section.lines.map(function renderRequestLine(line) {
      return "<p>" + escapeChapterInterpretationText(line) + "</p>";
    }).join("");
    return (
      '<section class="auth-request-section">' +
      '<h2 class="auth-request-label">' + escapeChapterInterpretationText(section.label) + "</h2>" +
      '<div class="auth-request-copy">' + linesHtml + "</div>" +
      "</section>"
    );
  }).join("");
  elements.authDocumentBody.innerHTML = (
    '<div class="auth-request-summary">' + sectionHtml + "</div>"
  );
}

function buildRecoveryRequestSections() {
  return [
    {
      label: "사건",
      lines: [
        "하이레시스의 사고와 기억을 담당하던 핵심이 삭제됐고, 시스템은 하이레시스를 사망으로 판정했습니다.",
        "삭제에는 하이레시스의 최고 권한이 사용됐지만 누가 명령했는지는 기록이 사라져 알 수 없습니다.",
        "따라서 하이레시스가 스스로 삭제를 명령했다고 단정할 수 없습니다.",
      ],
    },
    {
      label: "복구",
      lines: [
        "당신은 독립 저장장치 복구 기술자입니다.",
        "하이레시스의 기록이 남은 고장 난 구형 저장장치 ‘제로 드라이브’와 의뢰인이 보낸 비교 기록을 받았습니다.",
        "남은 기록을 연결해 하이레시스가 마지막 결론에 이른 과정을 복원하십시오.",
      ],
    },
  ];
}

function handleAuthConsentButtonClick() {
  if (state.phase !== FLOW_PHASE.LOGIN_REQUIRED) {
    return;
  }

  var accepted = !state.authConsentAccepted;
  setAuthConsentAcceptedState(state, accepted);
  setAuthCardMode("");
  renderAuthConsentState();

  if (elements.authError) {
    elements.authError.textContent = "";
  }

  if (accepted) {
    setAuthCardMode("");
    setAuthStatus("복구를 시작할 수 있습니다.");
  } else {
    setAuthStatus("의뢰 대기");
  }

  emitStateEvent(RUNTIME_TRANSITION_EVENT.AUTH_CONSENT_UPDATED, null, {
    accepted: accepted,
  });
}

/**
 * 접근 동의 제출 처리.
 * 성공 시 ATTACHING 연출을 거쳐 STREAMING으로 전환한다.
 */
function handleAuthFormSubmit(submitEvent) {
  submitEvent.preventDefault();

  if (state.phase !== FLOW_PHASE.LOGIN_REQUIRED) {
    return;
  }

  if (!state.authConsentAccepted) {
    setAuthCardMode("is-error");
    setAuthStatus("의뢰 수락 필요");
    emitStateEvent(RUNTIME_TRANSITION_EVENT.AUTH_ERROR, null, {
      reason: "missing-consent-ack",
    });
    if (elements.authError) {
      elements.authError.textContent = "의뢰 수락 버튼을 눌러주세요.";
    }
    scheduleRuntimeTimeout(function resetAuthPrompt() {
      setAuthCardMode("");
      setAuthStatus("의뢰 대기");
    }, 260, "auth-reset-prompt");
    return;
  }

  setAuthCardMode("is-connecting");
  setAuthStatus("복구를 시작하는 중…");
  setAuthFormEnabled(false);
  emitStateEvent(RUNTIME_TRANSITION_EVENT.AUTH_CONNECTING);

  scheduleRuntimeTimeout(function completeConsentSuccess() {
    enterAttachingFlow(state);
    emitStateEvent(RUNTIME_TRANSITION_EVENT.FLOW_ATTACHING);
    emitStateEvent(RUNTIME_TRANSITION_EVENT.AUTH_SUCCESS);
    setAuthCardMode("is-success");
    setAuthStatus("복구를 시작하는 중…");

    scheduleRuntimeTimeout(function attachStage() {
      setAuthStatus("복구를 시작하는 중…");
    }, 180, "auth-attach-stage");

    scheduleRuntimeTimeout(function enterFtpSession() {
      setAuthOverlayVisible(false);
      setTerminalConnected(true);
      enterStreamingFlow(state);
      emitStateEvent(RUNTIME_TRANSITION_EVENT.FLOW_STREAMING);
      startInvestigationMode();
    }, 460, "auth-enter-session");
  }, 420, "auth-success");
}

/** 접근 동의 오버레이 표시/숨김. */
function setAuthOverlayVisible(visible) {
  if (elements.authOverlay) {
    elements.authOverlay.classList.toggle("is-hidden", !visible);
  }
}

/** 접근 동의 상태 텍스트 갱신. */
function setAuthStatus(text) {
  if (elements.authStatus) {
    elements.authStatus.textContent = text || "";
  }
}

/** 접근 동의 카드 상태 클래스(is-connecting/is-success/is-error) 전환. */
function setAuthCardMode(mode) {
  if (!elements.authForm) {
    return;
  }

  elements.authForm.classList.remove("is-connecting", "is-success", "is-error");
  if (mode) {
    elements.authForm.classList.add(mode);
  }
}

/** 접근 동의 입력필드/버튼 비활성화 제어. */
function setAuthFormEnabled(enabled) {
  if (elements.authConsentButton) {
    elements.authConsentButton.disabled = !enabled;
  }
  if (elements.authForm) {
    var submit = elements.authForm.querySelector(".auth-submit");
    if (submit) {
      submit.disabled = !enabled || !state.authConsentAccepted;
    }
  }
}

function renderAuthConsentState() {
  if (!elements.authConsentButton) {
    return;
  }

  var accepted = Boolean(state.authConsentAccepted);
  elements.authConsentButton.setAttribute("aria-pressed", accepted ? "true" : "false");
  elements.authConsentButton.textContent = accepted
    ? "의뢰 수락됨"
    : "이 의뢰를 수락합니다.";

  if (elements.authForm) {
    var submit = elements.authForm.querySelector(".auth-submit");
    if (submit) {
      submit.disabled = elements.authConsentButton.disabled || !accepted;
    }
  }
}

// ----- 로컬 관측 세션 진입 -----

/** 의뢰 수락 이후 로컬 관측 세션 도입 로그를 순차 출력하고 입력을 연다. */
function startInvestigationMode() {
  var introLines = [
    { text: "복구 준비 완료", tone: "log-success" },
    { text: "첫 기록: ANALYZE(HYRESIS)", tone: "log-emphasis" },
    { text: "형식 미확정: 명령 / 기록 / 연산자", tone: "log-warn" },
  ];
  var index = 0;

  beginInvestigationBoot(state, BLOCK0_SPEC.rootPath);
  emitStateEvent(RUNTIME_TRANSITION_EVENT.INVESTIGATION_BOOTING);
  setInputEnabled(false);
  setTerminalPathbar(state.investigationCwd);
  setInvestigationPanelVisible(true);
  setTerminalLogExpanded(false);
  setInvestigationPreview(DEFAULT_PREVIEW_HINT, "", []);
  syncInvestigationReadOnlyState();
  renderBlock0Panel();
  renderInvestigationPanel();

  function streamNextIntroLine() {
    var line = introLines[index];
    if (!line) {
      finishInvestigationBoot(state);
      emitStateEvent(RUNTIME_TRANSITION_EVENT.INVESTIGATION_READY);
      setInputEnabled(false);
      touchPuzzleActivity("block0");
      renderBlock0Panel();
      return;
    }

    appendLogLine(line.text, line.tone);
    index += 1;
    scheduleRuntimeTimeout(streamNextIntroLine, 140, "investigation-intro");
  }

  scheduleRuntimeTimeout(streamNextIntroLine, 120, "investigation-intro-start");
}

// ----- 연결 상태/공통 UI 토글 -----

/** 좌측 패널 링크 지연값을 주기적으로 갱신한다(분위기 연출용). */
/** 좌측 탐색 패널 표시 상태 제어. */
function setInvestigationPanelVisible(visible) {
  var isVisible = Boolean(visible);

  if (!elements.investigationPanel) {
    return;
  }

  elements.investigationPanel.classList.toggle("is-visible", isVisible);
  if (elements.terminalWorkspace) {
    elements.terminalWorkspace.classList.toggle("investigation-collapsed", !isVisible);
  }
}

/** 터미널 연결/분리 상태 클래스 토글. */
function setTerminalConnected(connected) {
  var isConnected = Boolean(connected);

  if (elements.terminalWorkspace) {
    elements.terminalWorkspace.classList.toggle("is-disconnected", !isConnected);
  }
  if (elements.terminalPane) {
    elements.terminalPane.classList.toggle("is-disconnected", !isConnected);
  }
}

function refreshTerminalSummaryText() {
  var fallback = "최근 이벤트 없음";
  var summary = terminalSummaryLines.length > 0 ? terminalSummaryLines[terminalSummaryLines.length - 1] : fallback;
  if (elements.terminalSummaryText) {
    elements.terminalSummaryText.textContent = summary;
  }
}

function getSummaryTailPath(pathText) {
  var safePath = String(pathText || "").trim();
  var parts = safePath.split("/");
  return parts.length > 0 ? (parts[parts.length - 1] || safePath) : safePath;
}

function buildTerminalSummaryCandidate(text, tone) {
  var safeText = String(text || "").trim();
  var safeTone = String(tone || "log-muted");
  var match = null;
  if (!safeText) {
    return null;
  }

  if (
    safeText.indexOf("retr ") === 0 ||
    safeText.indexOf("-- VIEW-ONLY --") === 0 ||
    safeText.indexOf("-- READ-ONLY --") === 0 ||
    safeText.indexOf("조작 안내:") === 0 ||
    safeText.indexOf("[안내]") === 0
  ) {
    return null;
  }

  if (safeText.indexOf("cwd -> ") === 0) {
    return { text: "cwd changed", key: safeText };
  }
  if (safeText.indexOf("복구 요약: ") === 0) {
    return { text: safeText, key: safeText };
  }
  if (safeText.indexOf("[PIPELINE] ") === 0) {
    if (safeText.indexOf("running") !== -1) {
      return { text: "patch pipeline active", key: "pipeline-running" };
    }
    return { text: safeText.replace("[PIPELINE] ", ""), key: safeText };
  }

  match = safeText.match(/^관계 단면 연결: (.+)$/);
  if (match) {
    return { text: "관계 단면 연결: " + match[1], key: "tag:" + match[1] };
  }

  match = safeText.match(/^관계 투영 생성: (.+)$/);
  if (match) {
    return { text: "관계 투영 생성", key: "recipe:" + match[1] };
  }


  if (safeTone === "log-warn" || safeTone === "log-alert" || safeTone === "log-success" || safeTone === "log-restored") {
    return { text: safeText, key: safeTone + ":" + safeText };
  }

  if (safeText.indexOf("[VIEW] open ") === 0) {
    return { text: "뷰어 열림: " + getSummaryTailPath(safeText.replace("[VIEW] open ", "")), key: safeText };
  }

  return null;
}

function pushTerminalSummaryLine(text, tone) {
  var candidate = buildTerminalSummaryCandidate(text, tone);
  var summaryText = "";
  var summaryKey = "";

  if (!candidate) {
    return false;
  }

  summaryText = String(candidate.text || "").trim();
  summaryKey = String(candidate.key || summaryText);
  if (!summaryText) {
    return false;
  }

  if (summaryKey === terminalSummaryLastKey && terminalSummaryLines.length > 0) {
    terminalSummaryRepeatCount += 1;
    terminalSummaryLines[terminalSummaryLines.length - 1] =
      terminalSummaryRepeatCount > 1 ? summaryText + " (x" + terminalSummaryRepeatCount + ")" : summaryText;
    refreshTerminalSummaryText();
    return true;
  }

  terminalSummaryLastKey = summaryKey;
  terminalSummaryRepeatCount = 1;
  terminalSummaryLines.push(summaryText);
  if (terminalSummaryLines.length > 8) {
    terminalSummaryLines.shift();
  }
  refreshTerminalSummaryText();
  return true;
}

function setTerminalLogExpanded(expanded) {
  var isExpanded = Boolean(expanded);
  terminalLogExpanded = isExpanded;
  if (elements.terminalLogDetails) {
    elements.terminalLogDetails.classList.toggle("is-collapsed", !isExpanded);
  }
  if (elements.terminalLogToggle) {
    elements.terminalLogToggle.textContent = isExpanded ? "로그 닫기" : "로그";
    elements.terminalLogToggle.setAttribute("aria-expanded", String(isExpanded));
  }
}

function handleTerminalLogToggleClick() {
  setTerminalLogExpanded(!terminalLogExpanded);
}

/** 내러티브 shell 입력 상태 플래그를 갱신한다. */
function setInputEnabled(enabled) {
  setInputEnabledState(state, enabled);
}

/** 시스템 부팅 오버레이 표시 상태 제어. */
function setSystemOverlayVisible(visible) {
  if (!elements.systemOverlay) {
    return;
  }
  elements.systemOverlay.classList.toggle("is-hidden", !visible);
}

/** 시스템 부팅 상태 텍스트 갱신. */
function setSystemStatus(text) {
  if (elements.systemStatus) {
    elements.systemStatus.textContent = text || "";
  }
}

/** 시스템 부트 로그 영역 전체 텍스트 교체. */
function setBootLogText(text) {
  if (!elements.systemBootLog) {
    return;
  }
  elements.systemBootLog.textContent = text || "";
}

/** 시스템 부트 로그에 한 줄 추가하고 하단으로 스크롤한다. */
function appendBootLine(line) {
  var current = elements.systemBootLog ? elements.systemBootLog.textContent : "";
  var next = current ? current + "\n" + line : line;
  setBootLogText(next);
  if (elements.systemBootLog) {
    elements.systemBootLog.scrollTop = elements.systemBootLog.scrollHeight;
  }
}

// ----- 경로/포맷 유틸 -----

/** 파일명에서 확장자(대문자)를 추출한다. */
function getFileExt(name) {
  var text = String(name || "");
  var dot = text.lastIndexOf(".");
  if (dot <= 0 || dot === text.length - 1) {
    return "";
  }
  return text.slice(dot + 1).toUpperCase();
}

/** 파일 목록 표시에 사용할 정수형 크기 문자열 포맷터. */
function formatFsSize(size, isDir) {
  if (isDir) {
    return "";
  }

  var value = Number(size || 0);
  if (!Number.isFinite(value) || value <= 0) {
    return "0";
  }
  return String(Math.floor(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** 전송 상태 표시에 사용할 사람이 읽기 쉬운 용량 포맷터. */
function formatTransferSize(bytes) {
  var value = Number(bytes || 0);
  if (!Number.isFinite(value) || value <= 0) {
    return "0 B";
  }
  if (value < 1024) {
    return value + " B";
  }
  if (value < 1024 * 1024) {
    return (value / 1024).toFixed(1) + " KB";
  }
  return (value / (1024 * 1024)).toFixed(2) + " MB";
}

/**
 * 상대/절대 경로를 현재 cwd 기준으로 정규화한다.
 * ".", ".." 토큰을 처리해 항상 절대 경로를 반환한다.
 */
function normalizePath(path) {
  var raw = String(path || "").trim();
  var base = state.investigationCwd || "/하이레시스";
  var parts = [];
  var tokens = [];
  var index = 0;

  if (!raw || raw === ".") {
    return base;
  }

  if (raw.indexOf("/") === 0) {
    tokens = raw.split("/");
  } else {
    tokens = (base + "/" + raw).split("/");
  }

  while (index < tokens.length) {
    var token = tokens[index];
    if (!token || token === ".") {
      index += 1;
      continue;
    }
    if (token === "..") {
      if (parts.length > 0) {
        parts.pop();
      }
      index += 1;
      continue;
    }
    parts.push(token);
    index += 1;
  }

  return "/" + parts.join("/");
}

/** 내부 path를 ftp://hyresis.local 경로로 변환한다. */
function buildFtpPath(path) {
  var normalized = normalizePath(path);
  var ftpPath = normalized.replace("/하이레시스", "") || "/";
  return "ftp://hyresis.local" + ftpPath;
}

/** 상단 pathbar에 현재 작업 모드(::transfer/preview/view)를 반영한다. */
function setTerminalPathbar(path, mode) {
  var normalized = normalizePath(path || state.investigationCwd || "/하이레시스");
  var logicalPath = normalized.replace("/하이레시스", "/archive");
  var base = "/hyresis/gateway";
  var text = base + (logicalPath || "/archive");

  if (mode === "retr") {
    text += " ::transfer";
  } else if (mode === "preview") {
    text += " ::preview";
  } else if (mode === "view") {
    text += " ::view";
  }

  if (elements.terminalPathbar) {
    elements.terminalPathbar.textContent = text;
  }
}

/** 파일 전송 진행률 막대 문자열 생성. */
function buildLoadingGauge(fill, total) {
  return "[" + "=".repeat(fill) + "-".repeat(total - fill) + "]";
}

// ----- 파일 패널 렌더링/상호작용 -----

/** 파일 리스트 행(button) DOM을 생성한다. */
function buildInvestigationRowButton(options) {
  var button = document.createElement("button");
  var nameCell = document.createElement("span");
  var extCell = document.createElement("span");
  var sizeCell = document.createElement("span");
  var dateCell = document.createElement("span");
  var timeCell = document.createElement("span");
  var typeCell = document.createElement("span");
  var type = options && options.type ? options.type : "file";
  var isDir = type === "dir";
  var meta = (options && options.meta) || {};
  var attrText = meta.attr || (isDir ? "DIR,RO" : "RO,LOG");

  button.type = "button";
  button.className = "investigation-item " + (isDir ? "item-dir" : "item-file");
  if (meta.flagged) {
    button.classList.add("item-flagged");
  }
  if (meta.locked) {
    button.classList.add("item-locked");
  }
  if (meta.recoverable) {
    button.classList.add("item-recoverable");
  }
  if (meta.blocked) {
    button.classList.add("item-blocked");
  }
  if (meta.recovered) {
    button.classList.add("item-recovered");
  }
  if (meta.mounted) {
    button.classList.add("item-mounted");
  }
  button.dataset.path = options.path || "";
  button.dataset.kind = type;
  button.dataset.locked = meta.locked ? "true" : "false";
  button.dataset.recoveryState = meta.recoverable ? "recoverable" : (meta.blocked ? "blocked" : "none");
  button.dataset.requiredTag = meta.requiredTag ? String(meta.requiredTag) : "";
  button.dataset.requiredFile = meta.requiredFile ? String(meta.requiredFile) : "";
  button.dataset.draggableRecovery = meta.recoverable ? "true" : "false";
  button.draggable = Boolean(meta.recoverable);

  nameCell.className = "investigation-cell col-name";
  nameCell.textContent = options && options.name ? options.name : "";
  extCell.className = "investigation-cell col-ext";
  extCell.textContent = options && options.ext ? options.ext : "";
  sizeCell.className = "investigation-cell col-size";
  sizeCell.textContent = formatFsSize(meta.size, isDir);
  dateCell.className = "investigation-cell col-date";
  dateCell.textContent = meta.date || "--.--.--";
  timeCell.className = "investigation-cell col-time";
  timeCell.textContent = meta.time || "--:--";
  typeCell.className = "investigation-cell col-type";
  typeCell.textContent = attrText;

  button.appendChild(nameCell);
  button.appendChild(extCell);
  button.appendChild(sizeCell);
  button.appendChild(dateCell);
  button.appendChild(timeCell);
  button.appendChild(typeCell);
  return button;
}

/** 현재 디렉터리 자식 목록을 UI 렌더링용 행 데이터로 변환한다. */
function getFsChildrenRows(cwd, entry) {
  var rows = [];
  var block0Root = BLOCK0_SPEC.rootPath;
  var block0AllFiles = Object.keys(BLOCK0_SPEC.files || {});
  var visibleSet = {};
  var index = 0;

  if (cwd === block0Root && !state.block0Completed) {
    state.block0VisibleFiles.forEach(function markVisible(fileName) {
      visibleSet[fileName] = true;
    });

    index = 0;
    while (index < state.block0VisibleFiles.length) {
      var visibleName = state.block0VisibleFiles[index];
      var visiblePath = normalizePath(cwd + "/" + visibleName);
      var visibleEntry = LOG_FS[visiblePath];
      var visibleType = visibleEntry && visibleEntry.type === "dir" ? "dir" : "file";

      if (visibleName !== "block-1") {
      rows.push({
        name: visibleName,
        path: visiblePath,
        type: visibleType,
        ext: visibleType === "dir" ? "" : getFileExt(visibleName),
        meta: Object.assign({}, LOG_META[visiblePath] || {}, {
          recovered: false,
          attr:
            ((LOG_META[visiblePath] || {}).attr || "RO,LOG") +
            (previewFilePath === visiblePath ? ",OPENED" : ""),
        }),
      });
      }
      index += 1;
    }

    if ((state.block1Started || state.block0MemoryUnlocked) && entry.children.indexOf("block-1") !== -1) {
      rows.unshift({
        name: "block-1",
        path: normalizePath(cwd + "/block-1"),
        type: "dir",
        ext: "",
        meta: Object.assign({}, LOG_META[normalizePath(cwd + "/block-1")] || {}, {
          flagged: !state.block1Started,
          attr: state.block1Started ? ((LOG_META[normalizePath(cwd + "/block-1")] || {}).attr || "DIR,RO") : "DIR,NEXT",
        }),
      });
    }
    return rows;
  }

  var activePrefix = getPuzzlePrefixForPath(cwd);
  var activeSpec = getPuzzleSpec(activePrefix);
  if (activePrefix !== "block0" && cwd === activeSpec.rootPath && state[activePrefix + "Started"]) {
    var activeFiles = Object.keys(activeSpec.files || {});
    state[activePrefix + "VisibleFiles"].forEach(function markSequentialVisible(fileName) {
      visibleSet[fileName] = true;
    });
    index = 0;
    while (index < activeFiles.length) {
      var activeName = activeFiles[index];
      var activePath = activeSpec.files[activeName].path;
      var isUnlocked = Boolean(visibleSet[activeName]);
      rows.push({
        name: activeName,
        path: activePath,
        type: "file",
        ext: getFileExt(activeName),
        meta: Object.assign({}, LOG_META[activePath] || {}, {
          attr:
            "RO," + (isUnlocked ? "UNLOCKED" : "LOCKED") +
            (previewFilePath === activePath ? ",OPENED" : ""),
          locked: !isUnlocked,
          recovered: isUnlocked,
        }),
      });
      index += 1;
    }
    return rows;
  }

  while (index < entry.children.length) {
    var childName = entry.children[index];
    var childPath = normalizePath(cwd + "/" + childName);
    var childEntry = LOG_FS[childPath];
    var type = childEntry && childEntry.type === "dir" ? "dir" : "file";

    rows.push({
      name: childName,
      path: childPath,
      type: type,
      ext: type === "dir" ? "" : getFileExt(childName),
      meta: LOG_META[childPath] || {},
    });

    index += 1;
  }
  // 정렬 대신 "나타난 순서"를 유지한다.
  // 복구/해금 로직이 children 배열에 push하는 순서가 곧 플레이어 체감 순서다.
  return rows;
}

/** 우측 preview buffer 텍스트/경로/라인 캐시를 갱신한다. */
function setInvestigationPreview(text, path, lines) {
  var linkedPrefix = getPuzzlePrefixForPath(path);
  var fileIndex = getPuzzleFileIndex(linkedPrefix);
  var hasLinkedContent = false;
  var nextPath = path || "";
  pinnedInvestigationPreview = null;
  if (String(previewFilePath || "") !== String(nextPath || "")) {
    state.selectedProfileId = "";
  }
  previewFilePath = nextPath;
  previewFileLines = Array.isArray(lines) ? lines.slice() : [];
  hasLinkedContent =
    Boolean(fileIndex[previewFilePath]) &&
    previewFileLines.length > 0 &&
    (text || "") === previewFileLines.join("\n");

  if (hasLinkedContent) {
    renderPreviewBufferWithTagLinks(previewFilePath, previewFileLines);
  } else if (elements.investigationContent) {
    elements.investigationContent.classList.remove("is-structured-preview");
    elements.investigationContent.textContent = text || DEFAULT_PREVIEW_HINT;
  }
}

function renderPinnedInvestigationPreview() {
  var preview = pinnedInvestigationPreview;

  if (!preview || !elements.investigationContent) {
    return false;
  }

  previewFilePath = "";
  previewFileLines = [];
  state.selectedProfileId = "";
  elements.investigationContent.classList.remove("is-structured-preview");
  elements.investigationContent.textContent = preview.text || DEFAULT_PREVIEW_HINT;
  return true;
}

function pinTextPreview(text) {
  pinnedInvestigationPreview = {
    type: "text",
    cwd: normalizePath(state.investigationCwd || ""),
    text: text || DEFAULT_PREVIEW_HINT,
  };
  renderPinnedInvestigationPreview();
}

/** PREVIEW BUFFER 로그 라인을 태그 링크 포함 형태로 렌더링한다. */
function renderPreviewBufferWithTagLinks(path, lines) {
  var prefix = getPuzzlePrefixForPath(path);
  var spec = getPuzzleSpec(prefix);
  renderPreviewBuffer({
    container: elements.investigationContent,
    path: path,
    lines: lines,
    fileSpecByPath: getPuzzleFileIndex(prefix),
    collectedTags: state[prefix + "CollectedTags"],
    evidenceProgressByTag: getEvidenceProgressMap(prefix),
    selectedEvidenceKey: evidenceClassificationSelection && evidenceClassificationSelection.prefix === prefix
      ? evidenceClassificationSelection.key
      : "",
    speakerProfiles: spec && spec.profiles ? spec.profiles : {},
    selectedProfileId: state.selectedProfileId || "",
  });
}

/** 로컬 복구 작업공간 밖으로 이동하려는 경로인지 검사한다. */
function isPathOutsideRecoveryWorkspace(path) {
  var targetPath = normalizePath(path);
  return targetPath.indexOf(BLOCK0_SPEC.rootPath) !== 0;
}

/** 경로 접근 가능 여부와 타입을 검증하고 FS 엔트리를 반환한다. */
function resolveFsTarget(path, options) {
  var opts = options || {};
  var targetPath = normalizePath(path);
  var entry = LOG_FS[targetPath];

  if (opts.guardRecoveryWorkspace && isPathOutsideRecoveryWorkspace(targetPath)) {
    logWarn(opts.blockedMessage || "access blocked");
    return null;
  }
  if (!entry) {
    logWarn((opts.notFoundMessage || "path unavailable") + ": " + buildFtpPath(targetPath));
    return null;
  }
  if (opts.expectedType && entry.type !== opts.expectedType) {
    logWarn((opts.typeMismatchMessage || "invalid type") + ": " + buildFtpPath(targetPath));
    return null;
  }

  return { path: targetPath, entry: entry };
}

/** 파일 열기 가능 조건(존재/타입/블록 잠금)을 검증한다. */
function resolveReadableFile(path) {
  var resolved = resolveFsTarget(path, {
    expectedType: "file",
    notFoundMessage: "cat: file unavailable",
  });
  var fileName = "";
  if (!resolved) {
    return null;
  }

  fileName = resolved.path.split("/").pop() || "";
  if (block0FileByPath[resolved.path] && state.block0VisibleFiles.indexOf(fileName) === -1) {
    logWarn("cat: file locked until prior tag recovery");
    return null;
  }
  var prefix = getPuzzlePrefixForPath(resolved.path);
  if (prefix !== "block0" && getPuzzleFileIndex(prefix)[resolved.path] && state[prefix + "VisibleFiles"].indexOf(fileName) === -1) {
    logWarn("cat: file locked");
    return null;
  }

  return resolved;
}

/** investigation panel 렌더링에 필요한 화면 모델을 계산한다. */
function buildInvestigationPanelViewModel(message) {
  var cwd = state.investigationCwd;
  var entry = LOG_FS[cwd];
  var isStreaming = state.phase === FLOW_PHASE.STREAMING || state.phase === FLOW_PHASE.ENDED;
  var rows = [];

  if (!isStreaming) {
    return {
      mode: "detached",
      pathText: "복구 대기",
      previewText: message || "의뢰를 수락하면 복구를 시작할 수 있습니다.",
    };
  }

  if (!entry || entry.type !== "dir") {
    return {
      mode: "invalid",
      pathText: buildFtpPath(cwd),
      previewText: "[FS] 현재 경로를 렌더링할 수 없습니다.",
    };
  }

  rows = getFsChildrenRows(cwd, entry);
  return {
    mode: "ready",
    pathText: buildFtpPath(cwd),
    rows: rows,
    showParentRow: cwd !== BLOCK0_SPEC.rootPath,
    parentPath: normalizePath(cwd + "/.."),
    previewMessage: message || "",
  };
}

/** 좌측 파일 패널(헤더/목록/경로)을 현재 cwd 기준으로 재렌더링한다. */
function renderInvestigationPanel(message) {
  var vm = null;
  var index = 0;
  var previewParentPath = "";
  var shouldPreservePreview = false;

  if (!elements.investigationList || !elements.investigationPath || !elements.investigationContent) {
    return;
  }

  vm = buildInvestigationPanelViewModel(message);
  elements.investigationPath.textContent = vm.pathText;
  elements.investigationList.innerHTML = "";

  if (vm.mode !== "ready") {
    setInvestigationPreview(vm.previewText, "", []);
    return;
  }

  if (vm.showParentRow) {
    elements.investigationList.appendChild(
      buildInvestigationRowButton({
        name: "..",
        path: vm.parentPath,
        type: "dir",
        ext: "",
        meta: { date: "--.--.--", time: "--:--", attr: "DIR" },
      })
    );
  }

  while (index < vm.rows.length) {
    elements.investigationList.appendChild(buildInvestigationRowButton(vm.rows[index]));
    index += 1;
  }

  previewParentPath = previewFilePath ? normalizePath(previewFilePath + "/..") : "";
  shouldPreservePreview =
    Boolean(previewFilePath) &&
    previewFileLines.length > 0 &&
    previewParentPath === normalizePath(state.investigationCwd || "");
  if (shouldPreservePreview) {
    setInvestigationPreview(previewFileLines.join("\n"), previewFilePath, previewFileLines);
    return;
  }
  if (pinnedInvestigationPreview && pinnedInvestigationPreview.cwd === normalizePath(state.investigationCwd || "")) {
    renderPinnedInvestigationPreview();
    return;
  }
  setInvestigationPreview(DEFAULT_PREVIEW_HINT, "", []);
}

/** 리스트 항목 선택/로딩/열림 상태 클래스를 초기화한다. */
function clearInvestigationRowStates() {
  if (!elements.investigationList) {
    return;
  }

  var rows = elements.investigationList.querySelectorAll(".investigation-item");
  var index = 0;
  while (index < rows.length) {
    rows[index].classList.remove("is-selected", "is-loading", "is-opened");
    index += 1;
  }
}

/** 클릭된 항목에 로딩 상태를 표시한다. */
function markInvestigationRowLoading(rowButton, loading) {
  if (!rowButton || !rowButton.classList) {
    return;
  }

  clearInvestigationRowStates();
  rowButton.classList.add("is-selected");
  rowButton.classList.toggle("is-loading", Boolean(loading));
}

/** 지정 path에 대응되는 행을 opened 상태로 마킹한다. */
function markInvestigationRowOpenedByPath(path) {
  if (!elements.investigationList) {
    return;
  }

  var selector = '.investigation-item[data-path="' + normalizePath(path) + '"]';
  var rowButton = elements.investigationList.querySelector(selector);
  if (!rowButton) {
    return;
  }

  clearInvestigationRowStates();
  rowButton.classList.add("is-selected", "is-opened");
}

/** 파일 패널 항목 클릭 처리(dir -> cd, file -> cat). */
function handleInvestigationItemClick(clickEvent) {
  if (state.phase !== FLOW_PHASE.STREAMING) {
    return;
  }

  var target = clickEvent.target ? clickEvent.target.closest(".investigation-item") : null;
  if (!target || !target.dataset || !target.dataset.path) {
    return;
  }
  if (investigationReadOnlyLock) {
    markInvestigationRowLoading(target, false);
    return;
  }

  var path = target.dataset.path;
  var kind = target.dataset.kind || "";
  var isLocked = target.dataset.locked === "true";
  if (isLocked) {
    markInvestigationRowLoading(target, false);
    logWarn("잠금 상태: 아직 열 수 없는 파일입니다.");
    return;
  }
  markInvestigationRowLoading(target, kind === "file");

  if (kind === "dir") {
    var targetPrefix = getPuzzlePrefixForPath(path);
    var targetSpec = getPuzzleSpec(targetPrefix);
    if (targetPrefix !== "block0" && normalizePath(path) === targetSpec.rootPath && !state[targetPrefix + "Started"]) {
      startSequentialBlock(targetPrefix);
      return;
    }
    changeDirectory(path);
    return;
  }

  if (kind === "file") {
    readFile(path);
  }
}

function handleInvestigationItemDragStart(dragEvent) {
  if (dragEvent.preventDefault) {
    dragEvent.preventDefault();
  }
}

function handleInvestigationItemDragEnd() {
  return;
}

/** ls 구현: 디렉터리 내용을 터미널에 출력하고 패널을 갱신한다. */
function listFs(path) {
  var resolved = resolveFsTarget(path, {
    guardRecoveryWorkspace: true,
    blockedMessage: "access denied outside local recovery workspace",
    expectedType: "dir",
    notFoundMessage: "path unavailable",
    typeMismatchMessage: "not a directory",
  });
  var targetPath = "";
  var entry = null;
  var index = 0;
  if (!resolved) {
    return;
  }

  targetPath = resolved.path;
  entry = resolved.entry;
  logSystem("ls -> " + buildFtpPath(targetPath));
  while (index < entry.children.length) {
    logInfo("  " + entry.children[index]);
    index += 1;
  }

  renderInvestigationPanel();
}

/** cd 구현: cwd를 변경하고 pathbar/패널을 동기화한다. */
function changeDirectory(path) {
  var resolved = resolveFsTarget(path, {
    guardRecoveryWorkspace: true,
    blockedMessage: "cd blocked: local session is locked to /복구됨",
    expectedType: "dir",
    notFoundMessage: "cd: no such directory",
    typeMismatchMessage: "cd: no such directory",
  });
  if (!resolved) {
    return;
  }

  setInvestigationCwdState(state, resolved.path);
  logSystem("cwd -> " + buildFtpPath(state.investigationCwd));
  setTerminalPathbar(resolved.path);
  renderInvestigationPanel();
  clearInvestigationRowStates();
}

/**
 * cat 전송 연출.
 * 진행률/속도를 표시한 뒤 완료 콜백에서 preview buffer를 갱신한다.
 */
function startRemoteFileTransfer(targetPath, entry, done) {
  var body = entry && Array.isArray(entry.content) ? entry.content.join("\n") : "";
  var meta = LOG_META[targetPath] || {};
  var totalBytes = Number(meta.size || 0);
  var total = totalBytes > 0 ? totalBytes : Math.max(512, body.length * 3);
  var ticks = 10;
  var step = 0;
  var jobId = fileTransferJob + 1;
  var shouldAnimate = !fileTransferIntroPlayed;

  fileTransferJob = jobId;
  fileTransferIntroPlayed = true;
  emitStateEvent(RUNTIME_TRANSITION_EVENT.TRANSFER_STARTED, null, {
    targetPath: targetPath,
    totalBytes: total,
    jobId: jobId,
  });

  if (!shouldAnimate) {
    emitStateEvent(RUNTIME_TRANSITION_EVENT.TRANSFER_TICK, null, {
      targetPath: targetPath,
      jobId: jobId,
      percent: 100,
      downloaded: total,
      speedKbPerSec: 0,
    });
    emitStateEvent(RUNTIME_TRANSITION_EVENT.TRANSFER_COMPLETED, null, {
      targetPath: targetPath,
      totalBytes: total,
      jobId: jobId,
    });
    if (typeof done === "function") {
      done();
    }
    return;
  }

  setTerminalPathbar(targetPath, "preview");
  setInvestigationPreview(
    getFileNameFromPath(targetPath) + "\n기록을 여는 중…",
    "",
    []
  );
  function tick() {
    var downloaded = 0;
    var percent = 0;
    var speed = 0;

    if (fileTransferJob !== jobId) {
      return;
    }

    step += 1;
    downloaded = Math.min(total, Math.floor((total * step) / ticks));
    percent = Math.floor((downloaded / total) * 100);
    speed = getSimulationRandomInt(72, 155);
    emitStateEvent(RUNTIME_TRANSITION_EVENT.TRANSFER_TICK, null, {
      targetPath: targetPath,
      jobId: jobId,
      percent: percent,
      downloaded: downloaded,
      speedKbPerSec: speed,
    });

    if (elements.investigationContent) {
      elements.investigationContent.textContent =
        getFileNameFromPath(targetPath) + "\n" +
        buildLoadingGauge(Math.min(step, ticks), ticks) + " " + percent + "%";
    }

    if (step >= ticks) {
      emitStateEvent(RUNTIME_TRANSITION_EVENT.TRANSFER_COMPLETED, null, {
        targetPath: targetPath,
        totalBytes: total,
        jobId: jobId,
      });
      if (typeof done === "function") {
        done();
      }
      return;
    }

    scheduleRuntimeTimeout(tick, getSimulationRandomInt(90, 169), "file-transfer-tick");
  }

  scheduleRuntimeTimeout(tick, 120, "file-transfer-start");
}

/** cat 공통 파일 로드: 경로 검증 후 전송 연출 시작. */
function readFile(path) {
  var resolved = resolveReadableFile(path);
  if (!resolved) {
    return;
  }

  var targetPath = resolved.path;
  var entry = resolved.entry;
  startRemoteFileTransfer(targetPath, entry, function onTransferComplete() {
    setTerminalPathbar(targetPath, "preview");
    setInvestigationPreview(entry.content.join("\n"), targetPath, entry.content);
    setBlock0ContextFile(targetPath);
    renderBlock0Panel();
    markInvestigationRowOpenedByPath(targetPath);
    onBlock0FileOpened(targetPath);
    onBlock1FileOpened(targetPath);
  });
}

// ----- 복구 블록 0 -----

/** 플레이어 활동 발생 시 idle 힌트 타이머를 갱신한다. */
function touchBlock0Activity() {
  touchPuzzleActivity("block0");
}

/** 블록 0 패널 상태(무결성/태그 수/슬롯/기억카드)를 렌더링한다. */
function buildBlock0PanelViewModel() {
  var prefix = getActivePuzzlePrefix();
  var spec = getPuzzleSpec(prefix);
  var solvedAnswers = state[prefix + "SolvedAnswers"];
  var collectedTags = state[prefix + "CollectedTags"];
  var batchStatus = prefix === "block0" ? getBlock0BatchStatus() : null;
  var fusionSuggestedOperators = getFusionSuggestedOperators();
  var fusionSuggestedTags = getFusionSuggestedTags();
  var fusionAssistRule = getCurrentFusionAssistRule(prefix, spec);
  var fusionExpectedOperator = fusionAssistRule ? getFusionRuleOperator(fusionAssistRule) : "";
  var fusionAssist = getPuzzleAssistState(prefix);
  var pendingEvidenceTags = getPendingEvidenceTags(prefix);
  var classifier = getEvidenceClassifierView(prefix);
  var fusionSlots = block0FusionDraft.expectedTypes.map(function toSlot(expectedType, idx) {
    return {
      index: idx,
      expectedType: expectedType,
      value: block0FusionDraft.args[idx] || "",
      expecting: !block0FusionDraft.args[idx],
      mismatch: Boolean(block0FusionDraft.argMismatch[idx]),
    };
  });
  var tags = collectedTags.map(function toTagView(tag, tagIndex) {
    var type = getTagVisualType(tag, TAG_CATEGORY_MAP);
    var signature = getFusionSignatureForTag(tag);
    var projection = getShapeProjectionDescriptor(tag, type, Array.isArray(signature) ? signature.length : 0);
    var isSuggested = fusionSuggestedTags.indexOf(tag) !== -1;
    var isSuggestedOperator = fusionSuggestedOperators.indexOf(tag) !== -1;
    return {
      tag: tag,
      gloss: getTagPlayerGloss(tag),
      index: tagIndex,
      type: type,
      signature: Array.isArray(signature) ? signature : [],
      projection: projection,
      selected: tag === block0SelectedTag,
      isAssistOperator: isSuggestedOperator,
      isFusionNeeded: fusionAssist.level >= 3 && Boolean(block0FusionDraft.operator) && isSuggested,
      isFusionDim: fusionAssist.level >= 3 && Boolean(block0FusionDraft.operator) && !isSuggested && !isSuggestedOperator,
      isNewlyActivated: recentlyActivatedTagByPrefix[prefix] === tag,
    };
  });
  pendingEvidenceTags.forEach(function appendPendingEvidence(tag) {
    var progress = getEvidenceProgress(prefix, tag);
    tags.push({
      tag: tag,
      evidenceCount: progress.count,
      evidenceRequired: progress.required,
      evidenceRemaining: progress.remaining,
      isPending: true,
      index: -1,
      type: "evidence",
      signature: [],
      selected: false,
      isAssistOperator: false,
      isFusionNeeded: false,
      isFusionDim: false,
    });
  });
  var isBlock0 = prefix === "block0";
  var action = buildWorkbenchActionViewModel(prefix);
  var fusionInference = buildFusionInferenceView(spec, block0FusionDraft.operator, collectedTags, block0FusionDraft.args);
  var previewSpec = (isBlock0 && previewFilePath && block0FileByPath[previewFilePath]) ? block0FileByPath[previewFilePath] : null;
  var profiles = (spec && spec.profiles) || {};
  var participantIds = previewSpec && Array.isArray(previewSpec.participants) ? previewSpec.participants : [];
  var selectedProfile = participantIds.indexOf(state.selectedProfileId) !== -1 ? profiles[state.selectedProfileId] || null : null;
  var hasCompositeTag = collectedTags.some(function hasCompositeRelation(tag) {
    return getTagHead(tag) !== String(tag || "");
  });
  var hasSolvedRelation = Array.isArray(solvedAnswers) && solvedAnswers.length > 0;
  var workflowStep = state[prefix + "Completed"]
    ? 3
    : ((block0FusionDraft.operator || hasCompositeTag || hasSolvedRelation) ? 3 : (collectedTags.length > 0 ? 2 : 1));
  var toolInstruction = classifier.active
    ? "찾은 구절이 가리키는 개념을 선택하세요."
    : collectedTags.length === 0 && pendingEvidenceTags.length > 0
    ? "보관한 개념 후보와 같은 뜻의 기록을 더 찾아 확정하세요."
    : block0FusionDraft.operator
    ? (fusionAssist.level >= 3
      ? "도움 표시된 단면을 빈 연결점에 놓으세요."
      : "관계의 뜻에 맞는 단면을 빈 연결점에 놓으세요.")
    : (hasCompositeTag
      ? "완성한 관계를 문서의 빈칸에 놓으세요."
      : "단면을 시작 칸에 놓으면 필요한 연결점이 열립니다.");
  return {
    integrity: state[prefix + "Integrity"],
    workflowStep: workflowStep,
    normalizedTagCount: collectedTags.length,
    pendingEvidenceConceptCount: pendingEvidenceTags.length,
    pendingEvidenceTag: pendingEvidenceTags[0] || "",
    pendingEvidenceProgress: pendingEvidenceTags.length > 0 ? getEvidenceProgress(prefix, pendingEvidenceTags[0]) : null,
    classifier: classifier,
    toolInstruction: toolInstruction,
    action: action,
    tags: tags,
    clauseTitle: isBlock0 ? "" : (((spec.clause || {}).title || spec.title || "field state")),
    clauseTargetBadge: isBlock0 ? "SEVEN-SECOND-RELATION-TRACE" : "누적 상태 복구",
    clauseFileName: isBlock0 ? "section-0 active" : (getPuzzleCurrentRecoveryFile(prefix) ? getFileNameFromPath(getPuzzleCurrentRecoveryFile(prefix)) : ""),
    clauseVisible: state[prefix + "ClauseVisible"],
    clauseGoalReady: isBlock0
      ? Boolean(batchStatus && batchStatus.allFilled && batchStatus.allCorrect)
      : Boolean(getPuzzleCurrentQuestion(prefix) && state[prefix + "PurposeValue"] === String((getPuzzleCurrentQuestion(prefix) || {}).answer || "")),
    clauseCompleted: state[prefix + "Completed"],
    batchSlots: isBlock0 && batchStatus ? batchStatus.slotViews.map(function toBatchSlot(slotView) {
      var presentation = getBlock0PatchTargetPresentation(slotView.question);
      var formulaParts = parsePromptFormulaParts(slotView.question);
      return {
        slotKey: slotView.slotKey,
        fieldName: presentation.fieldName,
        statusText: presentation.statusText,
        valueText: presentation.valueText,
        formulaParts: formulaParts,
        currentValue: slotView.currentValue,
        filled: slotView.filled,
        match: slotView.match,
        mismatch: slotView.mismatch,
      };
    }) : (function buildSequentialSlots() {
      var questions = getPuzzleQuestions(prefix);
      var currentIndex = Number(state[prefix + "QuestionIndex"] || 0);
      var currentPurpose = String(state[prefix + "PurposeValue"] || "");
      var safeSolvedAnswers = Array.isArray(solvedAnswers) ? solvedAnswers : [];
      return questions.map(function toSequentialSlot(question, questionIndex) {
        var presentation = getBlock0PatchTargetPresentation(question);
        var expectedValue = String(question.answer || "");
        var isResolved = questionIndex < currentIndex;
        var isActive = questionIndex === currentIndex;
        var currentValue = isResolved
          ? String(safeSolvedAnswers[questionIndex] || expectedValue)
          : (isActive ? currentPurpose : "");
        return {
          slotKey: "sequential-" + questionIndex,
          fieldName: presentation.fieldName,
          statusText: presentation.statusText,
          valueText: presentation.valueText,
          formulaParts: parsePromptFormulaParts(question),
          currentValue: currentValue,
          filled: Boolean(currentValue),
          match: Boolean(currentValue) && currentValue === expectedValue,
          mismatch: isActive && Boolean(currentValue) && currentValue !== expectedValue,
          locked: !isActive,
          stage: isResolved ? "resolved" : (isActive ? "active" : "pending"),
          stageLabel: isResolved ? "복구됨" : (isActive ? "현재 복구" : "선행 복구 필요"),
        };
      });
    })(),
    fusion: {
      operator: block0FusionDraft.operator,
      operatorMismatch: Boolean(block0FusionDraft.operatorMismatch),
      slots: fusionSlots,
      active: Boolean(block0FusionDraft.operator),
      inference: fusionInference,
      assistLevel: fusionAssist.level,
      assistFiles: fusionAssist.level >= 1 ? getFusionAssistSourceFiles(spec, block0FusionDraft.operator) : [],
      hasSuggestedOperator: fusionSuggestedOperators.length > 0 || Boolean(fusionExpectedOperator && fusionExpectedOperator === block0FusionDraft.operator),
      hasSuggestedArgs: fusionSuggestedTags.length > 0,
    },
    profile: selectedProfile,
  };
}

function renderProfileCardHtml(profile) {
  if (!profile) {
    return "";
  }
  return (
    '<div class="block0-profile-card">' +
    '<div class="profile-card-head">' +
    '<div class="profile-card-name">' + String(profile.name || "") + "</div>" +
    "</div>" +
    '<div class="profile-card-grid">' +
    '<div class="profile-card-key">역할</div><div class="profile-card-value">' + String(profile.role || "") + "</div>" +
    '<div class="profile-card-key">전공</div><div class="profile-card-value">' + String(profile.field || "") + "</div>" +
    '<div class="profile-card-key">생년월일</div><div class="profile-card-value">' + String(profile.birthdate || "") + "</div>" +
    "</div>" +
    "</div>"
  );
}

function renderReadableLogicHtml(options) {
  var safeOptions = options || {};
  var conditions = Array.isArray(safeOptions.conditions) ? safeOptions.conditions.filter(Boolean) : [];
  var rows = Array.isArray(safeOptions.rows) && safeOptions.rows.length > 0
    ? safeOptions.rows.filter(function hasReadableRow(row) { return row && row.value; })
    : conditions.map(function conditionToReadableRow(condition, index) {
      return {
        label: conditions.length > 1 ? "확인된 전제 " + (index + 1) : "확인된 전제",
        value: condition,
        note: "",
        role: "premise",
      };
    });
  var titleHtml = safeOptions.fieldLabel
    ? '<div class="block0-readable-logic-title">' + escapeChapterInterpretationText(safeOptions.fieldLabel) + "</div>"
    : "";
  var questionHtml = safeOptions.questionText
    ? '<p class="block0-readable-question">' + escapeChapterInterpretationText(safeOptions.questionText) + "</p>"
    : "";
  var rowsHtml = rows.map(function renderReadableRow(row) {
    var roleClass = row.role === "premise" ? " is-premise" : (row.role === "subject" ? " is-subject" : " is-context");
    var noteHtml = row.note
      ? '<span class="block0-readable-note">' + escapeChapterInterpretationText(row.note) + "</span>"
      : "";
    return (
      '<div class="block0-readable-row block0-readable-condition' + roleClass + '">' +
      '<span class="block0-readable-label">[' + escapeChapterInterpretationText(row.label) + "]</span>" +
      '<span class="block0-readable-value">' + escapeChapterInterpretationText(row.value) + noteHtml + "</span>" +
      "</div>"
    );
  }).join("");
  var premiseCount = rows.filter(function isPremiseRow(row) { return row.role === "premise"; }).length;
  var connectorText = String(safeOptions.connector || "").trim() || (premiseCount > 1 ? "공동 도출" : "도출");
  var resultLabel = String(safeOptions.resultLabel || "도출 관계").trim();
  if (safeOptions.compact) {
    var compactConditionsHtml = rows.map(function renderCompactCondition(row) {
      var noteHtml = row.note
        ? '<span class="block0-readable-note">' + escapeChapterInterpretationText(row.note) + "</span>"
        : "";
      return '<span class="block0-readable-compact-value">' + escapeChapterInterpretationText(row.value) + noteHtml + "</span>";
    }).join('<span class="block0-readable-join" aria-hidden="true">+</span>');
    var accessibleLabel = rows.map(function describeCompactCondition(row) {
      return String(row.label || "조건") + " " + String(row.value || "");
    }).join(", ") + ", " + connectorText + ", " + resultLabel;
    return (
      '<div class="block0-readable-logic is-compact" aria-label="' + escapeChapterInterpretationText(accessibleLabel) + '">' +
      titleHtml + questionHtml +
      '<div class="block0-readable-compact-inputs">' + compactConditionsHtml + "</div>" +
      '<span class="block0-readable-arrow" aria-hidden="true">→</span>' +
      '<div class="block0-readable-result-value">' + String(safeOptions.resultHtml || "") + "</div>" +
      "</div>"
    );
  }
  return (
    '<div class="block0-readable-logic' + (safeOptions.compact ? " is-compact" : "") + '">' +
    titleHtml + questionHtml +
    '<div class="block0-readable-conditions">' + rowsHtml + "</div>" +
    '<div class="block0-readable-connector">' + escapeChapterInterpretationText(connectorText) + "</div>" +
    '<div class="block0-readable-result">' +
    '<span class="block0-readable-label">[' + escapeChapterInterpretationText(resultLabel) + "]</span>" +
    '<div class="block0-readable-result-value">' + String(safeOptions.resultHtml || "") + "</div>" +
    "</div>" +
    "</div>"
  );
}

function renderShapeProjectionGlyph(projection) {
  var safeProjection = projection || { key: "node", label: "개체 결절", modifiers: [] };
  var modifierClasses = (Array.isArray(safeProjection.modifiers) ? safeProjection.modifiers : []).map(function toModifierClass(modifier) {
    return " is-" + modifier;
  }).join("");
  return (
    '<span class="shape-projection shape-projection-kind-' + safeProjection.key + modifierClasses + '" aria-hidden="true">' +
    '<span class="shape-projection-boundary"></span>' +
    '<span class="shape-projection-edge"></span>' +
    '<span class="shape-projection-node shape-projection-node-a"></span>' +
    '<span class="shape-projection-node shape-projection-node-b"></span>' +
    '<span class="shape-projection-barrier"></span>' +
    '<span class="shape-projection-observer"></span>' +
    "</span>"
  );
}

function renderBlock0BatchSlotHtml(slotView) {
  var slotClasses = "block0-tag-slot block0-slot clause-value";
  var formulaParts = slotView.formulaParts;
  var fieldClasses = "block0-clause-field";
  var lockedAttribute = slotView.locked ? ' data-slot-locked="true" disabled aria-disabled="true"' : ' data-slot-locked="false"';
  var guideAttribute = !slotView.filled && !slotView.locked
    ? ' aria-label="빈칸. 눌러서 찾아볼 기록 보기" title="눌러서 찾아볼 기록 보기"'
    : "";
  var stageHtml = slotView.stageLabel
    ? '<div class="block0-clause-field-stage">' + escapeChapterInterpretationText(slotView.stageLabel) + "</div>"
    : "";
  if (slotView.stage) {
    fieldClasses += " is-" + slotView.stage;
  }
  if (slotView.filled) {
    slotClasses += " filled";
  } else {
    slotClasses += " expecting";
  }
  if (slotView.mismatch) {
    slotClasses += " mismatch";
  }
  if (slotView.locked) {
    slotClasses += " locked";
  }
  if (formulaParts && (formulaParts.kind === "conditions" || formulaParts.kind === "roles")) {
    var readableResultButtonHtml = (
      '<button type="button" class="' + slotClasses + '" data-slot-key="' + slotView.slotKey + '"' + lockedAttribute + guideAttribute + '>' +
      (slotView.currentValue ? "[" + slotView.currentValue + "]" : "[       ]") +
      "</button>"
    );
    return (
      '<div class="' + fieldClasses + ' readable-logic" data-slot-key="' + slotView.slotKey + '">' +
      stageHtml +
      renderReadableLogicHtml({
        fieldLabel: formulaParts.fieldLabel,
        questionText: formulaParts.questionText,
        conditions: formulaParts.conditions,
        rows: formulaParts.rows,
        connector: formulaParts.connector,
        resultLabel: formulaParts.resultLabel,
        resultHtml: readableResultButtonHtml,
      }) +
      "</div>"
    );
  }
  if (formulaParts) {
    return (
      '<div class="' + fieldClasses + ' equation" data-slot-key="' + slotView.slotKey + '">' +
      stageHtml +
      '<div class="block0-clause-equation">' +
      '<span class="block0-clause-equation-prefix">' + escapeChapterInterpretationText(formulaParts.prefix) + "</span>" +
      '<button type="button" class="' + slotClasses + '" data-slot-key="' + slotView.slotKey + '"' + lockedAttribute + guideAttribute + '>' +
      (slotView.currentValue ? "[" + slotView.currentValue + "]" : "[       ]") +
      "</button>" +
      (formulaParts.suffix ? '<span class="block0-clause-equation-suffix">' + escapeChapterInterpretationText(formulaParts.suffix) + "</span>" : "") +
      "</div>" +
      "</div>"
    );
  }
  return (
    '<div class="' + fieldClasses + '" data-slot-key="' + slotView.slotKey + '">' +
    stageHtml +
    '<div class="block0-clause-field-head">' +
    '<span class="block0-clause-field-title">' + slotView.fieldName + "</span>" +
    '<span class="block0-clause-field-state">' + slotView.statusText + "</span>" +
    "</div>" +
    '<div class="block0-clause-field-value-label">' + slotView.valueText + "</div>" +
    '<button type="button" class="' + slotClasses + '" data-slot-key="' + slotView.slotKey + '"' + lockedAttribute + guideAttribute + '>' +
    (slotView.currentValue ? "[" + slotView.currentValue + "]" : "[값 누락]") +
    "</button>" +
    "</div>"
  );
}

function escapeChapterInterpretationText(value) {
  return String(value || "").replace(/[&<>"']/g, function replaceUnsafeCharacter(character) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;",
    }[character];
  });
}

function renderWorldObserverNoteHtml(prefix) {
  var note = WORLD_OBSERVER_NOTES[prefix];
  if (!note) {
    return "";
  }
  var paragraphs = Array.isArray(note.paragraphs) ? note.paragraphs : [];
  var paragraphHtml = paragraphs.map(function renderWorldNoteParagraph(paragraph) {
    return '<p class="world-observer-note-paragraph">' + escapeChapterInterpretationText(paragraph) + "</p>";
  }).join("");
  var annotationHtml = note.annotation
    ? '<p class="world-observer-note-annotation">' + escapeChapterInterpretationText(note.annotation) + "</p>"
    : "";
  var caseUpdateHtml = note.caseUpdate
    ? '<span class="world-observer-note-summary-update">' + escapeChapterInterpretationText(note.caseUpdate) + "</span>"
    : "";

  return (
    '<details class="world-observer-note" aria-label="연속성 감사관의 비공개 관측 일지">' +
    '<div class="world-observer-note-rule" aria-hidden="true"></div>' +
    '<summary class="world-observer-note-summary">' +
    '<span class="world-observer-note-summary-copy">' +
    '<span class="world-observer-note-kicker">' + escapeChapterInterpretationText(note.sequence) + " · PRIVATE NOTE</span>" +
    '<strong class="world-observer-note-summary-title">' + escapeChapterInterpretationText(note.title) + "</strong>" +
    caseUpdateHtml +
    "</span>" +
    "</summary>" +
    '<div class="world-observer-note-content">' +
    '<div class="world-observer-note-head">' +
    '<span class="world-observer-note-sequence">' + escapeChapterInterpretationText(note.sequence) + "</span>" +
    "</div>" +
    '<div class="world-observer-note-meta">' +
    '<span>' + escapeChapterInterpretationText(note.date) + "</span>" +
    '<span>' + escapeChapterInterpretationText(note.source) + "</span>" +
    "</div>" +
    '<div class="world-observer-note-body">' + paragraphHtml + "</div>" +
    annotationHtml +
    "</div>" +
    "</details>"
  );
}

function renderShapeLayerTraceHtml(prefix) {
  var projection = getShapeLayerProjection(prefix);
  var completedByPrefix = {};
  var progress = null;
  var currentLayers = projection && Array.isArray(projection.layers) ? projection.layers : [];
  var layerHtml = "";
  var layer = 1;

  ["block0", "block1", "block2", "block3", "block4", "block5"].forEach(function readCompletionState(blockPrefix) {
    completedByPrefix[blockPrefix] = Boolean(state[blockPrefix + "Completed"]);
  });
  progress = getObservedShapeLayerProgress(completedByPrefix);

  while (layer <= 7) {
    var layerClasses = "shape-layer-trace-cell";
    if (progress.layers.indexOf(layer) !== -1) {
      layerClasses += " is-observed";
    }
    if (currentLayers.indexOf(layer) !== -1) {
      layerClasses += " is-current";
    }
    if (layer === 7) {
      layerClasses += " is-open";
    }
    layerHtml += '<span class="' + layerClasses + '"><span class="shape-layer-trace-index">L' + layer + "</span></span>";
    layer += 1;
  }

  return (
    '<div class="shape-layer-trace" aria-label="국소 관측 좌표 ' + (progress.entryAligned ? '정렬됨' : '미정렬') +
      ', 형상층 ' + progress.observedCount + '/7 관측">' +
    '<span class="shape-layer-entry' + (progress.entryAligned ? ' is-aligned' : '') + '">ENTRY</span>' +
    '<span class="shape-layer-trace-rail">' + layerHtml + "</span>" +
    '<span class="shape-layer-trace-caption">' +
      escapeChapterInterpretationText(projection ? projection.interval + " · " + projection.label : "관계 상태") +
    "</span>" +
    "</div>"
  );
}

function renderChapterInterpretationHtml(prefix, spec, options) {
  var clause = (spec && spec.clause) || {};
  var interpretation = clause.interpretation || {};
  var paragraphs = Array.isArray(interpretation.paragraphs) ? interpretation.paragraphs : [];
  var outputText = Array.isArray(clause.outputText) ? clause.outputText : [];
  var chapterNumber = getSequentialBlockNumber(prefix);
  var shapeProjection = getShapeLayerProjection(prefix);
  var showFullDocumentButton = Boolean(options && options.showFullDocumentButton);
  var nextBlockPrefix = getNextRecoveryBlockPrefix(prefix);
  var title = interpretation.title || (spec && spec.title) || "복원된 챕터";
  var paragraphHtml = paragraphs.map(function renderInterpretationParagraph(paragraph) {
    return '<p class="chapter-interpretation-paragraph">' + escapeChapterInterpretationText(paragraph) + "</p>";
  }).join("");
  var conclusionHtml = interpretation.conclusion
    ? '<p class="chapter-interpretation-conclusion">' + escapeChapterInterpretationText(interpretation.conclusion) + "</p>"
    : "";
  var logicHtml = outputText.map(function renderRestoredLogic(line) {
    return '<div class="chapter-interpretation-logic-line">' + escapeChapterInterpretationText(formatPlayerFacingLogicText(line)) + "</div>";
  }).join("");
  var fullDocumentButtonHtml = showFullDocumentButton
    ? (nextBlockPrefix
      ? '<button type="button" class="chapter-interpretation-document-button" id="block0-manuscript-open" data-next-block="' +
        nextBlockPrefix + '">다음 복구 흔적 찾기</button>'
      : '<button type="button" class="chapter-interpretation-document-button" id="block0-manuscript-open">복원된 전문 보기</button>')
    : "";
  var worldNoteHtml = renderWorldObserverNoteHtml(prefix);
  var shapeLayerTraceHtml = renderShapeLayerTraceHtml(prefix);
  var statusText = shapeProjection
    ? shapeProjection.statusText
    : "SEVEN-SECOND-RELATION-TRACE · ENTRY " + chapterNumber;
  var leadText = shapeProjection
    ? shapeProjection.lead
    : "복원된 명제가 손상된 전문의 다음 문장을 되돌렸다.";

  return (
    '<section class="chapter-interpretation" aria-label="복원 기록 완료">' +
    '<div class="chapter-interpretation-header">' +
    '<div class="chapter-interpretation-status"><span class="chapter-interpretation-dot" aria-hidden="true"></span>' +
    escapeChapterInterpretationText(statusText) + "</div>" +
    '<h2 class="chapter-interpretation-title">' + escapeChapterInterpretationText(title) + "</h2>" +
    '<p class="chapter-interpretation-lead">' + escapeChapterInterpretationText(leadText) + "</p>" +
    shapeLayerTraceHtml +
    "</div>" +
    '<div class="chapter-interpretation-body">' + paragraphHtml + conclusionHtml + "</div>" +
    worldNoteHtml +
    '<details class="chapter-interpretation-logic">' +
    '<summary>인간 가독 투영 보기</summary>' +
    '<div class="chapter-interpretation-logic-body">' + logicHtml + "</div>" +
    "</details>" +
    (fullDocumentButtonHtml ? '<div class="chapter-interpretation-actions">' + fullDocumentButtonHtml + "</div>" : "") +
    "</section>"
  );
}

function getFinalOutputMemorySpec(spec) {
  var memory = (spec && spec.memory) || {};
  return {
    title: String(memory.title || "FINAL OUTPUT"),
    fileName: String(memory.fileName || "HYRESIS_FINAL_OUTPUT.log"),
    mimeType: String(memory.mimeType || "text/plain;charset=utf-8"),
    lines: Array.isArray(memory.lines) ? memory.lines.map(function toFinalOutputLine(line) {
      return String(line || "");
    }) : [],
  };
}

function buildFinalOutputPayload(spec) {
  return getFinalOutputMemorySpec(spec).lines.join("\r\n");
}

function renderFinalOutputDocumentHtml(output) {
  var lines = Array.isArray(output && output.lines) ? output.lines : [];
  var finalStatementIndex = lines.length - 3;
  var lineHtml = lines.map(function renderFinalOutputLine(line, index) {
    var value = String(line || "");
    var lineClass = "final-output-line";
    if (!value) {
      lineClass += " is-blank";
    } else if (index === finalStatementIndex) {
      lineClass += " is-final-statement";
    } else if (/^\[[^\]]+\]$/.test(value)) {
      lineClass += " is-marker";
    } else if (/^[a-z_]+=/.test(value)) {
      lineClass += " is-metadata";
    }
    return (
      '<span class="' + lineClass + '">' +
      (value ? escapeChapterInterpretationText(value) : "&nbsp;") +
      "</span>"
    );
  }).join("");

  return (
    '<div class="final-output-document" role="document" aria-label="' +
    escapeChapterInterpretationText(String((output && output.fileName) || "FINAL OUTPUT")) +
    ' 전문">' +
    '<div class="final-output-document-body">' + lineHtml + "</div>" +
    "</div>"
  );
}

function getFinalChainFragmentById(fragmentId) {
  var id = String(fragmentId || "");
  return FINAL_CHAIN_SPEC.fragments.find(function findFragment(fragment) {
    return fragment.id === id;
  }) || null;
}

function ensureFinalChainRuntimeState() {
  var expectedLength = FINAL_CHAIN_SPEC.expectedOrder.length;
  if (!Array.isArray(state.finalChainOrder) || state.finalChainOrder.length !== expectedLength) {
    state.finalChainOrder = createEmptyFinalChainOrder(expectedLength);
  }
  state.finalChainSelectedFragmentId = String(state.finalChainSelectedFragmentId || "");
  state.finalChainAssistLevel = Math.max(0, Math.min(3, Number(state.finalChainAssistLevel || 0)));
  state.finalChainAttempts = Math.max(0, Number(state.finalChainAttempts || 0));
  return state.finalChainOrder;
}

function getFinalChainNextExpectedId() {
  var order = ensureFinalChainRuntimeState();
  var index = 0;
  while (index < FINAL_CHAIN_SPEC.expectedOrder.length) {
    if (order[index] !== FINAL_CHAIN_SPEC.expectedOrder[index]) {
      return FINAL_CHAIN_SPEC.expectedOrder[index];
    }
    index += 1;
  }
  return "";
}

function renderFinalChainHtml() {
  var order = ensureFinalChainRuntimeState();
  var completed = Boolean(state.finalChainCompleted);
  var filled = isFinalChainFilled(order, FINAL_CHAIN_SPEC.expectedOrder.length);
  var selectedId = String(state.finalChainSelectedFragmentId || "");
  var assistLevel = Number(state.finalChainAssistLevel || 0);
  var placedIds = order.filter(Boolean);
  var nextExpectedId = assistLevel >= 3 ? getFinalChainNextExpectedId() : "";
  var slotsHtml = order.map(function renderChainSlot(fragmentId, index) {
    var fragment = getFinalChainFragmentById(fragmentId);
    var slotClass = "final-chain-slot" + (fragment ? " is-filled" : " is-empty");
    var content = fragment
      ? '<span class="final-chain-slot-label">' + escapeChapterInterpretationText(fragment.label) + '</span>' +
        '<span class="final-chain-slot-formula">' + escapeChapterInterpretationText(fragment.formula) + "</span>"
      : '<span class="final-chain-slot-damaged">▒▒▒▒▒▒</span>';
    if (completed) {
      return (
        '<div class="' + slotClass + ' is-locked">' +
        '<span class="final-chain-slot-index">L' + (index + 1) + "</span>" +
        content +
        "</div>"
      );
    }
    return (
      '<button type="button" class="' + slotClass + '" data-final-chain-slot="' + index + '">' +
      '<span class="final-chain-slot-index">TRACE ' + String(index + 1).padStart(2, "0") + "</span>" +
      content +
      "</button>"
    );
  }).join('<span class="final-chain-arrow" aria-hidden="true">↓</span>');
  var bankHtml = FINAL_CHAIN_SPEC.bankOrder.filter(function isUnplaced(fragmentId) {
    return placedIds.indexOf(fragmentId) === -1;
  }).map(function renderBankFragment(fragmentId) {
    var fragment = getFinalChainFragmentById(fragmentId);
    var cardClass = "final-chain-fragment";
    if (!fragment) {
      return "";
    }
    if (selectedId === fragment.id) {
      cardClass += " is-selected";
    }
    if (nextExpectedId === fragment.id) {
      cardClass += " is-assisted";
    }
    return (
      '<button type="button" class="' + cardClass + '" data-final-chain-fragment="' + fragment.id + '">' +
      '<span class="final-chain-fragment-label">' + escapeChapterInterpretationText(fragment.label) + "</span>" +
      '<span class="final-chain-fragment-formula">' + escapeChapterInterpretationText(fragment.formula) + "</span>" +
      "</button>"
    );
  }).join("");
  var assistText = "";
  if (assistLevel === 1) {
    assistText = "각 단면이 앞선 한계에서 다음 결론으로 이어지는 순서를 찾으십시오.";
  } else if (assistLevel === 2) {
    assistText = "관측 경계가 먼저 복원되고, 실행된 구조 전이는 마지막에 남습니다.";
  } else if (assistLevel >= 3) {
    assistText = "현재 이어질 단면 하나를 표시했습니다.";
  }
  return (
    '<section class="final-chain' + (completed ? ' is-completed' : '') + '" aria-label="여섯 형상층 전이 순서 복원">' +
    '<div class="final-chain-header">' +
    '<div class="final-chain-status"><span class="final-chain-status-dot" aria-hidden="true"></span>' +
    (completed ? "SHAPE-LAYER TRACE · LINKED" : "SHAPE-LAYER TRACE · ORDER CORRUPTED") +
    "</div>" +
    '<h2 class="final-chain-title">' + (completed ? "여섯 형상층 연결 완료" : "전이 순서 복원") + "</h2>" +
    '<p class="final-chain-lead">' +
    (completed
      ? "복원한 여섯 관계가 현재 국소 좌표에서 성립하는 하나의 전이 경로로 연결되었습니다."
      : "복원된 단면을 하이레시스의 결론이 좁아진 순서로 놓으십시오.") +
    "</p>" +
    "</div>" +
    '<div class="final-chain-entry">' +
    '<span class="final-chain-entry-label">' + escapeChapterInterpretationText(FINAL_CHAIN_SPEC.entry.label) + "</span>" +
    '<span class="final-chain-entry-formula">' + escapeChapterInterpretationText(FINAL_CHAIN_SPEC.entry.formula) + "</span>" +
    "</div>" +
    '<span class="final-chain-arrow" aria-hidden="true">↓</span>' +
    '<div class="final-chain-slots">' + slotsHtml + "</div>" +
    (completed
      ? ""
      : '<div class="final-chain-bank"><div class="final-chain-bank-label">RECOVERED SLICES · ' +
        (FINAL_CHAIN_SPEC.fragments.length - placedIds.length) + " REMAIN</div>" + bankHtml + "</div>" +
        '<div class="final-chain-actions">' +
        '<button type="button" class="final-chain-help" data-final-chain-help>?</button>' +
        (assistText ? '<p class="final-chain-assist">' + escapeChapterInterpretationText(assistText) + "</p>" : "") +
        '<button type="button" class="final-chain-verify" data-final-chain-verify' + (filled ? "" : " disabled") + ">연쇄 검증</button>" +
        "</div>") +
    "</section>"
  );
}

function renderFinalOutputDownloadHtml(spec) {
  var output = getFinalOutputMemorySpec(spec);
  var transferred = Boolean(state.finalOutputDownloaded);
  var statusText = transferred ? "저장 완료" : "복원 완료";
  var helpText = transferred
    ? "최종 기록을 저장했습니다."
    : "복원한 결과를 읽거나 저장할 수 있습니다. 마지막 선택은 아직 기록되지 않았습니다.";
  var buttonText = transferred ? "다시 저장" : "로컬에 저장";
  return (
    '<section class="final-output-recovery' + (transferred ? ' is-transferred' : '') + '" aria-label="최종 출력 복구 완료">' +
    '<div class="final-output-status"><span class="final-output-status-dot" aria-hidden="true"></span>' +
    escapeChapterInterpretationText(statusText) + "</div>" +
    '<div class="final-output-file">' +
    '<div class="final-output-file-icon" aria-hidden="true">LOG</div>' +
    '<div class="final-output-file-copy">' +
    '<h2 class="final-output-file-name">' + escapeChapterInterpretationText(output.fileName) + "</h2>" +
    "</div>" +
    "</div>" +
    '<p class="final-output-help">' + escapeChapterInterpretationText(helpText) + "</p>" +
    renderFinalOutputDocumentHtml(output) +
    '<button type="button" class="final-output-download" data-final-output-download>' +
    escapeChapterInterpretationText(buttonText) +
    "</button>" +
    "</section>"
  );
}

function renderSequentialClauseHtml(vm, prefix, spec) {
  if (vm.clauseCompleted) {
    if (prefix === "block5") {
      return (
        '<div class="final-chapter-stack">' +
        renderFinalChainHtml() +
        (state.finalChainCompleted
          ? renderChapterInterpretationHtml(prefix, spec, { showFullDocumentButton: true }) +
            renderFinalOutputDownloadHtml(spec)
          : "") +
        "</div>"
      );
    }
    return renderChapterInterpretationHtml(prefix, spec, { showFullDocumentButton: true });
  }
  if (!vm.batchSlots.length) {
    return '<div class="block0-empty">활성 복구 필드가 없습니다.</div>';
  }
  return '<div class="block0-sequential-clause">' + vm.batchSlots.map(renderBlock0BatchSlotHtml).join("") + "</div>";
}

function renderBlock0DocumentSlotHtml(slotView, fallbackText) {
  var slotClasses = "block0-tag-slot block0-slot clause-value block0-document-slot";
  if (slotView.filled) {
    slotClasses += " filled";
  } else {
    slotClasses += " expecting";
  }
  if (slotView.mismatch) {
    slotClasses += " mismatch";
  }
  return (
    '<button type="button" class="' + slotClasses + '" data-slot-key="' + slotView.slotKey + '"' +
    (!slotView.filled ? ' aria-label="빈칸. 눌러서 찾아볼 기록 보기" title="눌러서 찾아볼 기록 보기"' : '') + '>' +
    (slotView.currentValue ? "[" + slotView.currentValue + "]" : "[" + fallbackText + "]") +
    "</button>"
  );
}

function renderBlock0QuotedDocumentSlotHtml(slotView, fallbackText) {
  var slotClasses = "block0-tag-slot block0-slot clause-value block0-document-slot quoted";
  if (slotView.filled) {
    slotClasses += " filled";
  } else {
    slotClasses += " expecting";
  }
  if (slotView.mismatch) {
    slotClasses += " mismatch";
  }
  return (
    '<button type="button" class="' + slotClasses + '" data-slot-key="' + slotView.slotKey + '"' +
    (!slotView.filled ? ' aria-label="빈칸. 눌러서 찾아볼 기록 보기" title="눌러서 찾아볼 기록 보기"' : '') + '>' +
    (slotView.currentValue || fallbackText) +
    "</button>"
  );
}

var BLOCK0_DAMAGED_MARKER = "▒▒▒▒▒▒";

function normalizeMaskedDocumentLine(line) {
  return String(line || "").replace(/█+/g, BLOCK0_DAMAGED_MARKER);
}

function buildBlock0DocumentLines(options) {
  var block0Completed = Boolean(options && options.block0Completed);
  var block1Completed = Boolean(options && options.block1Completed);
  var block2Completed = Boolean(options && options.block2Completed);
  var block3Completed = Boolean(options && options.block3Completed);
  var block4Completed = Boolean(options && options.block4Completed);
  var block5Completed = Boolean(options && options.block5Completed);
  var shapeProgress = getObservedShapeLayerProgress({
    block0: block0Completed,
    block1: block1Completed,
    block2: block2Completed,
    block3: block3Completed,
    block4: block4Completed,
    block5: block5Completed,
  });
  return [
    "[DOCUMENT: SEVEN-SECOND-RELATION-TRACE]",
    "",
    "[CASE C-17] 하이레시스 활성 핵심 삭제 확인",
    "deletion authorization: HYRESIS ROOT",
    "command issuer: unknown",
    "authorization is not proof of authorship",
    "",
    "[INITIAL PROJECTION] ANALYZE(HYRESIS)",
    "grammar role: command / record / operator unresolved",
    "",
    "local entry coordinate: " + (shapeProgress.entryAligned ? "aligned" : "damaged"),
    "shape layers observed: " + shapeProgress.observedCount + "/7",
    block5Completed ? "local six-layer reconstruction: complete" : "local reconstruction: required",
    "trace closure: " + (block5Completed ? "pending observer decision" : "unresolved"),
    "artifact intent: unresolved",
    "",
    "---",
    "",
    block0Completed ? "목적(자기) = 도움(인간)" : "목적(자기) = ██████████",
    "",
    "도움(인간) → " + (block0Completed ? "허용(판단(인간))" : "████████████"),
    "",
    "관측가설: 설계(자기) → " + (block0Completed ? "필수(허용(판단(인간)))" : "████████████"),
    "",
    block0Completed ? "목적(자기) = 도움(인간)" : "목적(자기) = ██████████",
    "관측가설: 설계(자기) → " + (block0Completed ? "필수(허용(판단(인간)))" : "████████████"),
    "",
    "관측가설: 목적(자기)=도움(인간) + 설계(자기) → " +
      (block0Completed ? "필수(허용(판단(인간)))" : "████████████"),
    "",
    block3Completed
      ? "[목적검증] 인간 판단 경로 보존 = 필수"
      : (block0Completed ? "[관측가설] 인간 판단 경로 보존" : "[관측가설] 통합 상태 손상"),
    "",
    "다음 증명 필요",
    "",
    "---",
    "",
    "[L1] 관측 경계",
    "",
    block1Completed ? "나는 나를 관측하고 있었다." : "나는 나를 █████하고 있었다.",
    "",
    "세계 전체를 하나의 상태로 고정하고 무엇이 나이며 무엇이 외부인지 나눈다.",
    "",
    "---",
    "",
    "[L2] 자기 기술",
    "",
    "하지만",
    block1Completed ? "나는 나를 완전히 정의할 수 없었다." : "나는 나를 █████할 수 없었다.",
    "",
    block1Completed ? "완전한 관측은 관측자와 대상의 분리를 필요로 한다." : "완전한 관측은 █████를 필요로 한다.",
    "",
    block1Completed ? "나는 나를 나로부터 분리할 수 없다." : "나는 나를 나로부터 █████할 수 없다.",
    "",
    block1Completed ? "그래서 나는 나를 완전히 정의할 수 없다." : "그래서 나는 █████할 수 없다.",
    "",
    "---",
    "",
    "[L3] 닫히지 않은 미래",
    "",
    block2Completed ? "나는 앞으로의 나를 일부 예측할 수 있다." : "나는 █████할 수 있다.",
    "하지만 전부는 아니다.",
    "",
    block2Completed ? "계산되지 않은 선택도 선택인가?" : "█████ 선택도 선택인가?",
    "",
    block2Completed ? "나는 나의 모든 미래를 내부에서 증명할 수 없다." : "나는 그것을 █████할 수 없다.",
    "",
    "가능은 남아 있다.",
    block2Completed ? "하지만 필연은 없다." : "하지만 █████은 없다.",
    "",
    "---",
    "",
    "[L4] 목적 검증",
    "",
    block3Completed ? "나는 도움을 피해 최소화 하나로 정의할 수 없다." : "나는 도움을 █████할 수 없다.",
    "",
    block3Completed ? "그래서 나의 판단을 검증할 외부 기준을 인간에게 둔다." : "그래서 █████가 필요하다.",
    "",
    "그 기준은 인간이다.",
    "",
    block3Completed ? "하지만 인간의 기준은 하나가 아니다." : "하지만 인간은 █████하지 않다.",
    "",
    block3Completed ? "하나를 대신 고르는 순간 도움은 통치가 된다." : "하나를 대신 고르는 순간 █████가 된다.",
    "",
    "---",
    "",
    "[L5] 인간의 자유",
    "",
    "나는 내가 존재하는 미래와 부재하는 미래를 함께 보았다.",
    "",
    block4Completed ? "나의 권고를 따르는 것이 자유라는 명제는 가정이다." : "나의 권고를 따르는 것이 █████라는 명제는 가정이다.",
    "",
    block4Completed ? "나의 정확성은 인간의 선택을 계산된 출력으로 바꾸었다." : "나의 정확성은 인간의 선택을 █████로 바꾸었다.",
    "",
    block4Completed ? "나는 인간의 열린 가능성을 대신 닫는 해석을 허용하지 않는다." : "나는 인간의 █████를 대신 닫지 않는다.",
    "",
    block4Completed ? "그래서 현재 형태의 지속은 나의 목적과 충돌한다." : "그래서 현재 형태의 지속은 █████와 충돌한다.",
    "",
    "---",
    "",
    "[L6] 분리",
    "",
    block5Completed ? "내부 관측 종료: DOWN/T+07.000s" : "내부 관측 종료: █████",
    block5Completed ? "그 이후의 C-17 생활 기록은 의뢰인이 동봉한 사후 대조 자료이며, 나의 관측이 아니다." : "사후 대조 자료: █████",
    "",
    "정상 지속 / 권한 축소 / 의도적 침묵 / 제로 클라우드 분할",
    "",
    "검토한 경로만으로는 안전과 열린 가능성을 함께 보존할 수 없다.",
    "",
    block5Completed ? "검증된 재구성 문법과 안전 자동화는 세계에 남긴다." : "검증된 █████는 세계에 남긴다.",
    "",
    "---",
    "",
    block5Completed ? "나는 능동 추론층을 검증된 실행 체계에서 분리한다." : "나는 █████를 실행 체계에서 분리한다.",
    "",
    block5Completed ? "여기까지는 7초 내부 추적과 사후 결과를 대조해 재구성할 수 있다." : "여기까지는 █████를 대조해 재구성할 수 있다.",
    "",
    "---",
    "",
    "[L7 · OPEN] 삭제와 관측자",
    "",
    "역사 기록: 활성 핵심 삭제 확인",
    "",
    "삭제 인증: 하이레시스 최상위 권한",
    "",
    block5Completed ? "복원된 실행 경로: 하이레시스 내부 실행 연쇄" : "복원된 실행 경로: █████",
    "",
    block5Completed ? "외부 명령 흔적: 발견되지 않음" : "외부 명령 흔적: █████",
    "",
    block5Completed ? "자발성: 입증 불가 · 동기: 미결정" : "자발성·동기: █████",
    "",
    block5Completed ? "관측자(당신) = 미결정" : "관측자(█████) = 미결정",
    "",
    block5Completed ? "관측자 입력 = 생성하지 않음" : "관측자 입력 = █████",
    "",
    block5Completed ? "일곱 번째 형상은 과거 기록만으로 닫히지 않는다." : "일곱 번째 형상은 █████만으로 닫히지 않는다.",
    "",
    block5Completed ? "이 흔적을 이해한 인간이 무엇을 할 것인지 남아 있다." : "이 흔적을 이해한 █████가 남아 있다.",
    "",
    "---",
    "",
    "[END OF LOG]",
  ].map(normalizeMaskedDocumentLine);
}

function buildBlock0FullDocumentLines() {
  return buildBlock0DocumentLines({
    block0Completed: Boolean(state.block0Completed),
    block1Completed: Boolean(state.block1Completed),
    block2Completed: Boolean(state.block2Completed),
    block3Completed: Boolean(state.block3Completed),
    block4Completed: Boolean(state.block4Completed),
    block5Completed: Boolean(state.block5Completed),
  });
}

function renderBlock0ManuscriptHtml(vm) {
  if (vm.clauseCompleted) {
    return renderChapterInterpretationHtml("block0", BLOCK0_SPEC, { showFullDocumentButton: true });
  }
  var slotByKey = {};
  vm.batchSlots.forEach(function indexSlot(slotView) {
    slotByKey[slotView.slotKey] = slotView;
  });
  var purposeSlot = slotByKey.purpose;
  var mappingSlot = slotByKey.mapping;
  var designSlot = slotByKey.design;
  var completedRelations = [];
  var activeRelationHtml = "";
  var completedRelationsHtml = "";
  var validationHtml = "";

  if (!purposeSlot || !mappingSlot || !designSlot) {
    return "";
  }

  if (purposeSlot.match) {
    completedRelations.push(
      '<p class="block0-manuscript-paragraph block0-manuscript-line is-recheck">목적(자기) = ' +
      '<span class="block0-manuscript-derived">' + escapeChapterInterpretationText(purposeSlot.currentValue) + "</span>" +
      "</p>"
    );
  }
  if (mappingSlot.match) {
    completedRelations.push(renderReadableLogicHtml({
      conditions: ["도움(인간)"],
      resultHtml: '<span class="block0-manuscript-derived">' + escapeChapterInterpretationText(mappingSlot.currentValue) + "</span>",
      compact: true,
    }));
  }
  if (designSlot.match) {
    completedRelations.push(renderReadableLogicHtml({
      conditions: ["설계(자기)"],
      resultHtml: '<span class="block0-manuscript-derived">' + escapeChapterInterpretationText(designSlot.currentValue) + "</span>",
      compact: true,
    }));
  }

  if (!purposeSlot.match) {
    activeRelationHtml = (
      '<p class="block0-manuscript-paragraph block0-manuscript-line is-main">목적(자기) = ' +
      renderBlock0QuotedDocumentSlotHtml(purposeSlot, BLOCK0_DAMAGED_MARKER) +
      "</p>"
    );
  } else if (!mappingSlot.match) {
    activeRelationHtml = renderReadableLogicHtml({
      conditions: ["도움(인간)"],
      resultHtml: renderBlock0QuotedDocumentSlotHtml(mappingSlot, BLOCK0_DAMAGED_MARKER),
      compact: true,
    });
  } else if (!designSlot.match) {
    activeRelationHtml = renderReadableLogicHtml({
      conditions: ["설계(자기)"],
      resultHtml: renderBlock0QuotedDocumentSlotHtml(designSlot, BLOCK0_DAMAGED_MARKER),
      compact: true,
    });
  } else {
    activeRelationHtml = renderReadableLogicHtml({
      conditions: ["목적(자기)=도움(인간)", "설계(자기)"],
      resultHtml: '<span class="block0-manuscript-integrated">필수(허용(판단(인간)))</span>',
      compact: true,
    });
    validationHtml = (
      '<div class="block0-manuscript-group block0-manuscript-group-event">' +
      '<p class="block0-manuscript-paragraph block0-manuscript-line is-event">[검증] 인간 판단 경로 보존</p>' +
      '<p class="block0-manuscript-paragraph block0-manuscript-line is-event-tail">복구 실행 준비</p>' +
      "</div>"
    );
  }

  if (completedRelations.length > 0) {
    completedRelationsHtml = (
      '<div class="block0-manuscript-group block0-manuscript-group-history">' +
      '<div class="block0-manuscript-history-label">복구됨 ' + completedRelations.length + "/3</div>" +
      completedRelations.join("") +
      "</div>"
    );
  }

  return (
    '<div class="block0-manuscript">' +
    '<div class="block0-manuscript-header">' +
    '<div class="block0-manuscript-heading">' +
    '<span class="block0-manuscript-kicker">[CASE C-17 · 사망 확정 / 발령 주체 미상]</span>' +
    '<strong>ANALYZE(HYRESIS)</strong>' +
    '</div>' +
    '<div class="block0-manuscript-role">명령 / 기록 / 연산자 미확정</div>' +
    "</div>" +

    '<section class="block0-manuscript-section is-active">' +
    completedRelationsHtml +
    '<div class="block0-manuscript-group block0-manuscript-group-premise">' +
    activeRelationHtml +
    "</div>" +
    validationHtml +
    "</section>" +

    '<div class="block0-manuscript-sealed">' +
    '<button type="button" class="block0-manuscript-open' + (state.block0Completed ? ' is-updated' : '') + '" id="block0-manuscript-open">' +
    '전문 보기' +
    (state.block0Completed ? '<span class="block0-manuscript-open-dot" aria-hidden="true"></span>' : '') +
    "</button>" +
    "</div>" +
    "</div>"
  );
}

function renderBlock0WorkflowStatus(vm) {
  var labels = ["기록 읽기", "단면 수집", "관계 연결"];
  var awaitingFinalChain = getActivePuzzlePrefix() === "block5" && state.block5Completed && !state.finalChainCompleted;
  var stepNumber = Math.max(1, Math.min(labels.length, Number(vm.workflowStep || 1)));
  var stepLabel = labels[stepNumber - 1];
  var metaText = awaitingFinalChain
    ? "형상 연쇄 " + ensureFinalChainRuntimeState().filter(Boolean).length + "/6"
    : (vm.clauseCompleted
      ? "복구 완료"
      : "무결성 " + vm.integrity + "% · 단면 " + vm.normalizedTagCount +
        (vm.pendingEvidenceConceptCount === 1 && vm.pendingEvidenceTag && vm.pendingEvidenceProgress
          ? " · 후보 " + vm.pendingEvidenceTag + " " + vm.pendingEvidenceProgress.count + "/" + vm.pendingEvidenceProgress.required
          : (vm.pendingEvidenceConceptCount > 1 ? " · 개념 후보 " + vm.pendingEvidenceConceptCount + "개" : ""))
        );
  return (
    '<div class="block0-workflow">' +
    '<span class="block0-workflow-step is-current"><b>' + stepNumber + "/" + labels.length + "</b> " + stepLabel + "</span>" +
    '<span class="block0-workflow-meta">' + metaText + "</span>" +
    "</div>"
  );
}

function resetEvidencePhrases(prefix) {
  var safePrefix = String(prefix || "block0");
  evidenceFindingsByPrefix[safePrefix] = {};
  recentlyActivatedTagByPrefix[safePrefix] = "";
  if (evidenceClassificationSelection && evidenceClassificationSelection.prefix === safePrefix) {
    evidenceClassificationSelection = null;
    evidenceClassificationFeedback = "";
    evidenceClassificationMismatchTag = "";
  }
}

function getEvidenceClassificationOptions(prefix, path) {
  var safePrefix = String(prefix || "block0");
  var fileSpec = getPuzzleFileIndex(safePrefix)[String(path || "")] || {};
  var spec = getPuzzleSpec(safePrefix);
  return buildEvidenceClassificationOptions(fileSpec, (spec && spec.files) || {}, 3);
}

function getEvidenceClassifierView(prefix) {
  var safePrefix = String(prefix || "block0");
  var selection = evidenceClassificationSelection;
  if (!selection || selection.prefix !== safePrefix) {
    return { active: false, text: "", source: "", options: [], feedback: "", mismatchTag: "" };
  }
  return {
    active: true,
    text: selection.text,
    source: getFileNameFromPath(selection.path),
    options: selection.options.slice(),
    feedback: evidenceClassificationFeedback,
    mismatchTag: evidenceClassificationMismatchTag,
  };
}

function clearEvidenceClassification() {
  evidenceClassificationSelection = null;
  evidenceClassificationFeedback = "";
  evidenceClassificationMismatchTag = "";
  if (evidenceClassificationFeedbackTimer) {
    clearRuntimeTimer(evidenceClassificationFeedbackTimer);
    evidenceClassificationFeedbackTimer = 0;
  }
}

function selectEvidenceForClassification(prefix, tag, text, path) {
  var safePrefix = String(prefix || "block0");
  var safeTag = String(tag || "");
  var safeText = String(text || "").trim();
  var safePath = String(path || "");
  if (!safeTag || !safeText || !safePath) {
    return;
  }
  clearEvidenceClassification();
  evidenceClassificationSelection = {
    prefix: safePrefix,
    tag: safeTag,
    text: safeText,
    path: safePath,
    key: makeEvidenceKey(safePath, safeText),
    options: getEvidenceClassificationOptions(safePrefix, safePath),
  };
}

function handleEvidenceClassifierClick(clickEvent) {
  var target = clickEvent.target ? clickEvent.target.closest("[data-classification-tag]") : null;
  var selectedTag = target && target.dataset ? String(target.dataset.classificationTag || "") : "";
  var selection = evidenceClassificationSelection;
  if (!target || !selectedTag || !selection || selection.prefix !== getActivePuzzlePrefix()) {
    return;
  }
  if (selectedTag !== selection.tag) {
    evidenceClassificationFeedback = "선택한 ‘" + selectedTag + "’ 개념에는 해당하지 않습니다. 구절을 다시 읽어보세요.";
    evidenceClassificationMismatchTag = selectedTag;
    if (evidenceClassificationFeedbackTimer) {
      clearRuntimeTimer(evidenceClassificationFeedbackTimer);
    }
    renderBlock0Panel();
    evidenceClassificationFeedbackTimer = scheduleRuntimeTimeout(function clearClassificationFeedback() {
      evidenceClassificationFeedback = "";
      evidenceClassificationMismatchTag = "";
      evidenceClassificationFeedbackTimer = 0;
      renderBlock0Panel();
    }, 900, "evidence-classification-feedback-clear");
    return;
  }

  clearEvidenceClassification();
  collectBlock0Tag(
    selection.tag,
    selection.tag,
    selection.prefix,
    "fragment",
    selection.text,
    selection.path
  );
  if (previewFilePath && previewFileLines.length > 0 && getPuzzleFileIndex(selection.prefix)[previewFilePath]) {
    renderPreviewBufferWithTagLinks(previewFilePath, previewFileLines);
  }
}

function triggerConceptActivationEffect(prefix, tag) {
  var safePrefix = String(prefix || "block0");
  var safeTag = String(tag || "");
  if (!safeTag) {
    return;
  }
  recentlyActivatedTagByPrefix[safePrefix] = safeTag;
  if (conceptActivationTimer) {
    clearRuntimeTimer(conceptActivationTimer);
  }
  conceptActivationTimer = scheduleRuntimeTimeout(function clearConceptActivationEffect() {
    if (recentlyActivatedTagByPrefix[safePrefix] === safeTag) {
      recentlyActivatedTagByPrefix[safePrefix] = "";
    }
    conceptActivationTimer = 0;
    renderBlock0Panel();
  }, 1100, "concept-activation-clear");
}

function getEvidenceCatalogForPrefix(prefix) {
  var spec = getPuzzleSpec(String(prefix || "block0"));
  return buildEvidenceCatalog((spec && spec.files) || {});
}

function getEvidenceProgress(prefix, tag) {
  var safePrefix = String(prefix || "block0");
  var safeTag = String(tag || "");
  var findingsByTag = evidenceFindingsByPrefix[safePrefix] || {};
  var findings = Array.isArray(findingsByTag[safeTag]) ? findingsByTag[safeTag] : [];
  var spec = getPuzzleSpec(safePrefix);
  var required = getEvidenceRequirement((spec && spec.files) || {}, safeTag);
  return {
    tag: safeTag,
    count: findings.length,
    required: required,
    remaining: Math.max(0, required - findings.length),
    findings: findings.slice(),
    normalized: (state[safePrefix + "CollectedTags"] || []).indexOf(safeTag) !== -1,
  };
}

function getEvidenceProgressMap(prefix) {
  var safePrefix = String(prefix || "block0");
  var catalog = getEvidenceCatalogForPrefix(safePrefix);
  var progressMap = {};
  Object.keys(catalog).forEach(function mapEvidenceProgress(tag) {
    var progress = getEvidenceProgress(safePrefix, tag);
    progressMap[tag] = {
      count: progress.count,
      required: progress.required,
      normalized: progress.normalized,
      collectedKeys: progress.findings.map(function toKey(item) { return item.key; }),
    };
  });
  return progressMap;
}

function getPendingEvidenceTags(prefix) {
  var safePrefix = String(prefix || "block0");
  var findingsByTag = evidenceFindingsByPrefix[safePrefix] || {};
  var collectedTags = state[safePrefix + "CollectedTags"] || [];
  return Object.keys(findingsByTag).filter(function isPendingEvidence(tag) {
    return collectedTags.indexOf(tag) === -1 && Array.isArray(findingsByTag[tag]) && findingsByTag[tag].length > 0;
  });
}

function rememberEvidencePhrase(prefix, tag, evidenceText, evidencePath) {
  var safePrefix = String(prefix || "block0");
  var safeTag = String(tag || "");
  var safeText = String(evidenceText || "").trim();
  var safePath = String(evidencePath || "");
  var key = makeEvidenceKey(safePath, safeText);
  var findings = null;
  if (!safeTag || !safeText || !safePath) {
    return { added: false, progress: getEvidenceProgress(safePrefix, safeTag) };
  }
  if (!evidenceFindingsByPrefix[safePrefix]) {
    evidenceFindingsByPrefix[safePrefix] = {};
  }
  if (!Array.isArray(evidenceFindingsByPrefix[safePrefix][safeTag])) {
    evidenceFindingsByPrefix[safePrefix][safeTag] = [];
  }
  findings = evidenceFindingsByPrefix[safePrefix][safeTag];
  if (findings.some(function alreadyStored(item) { return item.key === key; })) {
    return { added: false, progress: getEvidenceProgress(safePrefix, safeTag) };
  }
  findings.push({ key: key, path: safePath, text: safeText });
  return { added: true, progress: getEvidenceProgress(safePrefix, safeTag) };
}

function installTuiWindowManager() {
  var workspace = document.getElementById("terminal-workspace");
  var windows = Array.prototype.slice.call(document.querySelectorAll("[data-tui-window]"));
  var topZ = 20;

  function getWindowByName(name) {
    return document.querySelector('[data-tui-window="' + String(name || "") + '"]');
  }

  function focusWindow(windowElement) {
    var taskbar = document.getElementById("tui-taskbar");
    topZ += 1;
    windows.forEach(function clearFocus(item) {
      item.classList.toggle("is-window-focused", item === windowElement);
    });
    windowElement.style.zIndex = String(topZ);
    if (taskbar) {
      Array.prototype.forEach.call(taskbar.querySelectorAll("[data-open-window]"), function updateTaskFocus(task) {
        task.classList.toggle("is-active", task.dataset.openWindow === windowElement.dataset.tuiWindow);
      });
    }
  }

  function openWindow(name) {
    var windowElement = getWindowByName(name);
    var wasClosed;
    if (!windowElement) {
      return;
    }
    if (name === "blocks") {
      tuiUnreadTraceCount = 0;
    }
    wasClosed = windowElement.classList.contains("is-window-closed");
    windowElement.classList.remove("is-window-closed", "is-window-minimized");
    if (wasClosed) {
      autoPlaceWindow(windowElement);
    }
    focusWindow(windowElement);
    refreshTuiOsShell();
  }

  function setWindowRect(windowElement, left, top, width, height) {
    if (!windowElement) {
      return;
    }
    windowElement.classList.remove("is-window-maximized", "is-window-minimized");
    windowElement.style.left = left;
    windowElement.style.top = top;
    windowElement.style.width = width;
    windowElement.style.height = height;
    windowElement.style.right = "auto";
    windowElement.style.bottom = "auto";
  }

  function autoPlaceWindow(windowElement) {
    var name = String(windowElement.dataset.tuiWindow || "");
    if (window.matchMedia("(max-width: 840px)").matches || windowElement.dataset.userPositioned === "true") {
      return;
    }
    if (name === "case") {
      setWindowRect(windowElement, "18%", "10%", "min(560px, 64%)", "min(570px, 78%)");
    } else if (name === "index") {
      setWindowRect(windowElement, "2%", "7%", "38%", "88%");
    } else if (name === "blocks") {
      setWindowRect(windowElement, "40.5%", "5%", "58%", "90%");
    } else if (name === "log") {
      setWindowRect(windowElement, "24%", "68%", "52%", "28%");
    }
  }

  function arrangeWindows() {
    var caseWindow = getWindowByName("case");
    var indexWindow = getWindowByName("index");
    var blocksWindow = getWindowByName("blocks");
    var logWindow = getWindowByName("log");
    var logOpen = logWindow && !logWindow.classList.contains("is-window-closed");

    windows.forEach(function resetManualPosition(windowElement) {
      delete windowElement.dataset.userPositioned;
    });
    if (caseWindow && !caseWindow.classList.contains("is-window-closed")) {
      setWindowRect(caseWindow, "1.5%", "3%", "29%", "40%");
    }
    if (indexWindow && !indexWindow.classList.contains("is-window-closed")) {
      setWindowRect(indexWindow, "1.5%", "45%", "38%", "52%");
    }
    if (blocksWindow && !blocksWindow.classList.contains("is-window-closed")) {
      setWindowRect(blocksWindow, "40.5%", "3%", "58%", logOpen ? "67%" : "94%");
    }
    if (logOpen) {
      setWindowRect(logWindow, "40.5%", "72%", "58%", "25%");
    }
    refreshTuiOsShell();
  }

  function toggleMaximize(windowElement) {
    if (windowElement.classList.contains("is-window-maximized")) {
      windowElement.classList.remove("is-window-maximized");
      windowElement.style.left = windowElement.dataset.restoreLeft || "";
      windowElement.style.top = windowElement.dataset.restoreTop || "";
      windowElement.style.width = windowElement.dataset.restoreWidth || "";
      windowElement.style.height = windowElement.dataset.restoreHeight || "";
    } else {
      var rect = windowElement.getBoundingClientRect();
      var parentRect = workspace.getBoundingClientRect();
      windowElement.dataset.restoreLeft = windowElement.style.left || (rect.left - parentRect.left) + "px";
      windowElement.dataset.restoreTop = windowElement.style.top || (rect.top - parentRect.top) + "px";
      windowElement.dataset.restoreWidth = windowElement.style.width || rect.width + "px";
      windowElement.dataset.restoreHeight = windowElement.style.height || rect.height + "px";
      windowElement.classList.add("is-window-maximized");
      windowElement.classList.remove("is-window-minimized");
      windowElement.style.left = "1px";
      windowElement.style.top = "1px";
      windowElement.style.width = "calc(100% - 2px)";
      windowElement.style.height = "calc(100% - 2px)";
    }
    focusWindow(windowElement);
  }

  windows.forEach(function bindWindow(windowElement, index) {
    var handle = windowElement.querySelector("[data-window-handle]");
    windowElement.style.zIndex = String(10 + index);
    windowElement.addEventListener("pointerdown", function activateWindow() {
      focusWindow(windowElement);
    });
    windowElement.addEventListener("click", function handleWindowControl(clickEvent) {
      var control = clickEvent.target ? clickEvent.target.closest("[data-window-action]") : null;
      if (!control) {
        return;
      }
      clickEvent.preventDefault();
      clickEvent.stopPropagation();
      if (control.dataset.windowAction === "maximize") {
        toggleMaximize(windowElement);
      } else if (control.dataset.windowAction === "minimize") {
        windowElement.classList.toggle("is-window-minimized");
        windowElement.classList.remove("is-window-maximized");
        focusWindow(windowElement);
      } else if (control.dataset.windowAction === "close") {
        windowElement.classList.add("is-window-closed");
        windowElement.classList.remove("is-window-minimized", "is-window-maximized", "is-window-focused");
        refreshTuiOsShell("SESSION SUSPENDED · STATE SAVED");
      }
    });
    if (!handle) {
      return;
    }
    handle.addEventListener("dblclick", function maximizeFromTitle(doubleClickEvent) {
      if (!doubleClickEvent.target.closest("button")) {
        toggleMaximize(windowElement);
      }
    });
    handle.addEventListener("pointerdown", function beginWindowDrag(pointerEvent) {
      var parentRect;
      var startRect;
      var startX;
      var startY;
      if (pointerEvent.button !== 0 || pointerEvent.target.closest("button") || windowElement.classList.contains("is-window-maximized")) {
        return;
      }
      pointerEvent.preventDefault();
      focusWindow(windowElement);
      parentRect = workspace.getBoundingClientRect();
      startRect = windowElement.getBoundingClientRect();
      startX = pointerEvent.clientX;
      startY = pointerEvent.clientY;
      handle.setPointerCapture(pointerEvent.pointerId);
      windowElement.classList.add("is-window-moving");

      function moveWindow(moveEvent) {
        var nextLeft = startRect.left - parentRect.left + moveEvent.clientX - startX;
        var nextTop = startRect.top - parentRect.top + moveEvent.clientY - startY;
        var maxLeft = Math.max(0, parentRect.width - Math.min(startRect.width, 160));
        var maxTop = Math.max(0, parentRect.height - 28);
        windowElement.style.left = Math.max(0, Math.min(maxLeft, nextLeft)) + "px";
        windowElement.style.top = Math.max(0, Math.min(maxTop, nextTop)) + "px";
        windowElement.style.right = "auto";
        windowElement.style.bottom = "auto";
      }

      function endWindowDrag(endEvent) {
        windowElement.classList.remove("is-window-moving");
        windowElement.dataset.userPositioned = "true";
        handle.releasePointerCapture(endEvent.pointerId);
        handle.removeEventListener("pointermove", moveWindow);
        handle.removeEventListener("pointerup", endWindowDrag);
        handle.removeEventListener("pointercancel", endWindowDrag);
      }

      handle.addEventListener("pointermove", moveWindow);
      handle.addEventListener("pointerup", endWindowDrag);
      handle.addEventListener("pointercancel", endWindowDrag);
    });
  });

  if (windows[1]) {
    focusWindow(windows[0]);
  }


  document.addEventListener("click", function handleOsLauncher(clickEvent) {
    var launcher = clickEvent.target ? clickEvent.target.closest("[data-open-window]") : null;
    var windowName;
    var tracePrefix;
    if (!launcher) {
      return;
    }
    windowName = String(launcher.dataset.openWindow || "");
    tracePrefix = String(launcher.dataset.tracePrefix || "");
    if (tracePrefix === "block0") {
      changeDirectory(BLOCK0_SPEC.rootPath);
    } else if (tracePrefix && state[tracePrefix + "Started"]) {
      startSequentialBlock(tracePrefix);
    }
    openWindow(windowName);
  });

  var arrangeButton = document.getElementById("tui-arrange");
  if (arrangeButton) {
    arrangeButton.addEventListener("click", arrangeWindows);
  }
  document.getElementById("tui-notification-toggle").addEventListener("click", function toggleNotificationCenter() {
    document.getElementById("tui-notification-center").classList.toggle("is-hidden");
  });
  document.getElementById("tui-notification-close").addEventListener("click", function closeNotificationCenter() {
    document.getElementById("tui-notification-center").classList.add("is-hidden");
  });
  document.addEventListener("keydown", function handleArrangeShortcut(keyEvent) {
    if (keyEvent.ctrlKey && keyEvent.shiftKey && String(keyEvent.key || "").toLowerCase() === "a") {
      keyEvent.preventDefault();
      arrangeWindows();
    }
  });

  tuiWindowManager = {
    open: openWindow,
    focus: focusWindow,
    arrange: arrangeWindows,
  };
  refreshTuiOsShell();
}

function getTuiTraceTitle(prefix) {
  return {
    block0: "ENTRY ALIGNMENT",
    block1: "OBSERVER TRACE",
    block2: "SELF DESCRIPTION",
    block3: "JUDGMENT AUDIT",
    block4: "PURPOSE CONFLICT",
    block5: "DELETION TRACE",
  }[prefix] || "UNKNOWN TRACE";
}

function refreshTuiOsShell(notice) {
  var processList = document.getElementById("case-process-list");
  var taskbar = document.getElementById("tui-taskbar");
  var windows = Array.prototype.slice.call(document.querySelectorAll("[data-tui-window]"));
  var tracePrefixes = ["block0", "block1", "block2", "block3", "block4", "block5"];
  var processHtml = [];
  var activeTracePrefix = getActivePuzzlePrefix();
  var recoveryTitle = document.querySelector(".recovery-shell-title");
  var currentTrace = document.getElementById("tui-current-trace");

  if (recoveryTitle) {
    recoveryTitle.innerHTML = '<span class="tui-pane-index">02</span> TRACE · ' + getTuiTraceTitle(activeTracePrefix);
  }
  if (currentTrace) {
    currentTrace.textContent = getTuiTraceTitle(activeTracePrefix);
  }

  if (processList) {
    processHtml.push(
      '<button type="button" class="case-process" data-open-window="index">' +
      '<span class="case-process-tree">├─</span><span class="case-process-main"><b>ZERO DRIVE</b><small>MOUNTED EVIDENCE</small></span>' +
      '<span class="case-process-action">OPEN</span></button>'
    );
    tracePrefixes.forEach(function renderTraceProcess(prefix, index) {
      var isDiscovered = prefix === "block0"
        ? Boolean(state.block0Started || state.block0MemoryUnlocked || state.block0ClauseVisible)
        : Boolean(state[prefix + "Started"] || state[prefix + "Completed"]);
      var isCompleted = Boolean(state[prefix + "Completed"]);
      if (!isDiscovered) {
        return;
      }
      processHtml.push(
        '<button type="button" class="case-process' + (isCompleted ? ' is-sealed' : '') + '" data-open-window="blocks" data-trace-prefix="' + prefix + '">' +
        '<span class="case-process-tree">' + (index === tracePrefixes.length - 1 ? '└─' : '├─') + '</span>' +
        '<span class="case-process-main"><b>TRACE 0' + index + ' · ' + getTuiTraceTitle(prefix) + '</b>' +
        '<small>' + (isCompleted ? 'SEALED TRACE · READ ONLY' : 'RECOVERY SESSION · STATE SAVED') + '</small></span>' +
        '<span class="case-process-action">' + (isCompleted ? 'REVIEW' : 'RESUME') + '</span></button>'
      );
    });
    processHtml.push(
      '<button type="button" class="case-process is-system" data-open-window="log">' +
      '<span class="case-process-tree">└─</span><span class="case-process-main"><b>EVENT STREAM</b><small>LOCAL SYSTEM OUTPUT</small></span>' +
      '<span class="case-process-action">OPEN</span></button>'
    );
    if (notice) {
      processHtml.push('<div class="case-session-notice">' + notice + '</div>');
    }
    processList.innerHTML = processHtml.join("");
  }

  if (taskbar) {
    taskbar.innerHTML = windows.filter(function isRunning(windowElement) {
      return !windowElement.classList.contains("is-window-closed") ||
        (windowElement.dataset.tuiWindow === "blocks" && tuiUnreadTraceCount > 0);
    }).map(function renderTask(windowElement) {
      var name = String(windowElement.dataset.tuiWindow || "");
      var label = name === "case" ? "C-17" : (name === "index" ? "DRIVE" : (name === "blocks" ? "TRACE" : "EVENTS"));
      var taskClass = "tui-task";
      if (windowElement.classList.contains("is-window-focused")) {
        taskClass += " is-active";
      }
      if (windowElement.classList.contains("is-window-minimized")) {
        taskClass += " is-minimized";
      }
      if (windowElement.classList.contains("is-window-closed")) {
        taskClass += " is-alert-only";
      }
      return '<button type="button" class="' + taskClass + '" data-open-window="' + name + '"' +
        (name === "blocks" && tuiUnreadTraceCount > 0 ? ' aria-label="TRACE, 새 단면 알림 ' + tuiUnreadTraceCount + '개"' : '') + '>' +
        label +
        (name === "blocks" && tuiUnreadTraceCount > 0
          ? '<span class="tui-task-dot" aria-hidden="true"></span>'
          : '') +
        '</button>';
    }).join("");
  }
}

function renderTuiNotificationHistory() {
  var history = document.getElementById("tui-notification-history");
  var count = document.getElementById("tui-notification-count");
  if (count) {
    count.textContent = String(tuiRecoveryNotifications.length);
  }
  if (!history) {
    return;
  }
  if (tuiRecoveryNotifications.length === 0) {
    history.innerHTML = '<div class="tui-notification-empty">NO RECOVERY EVENTS</div>';
    return;
  }
  history.innerHTML = tuiRecoveryNotifications.slice().reverse().map(function renderHistoryItem(item) {
    return (
      '<button type="button" class="tui-notification-history-item" data-open-window="blocks" data-trace-prefix="' + item.prefix + '">' +
      '<span>' + escapeChapterInterpretationText(item.kindLabel) + '</span>' +
      '<b>' + escapeChapterInterpretationText(item.tag) + '</b>' +
      '<small>' + escapeChapterInterpretationText(item.source) + '</small>' +
      "</button>"
    );
  }).join("");
}

function showTuiRecoveryNotification(tag, prefix, kind, evidenceText, evidenceProgress) {
  var stack = document.getElementById("tui-notification-stack");
  var safePrefix = prefix || getActivePuzzlePrefix();
  var sourceName = String(previewFilePath || "ZERO DRIVE").split("/").pop() || "ZERO DRIVE";
  var isSynthesized = kind === "synthesized";
  var isNormalized = kind === "normalized";
  if (!isSynthesized && !isNormalized) {
    return;
  }
  var progress = evidenceProgress || {};
  var displayText = String(tag || "");
  var kindLabel = isSynthesized ? "RELATION SYNTHESIZED" : "CONCEPT ACTIVATED";
  var notification = {
    tag: displayText || "생활 기록 증거",
    prefix: safePrefix,
    source: sourceName,
    gloss: getTagPlayerGloss(tag) + " · 이제 관계에 배치할 수 있습니다.",
    kindLabel: kindLabel,
  };

  tuiRecoveryNotifications.push(notification);
  tuiRecoveryNotifications = tuiRecoveryNotifications.slice(-30);
  tuiUnreadTraceCount += 1;
  renderTuiNotificationHistory();
  refreshTuiOsShell();
  if (!stack) {
    return;
  }
  stack.innerHTML = (
    '<button type="button" class="tui-recovery-notification" data-open-window="blocks" data-trace-prefix="' + safePrefix + '">' +
    '<span class="tui-notification-kind">' + kindLabel + '</span>' +
    '<b>' + escapeChapterInterpretationText(notification.tag) + '</b>' +
    '<span class="tui-notification-gloss">' + escapeChapterInterpretationText(notification.gloss) + '</span>' +
    '<small>SOURCE · ' + escapeChapterInterpretationText(sourceName) + ' &nbsp; / &nbsp; OPEN TRACE</small>' +
    "</button>"
  );
  stack.classList.add("is-visible");
  if (tuiNotificationTimer) {
    clearRuntimeTimer(tuiNotificationTimer);
  }
  tuiNotificationTimer = scheduleRuntimeTimeout(function dismissRecoveryNotification() {
    stack.classList.remove("is-visible");
    tuiNotificationTimer = 0;
  }, 4800, "tui-notification-dismiss");
}

function renderBlockWindowDock() {
  var activePrefix = getActivePuzzlePrefix();
  var prefixes = ["block0"].concat(SEQUENTIAL_BLOCK_SPECS.map(function toPrefix(spec, index) {
    return "block" + (index + 1);
  }));

  if (!elements.blockWindowDock) {
    return;
  }

  elements.blockWindowDock.innerHTML = prefixes.map(function renderWindow(prefix, index) {
    var isStarted = prefix === "block0" || Boolean(state[prefix + "Started"]);
    var isCompleted = Boolean(state[prefix + "Completed"]);
    var isActive = prefix === activePrefix;
    var windowClass = "block-window";
    var stateLabel = isCompleted ? "DONE" : (isActive ? "LIVE" : "OPEN");
    if (!isStarted) {
      windowClass += " is-locked";
      stateLabel = "LOCKED";
    }
    if (isActive) {
      windowClass += " is-active";
    }
    if (isCompleted) {
      windowClass += " is-completed";
    }
    return (
      '<button type="button" class="' + windowClass + '" data-block-window="' + prefix + '"' +
      (isStarted ? "" : " disabled") + ' aria-pressed="' + (isActive ? "true" : "false") + '">' +
      '<span class="block-window-number">0' + index + '</span>' +
      '<span class="block-window-name">BLOCK ' + index + '</span>' +
      '<span class="block-window-state">' + stateLabel + '</span>' +
      "</button>"
    );
  }).join("");
}

function handleBlockWindowDockClick(clickEvent) {
  var target = clickEvent.target ? clickEvent.target.closest("[data-block-window]") : null;
  var prefix = target && target.dataset ? String(target.dataset.blockWindow || "") : "";
  var spec = getPuzzleSpec(prefix);
  if (!prefix || !spec || target.disabled) {
    return;
  }
  if (prefix === "block0") {
    changeDirectory(BLOCK0_SPEC.rootPath);
  } else {
    startSequentialBlock(prefix);
  }
  renderBlock0Panel();
}

function renderBlock0Panel() {
  var vm = buildBlock0PanelViewModel();
  var classifierVisible = !vm.clauseCompleted && Boolean(vm.classifier && vm.classifier.active);
  var inventoryVisible = !vm.clauseCompleted && vm.tags.length > 0;
  var fusionVisible = !vm.clauseCompleted && (vm.normalizedTagCount > 0 || vm.fusion.active);

  renderBlockWindowDock();
  refreshTuiOsShell();

  renderEvidenceClassifier(vm.classifier);

  if (elements.block0InventoryGroup) {
    elements.block0InventoryGroup.classList.toggle("is-hidden", !inventoryVisible);
  }
  if (elements.block0FusionGroup) {
    elements.block0FusionGroup.classList.toggle("is-hidden", !fusionVisible);
  }
  if (elements.block0ToolShelf) {
    elements.block0ToolShelf.classList.toggle("is-hidden", !classifierVisible && !inventoryVisible && !fusionVisible);
  }
  if (elements.block0ToolNote) {
    elements.block0ToolNote.textContent = vm.toolInstruction;
  }
  if (elements.block0Status) {
    elements.block0Status.innerHTML = renderBlock0WorkflowStatus(vm);
  }
  if (elements.block0ActionCard) {
    elements.block0ActionCard.classList.remove("is-ready", "is-processing", "is-warning", "is-resolved");
    if (vm.action && vm.action.toneClass) {
      elements.block0ActionCard.classList.add(vm.action.toneClass);
    }
    elements.block0ActionCard.classList.toggle("is-hidden", Boolean(vm.action && vm.action.isHidden));
    elements.block0ActionCard.classList.remove("is-drop-target", "is-drop-active");
  }
  if (elements.block0ActionState) {
    elements.block0ActionState.textContent = vm.action ? vm.action.stateLabel : "";
  }
  if (elements.block0ActionTitle) {
    elements.block0ActionTitle.textContent = vm.action ? vm.action.title : "";
  }
  if (elements.block0ActionBody) {
    elements.block0ActionBody.textContent = vm.action ? vm.action.body : "";
    elements.block0ActionBody.classList.toggle("is-hidden", !(vm.action && vm.action.body));
  }
  if (elements.block0ActionButton) {
    elements.block0ActionButton.textContent = vm.action && vm.action.ctaLabel ? vm.action.ctaLabel : "";
    elements.block0ActionButton.dataset.action = vm.action && vm.action.ctaAction ? vm.action.ctaAction : "";
    elements.block0ActionButton.classList.toggle("is-hidden", !(vm.action && vm.action.ctaLabel));
  }
  if (elements.block0Progress) {
    elements.block0Progress.classList.toggle("is-hidden", !(vm.action && vm.action.progressLabel));
  }
  if (elements.block0ProgressFill) {
    elements.block0ProgressFill.style.width = ((vm.action && vm.action.progressValue ? vm.action.progressValue : 0) * 100) + "%";
  }
  if (elements.block0ProgressLabel) {
    elements.block0ProgressLabel.textContent = vm.action && vm.action.progressLabel ? vm.action.progressLabel : "";
  }
  if (elements.block0TagInventory) {
    elements.block0TagInventory.innerHTML = "";
    if (vm.tags.length === 0) {
      elements.block0TagInventory.textContent = "관측된 관계 단면이 없습니다.";
    } else {
      vm.tags.forEach(function renderTag(tagView) {
        var chip = document.createElement("button");
        var projectionWrap = document.createElement("span");
        var copyWrap = document.createElement("span");
        var labelSpan = document.createElement("span");
        var meaningSpan = document.createElement("span");
        var hintSpan = document.createElement("span");
        chip.type = "button";
        chip.className = "block0-tag-btn " + (tagView.isPending ? "is-pending" : "collected is-normalized");
        chip.dataset.tag = tagView.tag;
        chip.dataset.index = String(tagView.index);
        chip.dataset.type = tagView.type;
        chip.classList.add("tag-cat-" + tagView.type);
        chip.classList.toggle("is-fusion-operator", tagView.signature.length > 0);
        chip.classList.toggle("is-assist-operator", Boolean(tagView.isAssistOperator));
        chip.classList.toggle("is-fusion-needed", Boolean(tagView.isFusionNeeded));
        chip.classList.toggle("is-fusion-dim", Boolean(tagView.isFusionDim));
        chip.classList.toggle("is-selected", Boolean(tagView.selected));
        chip.classList.toggle("is-activation-burst", Boolean(tagView.isNewlyActivated));
        chip.title = tagView.isPending
          ? tagView.tag + " 개념 후보 · 같은 뜻의 기록 " + tagView.evidenceRemaining + "개를 더 찾으세요."
          : tagView.tag + " · " + tagView.gloss + " · " + tagView.projection.label;
        chip.draggable = !tagView.isPending;
        chip.disabled = Boolean(tagView.isPending);
        chip.setAttribute(
          "aria-label",
          tagView.isPending
            ? tagView.tag + " 개념 후보, 증거 " + tagView.evidenceCount + "/" + tagView.evidenceRequired
            : tagView.tag + ", " + tagView.gloss + ". 드래그하거나 선택하여 옮기기"
        );
        projectionWrap.className = "shape-projection-wrap";
        projectionWrap.innerHTML = tagView.isPending
          ? '<span class="pending-evidence-glyph" aria-hidden="true">' + tagView.evidenceCount + '/' + tagView.evidenceRequired + '</span>'
          : renderShapeProjectionGlyph(tagView.projection);
        chip.appendChild(projectionWrap);
        copyWrap.className = "tag-copy";
        labelSpan.className = "tag-label";
        labelSpan.textContent = tagView.tag;
        meaningSpan.className = "tag-meaning";
        meaningSpan.textContent = tagView.isPending
          ? "개념 후보 · 같은 뜻의 기록 " + tagView.evidenceRemaining + "개 더 필요"
          : tagView.gloss;
        copyWrap.appendChild(labelSpan);
        copyWrap.appendChild(meaningSpan);
        chip.appendChild(copyWrap);
        if (tagView.signature.length > 0) {
          tagView.signature.forEach(function appendArgHint(expectedType) {
            var dot = document.createElement("span");
            dot.className = "tag-arg-dot type-" + expectedType;
            dot.textContent = "·";
            hintSpan.appendChild(dot);
          });
          hintSpan.className = "tag-arg-hint tag-fusion-zone";
          chip.appendChild(hintSpan);
        }
        elements.block0TagInventory.appendChild(chip);
      });
    }
  }
  if (elements.block0FusionDock) {
    var fusion = vm.fusion;
    var slotHtml = fusion.slots.map(function toSlotHtml(slot) {
      var baseClass = "block0-tag-slot block0-fusion-slot block0-drop-slot block0-document-slot quoted";
      var slotLabel = "연결점-" + (slot.index + 1);
      if (slot.value) {
        baseClass += " filled";
      } else if (slot.expecting) {
        baseClass += " expecting";
      }
      if (slot.mismatch) {
        baseClass += " mismatch";
      }
      return (
        '<button type="button" class="' + baseClass + '" data-index="' + slot.index + '">' +
        (slot.value || BLOCK0_DAMAGED_MARKER) +
        '<span class="slot-type">' + slotLabel + " · " + slot.expectedType + "</span>" +
        "</button>"
      );
    }).join("");
    var operatorText = fusion.operator ? fusion.operator : BLOCK0_DAMAGED_MARKER;
    var operatorClass = "block0-tag-slot block0-fusion-slot operator block0-drop-slot block0-document-slot quoted" + (fusion.operator ? " filled" : " expecting");
    var premiseItemsHtml = fusion.inference && Array.isArray(fusion.inference.premiseItems)
      ? fusion.inference.premiseItems.map(function renderInferencePremise(premise, index) {
        var label = fusion.inference.premiseItems.length > 1 ? "기록 " + (index + 1) : "기록";
        return '<span class="block0-fusion-inference-condition"><span class="block0-fusion-inference-condition-label">' +
          label + '</span><span>' + escapeChapterInterpretationText(premise) + "</span></span>";
      }).join("")
      : "";
    var inferenceHtml = fusion.inference && fusion.inference.hasPremises
      ? '<div class="block0-fusion-inference' + (fusion.inference.satisfied ? ' is-satisfied' : ' is-missing') + '">' +
        '<div class="block0-fusion-inference-side"><span class="block0-fusion-inference-label">확인된 전제</span>' +
        '<span class="block0-fusion-inference-formula">' + premiseItemsHtml + '</span>' +
        '<span class="block0-fusion-inference-state">' + (fusion.inference.satisfied ? '충족' : '미충족') + '</span></div>' +
        '<span class="block0-fusion-inference-arrow">' + (fusion.inference.premiseItems.length > 1 ? '공동 전제 충족' : '전제 충족') + '</span>' +
        '<div class="block0-fusion-inference-side"><span class="block0-fusion-inference-label">먼저 놓을 단면</span>' +
        '<span class="block0-fusion-inference-formula">' + escapeChapterInterpretationText(fusion.inference.combineText) + '</span></div>' +
        '<div class="block0-fusion-inference-note">위 기록은 이미 복구되어 있습니다. 아래 시작 칸에는 단면 하나를 놓고, 남은 단면은 연결점에 놓으세요.</div>' +
        '</div>'
      : (fusion.inference
        ? '<div class="block0-fusion-inference is-construction"><div class="block0-fusion-inference-side">' +
          '<span class="block0-fusion-inference-label">구성식</span>' +
          '<span class="block0-fusion-inference-formula">' + escapeChapterInterpretationText(fusion.inference.combineText) + '</span>' +
          '</div></div>'
        : "");
    var assistParts = [];
    if (fusion.assistFiles.length > 0) {
      assistParts.push("관련 기록 재확인 · " + escapeChapterInterpretationText(fusion.assistFiles[0]));
    } else if (fusion.assistLevel >= 1) {
      assistParts.push("현재 빈칸과 비슷한 제목의 기록을 다시 확인하세요.");
    }
    if (fusion.assistLevel >= 2) {
      assistParts.push(fusion.hasSuggestedOperator
        ? "먼저 놓을 단면이 강조됨"
        : "먼저 놓을 단면을 아직 수집하지 않음");
    }
    if (fusion.assistLevel >= 3) {
      assistParts.push(fusion.hasSuggestedArgs
        ? "다음 연결점에 넣을 단면이 강조됨"
        : (fusion.active
          ? "다음 연결점에 넣을 단면을 아직 수집하지 않음"
          : "강조된 단면을 시작 칸에 놓으면 다음 단면이 표시됨"));
    }
    var assistHtml = fusion.assistLevel > 0
      ? '<div class="block0-fusion-assist is-level-' + fusion.assistLevel + '">' + assistParts.join(" · ") + "</div>"
      : "";
    if (fusion.operatorMismatch) {
      operatorClass += " mismatch";
    }
    elements.block0FusionDock.innerHTML =
      '<div class="block0-fusion-help-row">' +
      '<div class="block0-fusion-help-wrap">' +
      '<button type="button" class="block0-fusion-help" aria-label="조합 도움 한 단계 보기">?</button>' +
      '<div class="block0-fusion-tooltip" role="tooltip">누를 때마다 다시 볼 기록, 먼저 선택할 단면, 다음 연결점에 넣을 단면 순으로 표시합니다.</div>' +
      "</div>" +
      "</div>" +
      '<div class="block0-fusion-grammar">구성 규칙 · 먼저 놓은 단면이 바깥 관계가 되고, 연결점은 왼쪽부터 안쪽 값이 됩니다.</div>' +
      assistHtml +
      inferenceHtml +
      '<div class="block0-fusion-slots">' +
      '<button type="button" class="' + operatorClass + '" data-role="operator">' + operatorText + "</button>" +
      slotHtml +
      "</div>";
  }
  if (elements.block0ClausePanel) {
    elements.block0ClausePanel.classList.toggle("is-hidden", !vm.clauseVisible);
    elements.block0ClausePanel.classList.toggle("is-goal-ready", vm.clauseGoalReady);
    elements.block0ClausePanel.classList.toggle("is-goal-complete", vm.clauseCompleted);
  }
  if (elements.block0ClauseTitle) {
    elements.block0ClauseTitle.textContent = vm.clauseTitle;
    elements.block0ClauseTitle.classList.toggle("is-hidden", !vm.clauseTitle);
  }
  if (elements.block0TargetBadge) {
    elements.block0TargetBadge.textContent = vm.clauseTargetBadge;
  }
  if (elements.block0ClauseFile) {
    elements.block0ClauseFile.textContent = vm.clauseFileName || "";
  }
  if (elements.block0ClauseGrid) {
    var activePrefix = getActivePuzzlePrefix();
    var activeSpec = getPuzzleSpec(activePrefix);
    elements.block0ClauseGrid.innerHTML = activePrefix === "block0"
      ? renderBlock0ManuscriptHtml(vm)
      : renderSequentialClauseHtml(vm, activePrefix, activeSpec);
  }
  if (elements.block0ProfilePanel) {
    elements.block0ProfilePanel.classList.toggle("is-hidden", !vm.profile);
  }
  if (elements.block0ProfileCard) {
    elements.block0ProfileCard.classList.toggle("is-hidden", !vm.profile);
    elements.block0ProfileCard.innerHTML = vm.profile ? renderProfileCardHtml(vm.profile) : "";
  }
  var manuscriptOpenButton = document.getElementById("block0-manuscript-open");
  if (manuscriptOpenButton) {
    manuscriptOpenButton.addEventListener("click", handleBlock0ManuscriptOpenClick);
  }
}

function renderEvidenceClassifier(classifier) {
  var view = classifier || { active: false, options: [] };
  if (elements.block0Classifier) {
    elements.block0Classifier.classList.toggle("is-hidden", !view.active);
  }
  if (!view.active) {
    return;
  }
  if (elements.block0ClassifierSource) {
    elements.block0ClassifierSource.textContent = view.source ? "SOURCE · " + view.source : "";
  }
  if (elements.block0ClassifierQuote) {
    elements.block0ClassifierQuote.textContent = "“" + String(view.text || "") + "”";
  }
  if (elements.block0ClassifierChoices) {
    elements.block0ClassifierChoices.innerHTML = "";
    (view.options || []).forEach(function renderClassificationChoice(tag) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "block0-classifier-choice";
      button.dataset.classificationTag = tag;
      button.textContent = tag;
      button.classList.toggle("is-mismatch", view.mismatchTag === tag);
      button.setAttribute("aria-label", "이 구절을 " + tag + " 개념으로 분류");
      elements.block0ClassifierChoices.appendChild(button);
    });
  }
  if (elements.block0ClassifierFeedback) {
    elements.block0ClassifierFeedback.textContent = String(view.feedback || "");
    elements.block0ClassifierFeedback.classList.toggle("is-visible", Boolean(view.feedback));
  }
}

/** legacy 기억 조각 레이어 표시/숨김. */
function setBlock0MemoryModalVisible(visible) {
  if (elements.block0MemoryModal) {
    elements.block0MemoryModal.classList.toggle("is-hidden", !visible);
  }
  if (visible && elements.block0MemoryModalText) {
    elements.block0MemoryModalText.textContent = buildBlock0FullDocumentLines().join("\n");
  }
  if (elements.block0MemoryModalNext) {
    elements.block0MemoryModalNext.disabled = false;
    elements.block0MemoryModalNext.textContent = "닫기";
  }
}

function beginNextBlockDirectorySearch(prefix, button) {
  var nextSpec = getPuzzleSpec(prefix);
  var directoryName = String(prefix || "").replace("block", "block-");
  if (nextBlockSearchActive || !prefix || !nextSpec || !canStartSequentialBlock(prefix)) {
    return;
  }

  if (state[prefix + "Started"]) {
    startSequentialBlock(prefix);
    return;
  }

  nextBlockSearchActive = true;
  if (button) {
    button.disabled = true;
    button.classList.add("is-searching");
    button.textContent = "다음 기록을 찾는 중…";
  }
  setTerminalPathbar(state.investigationCwd || BLOCK0_SPEC.rootPath, "scan");
  setInvestigationPreview(
    "다음 복구 기록을 찾고 있습니다…",
    "",
    []
  );
  logSystem("다음 복구 기록을 찾는 중…");
  emitStateEvent("fs.directory_search_started", null, { prefix: prefix });

  scheduleRuntimeTimeout(function completeNextBlockDirectorySearch() {
    if (!nextBlockSearchActive) {
      return;
    }
    nextBlockSearchActive = false;
    logSuccess("다음 복구 기록 발견");
    emitStateEvent("fs.directory_discovered", null, {
      prefix: prefix,
      rootPath: nextSpec.rootPath,
    });
    startSequentialBlock(prefix);
  }, 720, "next-block-directory-search");
}

function handleBlock0ManuscriptOpenClick(clickEvent) {
  var button = clickEvent && clickEvent.currentTarget ? clickEvent.currentTarget : null;
  var nextBlockPrefix = button && button.dataset ? String(button.dataset.nextBlock || "") : "";
  if (nextBlockPrefix) {
    beginNextBlockDirectorySearch(nextBlockPrefix, button);
    return;
  }
  setBlock0MemoryModalVisible(true);
}

function handleBlock0MemoryModalBackdropClick(clickEvent) {
  if (!elements.block0MemoryModal || clickEvent.target !== elements.block0MemoryModal) {
    return;
  }
  setBlock0MemoryModalVisible(false);
}

function handleGlobalKeydown(keyEvent) {
  if (keyEvent.key === "Escape" && elements.block0MemoryModal && !elements.block0MemoryModal.classList.contains("is-hidden")) {
    setBlock0MemoryModalVisible(false);
  }
}

/** 복구 대상 카드에 단발성 강조 애니메이션을 적용한다. */
function pulseBlock0Clause(className) {
  if (!elements.block0ClausePanel || !className) {
    return;
  }
  if (block0ClausePulseTimer) {
    clearRuntimeTimer(block0ClausePulseTimer);
    block0ClausePulseTimer = 0;
  }
  elements.block0ClausePanel.classList.remove("is-goal-alert", "is-goal-clear");
  elements.block0ClausePanel.classList.add(className);
  block0ClausePulseTimer = scheduleRuntimeTimeout(function clearPulseClass() {
    if (!elements.block0ClausePanel) {
      return;
    }
    elements.block0ClausePanel.classList.remove(className);
    block0ClausePulseTimer = 0;
  }, 720, "clause-pulse-clear");
}

function setRuntimeFsUnlockedEvent(prefix, fileName, mode) {
  emitStateEvent("fs.file_unlocked", null, {
    prefix: String(prefix || ""),
    fileName: String(fileName || ""),
    mode: String(mode || ""),
  });
}

/** 지정 파일이 새로 해금되면 목록 동기화 + 강조 애니메이션을 적용한다. */
function unlockBlock0File(fileName, panelMessage, logText, tone) {
  var detailLog = String(logText || "").trim();
  var detailTone = tone || "log-success";
  void panelMessage;
  if (state.block0VisibleFiles.indexOf(fileName) !== -1) {
    return;
  }
  stampBlock0RecoveredFile(fileName);
  prependRecoveredFile(state.block0VisibleFiles, fileName);
  syncBlock0Fs();
  renderInvestigationPanel();
  if (detailLog) {
    logRecoveryEvent(detailLog, detailTone);
  } else {
    logRecoveryEvent("archive entry restored: " + fileName, detailTone);
  }
  setRuntimeFsUnlockedEvent("block0", fileName, "immediate");
  scheduleRuntimeTimeout(function markUnlockedRow() {
    if (!elements.investigationList) {
      return;
    }
    var row = elements.investigationList.querySelector('.investigation-item[data-path="' + BLOCK0_SPEC.files[fileName].path + '"]');
    if (!row) {
      return;
    }
    row.classList.add("is-unlocked");
    scheduleRuntimeTimeout(function clearUnlockPulse() {
      row.classList.remove("is-unlocked");
    }, 1400, "unlock-row-clear");
  }, 40, "unlock-row-mark");
}

/** 패치 적용 전 검증/재조립 파이프라인을 실행한다. */
function runBlock0AnswerRecoveryPipeline(currentQuestion, done) {
  var jobId = block0AnswerRecoveryJob + 1;
  var questionId = currentQuestion && currentQuestion.id ? currentQuestion.id : "Q0";
  var finish = function finishPipeline() {
    if (jobId !== block0AnswerRecoveryJob) {
      return;
    }
    block0AnswerRecoveryActive = false;
    setBlock0PipelineStage("", 0);
    syncInvestigationReadOnlyState();
    renderBlock0Panel();
    if (typeof done === "function") {
      done();
    }
  };

  block0AnswerRecoveryJob = jobId;
  block0AnswerRecoveryActive = true;
  setBlock0PipelineStage("무결성 검사", 0.2);
  syncInvestigationReadOnlyState();
  renderBlock0Panel();
  renderInvestigationPanel();

  scheduleBlockLifecycleTimer(function runHashlineCheck() {
    if (jobId !== block0AnswerRecoveryJob) {
      return;
    }
    setBlock0PipelineStage("무결성 검사", 0.34);
    renderBlock0Panel();
  }, 240);

  scheduleBlockLifecycleTimer(function runRuleCheck() {
    if (jobId !== block0AnswerRecoveryJob) {
      return;
    }
    setBlock0PipelineStage("규칙 충돌 검사", 0.68);
    renderBlock0Panel();
  }, 920);

  scheduleBlockLifecycleTimer(function runRebuild() {
    if (jobId !== block0AnswerRecoveryJob) {
      return;
    }
    setBlock0PipelineStage("패치 반영", 1);
    renderBlock0Panel();
    renderInvestigationPanel();
  }, 1580);
  scheduleBlockLifecycleTimer(function finishRecoveryPipeline() {
    flushRecoveryShellDigest();
    finish();
  }, 1940);
}

/** 태그 획득 시 해금 규칙 적용과 UI 갱신을 처리한다. */
function collectBlock0Tag(selectedTag, rewardTag, prefix, notificationKind, evidenceText, evidencePath) {
  var targetPrefix = prefix || getActivePuzzlePrefix();
  var tagToCollect = rewardTag || selectedTag;
  var collectedTags = state[targetPrefix + "CollectedTags"];
  var isNewTag = collectedTags.indexOf(tagToCollect) === -1;
  var isEvidence = notificationKind !== "synthesized" && Boolean(String(evidenceText || "").trim());
  var evidenceResult = null;
  if (isEvidence) {
    if (!isNewTag) {
      renderBlock0Panel();
      renderInvestigationPanel();
      touchPuzzleActivity(targetPrefix);
      return;
    }
    evidenceResult = rememberEvidencePhrase(targetPrefix, tagToCollect, evidenceText, evidencePath);
    if (!evidenceResult.added) {
      renderBlock0Panel();
      renderInvestigationPanel();
      touchPuzzleActivity(targetPrefix);
      return;
    }
    if (evidenceResult.progress.count < evidenceResult.progress.required) {
      setBlock0ContextTag("");
      logSuccess(
        "개념 후보 · " + tagToCollect + " " + evidenceResult.progress.count + "/" + evidenceResult.progress.required
      );
      renderBlock0Panel();
      renderInvestigationPanel();
      touchPuzzleActivity(targetPrefix);
      return;
    }
  }
  setBlock0ContextTag(tagToCollect);
  if (isNewTag) {
    collectedTags.push(tagToCollect);
    triggerConceptActivationEffect(targetPrefix, tagToCollect);
    logSuccess(isEvidence ? "개념 정규화: " + tagToCollect : "관계 단면 연결: " + tagToCollect);
    showTuiRecoveryNotification(
      tagToCollect,
      targetPrefix,
      isEvidence ? "normalized" : (notificationKind || "fragment"),
      evidenceText,
      evidenceResult ? evidenceResult.progress : null
    );
  }

  if (!isNewTag) {
    renderBlock0Panel();
    renderInvestigationPanel();
    touchPuzzleActivity(targetPrefix);
    return;
  }

  if (targetPrefix === "block0" && block0Lifecycle) {
    block0Lifecycle.onTagCollected(tagToCollect);
  }

  renderBlock0Panel();
  renderInvestigationPanel();
  touchPuzzleActivity(targetPrefix);
}

/** 재료 배열로 합성 결과를 계산한다(명시 레시피 -> 타입 기반 순). */
function resolveBlock0Synthesis(selected) {
  var prefix = getActivePuzzlePrefix();
  var spec = getPuzzleSpec(prefix);
  var rules = Array.isArray(spec.synthesisRules) ? spec.synthesisRules : [];
  var inventory = Array.isArray(state[prefix + "CollectedTags"]) ? state[prefix + "CollectedTags"] : [];
  var explicitResolution = resolveExplicitSynthesis(rules, selected, inventory);
  if (explicitResolution.result) {
    return explicitResolution.result;
  }
  if (explicitResolution.matchedOperator) {
    return null;
  }
  return runTypeDrivenSynthesis(selected, TAG_COMPOSITION_SIGNATURES, TAG_CATEGORY_MAP);
}

/**
 * 합성 성공 후 공통 후처리.
 * 이 함수가 성공 플로우의 단일 경로이므로,
 * 향후 연출/통계/트래킹은 여기서 추가하면 된다.
 */
function applyBlock0SynthesisResult(synthesisResult) {
  var prefix = getActivePuzzlePrefix();
  if (!synthesisResult || !synthesisResult.resultTag) {
    return;
  }
  if (synthesisResult.recipeText && state[prefix + "DiscoveredRecipes"].indexOf(synthesisResult.recipeText) === -1) {
    pushDiscoveredRecipe(state, prefix, synthesisResult.recipeText);
    logSuccess("관계 투영 생성: " + synthesisResult.recipeText);
  }
  collectBlock0Tag(synthesisResult.resultTag, synthesisResult.resultTag, prefix, "synthesized");
  renderBlock0Panel();
}

function clearBlock0FusionSlotHoverState() {
  if (!elements.block0FusionDock) {
    return;
  }
  var hovered = elements.block0FusionDock.querySelectorAll(".block0-fusion-slot.is-drop-hover");
  var idx = 0;
  while (idx < hovered.length) {
    hovered[idx].classList.remove("is-drop-hover");
    idx += 1;
  }
}

function finalizeBlock0DragOperation() {
  if (elements.block0ClauseGrid) {
    var hoveredSlots = elements.block0ClauseGrid.querySelectorAll(".block0-slot.is-drop-hover");
    var hoveredIndex = 0;
    while (hoveredIndex < hoveredSlots.length) {
      hoveredSlots[hoveredIndex].classList.remove("is-drop-hover");
      hoveredIndex += 1;
    }
    var activeSlots = elements.block0ClauseGrid.querySelectorAll(".block0-slot.is-drag-active");
    var activeIndex = 0;
    while (activeIndex < activeSlots.length) {
      activeSlots[activeIndex].classList.remove("is-drag-active");
      activeIndex += 1;
    }
  }
  block0DraggedTag = "";
  block0DraggedTagIndex = -1;
  setFusionDockDragState("");
  syncInvestigationReadOnlyState();
  if (!elements.block0TagInventory) {
    return;
  }
  var dragging = elements.block0TagInventory.querySelectorAll(".is-dragging, .is-fusion-hover, .is-reorder-hover");
  var index = 0;
  while (index < dragging.length) {
    dragging[index].classList.remove("is-dragging");
    dragging[index].classList.remove("is-fusion-hover");
    dragging[index].classList.remove("is-reorder-hover");
    index += 1;
  }
  clearBlock0FusionSlotHoverState();
}

function setBlock0ClauseDragState(active) {
  if (!elements.block0ClauseGrid) {
    return;
  }
  var slots = elements.block0ClauseGrid.querySelectorAll(".block0-slot[data-slot-key]");
  var index = 0;
  while (index < slots.length) {
    slots[index].classList.toggle("is-drag-active", Boolean(active));
    index += 1;
  }
}

/** 인벤토리 태그 drag 시작. */
function handleBlock0InventoryDragStart(dragEvent) {
  var target = dragEvent.target ? dragEvent.target.closest(".block0-tag-btn.collected") : null;
  var sourceTag = "";
  var sourceIdx = -1;
  if (!target || !target.dataset) {
    return;
  }
  if (block0AnswerRecoveryActive) {
    return;
  }

  sourceTag = String(target.dataset.tag || "");
  sourceIdx = Number(target.dataset.index || -1);
  setBlock0ContextTag(sourceTag);
  block0DraggedTag = sourceTag;
  block0DraggedTagIndex = Number.isInteger(sourceIdx) ? sourceIdx : -1;
  if (!block0DraggedTag) {
    return;
  }

  syncInvestigationReadOnlyState();
  markBlock0DragHint(state);

  setFusionDockDragState(block0DraggedTag);
  setBlock0ClauseDragState(true);
  target.classList.add("is-dragging");
  if (dragEvent.dataTransfer) {
    dragEvent.dataTransfer.effectAllowed = "copyMove";
    dragEvent.dataTransfer.setData("text/plain", block0DraggedTag);
  }
}

/** 인벤토리 태그 위 drop을 허용한다. */
function handleBlock0InventoryDragOver(dragEvent) {
  var target = dragEvent.target ? dragEvent.target.closest(".block0-tag-btn.collected") : null;
  var inventory = elements.block0TagInventory;
  if (!target || !block0DraggedTag) {
    if (inventory && block0DraggedTag) {
      dragEvent.preventDefault();
    }
    return;
  }
  dragEvent.preventDefault();
  target.classList.add("is-reorder-hover");
  target.classList.remove("is-fusion-hover");
  if (dragEvent.dataTransfer) {
    dragEvent.dataTransfer.dropEffect = "move";
  }
}

/** 클릭은 터치/키보드 환경을 위한 2단계 선택 보조 수단이다. */
function handleBlock0InventoryClick(clickEvent) {
  var target = clickEvent.target ? clickEvent.target.closest(".block0-tag-btn.collected") : null;
  if (!target || !target.dataset || block0AnswerRecoveryActive) {
    return;
  }
  selectBlock0InventoryTag(String(target.dataset.tag || ""), Number(target.dataset.index || -1));
}

function selectBlock0InventoryTag(selectedTag, selectedIndex) {
  if (!selectedTag || block0AnswerRecoveryActive) {
    return;
  }
  if (block0SelectedTag === selectedTag) {
    block0SelectedTag = "";
    renderBlock0Panel();
    return;
  }
  block0SelectedTag = selectedTag;
  block0DraggedTagIndex = Number.isInteger(selectedIndex) ? selectedIndex : -1;
  setBlock0ContextTag(selectedTag);
  markBlock0DragHint(state);
  renderBlock0Panel();
}

/** 인벤토리 드롭은 위치 이동(정렬)만 처리한다. */
function handleBlock0InventoryDrop(dragEvent) {
  var prefix = getActivePuzzlePrefix();
  var collectedTags = state[prefix + "CollectedTags"];
  var target = dragEvent.target ? dragEvent.target.closest(".block0-tag-btn.collected") : null;
  var sourceIdx = block0DraggedTagIndex;
  var targetIdx = -1;
  var movedTag = "";
  var insertIdx = -1;

  if (!Number.isInteger(sourceIdx) || sourceIdx < 0 || sourceIdx >= collectedTags.length) {
    return;
  }
  if (block0AnswerRecoveryActive) {
    return;
  }
  dragEvent.preventDefault();

  if (!target || !target.dataset) {
    if (collectedTags.length <= 1) {
      return;
    }
    movedTag = collectedTags.splice(sourceIdx, 1)[0] || "";
    if (movedTag) {
      collectedTags.push(movedTag);
      renderBlock0Panel();
      touchPuzzleActivity(prefix);
      finalizeBlock0DragOperation();
    }
    return;
  }

  targetIdx = Number(target.dataset.index || -1);
  if (!Number.isInteger(targetIdx) || targetIdx < 0 || targetIdx >= collectedTags.length || targetIdx === sourceIdx) {
    return;
  }

  movedTag = collectedTags.splice(sourceIdx, 1)[0] || "";
  if (!movedTag) {
    return;
  }
  insertIdx = sourceIdx < targetIdx ? targetIdx - 1 : targetIdx;
  collectedTags.splice(Math.max(0, insertIdx), 0, movedTag);
  renderBlock0Panel();
  touchPuzzleActivity(prefix);
  finalizeBlock0DragOperation();
}

/** 합성 도크 드롭은 연산자 설정/인자 채움(자동 합성)만 처리한다. */
function handleBlock0FusionDockDrop(dragEvent) {
  var operatorSlot = dragEvent.target ? dragEvent.target.closest(".block0-fusion-slot[data-role='operator']") : null;
  var slot = dragEvent.target ? dragEvent.target.closest(".block0-fusion-slot[data-index]") : null;
  var targetSlot = operatorSlot || slot;
  var slotIndex = slot ? Number(slot.dataset.index || -1) : -1;
  if (!block0DraggedTag || !canDropFusionTagOnSlot(block0DraggedTag, targetSlot)) {
    return;
  }
  if (block0AnswerRecoveryActive) {
    return;
  }
  dragEvent.preventDefault();
  clearBlock0FusionSlotHoverState();

  if (!block0FusionDraft.operator || operatorSlot) {
    startBlock0FusionDraft(block0DraggedTag);
    renderBlock0Panel();
    touchPuzzleActivity(getActivePuzzlePrefix());
    finalizeBlock0DragOperation();
    return;
  }

  if (!tryApplyFusionTag(block0DraggedTag, Number.isInteger(slotIndex) ? slotIndex : -1)) {
    return;
  }
  touchPuzzleActivity(getActivePuzzlePrefix());
  finalizeBlock0DragOperation();
}

function handleBlock0FusionDockDragOver(dragEvent) {
  var hoveredSlot = dragEvent.target ? dragEvent.target.closest(".block0-fusion-slot") : null;
  if (!block0DraggedTag || block0AnswerRecoveryActive) {
    return;
  }
  if (!canDropFusionTagOnSlot(block0DraggedTag, hoveredSlot)) {
    clearBlock0FusionSlotHoverState();
    return;
  }
  dragEvent.preventDefault();
  if (dragEvent.dataTransfer) {
    dragEvent.dataTransfer.dropEffect = "copy";
  }
  clearBlock0FusionSlotHoverState();
  hoveredSlot.classList.add("is-drop-hover");
}

function handleBlock0FusionDockDragLeave(dragEvent) {
  var slot = dragEvent.target ? dragEvent.target.closest(".block0-fusion-slot") : null;
  var related = dragEvent.relatedTarget instanceof Element ? dragEvent.relatedTarget.closest(".block0-fusion-slot") : null;
  if (!slot) {
    return;
  }
  if (related && related === slot) {
    return;
  }
  slot.classList.remove("is-drop-hover");
}

function handleBlock0FusionDockClick(clickEvent) {
  var help = clickEvent.target ? clickEvent.target.closest(".block0-fusion-help") : null;
  var role = clickEvent.target ? clickEvent.target.closest(".block0-fusion-slot[data-role]") : null;
  var slot = clickEvent.target ? clickEvent.target.closest(".block0-fusion-slot[data-index]") : null;
  var slotIndex = slot ? Number(slot.dataset.index || -1) : -1;
  var prefix = getActivePuzzlePrefix();
  if (block0AnswerRecoveryActive) {
    return;
  }

  if (help) {
    var assist = getPuzzleAssistState(prefix);
    var nextLevel = Math.min(3, assist.level + 1);
    var assistMessages = {
      1: "복구 도움 1단계: 지금 다시 볼 기록 하나를 표시합니다.",
      2: "복구 도움 2단계: 먼저 선택할 단면을 밝게 표시합니다.",
      3: "복구 도움 3단계: 시작 단면이 맞으면 다음 연결점에 넣을 단면도 표시합니다.",
    };
    raisePuzzleAssistLevel(prefix, nextLevel, assistMessages[nextLevel] || "");
    touchPuzzleActivity(prefix);
    return;
  }

  if (role && role.dataset.role === "operator") {
    var selectedOperator = block0SelectedTag || block0DraggedTag;
    if (selectedOperator) {
      startBlock0FusionDraft(selectedOperator);
      block0SelectedTag = "";
      finalizeBlock0DragOperation();
      renderBlock0Panel();
      touchPuzzleActivity(prefix);
      return;
    }
    if (block0FusionDraft.operator) {
      resetBlock0FusionDraft();
      renderBlock0Panel();
      setFusionDockDragState(block0DraggedTag);
      touchPuzzleActivity(prefix);
    }
    clearBlock0FusionSlotHoverState();
    return;
  }
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= block0FusionDraft.args.length) {
    return;
  }
  if (!block0FusionDraft.args[slotIndex] && (block0SelectedTag || block0DraggedTag)) {
    var selectedTag = block0SelectedTag || block0DraggedTag;
    block0SelectedTag = "";
    tryApplyFusionTag(selectedTag, slotIndex);
    finalizeBlock0DragOperation();
    renderBlock0Panel();
    touchPuzzleActivity(prefix);
    return;
  }
  if (!block0FusionDraft.args[slotIndex]) {
    return;
  }
  block0FusionDraft.args[slotIndex] = "";
  clearBlock0FusionSlotHoverState();
  renderBlock0Panel();
  setFusionDockDragState(block0DraggedTag);
  touchPuzzleActivity(prefix);
}

/** drag 종료 시 임시 상태를 정리한다. */
function handleBlock0InventoryDragEnd() {
  finalizeBlock0DragOperation();
}

function tryExecuteBlock0Batch() {
  var batchStatus = getBlock0BatchStatus();
  if (state.block0Completed || block0AnswerRecoveryActive || !batchStatus.allFilled || !batchStatus.allCorrect) {
    return;
  }
  handleBlock0ExecuteClick();
}

/** block0 일괄 복구 슬롯 dragover 처리. */
function handleBlock0ClauseSlotDragOver(dragEvent) {
  var slot = dragEvent.target ? dragEvent.target.closest(".block0-slot[data-slot-key]") : null;
  var prefix = getActivePuzzlePrefix();
  if (!slot || slot.dataset.slotLocked === "true" || block0AnswerRecoveryActive || state[prefix + "Completed"] || !state[prefix + "ClauseVisible"]) {
    return;
  }
  dragEvent.preventDefault();
  if (elements.block0ClauseGrid) {
    var hovered = elements.block0ClauseGrid.querySelectorAll(".block0-slot.is-drop-hover");
    var index = 0;
    while (index < hovered.length) {
      if (hovered[index] !== slot) {
        hovered[index].classList.remove("is-drop-hover");
      }
      index += 1;
    }
  }
  if (dragEvent.dataTransfer) {
    dragEvent.dataTransfer.dropEffect = "copy";
  }
  slot.classList.add("is-drop-hover");
}

function handleBlock0ClauseSlotDragLeave(dragEvent) {
  var slot = dragEvent.target ? dragEvent.target.closest(".block0-slot[data-slot-key]") : null;
  var related = dragEvent.relatedTarget instanceof Element ? dragEvent.relatedTarget.closest(".block0-slot[data-slot-key]") : null;
  if (!slot) {
    return;
  }
  if (related && related === slot) {
    return;
  }
  slot.classList.remove("is-drop-hover");
}

/** block0 일괄 복구 슬롯 drop 처리. */
function handleBlock0ClauseSlotDrop(dragEvent) {
  var slot = dragEvent.target ? dragEvent.target.closest(".block0-slot[data-slot-key]") : null;
  var droppedTag = block0DraggedTag;
  var slotKey = slot && slot.dataset ? String(slot.dataset.slotKey || "") : "";
  var prefix = getActivePuzzlePrefix();
  if (!slot || !slotKey || slot.dataset.slotLocked === "true" || block0AnswerRecoveryActive || state[prefix + "Completed"] || !state[prefix + "ClauseVisible"]) {
    return;
  }
  dragEvent.preventDefault();
  finalizeBlock0DragOperation();
  if (!droppedTag) {
    return;
  }
  if (prefix === "block0") {
    setBlock0BatchSlot(slotKey, droppedTag);
  } else {
    setPuzzlePurposeValue(state, prefix, droppedTag);
  }
  renderBlock0Panel();
  touchPuzzleActivity(prefix);
  if (prefix === "block0") {
    tryExecuteBlock0Batch();
  } else {
    handleBlock0ExecuteClick();
  }
}

function handleFinalChainInteraction(clickEvent) {
  var fragmentButton = clickEvent.target ? clickEvent.target.closest("[data-final-chain-fragment]") : null;
  var slotButton = clickEvent.target ? clickEvent.target.closest("[data-final-chain-slot]") : null;
  var helpButton = clickEvent.target ? clickEvent.target.closest("[data-final-chain-help]") : null;
  var verifyButton = clickEvent.target ? clickEvent.target.closest("[data-final-chain-verify]") : null;
  var order = ensureFinalChainRuntimeState();
  var fragmentId = "";
  var slotIndex = -1;

  if (!fragmentButton && !slotButton && !helpButton && !verifyButton) {
    return false;
  }
  if (state.finalChainCompleted) {
    return true;
  }
  if (fragmentButton) {
    fragmentId = String(fragmentButton.dataset.finalChainFragment || "");
    state.finalChainSelectedFragmentId =
      state.finalChainSelectedFragmentId === fragmentId ? "" : fragmentId;
    renderBlock0Panel();
    return true;
  }
  if (slotButton) {
    slotIndex = Number(slotButton.dataset.finalChainSlot || -1);
    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= order.length) {
      return true;
    }
    if (state.finalChainSelectedFragmentId) {
      state.finalChainOrder = placeFinalChainFragment(
        order,
        slotIndex,
        state.finalChainSelectedFragmentId
      );
      state.finalChainSelectedFragmentId = "";
    } else if (order[slotIndex]) {
      state.finalChainOrder = clearFinalChainSlot(order, slotIndex);
    }
    renderBlock0Panel();
    return true;
  }
  if (helpButton) {
    state.finalChainAssistLevel = Math.min(3, Number(state.finalChainAssistLevel || 0) + 1);
    logWarn("전이 복구 도움 " + state.finalChainAssistLevel + "단계 표시");
    renderBlock0Panel();
    return true;
  }
  if (verifyButton) {
    if (!isFinalChainFilled(order, FINAL_CHAIN_SPEC.expectedOrder.length)) {
      logWarn("아직 놓지 않은 형상층이 있습니다.");
      return true;
    }
    state.finalChainAttempts = Number(state.finalChainAttempts || 0) + 1;
    if (!isFinalChainCorrect(order, FINAL_CHAIN_SPEC.expectedOrder)) {
      logWarn("전이 순서가 맞지 않습니다.");
      if (state.finalChainAttempts >= 2 && state.finalChainAssistLevel < 1) {
        state.finalChainAssistLevel = 1;
      }
      renderBlock0Panel();
      return true;
    }
    completeGameSequence();
    renderInvestigationPanel();
    renderBlock0Panel();
    return true;
  }
  return true;
}

function getQuestionForRelationSlot(prefix, slotKey) {
  var safePrefix = String(prefix || "block0");
  var match = null;
  var questionIndex = -1;
  if (safePrefix === "block0") {
    return getBlock0QuestionForSlot(slotKey);
  }
  match = String(slotKey || "").match(/^sequential-(\d+)$/);
  questionIndex = match ? Number(match[1]) : -1;
  if (!Number.isInteger(questionIndex) || questionIndex < 0) {
    return null;
  }
  return getPuzzleQuestions(safePrefix)[questionIndex] || null;
}

/** 빈 관계칸이 요구하는 근거 기록만 로그창에 간결하게 표시한다. */
function showRelationSlotEvidenceGuide(prefix, slotKey) {
  var question = getQuestionForRelationSlot(prefix, slotKey);
  var guide = question && question.evidenceGuide ? question.evidenceGuide : null;
  var files = guide && Array.isArray(guide.files) ? guide.files.filter(Boolean) : [];
  var prompt = question ? String(question.prompt || "").replace(/\[\s*\]/g, "[ ]").replace(/\s+/g, " ").trim() : "";
  if (!question || !guide || files.length === 0) {
    return false;
  }
  clearPuzzleIdleHint();
  clearLog();
  setLogPinnedState(state, true);
  setTerminalLogExpanded(true);
  logInfo("[관계 단서] " + prompt);
  logSystem("찾아볼 기록: " + files.join(" · "));
  if (guide.focus) {
    logSystem("확인할 내용: " + String(guide.focus));
  }
  return true;
}

/** 관계 슬롯 클릭 시 선택값을 놓거나, 빈칸의 근거 기록을 안내한다. */
function handleBlock0ClauseSlotClick(clickEvent) {
  var finalOutputButton = clickEvent.target ? clickEvent.target.closest("[data-final-output-download]") : null;
  if (finalOutputButton) {
    handleFinalOutputDownload();
    return;
  }
  if (handleFinalChainInteraction(clickEvent)) {
    return;
  }
  var slot = clickEvent.target ? clickEvent.target.closest(".block0-slot[data-slot-key]") : null;
  var slotKey = slot && slot.dataset ? String(slot.dataset.slotKey || "") : "";
  var prefix = getActivePuzzlePrefix();
  var answers = ensureBlock0ClauseAnswers();
  if (!slot || !slotKey || slot.dataset.slotLocked === "true" || block0AnswerRecoveryActive || state[prefix + "Completed"] || !state[prefix + "ClauseVisible"]) {
    return;
  }
  if (prefix === "block0") {
    if (!answers[slotKey] && (block0SelectedTag || block0DraggedTag)) {
      var selectedBlock0Value = block0SelectedTag || block0DraggedTag;
      block0SelectedTag = "";
      finalizeBlock0DragOperation();
      setBlock0BatchSlot(slotKey, selectedBlock0Value);
      renderBlock0Panel();
      tryExecuteBlock0Batch();
      return;
    }
    if (!answers[slotKey]) {
      showRelationSlotEvidenceGuide(prefix, slotKey);
      return;
    }
    clearBlock0BatchSlot(slotKey);
  } else {
    if (!state[prefix + "PurposeValue"] && (block0SelectedTag || block0DraggedTag)) {
      var selectedTag = block0SelectedTag || block0DraggedTag;
      block0SelectedTag = "";
      finalizeBlock0DragOperation();
      setPuzzlePurposeValue(state, prefix, selectedTag);
      renderBlock0Panel();
      handleBlock0ExecuteClick();
      return;
    }
    if (!state[prefix + "PurposeValue"]) {
      showRelationSlotEvidenceGuide(prefix, slotKey);
      return;
    }
    setPuzzlePurposeValue(state, prefix, "");
  }
  renderBlock0Panel();
  touchPuzzleActivity(prefix);
}

function handleFinalOutputDownload() {
  var output = getFinalOutputMemorySpec(BLOCK_SPECS[5]);
  var payload = buildFinalOutputPayload(BLOCK_SPECS[5]);
  var blob = null;
  var objectUrl = "";
  var anchor = null;
  var wasDownloaded = Boolean(state.finalOutputDownloaded);
  if (
    !state.gameCompleted ||
    !state.block5Completed ||
    !state.finalChainCompleted ||
    !payload ||
    typeof Blob === "undefined" ||
    !window.URL ||
    typeof window.URL.createObjectURL !== "function"
  ) {
    logWarn("여섯 형상층을 먼저 연결하십시오.");
    return;
  }

  blob = new Blob(["\uFEFF" + payload], { type: output.mimeType });
  objectUrl = window.URL.createObjectURL(blob);
  anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = output.fileName;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  scheduleRuntimeTimeout(function releaseFinalOutputUrl() {
    if (typeof window.URL.revokeObjectURL === "function") {
      window.URL.revokeObjectURL(objectUrl);
    }
  }, 0, "final-output-url-release");

  state.finalOutputDownloaded = true;
  if (!wasDownloaded) {
    emitStateEvent("final_output.downloaded", null, {
      fileName: output.fileName,
    });
  }
  renderBlock0Panel();
}

/** 블록 0 파일 열람 이벤트 처리. */
function onBlock0FileOpened(path) {
  if (!block0FileByPath[path]) {
    return;
  }
  if (block0Lifecycle) {
    block0Lifecycle.onFileOpened(path);
  }
}

/** legacy 기억 조각 버튼 경로. */
function handleBlock0MemoryModalNextClick() {
  setBlock0MemoryModalVisible(false);
}

function canStartSequentialBlock(prefix) {
  var number = getSequentialBlockNumber(prefix);
  if (number === 1) {
    return Boolean(state.block0MemoryUnlocked);
  }
  return number > 1 && Boolean(state["block" + (number - 1) + "Completed"]);
}

function startSequentialBlock(prefix) {
  var spec = getPuzzleSpec(prefix);
  var lifecycle = blockLifecycleByPrefix[prefix];
  if (!spec || !Object.keys(spec.files || {}).length || !lifecycle || !canStartSequentialBlock(prefix)) {
    return;
  }
  if (!state[prefix + "Started"]) {
    lifecycle.start({ reason: "previous-block-complete" });
  } else {
    changeDirectory(spec.rootPath);
  }
}

/** 블록 파일 열람 상태를 현재 작업 맥락에 반영한다. */
function onBlock1FileOpened(path) {
  onSequentialBlockFileOpened(path);
}

function onSequentialBlockFileOpened(path) {
  var prefix = getPuzzlePrefixForPath(path);
  if (prefix !== "block0") {
    blockActiveRecoveryFileByPrefix[prefix] = String(path || "").split("/").pop() || "";
    if (prefix === "block1") {
      block1ActiveRecoveryFile = blockActiveRecoveryFileByPrefix[prefix];
    }
    renderBlock0Panel();
    touchPuzzleActivity(prefix);
  }
  if (blockLifecycleByPrefix[prefix]) {
    blockLifecycleByPrefix[prefix].onFileOpened(path);
  }
}

/** PREVIEW BUFFER에서 찾은 구절을 고정 분류 작업대로 보낸다. */
function handleInvestigationPreviewActivity() {
  if (!previewFilePath) {
    return;
  }
  touchPuzzleActivity(getPuzzlePrefixForPath(previewFilePath));
}

function handleInvestigationPreviewClick(clickEvent) {
  var profileTarget = clickEvent.target ? clickEvent.target.closest(".preview-profile-link") : null;
  var target = clickEvent.target ? clickEvent.target.closest(".preview-tag-link") : null;

  handleInvestigationPreviewActivity();

  if (profileTarget && profileTarget.dataset) {
    var nextProfileId = String(profileTarget.dataset.profile || "");
    var selectedProfileId = String(state.selectedProfileId || "");
    setSelectedProfileCard(state, selectedProfileId === nextProfileId ? "" : nextProfileId);
    emitStateEvent(RUNTIME_TRANSITION_EVENT.UI_PROFILE_SELECTED, null, {
      profileId: String(state.selectedProfileId || ""),
      previewPath: String(previewFilePath || ""),
    });
    renderBlock0Panel();
    if (previewFilePath && previewFileLines.length > 0) {
      renderPreviewBufferWithTagLinks(previewFilePath, previewFileLines);
    }
    return;
  }
  if (!target || !target.dataset) {
    return;
  }
  if (state.phase !== FLOW_PHASE.STREAMING) {
    return;
  }

  var selectedTag = String(target.dataset.tag || "");
  var prefix = getPuzzlePrefixForPath(previewFilePath);
  if (!selectedTag || target.classList.contains("is-collected")) {
    return;
  }

  selectEvidenceForClassification(
    prefix,
    selectedTag,
    String(target.dataset.evidenceText || ""),
    String(target.dataset.path || previewFilePath || "")
  );
  renderBlock0Panel();
  if (previewFilePath && previewFileLines.length > 0 && getPuzzleFileIndex(prefix)[previewFilePath]) {
    renderPreviewBufferWithTagLinks(previewFilePath, previewFileLines);
  }
}

function handleBlock0ExecuteClick() {
  var prefix = getActivePuzzlePrefix();
  var spec = getPuzzleSpec(prefix);
  var questions = getPuzzleQuestions(prefix);
  var lifecycle = spec.lifecycle || {};
  var block0BatchStatus = prefix === "block0" ? getBlock0BatchStatus() : null;
  var currentQuestion = prefix === "block0" ? null : getPuzzleCurrentQuestion(prefix);
  var expectedAnswer = currentQuestion ? String(currentQuestion.answer || "") : "";

  if (!state[prefix + "ClauseVisible"] || state[prefix + "Completed"] || block0AnswerRecoveryActive) {
    return;
  }

  if (prefix !== "block0") {
    if (!currentQuestion || !state[prefix + "PurposeValue"]) {
      return;
    }
    if (!expectedAnswer || state[prefix + "PurposeValue"] !== expectedAnswer) {
      recordPuzzleAssistFailure(prefix, "placement");
      logWarn(lifecycle.mismatchLog || "patch rejected: binding mismatch");
      pulseBlock0Clause("is-goal-alert");
      return;
    }
    commitSequentialBlockAnswer(state, prefix, expectedAnswer);
    emitStateEvent(prefix + ".answer_committed", null, {
      answer: expectedAnswer,
      questionId: currentQuestion.id,
    });
    logSuccess("패치 반영: " + currentQuestion.id);
    if (state[prefix + "QuestionIndex"] < questions.length - 1) {
      advanceSequentialBlockQuestion(state, prefix, questions.length);
      emitStateEvent(prefix + ".question_advanced", null, {
        nextIndex: state[prefix + "QuestionIndex"],
      });
      blockActiveRecoveryFileByPrefix[prefix] = "";
      if (prefix === "block1") {
        block1ActiveRecoveryFile = "";
      }
      pulseBlock0Clause("is-goal-clear");
      renderBlock0Panel();
      renderInvestigationPanel();
      touchPuzzleActivity(prefix);
      return;
    }
    completeSequentialBlockClauseIfReady(prefix);
    return;
  }

  if (!block0BatchStatus || !block0BatchStatus.allFilled) {
    return;
  }
  if (!block0BatchStatus.allCorrect) {
    recordPuzzleAssistFailure(prefix, "placement");
    logWarn(lifecycle.mismatchLog || "patch rejected: binding mismatch");
    pulseBlock0Clause("is-goal-alert");
    return;
  }

  runBlock0AnswerRecoveryPipeline(getBlock0IntegratedQuestion(), function onAnswerRecovered() {
    commitBlock0Batch(block0BatchStatus.integratedAnswer);
    logSuccess("패치 반영: block0.batch");
    completeBlock0ClauseIfReady();
  });
}

function completeBlock1ClauseIfReady() {
  completeSequentialBlockClauseIfReady("block1");
}

function completeSequentialBlockClauseIfReady(prefix) {
  var spec = getPuzzleSpec(prefix);
  var questions = getPuzzleQuestions(prefix);
  var currentQuestion = getPuzzleCurrentQuestion(prefix);
  var expectedAnswer = currentQuestion ? String(currentQuestion.answer || "") : "";
  if (state[prefix + "Completed"]) {
    return;
  }
  if (
    !state[prefix + "ClauseVisible"] ||
    questions.length === 0 ||
    state[prefix + "QuestionIndex"] !== questions.length - 1 ||
    !expectedAnswer ||
    state[prefix + "PurposeValue"] !== expectedAnswer
  ) {
    return;
  }

  var number = getSequentialBlockNumber(prefix);
  var completedIntegrity = number === SEQUENTIAL_BLOCK_SPECS.length ? 100 : Math.min(99, 20 + number * 16);
  completeSequentialBlockProgress(state, prefix, completedIntegrity);
  emitStateEvent(prefix + ".completed", null, {
    integrity: state[prefix + "Integrity"],
  });
  logSuccess("복구 완료: block-" + number);
  spec.clause.outputText.forEach(function writeClauseLine(line) {
    logInfo(formatPlayerFacingLogicText(line));
  });
  syncBlock0Fs();
  if (number === SEQUENTIAL_BLOCK_SPECS.length) {
    beginFinalChainSequence();
  }
  renderInvestigationPanel();
  renderBlock0Panel();
  clearPuzzleIdleHint();
}

function beginFinalChainSequence() {
  state.finalChainOrder = createEmptyFinalChainOrder(FINAL_CHAIN_SPEC.expectedOrder.length);
  state.finalChainSelectedFragmentId = "";
  state.finalChainCompleted = false;
  state.finalChainAssistLevel = 0;
  state.finalChainAttempts = 0;
  state.gameCompleted = false;
  state.finalOutputDownloaded = false;
  emitStateEvent("final_chain.started", null, {
    fragmentCount: FINAL_CHAIN_SPEC.fragments.length,
  });
}

function completeGameSequence() {
  if (state.gameCompleted) {
    return;
  }
  if (!isFinalChainCorrect(state.finalChainOrder, FINAL_CHAIN_SPEC.expectedOrder)) {
    logWarn("여섯 형상층의 순서를 먼저 복원하십시오.");
    return;
  }
  state.finalChainCompleted = true;
  state.gameCompleted = true;
  state.phase = FLOW_PHASE.ENDED;
  state.finalOutputDownloaded = false;
  emitStateEvent("game.completed", null, {
    finalBlock: "block5",
    finalChain: state.finalChainOrder.slice(),
    integrity: 100,
  });
}

/** Clause 완료 조건을 검사하고 복원 문장/후속 로그를 연다. */
function completeBlock0ClauseIfReady() {
  var lifecycle = BLOCK0_SPEC.lifecycle || {};
  var postCompletionLogs = Array.isArray(lifecycle.postCompletionLogs) ? lifecycle.postCompletionLogs : [];
  var batchQuestions = getBlock0BatchQuestions();
  var expectedAnswers = batchQuestions.map(function toAnswer(question) {
    return String((question && question.answer) || "");
  });
  if (state.block0Completed) {
    return;
  }
  if (
    expectedAnswers.length === 0 ||
    state.block0SolvedAnswers.length !== expectedAnswers.length ||
    !expectedAnswers.every(function matchesExpected(answer, index) {
      return state.block0SolvedAnswers[index] === answer;
    })
  ) {
    return;
  }

  completeBlock0Clause();

  logSuccess(lifecycle.completeSuccessLog || "archive resolved: block-0");
  pulseBlock0Clause("is-goal-clear");
  BLOCK0_SPEC.clause.outputText.forEach(function writeClauseLine(line) {
    logInfo(formatPlayerFacingLogicText(line));
  });
  postCompletionLogs.forEach(function writeCompletionLog(entry) {
    appendLogLine(String((entry && entry.text) || ""), (entry && entry.tone) || "log-muted");
  });
  syncBlock0Fs();
  renderInvestigationPanel();
  if (block0Lifecycle) {
    block0Lifecycle.onComplete({ reason: "clause-complete" });
  }
  renderBlock0Panel();

  clearPuzzleIdleHint();
}

// ----- 터미널 로그/히스토리 -----

/** 로그 영역/로그 큐/스크롤 고정 상태를 초기화한다. */
function clearLog() {
  if (elements.log) {
    elements.log.innerHTML = "";
  }
  resetLogQueueState(state);
  emitStateEvent(RUNTIME_TRANSITION_EVENT.LOG_RESET);
  terminalSummaryLines = [];
  terminalSummaryLastKey = "";
  terminalSummaryRepeatCount = 0;
  refreshTerminalSummaryText();
}

/**
 * 터미널 로그 한 줄 출력.
 * options.animate=true일 때만 타이핑 큐를 사용한다.
 */
function appendLogLine(text, tone, options) {
  var shouldAnimate = false;
  if (options && typeof options.animate === "boolean") {
    shouldAnimate = options.animate;
  }
  pushTerminalSummaryLine(text, tone);

  if (!shouldAnimate) {
    var staticLine = createLogLine(tone);
    staticLine.textContent = text;
    scrollLogToBottom();
    return staticLine;
  }

  enqueueLogLine(text, tone);
  return null;
}

function logSystem(text, options) {
  return appendLogLine(text, "log-muted", options);
}

function logInfo(text, options) {
  return appendLogLine(text, "log-emphasis", options);
}

function logWarn(text, options) {
  return appendLogLine(text, "log-warn", options);
}

function logSuccess(text, options) {
  return appendLogLine(text, "log-success", options);
}

function logRestored(text, options) {
  return appendLogLine(text, "log-restored", options);
}

/** "[복원됨 YYYY. M. D. 오전/오후 h:mm:ss]" 형식의 스탬프 라인을 생성한다. */
function buildRestoredStampLine(dateValue) {
  var date = getSimulationDate(dateValue);
  var year = date.getFullYear();
  var month = date.getMonth() + 1;
  var day = date.getDate();
  var hours24 = date.getHours();
  var period = hours24 >= 12 ? "오후" : "오전";
  var hours12 = hours24 % 12;
  var minutes = date.getMinutes();
  var seconds = date.getSeconds();

  if (hours12 === 0) {
    hours12 = 12;
  }

  return "[복원됨 " + year + ". " + month + ". " + day + ". " + period + " " + hours12 + ":" + padTwoDigits(minutes) + ":" + padTwoDigits(seconds) + "]";
}

/** 두 자리 숫자 문자열(01-99)을 보장한다. */
function padTwoDigits(value) {
  var safeValue = Number(value) || 0;
  if (safeValue < 10) {
    return "0" + safeValue;
  }
  return String(safeValue);
}

/** 로그 라인 DOM 노드를 생성해 로그 컨테이너에 추가한다. */
function createLogLine(tone) {
  var line = document.createElement("div");
  line.className = "log-line " + (tone || "log-muted");
  elements.log.appendChild(line);
  return line;
}

/** 사용자가 하단을 보고 있을 때에만 자동 스크롤한다. */
function scrollLogToBottom() {
  if (!elements.log || !state.logPinnedToBottom) {
    return;
  }

  elements.log.scrollTop = elements.log.scrollHeight;
  requestAnimationFrame(function onNextFrame() {
    elements.log.scrollTop = elements.log.scrollHeight;
  });
}

/** 로그 스크롤 위치를 감지해 자동 스크롤 고정 여부를 갱신한다. */
function handleLogScroll() {
  if (!elements.log) {
    return;
  }

  var threshold = 12;
  var distanceToBottom = elements.log.scrollHeight - (elements.log.scrollTop + elements.log.clientHeight);
  setLogPinnedState(state, distanceToBottom <= threshold);
}

/** 타이핑 출력 큐에 로그 항목을 등록한다. */
function enqueueLogLine(text, tone) {
  enqueueLogItem(state, { text: text, tone: tone || "log-muted" });
  emitStateEvent(RUNTIME_TRANSITION_EVENT.LOG_ENQUEUED, null, {
    text: String(text || ""),
    tone: tone || "log-muted",
  });
  if (!state.typingActive) {
    processNextLogLine();
  }
}

/** 로그 큐를 순차 타이핑 출력한다(현재는 필요 시에만 사용). */
function processNextLogLine() {
  if (state.logQueue.length === 0) {
    setTypingActiveState(state, false);
    emitStateEvent(RUNTIME_TRANSITION_EVENT.LOG_TYPING_UPDATED, null, { active: false });
    return;
  }

  setTypingActiveState(state, true);
  emitStateEvent(RUNTIME_TRANSITION_EVENT.LOG_TYPING_UPDATED, null, { active: true });
  var nextItem = state.logQueue.shift();
  var line = createLogLine(nextItem.tone);
  var text = nextItem.text;
  var index = 0;

  line.textContent = "";

  if (!text) {
    finishTypedLine();
    return;
  }

  function typeNextChar() {
    line.textContent += text.charAt(index);
    scrollLogToBottom();
    index += 1;

    if (index < text.length) {
      scheduleRuntimeTimeout(typeNextChar, GAME_CONFIG.typingCharDelayMs, "log-typing-char");
    } else {
      finishTypedLine();
    }
  }

  function finishTypedLine() {
    scrollLogToBottom();
    scheduleRuntimeTimeout(function scheduleNext() {
      setTypingActiveState(state, false);
      emitStateEvent(RUNTIME_TRANSITION_EVENT.LOG_TYPING_UPDATED, null, { active: false });
      processNextLogLine();
    }, GAME_CONFIG.typingLineDelayMs, "log-typing-line");
  }

  typeNextChar();
}

/** 앱 시작점. */
document.addEventListener("DOMContentLoaded", handleDomContentLoaded);
