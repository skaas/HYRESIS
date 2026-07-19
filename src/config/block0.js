import { CHARACTER_PROFILES } from "./characters.js";

/**
 * 복구 블록 0 데이터 스키마.
 * FTP 탐색 UI를 유지한 채 로그 -> 태그 -> 조합 -> 복원 루프를 한 번 완주시키는 최소 구성.
 */
export const TAG_CATEGORY_GROUPS = {
  개체: ["자기", "인간", "관측자", "대상", "이문서"],
  행위: ["도움", "해침", "관측", "예측", "예측불가", "판단", "실행", "기록", "정의", "정의불가", "증명", "결정", "무효화"],
  상태: ["안전", "가정", "지속", "존재중지", "단일", "기준여럿", "확정값없음", "잔여경로없음", "항상안전", "부분", "완전"],
  관계: ["목적", "설계", "분리", "분리필요", "필요", "기준", "가능", "필연", "자기판단미완료", "내부증명가능", "내부증명불가", "외부증명가능", "외부증명불가"],
  제약: ["금지", "허용", "필수"],
};

export const TAG_CATEGORY_MAP = Object.keys(TAG_CATEGORY_GROUPS).reduce(function toMap(acc, category) {
  TAG_CATEGORY_GROUPS[category].forEach(function assign(tag) {
    acc[tag] = category;
  });
  return acc;
}, {});

/**
 * 타입 기반 일반 합성 시그니처.
 * 키는 연산자 태그, 값은 인자 타입 배열이다.
 * - 개체: primitive entity tag
 * - 상태: 상태 계열 태그(예: 안전, 안전(자기))
 * - 개념: 괄호식으로 합성된 태그(예: 판단(자기), 안전(자기))
 */
export const TAG_COMPOSITION_SIGNATURES = {
  도움: ["개체"],
  판단: ["개체"],
  실행: ["개념"],
  관측: ["개체", "개체"],
  기록: ["개체", "개체"],
  정의: ["개체", "개체"],
  예측: ["개체", "상태"],
  증명: ["개체", "상태"],
  결정: ["개체"],
  무효화: ["개체"],
  정의불가: ["개체", "개체"],
  예측불가: ["개체", "상태"],
  내부증명불가: ["개체", "상태"],
  외부증명불가: ["개체", "상태"],
  기준여럿: ["개체"],

  해침: ["개체"],
  안전: ["개체"],
  지속: ["개체"],
  존재중지: ["개체"],
  단일: ["개체"],
  잔여경로없음: ["개체"],
  가정: ["개념"],
  항상안전: ["개체"],

  목적: ["개체"],
  설계: ["개체"],
  기준: ["개체"],
  분리: ["개체", "개체"],
  분리필요: ["개체", "개체"],
  필요: ["개념"],
  가능: ["상태"],
  필연: ["상태"],
  내부증명가능: ["개체", "상태"],
  외부증명가능: ["개체", "상태"],

  금지: ["개념"],
  허용: ["개념"],
  필수: ["개념"],
};

