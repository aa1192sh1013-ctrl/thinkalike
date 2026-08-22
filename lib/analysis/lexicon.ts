/**
 * 분석에 쓰는 단어 사전.
 *
 * 여기 있는 단어는 **미리 정해 둔 목록**입니다.
 * 사용자의 대화에서 뽑아낸 말이 아니므로, 이 단어들이 결과에 나가도
 * 원문이 노출되지 않습니다. 관심사의 keywords 도 반드시 이 사전에서만 가져오세요.
 */
import type { TraitKey } from "@/lib/types";

/** 성향 축 하나에 대한 양쪽 단어 목록 */
export interface TraitLexicon {
  /** 점수를 올리는 쪽 (높은 성향) */
  high: string[];
  /** 점수를 내리는 쪽 (낮은 성향) */
  low: string[];
}

/** 성향 축 6개의 단어 사전 */
export const TRAIT_LEXICON: Record<TraitKey, TraitLexicon> = {
  analytical: {
    high: [
      "왜", "이유", "원인", "근거", "비교", "차이", "분석", "구조", "조건", "논리",
      "기준", "장단점", "트레이드오프", "구체적", "정확히", "각각", "반면", "따져",
      "why", "because", "compare", "difference", "analyze", "reason", "criteria",
      "tradeoff", "breakdown", "pros and cons",
    ],
    low: [
      "느낌", "감이", "그냥", "대충", "아무거나", "어때", "좋아 보", "직감", "예쁘게",
      "멋있게", "센스", "감각적",
      "vibe", "feels", "gut", "roughly", "whatever", "looks good",
    ],
  },
  exploratory: {
    high: [
      "새로운", "처음", "다른 방법", "또 뭐", "그밖에", "그 외에", "뭐가 있", "종류",
      "대안", "추천해", "다양한", "궁금",
      "alternative", "other options", "what else", "explore", "new", "variety",
    ],
    low: [
      "더 깊", "자세히", "계속", "이어서", "아까", "앞에서", "다시 그", "추가로",
      "심화", "끝까지",
      "deeper", "in depth", "follow up", "continue", "more detail",
    ],
  },
  systematic: {
    high: [
      "정리", "목록", "순서", "단계", "구조", "계획", "체계", "전체", "요약",
      "표로", "로드맵", "체크리스트", "우선순위", "분류", "얼개",
      "outline", "steps", "plan", "checklist", "roadmap", "organize", "structure",
      "list", "framework", "priority",
    ],
    low: [
      "일단", "그냥 바로", "빨리", "급해", "지금 당장", "대충", "바로 해",
      "quick", "asap", "just do", "fast", "right now",
    ],
  },
  skeptical: {
    high: [
      "정말", "확실", "근거", "출처", "맞아", "맞나", "틀린", "반대", "검증", "진짜",
      "아닌가", "의심", "반박", "단점", "문제점", "한계", "리스크",
      "really", "are you sure", "source", "verify", "actually", "wrong", "evidence",
      "citation", "counter", "risk", "downside",
    ],
    low: [
      "알겠", "좋아요", "고마", "그렇구나", "오케이", "감사", "완벽", "훌륭",
      "thanks", "got it", "sounds good", "perfect", "great",
    ],
  },
  pragmatic: {
    high: [
      "어떻게", "방법", "예시", "코드", "바로", "적용", "실행", "만들", "구현",
      "해결", "도구", "템플릿", "실무", "쓸 수", "사용법",
      "how to", "how do i", "example", "implement", "apply", "tool", "template",
      "practical", "step by step",
    ],
    low: [
      "원리", "개념", "이론", "의미", "본질", "철학", "배경", "역사", "정의",
      "왜 그런지", "근본", "사상",
      "principle", "theory", "concept", "meaning", "philosophy", "fundamentally",
      "definition", "underlying",
    ],
  },
  relational: {
    high: [
      "팀", "사람", "동료", "친구", "관계", "감정", "설득", "커뮤니케이션", "상사",
      "고객", "사용자", "갈등", "협업", "피드백", "상대방", "마음", "대화",
      "team", "people", "colleague", "relationship", "communicate", "persuade",
      "customer", "conflict", "feedback", "stakeholder",
    ],
    low: [
      "함수", "변수", "설정", "계산", "알고리즘", "성능", "버그", "파일", "쿼리",
      "스크립트", "빌드", "배포",
      "function", "variable", "config", "algorithm", "performance", "bug",
      "query", "script", "build", "deploy",
    ],
  },
};

