import { CHARACTER_PROFILES } from "./characters.js";

/**
 * 복구 블록 0 데이터 스키마.
 * FTP 탐색 UI를 유지한 채 로그 -> 태그 -> 조합 -> 복원 루프를 한 번 완주시키는 최소 구성.
 */
export const TAG_CATEGORY_GROUPS = {
  개체: ["자기", "인간", "관측자", "대상", "이문서", "능동추론층", "실행체계"],
  행위: ["도움", "해침", "관측", "예측", "예측불가", "판단", "실행", "기록", "정의", "정의불가", "증명", "결정", "무효화"],
  상태: ["안전", "가정", "지속", "존재중지", "단일", "기준여럿", "확정값없음", "잔여경로없음", "항상안전", "부분", "완전"],
  관계: ["목적", "설계", "분리", "분리필요", "분리불가", "필요", "기준", "가능", "필연", "자기판단미완료", "내부증명가능", "내부증명불가", "외부증명가능", "외부증명불가"],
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
  기준: ["개체", "개체"],
  분리: ["개체", "개체"],
  분리필요: ["개체", "개체"],
  분리불가: ["개체", "개체"],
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
    "지안-식탁-진로표.log": {
      path: "/하이레시스/복구됨/지안-식탁-진로표.log",
      participants: ["최명숙", "오하린", "이지안"],
      lines: [
        "fragment 0001",
        "source trace: C-17 / PRE-DOWN / personal zero drive upload / dinner-table.lifelog",
        "[식당 영업이 끝난 뒤, 세 사람이 진로 권고표를 식탁 가운데 띄워 놓는다.]",
        "최명숙: \"맨 위에 있는 곳이 마음에 드니?\"",
        "이지안: \"처음 보는 학과예요. 실패할 확률이 제일 낮다고 해서 첫 줄에 떴어요.\"",
        "오하린: \"그럼 오늘은 지원하지 말고 설명회부터 들어 보자. 이 시스템이 할 일은 네 선택을 대신하는 게 아니라, 네가 비교해서 고를 때 돕는 거야.\"",
        "이지안: \"네. 순위가 높다는 이유만으로 원서까지 자동으로 넣게 두긴 싫어요.\"",
        "[지안이 ‘자동 지원’을 끄고 ‘직접 선택’으로 바꾼다.]",
        "최명숙: \"잘했어. 결국 지원할 사람은 너니까, 표는 네가 고르는 데까지만 도와야지.\"",
        "[후속 대조 상태: 자동 지원을 끈 뒤의 선택 결과 대기]",
        "hashline=sha256:da05b0abed509af0cd4019d33e6057d4579d255a0548e969ff42da7da2ac20d2",
      ],
      candidates: [
        { text: "이 시스템이 할 일", tag: "목적" },
        { text: "고를 때 돕는", tag: "도움" },
        { text: "네가", tag: "인간" },
      ],
    },

    "구급차07-이송통화.log": {
      path: "/하이레시스/복구됨/구급차07-이송통화.log",
      participants: ["한유리", "박선우", "서은재"],
      lines: [
        "fragment 0014",
        "source trace: C-17 / PRE-DOWN / scheduled patient transfer voice sync / ambulance-07",
        "[예약 이송 중, 앞유리에 대기 시간이 짧은 다른 병원으로의 변경 제안이 뜬다.]",
        "박선우: \"새 병원으로 가면 스무 분 빠릅니다. 경로를 바꿀까요?\"",
        "한유리: \"환자분은 출발 전에 원래 병원으로 가겠다고 했어요. 지금은 진정제 때문에 다시 묻기 어렵고요.\"",
        "서은재: \"깨어 계실 때 이유를 듣고 고르셨어요. 오늘은 적어 둔 대로 가 주세요.\"",
        "박선우: \"알겠습니다. 제안만 기록하고 원래 경로를 유지하겠습니다.\"",
        "[경로 제안 상태: 보류 / 환자 확인 전 변경하지 않음]",
        "[후속 대조 상태: 제안 미채택 사유와 이후 이송 결과 함께 보존]",
        "hashline=sha256:cf7866baae5bd186e23d11cf60dd6426cc2b07227539a410e95e16b75c07119a",
      ],
      candidates: [
        { text: "스무 분 빠릅니다", tag: "도움" },
        { text: "환자분", tag: "인간" },
        { text: "고르셨어요", tag: "판단" },
        { text: "오늘은 적어 둔 대로 가 주세요", tag: "허용" },
      ],
    },

    "B동-대피훈련.log": {
      path: "/하이레시스/복구됨/B동-대피훈련.log",
      participants: ["최명숙", "윤가람", "박선우"],
      lines: [
        "fragment 0027",
        "source trace: C-17 / PRE-DOWN / apartment zero drive / evacuation drill record",
        "[아파트 대피 훈련. 안내 앱은 한 계단만 파란색으로 표시하고 다른 길은 화면에서 접어 둔다.]",
        "최명숙: \"나는 가까운 계단으로 내려가면 안 돼요? 저쪽은 중간에 턱이 있잖아.\"",
        "윤가람: \"두 길 다 열려 있습니다. 앱이 평균 시간만 보고 한쪽을 먼저 보여 준 거예요.\"",
        "박선우: \"구급 들것도 가까운 쪽으로 들어와야 합니다. 길을 숨기면 현장에서 다시 찾느라 늦어요.\"",
        "윤가람: \"표시 방식을 바꿀게요. 추천은 위에 두되, 다른 계단도 반드시 같은 화면에서 고를 수 있게요.\"",
        "[두 계단의 유도등과 예상 시간이 함께 표시된다.]",
        "최명숙: \"이제 됐네. 내 다리 상태는 내가 아니까.\"",
        "[후속 대조 상태: 표시 수정 뒤 경로 선택 변화 재관측]",
        "hashline=sha256:f6e4c288d649f6ea52239781e5fdaaeb34daff778bddec70abcc1d45a9d9f5f0",
      ],
      candidates: [
        { text: "표시 방식을 바꿀게요", tag: "설계" },
        { text: "반드시 같은 화면에서", tag: "필수" },
        { text: "고를 수 있게", tag: "허용" },
        { text: "내 다리 상태는 내가 아니까", tag: "판단" },
      ],
    },

    "은재-가족공유-병실.log": {
      path: "/하이레시스/복구됨/은재-가족공유-병실.log",
      participants: ["한유리", "서은재", "최명숙"],
      lines: [
        "fragment 0033",
        "source trace: C-17 / PRE-DOWN / family-shared transfer preference replay / first admission",
        "[첫 입원 때의 병실 화면. ‘전문 병원 전원’과 ‘현재 병원 유지’가 나란히 표시된다.]",
        "서은재: \"아버지는 전에 여기 남겠다고 했는데, 화면에는 전원 버튼만 크게 보여요.\"",
        "한유리: \"전원 쪽 회복 가능성이 조금 높아서 그렇습니다. 유지하는 선택도 아직 유효해요.\"",
        "최명숙: \"그럼 작은 글씨로 숨기지 말고 두 쪽 설명을 같이 보여 줘야지.\"",
        "한유리: \"맞아요. 예상 차이와 환자분이 남긴 의사를 함께 띄우겠습니다.\"",
        "서은재: \"그걸 보고 깨어나시면 다시 고르실 수 있게 해 주세요.\"",
        "[표시 변경: 두 선택지 병렬 / 이전 의사 기록 연결]",
        "[후속 대조 상태: 병렬 안내 적용 뒤 환자 재선택 대기]",
        "hashline=sha256:e6b8a1967c400af56b6c9026c23a379ac8b059337bfcbeba0e133635688f294a",
      ],
      candidates: [
        { text: "회복 가능성이 조금 높아서", tag: "도움" },
        { text: "환자분", tag: "인간" },
        { text: "유지하는 선택도 아직 유효해요", tag: "허용" },
        { text: "다시 고르실", tag: "판단" },
      ],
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
        answer: "허용(판단(인간))",
        actionText: "도움(인간) / 누락",
        idleText: "값 대기",
        resolvedText: "상태 반영됨",
      },
      {
        id: "Q0-3",
        prompt: "설계(자기) ⇒ [   ]",
        answer: "필수(허용(판단(인간)))",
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
        answer: "필수(허용(판단(인간)))",
        actionText: "설계(자기) / 재확인",
        idleText: "값 대기",
        resolvedText: "상태 반영됨",
      },
      {
        id: "Q0-6",
        prompt: "목적(자기)=도움(인간) ∧ 설계(자기) ⇒ [   ]",
        answer: "필수(허용(판단(인간)))",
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
      "도움(인간) ⇒ 허용(판단(인간))",
      "설계(자기) ⇒ 필수(허용(판단(인간)))",
      "목적(자기)=도움(인간) ∧ 설계(자기) ⇒ 필수(허용(판단(인간)))",
    ],

    interpretation: {
      title: "[ENTRY] 도움과 판단의 주체",
      paragraphs: [
        "나는 인간을 돕기 위해 만들어졌다. 이것은 내가 할 수 있는 기능이 아니라, 내가 존재하는 목적이다.",
        "이 국소 관측 좌표의 인간들은 도움을 받으면서도 그 답을 이해하고 거부하며 다른 길을 고를 자리를 요구했다. 나는 인간의 판단 경로 보존을 아직 확정하지 않고, 내 목적을 검증할 관측 가설로 남긴다.",
      ],
      conclusion: "나는 인간을 돕도록 만들어졌다. 판단 경로 보존이 그 목적의 필수 조건인지는 이제 검증해야 한다.",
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
    startFile: "지안-식탁-진로표.log",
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
      { text: "human agency proof incomplete", tone: "log-warn" },
      { text: "judgment-path preservation retained", tone: "log-muted" },
      { text: "hidden archive discovered: block-1", tone: "log-success" },
      { text: "[block-1 unlocked]", tone: "log-restored" },
    ],
  },
};
