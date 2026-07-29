export const REQUIRED_REVIEW_GATE = Object.freeze({
  id: "grammar_without_help",
  label: "도움 없이 태그 조합 문법을 유추·적용할 수 있는가",
});

export const FLEX_REVIEW_CRITERIA = Object.freeze([
  { id: "hypothesis", label: "행동 전에 관계 가설을 세울 여지가 있는가" },
  { id: "evidence", label: "현재 관계에 필요한 증거를 구분해야 하는가" },
  { id: "new_thought", label: "조합 결과가 새로운 생각을 발생시키는가" },
  { id: "confirmation", label: "완료 문장이 설명이 아니라 확인으로 작동하는가" },
  { id: "carry_forward", label: "복원한 생각이 이후 추론의 실제 전제가 되는가" },
]);

export const BLOCK_REVIEW_COVERAGE = Object.freeze({
  recovery_0: Object.freeze(["hypothesis", "evidence", "carry_forward"]),
  recovery_1: Object.freeze(["hypothesis", "new_thought", "confirmation", "carry_forward"]),
  recovery_2: Object.freeze(["hypothesis", "new_thought", "confirmation", "carry_forward"]),
  recovery_3: Object.freeze(["evidence", "new_thought", "confirmation", "carry_forward"]),
  recovery_4: Object.freeze(["hypothesis", "new_thought", "confirmation", "carry_forward"]),
  recovery_5: Object.freeze(["evidence", "new_thought", "carry_forward"]),
});

export const FINAL_CHAIN_REQUIRED_CRITERIA = Object.freeze([
  "new_thought",
  "confirmation",
  "carry_forward",
]);

export const MIN_FLEX_CRITERIA_PER_BLOCK = 3;