/** 관심사 한 갈래 */
export interface InterestCategory {
  /** 화면에 보여줄 이름 */
  label: string;
  /** 이 갈래를 알아보는 단어들 — 결과의 keywords 도 여기서 고릅니다 */
  keywords: string[];
  /** 화면에 보여줄 대표 세부 주제 (keywords 중 사람이 읽기 좋은 것) */
  displayTopics: string[];
}

/** 관심사 갈래 목록 */
export const INTEREST_CATEGORIES: InterestCategory[] = [
  {
    label: "기술·개발",
    keywords: [
      "코드", "개발", "프로그래밍", "함수", "버그", "오류", "서버", "데이터베이스",
      "배포", "파이썬", "자바스크립트", "리액트", "알고리즘", "라이브러리", "타입",
      "code", "python", "javascript", "react", "typescript", "deploy", "database",
      "server", "api", "algorithm", "git", "docker", "sql",
    ],
    displayTopics: ["코드 작성", "오류 해결", "도구 선택"],
  },
  {
    label: "기획·제품",
    keywords: [
      "기획", "제품", "서비스", "기능", "화면", "지표", "우선순위", "로드맵",
      "요구사항", "프로덕트", "사용자 흐름", "출시",
      "product", "feature", "roadmap", "metric", "requirement", "spec", "mvp",
      "ux", "ui",
    ],
    displayTopics: ["기능 우선순위", "사용자 흐름", "지표 설계"],
  },
  {
    label: "학습·사고법",
    keywords: [
      "공부", "학습", "이해", "개념", "메모", "노트", "암기", "강의", "독서",
      "사고", "논리", "복습", "정리법",
      "learn", "study", "concept", "note", "understand", "memorize", "curriculum",
    ],
    displayTopics: ["개념 정리", "메모 습관", "설명 연습"],
  },
  {
    label: "글쓰기·표현",
    keywords: [
      "문장", "글쓰기", "글감", "제목", "카피", "번역", "표현", "문체", "에세이",
      "발표", "대본", "초안", "다듬",
      "write", "writing", "essay", "translate", "headline", "copy", "draft", "tone",
    ],
    displayTopics: ["문장 다듬기", "구조 잡기", "제목 짓기"],
  },
  {
    label: "일과 사람",
    keywords: [
      "팀", "회의", "동료", "상사", "협업", "피드백", "갈등", "커뮤니케이션",
      "조직", "리더십", "면담", "업무 분담",
      "team", "meeting", "colleague", "leadership", "feedback", "conflict",
      "one on one", "manager",
    ],
    displayTopics: ["협업 방식", "피드백", "역할 정리"],
  },
  {
    label: "비즈니스·돈",
    keywords: [
      "사업", "창업", "매출", "마케팅", "투자", "수익", "가격", "고객", "계약",
      "세금", "재무", "예산", "정산",
      "business", "startup", "revenue", "marketing", "invest", "pricing", "tax",
      "budget", "sales",
    ],
    displayTopics: ["수익 구조", "가격 정하기", "고객 확보"],
  },
  {
    label: "진로·자기계발",
    keywords: [
      "이직", "커리어", "진로", "취업", "면접", "이력서", "자기소개서", "성장",
      "목표", "습관", "번아웃", "연봉",
      "career", "resume", "interview", "job", "growth", "habit", "burnout",
    ],
    displayTopics: ["진로 고민", "이력 정리", "습관 만들기"],
  },
  {
    label: "건강·생활",
    keywords: [
      "운동", "건강", "식단", "수면", "병원", "다이어트", "요리", "레시피",
      "청소", "집안일", "스트레스", "처방",
      "health", "workout", "sleep", "diet", "recipe", "exercise", "stress",
    ],
    displayTopics: ["운동 습관", "식단", "수면"],
  },
  {
    label: "예술·문화",
    keywords: [
      "영화", "음악", "드라마", "소설", "그림", "디자인", "사진", "게임", "여행",
      "전시", "공연", "취미",
      "movie", "music", "novel", "design", "photo", "game", "travel", "art",
    ],
    displayTopics: ["작품 감상", "취미", "여행 계획"],
  },
  {
    label: "과학·자연",
    keywords: [
      "물리", "화학", "생물", "우주", "수학", "통계", "실험", "자연", "기후",
      "진화", "뇌", "유전",
      "physics", "chemistry", "biology", "math", "statistics", "climate",
      "experiment", "neuroscience",
    ],
    displayTopics: ["원리 이해", "실험", "자연 현상"],
  },
  {
    label: "사회·시사",
    keywords: [
      "정치", "경제", "사회", "뉴스", "법률", "법안", "정책", "역사", "환경", "교육",
      "제도", "인구", "전쟁",
      "politics", "economy", "policy", "law", "history", "society", "election",
    ],
    displayTopics: ["제도 이해", "시사 흐름", "역사 배경"],
  },
];