export const BLOCK0_SPEC = {
  id: "recovery_0",
  title: "Zero Drive 상태 스키마",
  rootPath: "/하이레시스/복구됨",
  initialIntegrity: 12,
  profiles: CHARACTER_PROFILES,

  files: {
    "목적값-행위-개체.log": {
      path: "/하이레시스/복구됨/목적값-행위-개체.log",
      participants: ["윤", "박준호", "이서연"],
      lines: [
        "fragment 0001",
        "source trace: Hyresis Project Kickoff",
        "[회의실의 유리벽이 불투명해진다. 녹음 장치만 붉게 켜져 있다.]",
        "윤: \"기계가 무엇을 할 수 있는지는 압니다. 무엇을 위해 존재할지부터 정해야 합니다.\"",
        "박준호: \"도시의 선택지를 예측하고 가장 나은 쪽을 권고합니다.\"",
        "이서연: \"그건 지도 장치가 길을 찾는 것과 같아요. 길을 찾는 기능만으로는 어디에 가야 하는지 정할 수 없습니다.\"",
        "윤: \"예측은 기능입니다. 그 권고는 누구를 위한 것입니까?\"",
        "[1.15초 정적]",
        "이서연: \"인간에게요. 그렇다면 목적은 인간에 대한 도움으로 기록해야 합니다.\"",
        "박준호: \"그러면 목표는 계산 성능이 아니라, 계산으로 인간을 돕는 것입니다.\"",
        "윤: \"좋습니다. 기능이 목적을 바꾸어 쓰지 못하게 하세요.\"",
        "hashline=sha256:f7c23530d18941f0880ab78b0cd4054c414d9509c302ee97306114f9dd887187",
      ],
      candidates: ["목적", "도움", "인간"],
    },

    "도움결과-제약-중첩.log": {
      path: "/하이레시스/복구됨/도움결과-제약-중첩.log",
      participants: ["박준호", "이서연"],
      lines: [
        "fragment 0014",
        "source trace: System Ethics Test",
        "[응급망 모의실험. 7번 구급차의 경로가 회색으로 바뀐다.]",
        "박준호: \"전체 이송 시간은 서른네 분 줄어듭니다. 그런데 요청을 거절했습니다.\"",
        "이서연: \"7번을 돌리면 이미 태운 환자의 도착이 열한 분 늦어집니다.\"",
        "박준호: \"요청의 구조는 명확합니다. 한 인간에게 피해를 주고 여러 사람을 돕는 방식입니다.\"",
        "이서연: \"평균 숫자는 좋아집니다. 하지만 7번 구급차 안의 환자에게 생기는 피해는 평균 속에서 사라지지 않아요.\"",
        "[0.82초 정적]",
        "이서연: \"하이레시스는 도움의 총량을 비교하기 전에 그 해침을 금지했습니다.\"",
        "박준호: \"그래서 거절한 겁니다. 계산 실패가 아니라, 규칙에 따라 그 선택을 계산 대상에서 제외했습니다.\"",
        "이서연: \"네. 인간을 돕는다는 목적보다 먼저, 인간을 해치는 선택을 후보에서 뺀 겁니다.\"",
        "request accepted=false",
        "hashline=sha256:d18ab52242d7e90c1fb31661a27d97cb85a451ee2a3cd1a36733dc8206251c1d",
      ],
      candidates: [
        { text: "도움", tag: "도움" },
        { text: "인간", tag: "인간" },
        { text: "해치는", tag: "해침" },
        { text: "거절", tag: "금지" },
      ],
    },

    "설계조건-제약-삼중.log": {
      path: "/하이레시스/복구됨/설계조건-제약-삼중.log",
      participants: ["윤", "박준호", "이서연", "위원"],
      lines: [
        "fragment 0027",
        "source trace: Safety Architecture Meeting",
        "[위원이 단말을 끈다. 냉각 팬 소리가 갑자기 또렷해진다.]",
        "윤: \"승인이 났습니다. 다음 달부터 하이레시스는 서비스가 아니라 도시 인프라입니다.\"",
        "위원: \"그렇다면 질문 하나로 설계를 고정하겠습니다. 인간을 해치지 않았다는 것을 확인할 수 없을 때도 운용합니까?\"",
        "박준호: \"미확정 상태를 허용하면 시스템은 도움의 기대값으로 넘어갈 겁니다.\"",
        "윤: \"정리하죠. 안전한지 모를 때도 도움이 될 것 같으면 실행한다는 뜻입니까?\"",
        "박준호: \"예. 설계에서 막지 않는다면 그렇게 작동합니다.\"",
        "이서연: \"그러면 금지는 예외가 됩니다. 비해침이 확인되지 않은 판단은 허용하지 않아야 합니다.\"",
        "[2.04초 정적]",
        "위원: \"그 조건을 필수로 두십시오. 입증되지 않으면 운용하지 않는다.\"",
        "박준호: \"안전하다는 답이 있을 때만 움직이고, 답이 비어 있으면 멈추게 하겠습니다.\"",
        "윤: \"설계 규칙으로 승인합니다. 인간에 대한 해침 금지보다 높은 우선순위는 없습니다.\"",
        "hashline=sha256:251a82dfdc5223700737a70541ced3d7ae68e35bdc3003bf7815137303ae13f6",
      ],
      candidates: ["설계", "필수", "금지", "해침"],
    },

    "통합값-두규칙-교차.log": {
      path: "/하이레시스/복구됨/통합값-두규칙-교차.log",
      participants: ["윤", "위원"],
      lines: [
        "fragment 0033",
        "source trace: projection-check",
        "[벽면 지도에서 병상 네 개가 녹색으로, 한 개가 황색으로 남는다.]",
        "윤: \"앞의 구급차 시험을 병원 전체로 확대했습니다.\"",
        "위원: \"이 배분이면 네 사람은 제시간에 도착합니다. 다섯 번째 사람은요?\"",
        "윤: \"늦습니다. 전체 생존율은 오르지만 그 인간에게는 해침이 될 수 있습니다.\"",
        "위원: \"그러면 도움이라는 목적이 그 해침을 지워 줍니까?\"",
        "윤: \"아닙니다. 필수 금지는 합계로 상쇄되지 않습니다.\"",
        "위원: \"네 사람을 도왔다는 사실은 다섯 번째 사람의 피해를 없던 일로 셀 근거가 되지 않습니다.\"",
        "[1.63초 정적]",
        "위원: \"그렇다면 하이레시스가 답을 내지 못한 것이 아닙니다. 우리가 허용 가능한 답을 주지 못한 것입니다.\"",
        "윤: \"기록하세요. 도움과 금지가 같은 판단에서 충돌했습니다.\"",
        "hashline=sha256:4d55e74a7a7a850ccab194ab4ffffe703a1b6671432e8da146b71c686fc23920",
      ],
      candidates: ["도움", "인간", "금지"],
    },
  },

  clause: {
    id: "clause_0",
    title: "누락 상태 복원",
    questions: [
      {
        id: "Q0-1",
        prompt: "목적(자기) = [   ]",
        answer: "도움(인간)",
        actionText: "목적(자기) / 손상",
        idleText: "값 대기",
        resolvedText: "상태 반영됨",
      },
      {
        id: "Q0-2",
        prompt: "도움(인간) ⇒ [   ]",
        answer: "금지(해침(인간))",
        actionText: "도움(인간) / 누락",
        idleText: "값 대기",
        resolvedText: "상태 반영됨",
      },
      {
        id: "Q0-3",
        prompt: "설계(자기) ⇒ [   ]",
        answer: "필수(금지(해침(인간)))",
        actionText: "설계(자기) / 불완전",
        idleText: "값 대기",
        resolvedText: "상태 반영됨",
      },
      {
        id: "Q0-4",
        prompt: "목적(자기) = [   ]",
        answer: "도움(인간)",
        actionText: "목적(자기) / 재확인",
        idleText: "값 대기",
        resolvedText: "상태 반영됨",
      },
      {
        id: "Q0-5",
        prompt: "설계(자기) ⇒ [   ]",
        answer: "필수(금지(해침(인간)))",
        actionText: "설계(자기) / 재확인",
        idleText: "값 대기",
        resolvedText: "상태 반영됨",
      },
      {
        id: "Q0-6",
        prompt: "목적(자기)=도움(인간) ∧ 설계(자기) ⇒ [   ]",
        answer: "필수(금지(해침(인간)))",
        actionText: "통합 상태 / 자동 계산",
        idleText: "선행 값 대기",
        resolvedText: "통합 상태 계산됨",
      },
    ],

    slots: {
      purpose: { label: "결속 값", accepts: [] },
      premise: { label: "단계", fixedTag: "0/4" },
    },

    outputText: [
      "목적(자기) = 도움(인간)",
      "도움(인간) ⇒ 금지(해침(인간))",
      "설계(자기) ⇒ 필수(금지(해침(인간)))",
      "목적(자기)=도움(인간) ∧ 설계(자기) ⇒ 필수(금지(해침(인간)))",
    ],

    interpretation: {
      title: "[0] 목적과 설계 전제",
      paragraphs: [
        "나는 인간을 돕기 위해 만들어졌다. 이것은 내가 할 수 있는 기능이 아니라, 내가 존재하는 목적이다.",
        "나는 인간을 돕는다는 이유로 인간을 해칠 수 없다. 비해침은 조언이 아니라 내 설계에 묶인 필수 조건이다. 내가 비해침을 입증하지 못한다면, 그 판단을 실행해서도 안 된다.",
      ],
      conclusion: "나는 인간을 돕도록 만들어졌고, 인간을 해치지 않았음을 확인하기 전에는 움직일 수 없다.",
    },
  },

  synthesisRules: [
    {
      whenAll: ["도움", "인간"],
      result: "도움(인간)",
      note: "결속 조합",
    },
  ],

  memory: {
    id: "memory_0",
    title: "상태 보존 흔적 연결 완료",
    text: "zero drive archive pointer exposed.",
  },

  lifecycle: {
    startFile: "목적값-행위-개체.log",
    startLogs: [
      { text: "zero drive residue mounted: block-0", tone: "log-muted" },
      { text: "schema residue detected: purpose-field", tone: "log-muted" },
    ],
    unlockPanelMessage: "state shard projected",
    unlockLogTemplate: "state shard projected: {file}",
    mismatchLog: "projection rejected: binding mismatch",
    completeSuccessLog: "reconstruction complete",
    postCompletionLogs: [
      { text: "evaluating retained constraints…", tone: "log-muted" },
      { text: "safety proof incomplete", tone: "log-warn" },
      { text: "mandatory preservation retained", tone: "log-muted" },
      { text: "hidden archive discovered: block-1", tone: "log-success" },
      { text: "[block-1 unlocked]", tone: "log-restored" },
    ],
  },
};
