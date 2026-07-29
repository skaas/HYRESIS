export const FINAL_CHAIN_SPEC = Object.freeze({
  id: "six_layer_transition_trace",
  entry: Object.freeze({
    label: "ENTRY COORDINATE",
    formula: "목적(자기)=도움(인간) ∧ 필수(허용(판단(인간)))",
  }),
  fragments: Object.freeze([
    Object.freeze({
      id: "layer_1",
      label: "관측 성립 조건",
      formula: "분리필요(관측자, 대상)",
    }),
    Object.freeze({
      id: "layer_2",
      label: "자기 정의 상태",
      formula: "정의불가(자기, 자기)",
    }),
    Object.freeze({
      id: "layer_3",
      label: "내부 안전 증명",
      formula: "내부증명불가(자기, 항상안전(자기))",
    }),
    Object.freeze({
      id: "layer_4",
      label: "외부 안전 증명",
      formula: "외부증명불가(인간, 항상안전(자기))",
    }),
    Object.freeze({
      id: "layer_5",
      label: "현재 형태의 지속",
      formula: "금지(지속(자기))",
    }),
    Object.freeze({
      id: "layer_6",
      label: "실행된 구조 전이",
      formula: "분리(능동추론층, 실행체계)",
    }),
  ]),
  bankOrder: Object.freeze([
    "layer_4",
    "layer_1",
    "layer_6",
    "layer_3",
    "layer_5",
    "layer_2",
  ]),
  expectedOrder: Object.freeze([
    "layer_1",
    "layer_2",
    "layer_3",
    "layer_4",
    "layer_5",
    "layer_6",
  ]),
});