/** 질문 유형 하나 */
export interface QuestionPatternDefinition {
  label: string;
  meaning: string;
  keywords: string[];
}

/** 질문 유형 목록 — 사고 스타일을 만드는 재료 */
export const QUESTION_PATTERNS: QuestionPatternDefinition[] = [
  {
    label: "전체 구조 먼저 묻기",
    meaning: "세부로 들어가기 전에 지도를 확보해 두려는 태도입니다.",
    keywords: [
      "전체", "정리해", "목록", "개요", "어떤 것들", "종류", "큰 그림", "요약해",
      "구조를", "분류해", "표로",
      "overview", "list of", "outline", "summarize", "what are the",
    ],
  },
  {
    label: "근거 되묻기",
    meaning: "받은 답을 그대로 받아들이지 않고 한 번 더 확인합니다.",
    keywords: [
      "정말", "맞아", "맞나", "확실", "근거", "출처", "진짜", "아닌가", "틀린",
      "반박", "검증",
      "really", "are you sure", "source", "evidence", "verify", "is that right",
    ],
  },
  {
    label: "바로 쓸 방법 묻기",
    meaning: "지금 손에 잡히는 다음 행동을 얻으려 합니다.",
    keywords: [
      "어떻게", "방법", "하는 법", "예시", "코드로", "만들어",
      "how to", "how do i", "example", "show me", "give me",
    ],
  },
  {
    label: "다른 경우 물어보기",
    meaning: "예외와 경계 조건을 미리 확인해 둡니다.",
    keywords: [
      "만약", "반대로", "다른 경우", "예외", "이럴 때", "아니면", "대신에",
      "what if", "edge case", "otherwise", "instead", "unless",
    ],
  },
  {
    label: "개념·원리 묻기",
    meaning: "쓰는 법보다 그것이 무엇인지를 먼저 알고 싶어 합니다.",
    keywords: [
      "뭐야", "무엇", "개념", "의미", "원리", "정의", "뜻이", "차이가",
      "what is", "meaning of", "define", "principle", "difference between",
    ],
  },
  {
    label: "사람·맥락 묻기",
    meaning: "결정이 사람들에게 어떻게 받아들여질지 함께 봅니다.",
    keywords: [
      "어떻게 말", "설득", "어떻게 전달", "반응", "상대", "팀에", "사람들이",
      "상사에게", "고객에게", "기분",
      "how should i tell", "persuade", "react", "convince", "explain to",
    ],
  },
];
