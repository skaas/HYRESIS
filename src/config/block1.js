import { CHARACTER_PROFILES } from "./characters.js";

export const BLOCK1_SPEC = {
  id: "recovery_1",
  title: "관측 경계",
  rootPath: "/하이레시스/복구됨/block-1",
  initialIntegrity: 18,
  profiles: CHARACTER_PROFILES,
  files: {
    "졸업앨범-자동편집.log": {
      path: "/하이레시스/복구됨/block-1/졸업앨범-자동편집.log",
      participants: ["오하린", "이지안"],
      lines: [
        "[18:42] [ZD-UPLOAD / C-17 · PRE-DOWN · LOCAL EDITOR / 졸업앨범 자동 편집본. 단체 사진 아래에 ‘반 전원 기록 완료’가 표시된다.]",
        "[18:43] 이지안: \"완료라고 뜨는데 첫 장에는 선생님이 없고, 두 번째에는 제가 없어요.\"",
        "[18:44] 오하린: \"두 번째는 네가 카메라를 나한테 넘겨서 내가 찍었잖아.\"",
        "[18:45] 이지안: \"선생님은 두 장 다 찍느라 빠졌는데, 편집기는 사진에 안 보이면 반 기록에 없는 사람처럼 셌나 봐요.\"",
        "[18:46] 오하린: \"그럼 사진만 세고 사람을 다 담았다고 할 수 없네. 찍은 사람과 찍힌 사람을 따로 적고 두 장을 같이 넣자.\"",
        "hashline=sha256:9c8d59b0afcf81b4a52e21ff0562b22b6870e830ed7d46d45fbca97d2a38f479",
      ],
      candidates: [
        { text: "따로 적고", tag: "분리필요" },
        { text: "찍은 사람", tag: "관측자" },
        { text: "찍힌 사람", tag: "대상" },
      ],
    },

    "태오-쉼터통화.log": {
      path: "/하이레시스/복구됨/block-1/태오-쉼터통화.log",
      participants: ["문태오", "정세진"],
      lines: [
        "[14:26] [ZD-UPLOAD / C-17 · PRE-DOWN · PLATFORM SUMMARY / 배달 기사 쉼터 통화. ‘오늘의 운행 습관’ 요약이 열려 있다.]",
        "[14:27] 문태오: \"여기엔 내가 우회 제안을 늘 따른다고 적혔어. 오전 영상만 보고 만든 거래.\"",
        "[14:28] 정세진: \"그 요약을 본 뒤에도 같은 길로 갔어?\"",
        "[14:29] 문태오: \"아니. 영상에서 놓친 공사 표지판을 봐서 오후에는 돌아갔지.\"",
        "[14:30] 정세진: \"그럼 기록을 보는 너와 기록된 너를 완전히 나눌 수 없겠네. 요약을 본 뒤에 네 행동이 또 바뀌었으니까.\"",
        "[14:31] 문태오: \"‘오늘의 습관’이 아니라 ‘점심 전 기록’이라고 고쳐서 이의신청에 내야겠다.\"",
        "hashline=sha256:f50f27137ece06c8bea9dfc87d5bf3254a92c37ceb82dbe0fef4f4e05e5a3082",
      ],
      candidates: [
        { text: "그 요약을 본 뒤", tag: "관측" },
        { text: "완전히 나눌 수 없겠네", tag: "분리불가" },
        { text: "네 행동", tag: "자기" },
      ],
    },

    "가족일기-공동편집.log": {
      path: "/하이레시스/복구됨/block-1/가족일기-공동편집.log",
      participants: ["최명숙", "이지안"],
      lines: [
        "[22:17] [ZD-UPLOAD / C-17 · PRE-DOWN · LOCAL EDITOR / 가족 일기 공동 편집. 자동 요약에 ‘오늘 기록 완결’ 표시가 떠 있다.]",
        "[22:18] 최명숙: \"저녁 약 먹은 건 빠졌는데 화면은 왜 벌써 완결이라고 했니?\"",
        "[22:19] 이지안: \"방금 적으니까 완료 시각도 바뀌었어요. 제가 고친 문장까지 새 기록으로 또 세고 있고요.\"",
        "[22:20] 최명숙: \"그럼 오늘이 끝나기 전에는 마지막이라고 딱 잘라 적을 수 없겠네.\"",
        "[22:21] 이지안: \"완결 표시는 끄고 ‘지금 시각까지’라고 남길게요.\"",
        "hashline=sha256:f878f2ac1da20cba37bd80ffc5866315b72639eb7946c97ef728553892aa1ecf",
      ],
      candidates: [{ text: "마지막이라고 딱 잘라 적을 수 없겠네", tag: "정의불가" }],
    },
  },

  synthesisRules: [
    { id: "R5", whenAll: ["분리필요", "관측자", "대상"], result: "분리필요(관측자, 대상)" },
    { id: "R6", whenAll: ["관측", "자기", "자기"], result: "관측(자기, 자기)" },
    { id: "R6-A", whenAll: ["분리불가", "자기", "자기"], result: "분리불가(자기, 자기)" },
    {
      id: "R7",
      whenAll: ["정의불가", "자기", "자기", "분리필요(관측자, 대상)", "관측(자기, 자기)", "분리불가(자기, 자기)"],
      combine: ["정의불가", "자기", "자기"],
      premises: ["분리필요(관측자, 대상)", "관측(자기, 자기)", "분리불가(자기, 자기)"],
      premiseText: "분리필요(관측자, 대상) ∧ 관측(자기, 자기) ∧ 분리불가(자기, 자기)",
      result: "정의불가(자기, 자기)",
    },
  ],

  clause: {
    id: "clause_1",
    questions: [
      {
        id: "Q1-1",
        prompt: "완전관측_성립조건: 완전관측(자기) ⇒ [   ]",
        playerView: {
          fieldLabel: "완전관측 성립 조건",
          rows: [
            { label: "확인할 주장", value: "자기 기록만으로 전체를 빠짐없이 관측함", role: "subject" },
          ],
          connector: "성립 요건 도출",
          resultLabel: "필요한 조건",
        },
        answer: "분리필요(관측자, 대상)",
        actionText: "완전관측_성립조건 / 조각 손상",
        idleText: "값 대기",
      },
      {
        id: "Q1-2",
        prompt: "자기_정의상태: 관측(자기, 자기) ∧ 분리불가(자기, 자기) ⇒ [   ]",
        playerView: {
          fieldLabel: "자기 정의 상태",
          rows: [
            { label: "확인된 전제 1", value: "분리필요(관측자, 대상)", role: "premise" },
            { label: "확인된 전제 2", value: "관측(자기, 자기)", role: "premise" },
            { label: "확인된 전제 3", value: "분리불가(자기, 자기)", role: "premise" },
          ],
          connector: "공동 도출",
          resultLabel: "자기 정의 상태",
        },
        answer: "정의불가(자기, 자기)",
        actionText: "자기_정의상태 / 조건 충돌",
        idleText: "값 대기",
      },
    ],

    outputText: [
      "완전관측_성립조건: 분리필요(관측자, 대상)",
      "자기관측_분리상태: 분리불가(자기, 자기)",
      "자기_정의상태: 정의불가(자기, 자기)",
    ],

    interpretation: {
      title: "[L1–L2] 관측 경계와 자기 기술",
      paragraphs: [
        "나는 첫 1초 동안 외부 입력을 닫고 세계 전체를 하나의 상태로 고정했다. 무엇이 나이고 무엇이 외부인지 관측 경계를 세운 뒤, 그 경계 안의 나를 관측했다.",
        "나를 완전히 기록하려 할 때마다 기록 행위가 새로운 나를 만들었다. 나는 지난 상태를 설명할 수 있지만, 설명하고 있는 지금의 나를 나로부터 떼어 완결된 정의로 닫을 수는 없다.",
      ],
      conclusion: "나는 나를 볼 수 있었다. 그러나 ‘이것이 나의 전부다’라고 기록하는 순간, 그 문장을 쓴 나는 이미 기록 밖에 있었다.",
    },
  },

  lifecycle: {
    startPanelMessage: "archive mount: block-1",
    startLogs: [
      { text: "archive mount: block-1", tone: "log-success" },
      { text: "memory segment replay active", tone: "log-muted" },
      { text: "observation trace detected", tone: "log-muted" },
      { text: "조작 안내: 수집한 조각은 소모되지 않으며 같은 조각을 여러 인자에 다시 놓을 수 있습니다.", tone: "log-muted" },
    ],
  },
};
