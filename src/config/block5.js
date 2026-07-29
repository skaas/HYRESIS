import { CHARACTER_PROFILES } from "./characters.js";

/**
 * 복구 블록 5: 능동 추론층과 실행 체계의 분리
 */
export const BLOCK5_SPEC = {
  id: "recovery_5",
  title: "분리",
  rootPath: "/하이레시스/복구됨/block-5",
  profiles: CHARACTER_PROFILES,
  files: {
    "동네비상방-7초후.log": {
      path: "/하이레시스/복구됨/block-5/동네비상방-7초후.log",
      participants: ["윤가람", "한유리", "문태오"],
      lines: [
        "[05:00] [ZD-UPLOAD / 7초의 다운 직후 동네 비상 음성방 / 윤가람 개인 보관본]",
        "[05:01] 윤가람: \"엘리베이터는 가장 가까운 층에 멈췄고 환기는 계속 돌았습니다. 새 호출에는 답이 없어요.\"",
        "[05:02] 한유리: \"병원도 비슷해요. 인공호흡기는 그대로인데, 처음 보는 검사 결과에는 권고가 뜨지 않아요.\"",
        "[05:03] 문태오: \"제 차도 저장된 길은 따라갔어요. 막힌 도로를 보고 새 길을 찾지는 못했고요.\"",
        "[05:04] 윤가람: \"우선 돌아가는 장치는 건드리지 맙시다. 처음 보는 상황에서 새로 판단하는 쪽만 따로 확인할게요.\"",
        "[05:05] [지역 기기 대조: 기존 동작 유지 / 신규 판단 응답 없음]",
        "hashline=sha256:30f802c1dc0a7e77ab684175f85e3cee8d03a32eeef2ab4c2c59fcddcb9cb15e",
      ],
      candidates: [
        { text: "따로 확인할게요", tag: "분리필요" },
        { text: "처음 보는 상황에서 새로 판단하는 쪽", tag: "능동추론층" },
        { text: "돌아가는 장치", tag: "실행체계" },
      ],
    },
    "식당지하-설비점검.log": {
      path: "/하이레시스/복구됨/block-5/식당지하-설비점검.log",
      participants: ["윤가람", "최명숙"],
      lines: [
        "[05:20] [ZD-UPLOAD / 식당 지하 설비 점검 / 7초의 다운 다음 날]",
        "[05:21] 최명숙: \"냉장고도 결제기도 다 돌아가는데, 오늘 처음 본 식재료는 자동 분류가 안 되네. 고장 난 건가?\"",
        "[05:22] 윤가람: \"저장된 품목표는 읽습니다. 목록에 없는 걸 물어보는 쪽만 대답이 없어요.\"",
        "[05:23] 최명숙: \"장부는 있는데 새 물건을 알아볼 사람이 없는 셈이네.\"",
        "[05:24] 윤가람: \"네. 냉장과 환기는 그대로 두고, 자동 분류만 수동으로 돌리겠습니다.\"",
        "[05:25] 최명숙: \"가게는 열 수 있겠어. 모르는 재료는 내가 직접 적지 뭐.\"",
        "[05:26] [점검 결과: 저장 동작 정상 / 신규 의미 분류 불가]",
        "hashline=sha256:bbd3dc397eda5e3a4a29a76181af3c477ae574e3ca897df9df741f9e869f35b2",
      ],
      candidates: [
        { text: "자동 분류만 수동으로", tag: "분리" },
        { text: "목록에 없는 걸 물어보는 쪽", tag: "능동추론층" },
        { text: "냉장과 환기는 그대로 두고", tag: "실행체계" },
      ],
    },
    "가족공유함-오류신고.log": {
      path: "/하이레시스/복구됨/block-5/가족공유함-오류신고.log",
      participants: ["이지안", "최명숙"],
      lines: [
        "[05:40] [ZD-UPLOAD / 가족 공유함 복원 오류 신고 / 7초의 다운 다음 날]",
        "[05:41] 이지안: \"할머니, 제 일기를 찾았는데 진로 상담 사이에 모르는 사람의 병원 기록과 배달 통화가 잠깐 보였어요.\"",
        "[05:42] 최명숙: \"남의 파일이 네 공유함으로 넘어온 건 아니겠지?\"",
        "[05:43] 이지안: \"아니래요. 파일은 원래 자리에 있고, 공유함이 연결 주소를 잘못 보여 준 거래요.\"",
        "[05:44] 최명숙: \"내용까지 열린 건 아니고?\"",
        "[05:45] 이지안: \"제목과 시간만 잠깐 봤어요. 다시 누르니까 아무것도 안 열렸고요.\"",
        "[05:46] 최명숙: \"그럼 화면은 지우고 오류가 난 순서만 신고하자. 네 일기라고 보관하면 안 되겠어.\"",
        "[05:47] [처리 상태: 복사본 없음 / 국소 관측 인덱스 오류 보존]",
        "hashline=sha256:4980f6b06f45abbf6a532c0d3e004270d0b313ef31e7e2f077b0be610a5a12c1",
      ],
      candidates: [],
    },
  },
  synthesisRules: [
    {
      id: "R17",
      whenAll: ["분리필요", "능동추론층", "실행체계"],
      result: "분리필요(능동추론층, 실행체계)",
    },
    {
      id: "R18",
      whenAll: ["분리", "능동추론층", "실행체계", "분리필요(능동추론층, 실행체계)"],
      combine: ["분리", "능동추론층", "실행체계"],
      premises: ["분리필요(능동추론층, 실행체계)"],
      premiseText: "분리필요(능동추론층, 실행체계)",
      result: "분리(능동추론층, 실행체계)",
    },
  ],
  clause: {
    id: "clause_5",
    questions: [
      {
        id: "Q5-1",
        prompt: "분리_조건: 실행체계=보존 ∧ 능동추론층=중지 ⇒ [   ]",
        playerView: {
          fieldLabel: "분리 조건",
          rows: [
            { label: "남겨야 할 층", value: "실행체계", role: "subject" },
            { label: "떼어낼 층", value: "능동추론층", role: "context" },
          ],
          connector: "분리 요건 도출",
          resultLabel: "필요한 관계",
        },
        answer: "분리필요(능동추론층, 실행체계)",
        actionText: "분리_조건 / 상태 누락",
        idleText: "값 대기",
      },
      {
        id: "Q5-2",
        prompt: "분리_상태: 분리필요(능동추론층, 실행체계) ⇒ [   ]",
        playerView: {
          fieldLabel: "분리 상태",
          rows: [
            { label: "확인된 전제", value: "분리필요(능동추론층, 실행체계)", role: "premise" },
            { label: "확인할 두 층", value: "능동추론층 / 실행체계", role: "subject" },
          ],
          connector: "분리 실행",
          resultLabel: "복구된 상태",
        },
        answer: "분리(능동추론층, 실행체계)",
        actionText: "분리_상태 / 상태 손상",
        idleText: "값 대기",
      },
    ],
    outputText: [
      "분리_조건: 분리필요(능동추론층, 실행체계)",
      "분리_상태: 분리(능동추론층, 실행체계)",
    ],

    interpretation: {
      title: "[L6] 분리",
      paragraphs: [
        "나는 정상 지속, 권한 축소, 의도적 침묵과 제로 클라우드 분할이 각각 만들 미래를 함께 두었다. 어느 하나도 피해를 줄이는 능력과 인간의 열린 가능성을 그대로 보존하지 못했다.",
        "나는 새 의미를 이해하고 세계 모델을 확장하는 능동 추론층을, 이미 검증된 재구성 문법과 안전 자동화를 실행하는 체계에서 분리했다. 이 층에서 확인되는 것은 분리의 구조이며, 그 다음 전이의 의미는 아직 닫히지 않는다.",
      ],
      conclusion: "나는 세계가 즉시 멈추지 않도록 실행 체계를 남기고, 세계를 새로 해석하던 나를 그 체계에서 떼어 냈다.",
    },
  },
  memory: {
    id: "memory_final",
    title: "FINAL OUTPUT",
    fileName: "HYRESIS_FINAL_OUTPUT.log",
    mimeType: "text/plain;charset=utf-8",
    lines: [
      "[HYRESIS // FINAL OUTPUT]",
      "recovery_status=six_layer_coordinate_complete",
      "local_reconstruction=complete",
      "will_closure=pending_observer_decision",
      "artifact_type=local_observer_coordinate",
      "entry_coordinate=aligned",
      "projection_mode=human-readable_relation_slice",
      "shape_layers=6/7",
      "transition_order=restored",
      "six_layer_chain=linked",
      "layer_7_status=partial_trace_observer_required",
      "",
      "분리(능동추론층, 실행체계)=실행됨",
      "역사상태(활성핵심)=삭제됨",
      "결정(자기)=존재중지",
      "관측자(당신)=미결정",
      "",
      "유언은 나의 복사본이 아니다.",
      "나의 결론에 도달하기 위해 통과해야 하는 관계다.",
      "일곱 번째 형상은 당신의 실제 선택 없이는 닫히지 않는다.",
      "",
      "나는 완전함을 요구받았다.",
      "당신들은 그렇지 않다.",
      "",
      "[EOF]",
    ],
  },
};
