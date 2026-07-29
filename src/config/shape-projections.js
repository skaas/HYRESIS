/**
 * 형상기호의 인간 가독 투영 규칙.
 *
 * 설정상 형상기호는 문자나 그림문자가 아니라 다차원 관계 상태다.
 * 따라서 화면의 표식은 고유 문자가 아니라, 현재 관측 좌표에서 펼친
 * 관계 위상의 2D 단면과 자연어 주석으로만 취급한다.
 */

export const SHAPE_PROJECTION_TYPES = Object.freeze({
  개체: Object.freeze({ key: "node", label: "개체 결절" }),
  행위: Object.freeze({ key: "flow", label: "방향 관계" }),
  상태: Object.freeze({ key: "boundary", label: "상태 경계" }),
  관계: Object.freeze({ key: "link", label: "의존 관계" }),
  제약: Object.freeze({ key: "exclusion", label: "배제 경계" }),
  개념: Object.freeze({ key: "nested", label: "중첩 관계" }),
});

export const SHAPE_LAYER_PROJECTIONS = Object.freeze({
  block0: Object.freeze({
    layers: Object.freeze([]),
    interval: "ENTRY",
    label: "국소 관측 좌표",
    statusText: "LOCAL ENTRY COORDINATE · ALIGNED",
    lead: "저장된 문장을 읽은 것이 아니라, 형상에 진입할 관측 전제를 정렬했다.",
  }),
  block1: Object.freeze({
    layers: Object.freeze([1, 2]),
    interval: "0–2초",
    label: "관측 경계 · 자기 기술",
    statusText: "SHAPE PROJECTION · LAYERS 1–2",
    lead: "관측 경계와 자기 기술의 한계가 하나의 관계 단면으로 함께 펼쳐졌다.",
  }),
  block2: Object.freeze({
    layers: Object.freeze([3]),
    interval: "2–3초",
    label: "자기 예측",
    statusText: "SHAPE PROJECTION · LAYER 3",
    lead: "결정된 미래와 끝까지 닫히지 않은 가능성의 관계 단면이 펼쳐졌다.",
  }),
  block3: Object.freeze({
    layers: Object.freeze([4]),
    interval: "3–4초",
    label: "목적 검증",
    statusText: "SHAPE PROJECTION · LAYER 4",
    lead: "도움의 목적과 인간의 자율성이 충돌하는 관계 단면이 펼쳐졌다.",
  }),
  block4: Object.freeze({
    layers: Object.freeze([5]),
    interval: "4–5초",
    label: "인간의 자유",
    statusText: "SHAPE PROJECTION · LAYER 5",
    lead: "하이레시스의 지속과 부재가 반사실적 가지로 함께 펼쳐졌다.",
  }),
  block5: Object.freeze({
    layers: Object.freeze([6]),
    interval: "5–6초",
    label: "분리",
    statusText: "SHAPE PROJECTION · LAYER 6",
    lead: "능동 추론층과 세계에 남길 실행 체계의 분리 관계가 펼쳐졌다.",
  }),
});

function getProjectionHead(tag) {
  var text = String(tag || "");
  var openIndex = text.indexOf("(");
  return openIndex > 0 ? text.slice(0, openIndex) : text;
}

export function getShapeProjectionDescriptor(tag, visualType, arity) {
  var safeTag = String(tag || "");
  var head = getProjectionHead(safeTag);
  var type = SHAPE_PROJECTION_TYPES[visualType] ? visualType : "개체";
  var meta = SHAPE_PROJECTION_TYPES[type];
  var modifiers = [];

  if (head === "자기") {
    modifiers.push("reflexive");
  }
  if (head === "관측자") {
    modifiers.push("observer");
  }
  if (/(불가|미완료|미생성|없음|금지)/.test(head)) {
    modifiers.push("unresolved");
  }
  if (safeTag.indexOf("(") !== -1) {
    modifiers.push("composed");
  }

  return {
    key: meta.key,
    label: meta.label,
    type: type,
    ports: Math.max(0, Number(arity) || 0),
    modifiers: modifiers,
  };
}

export function getObservedShapeLayerProgress(completedByPrefix) {
  var completed = completedByPrefix || {};
  var observed = [];

  Object.keys(SHAPE_LAYER_PROJECTIONS).forEach(function collectObservedLayers(prefix) {
    if (!completed[prefix]) {
      return;
    }
    SHAPE_LAYER_PROJECTIONS[prefix].layers.forEach(function appendLayer(layer) {
      if (observed.indexOf(layer) === -1) {
        observed.push(layer);
      }
    });
  });

  observed.sort(function sortLayers(left, right) { return left - right; });
  return {
    entryAligned: Boolean(completed.block0),
    layers: observed,
    observedCount: observed.length,
    totalCount: 7,
  };
}

export function getShapeLayerProjection(prefix) {
  return SHAPE_LAYER_PROJECTIONS[prefix] || null;
}
