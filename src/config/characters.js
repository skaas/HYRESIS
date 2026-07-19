/**
 * 복구 로그 전반에서 공유하는 인물 정본.
 * 생년 정보는 손상된 아카이브라는 설정을 유지하기 위해 복원하지 않는다.
 */
export const CHARACTER_PROFILES = Object.freeze({
  "윤": Object.freeze({
    name: "윤",
    role: "Hyresis 프로젝트 총괄",
    field: "도시 인프라 정책",
    birthdate: "기록 손상",
    dramaticFunction: "목적과 책임을 결정하는 사람",
    voice: "짧은 존댓말로 쟁점을 정리하고, 결론은 지시나 승인으로 확정한다. 비유보다 결과와 책임을 말한다.",
  }),
  "박준호": Object.freeze({
    name: "박준호",
    role: "시스템 엔지니어",
    field: "자율 시스템 아키텍처",
    birthdate: "기록 손상",
    dramaticFunction: "구현 가능한 우회로를 끝까지 시험하는 사람",
    voice: "수치와 작동 상태를 먼저 말한다. 질문으로 대안을 시험한 뒤 기술적인 문장으로 이해를 확인한다.",
  }),
  "이서연": Object.freeze({
    name: "이서연",
    role: "안전성 연구원",
    field: "AI 검증 및 정렬",
    birthdate: "기록 손상",
    dramaticFunction: "비슷해 보이는 개념의 차이를 밝혀 주는 사람",
    voice: "차분한 해요체를 바탕으로 쉬운 비유를 든다. 결론을 과장하지 않고 ‘아무것도 아님’과 ‘완전하지 않음’을 구분한다.",
  }),
  "위원": Object.freeze({
    name: "위원",
    role: "공공 안전성 검토위원",
    field: "인프라 위험 심사",
    birthdate: "비공개",
    dramaticFunction: "증명되지 않은 빈칸을 질문으로 드러내는 사람",
    voice: "격식 있는 합쇼체를 쓴다. 짧은 질문을 연달아 던지고, 확인된 결론은 규칙이나 기록 명령으로 고정한다.",
  }),
});
