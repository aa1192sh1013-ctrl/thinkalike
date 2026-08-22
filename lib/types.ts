/**
 * Thinkalike — 공용 데이터 형태(타입) 정의
 *
 * 이 파일은 설계 담당(architect)이 관리합니다.
 * 기능 개발 담당과 화면 개발 담당은 **읽기만** 하고 고치지 마세요.
 * 형태를 바꿔야 하면 먼저 설계 담당에게 알려 주세요.
 *
 * 파일 구성
 *   1. 원본 대화 데이터 (ChatGPT conversations.json)
 *   2. 정리된 대화 데이터 (파서 결과)
 *   3. 사고 프로필 (성향 점수 / 관심사 / 사고 스타일)
 *   4. 강점 · 맹점
 *   5. 인물 데이터와 매칭 결과
 *   6. 추천 도서
 *   7. 최종 리포트 (화면이 받는 최종 모양)
 *   8. API 요청 / 응답 형태
 *   9. 화면 흐름
 *
 * 개인정보 원칙 (모두가 지켜야 함)
 *   3번 이후의 어떤 타입에도 사용자의 대화 **원문**을 넣지 않습니다.
 *   근거가 필요하면 원문 대신 요약·재서술과 숫자만 담습니다.
 */

// ---------------------------------------------------------------------------
// 1. 원본 대화 데이터 — ChatGPT가 내보내는 conversations.json 모양
//    내보내기 형식은 예고 없이 바뀔 수 있으므로 모든 필드를 optional로 두고
//    파서가 방어적으로 읽습니다.
// ---------------------------------------------------------------------------

/** 메시지를 쓴 주체 */
export type MessageAuthorRole = "user" | "assistant" | "system" | "tool";

/** 원본 내보내기 파일 안의 메시지 한 개 */
export interface RawMessage {
  id?: string;
  author?: { role?: MessageAuthorRole; name?: string | null };
  /** 유닉스 초 단위 시각 */
  create_time?: number | null;
  content?: {
    content_type?: string;
    /** 실제 글 내용. 문자열이 아닌 원소가 섞여 들어오는 경우가 있습니다. */
    parts?: unknown[];
  };
  metadata?: Record<string, unknown>;
}

/** 원본 내보내기 파일의 대화 트리 노드 */
export interface RawMappingNode {
  id?: string;
  parent?: string | null;
  children?: string[];
  message?: RawMessage | null;
}

/** 원본 내보내기 파일의 대화 한 개 */
export interface RawConversation {
  id?: string;
  conversation_id?: string;
  title?: string | null;
  create_time?: number | null;
  update_time?: number | null;
  /** 노드 id → 노드. 메시지는 배열이 아니라 이 트리 안에 들어 있습니다. */
  mapping?: Record<string, RawMappingNode>;
}

/** conversations.json 파일 전체 = 대화 배열 */
export type RawConversationsFile = RawConversation[];

// ---------------------------------------------------------------------------
// 2. 정리된 대화 데이터 — 파서(lib/parser)가 만들어 내는 모양
//    여기까지는 원문을 들고 있어도 되지만 서버 안에서만 씁니다.
//    API 응답으로 내보내지 마세요.
// ---------------------------------------------------------------------------

/** 정리된 메시지 한 개 (서버 내부 전용) */
export interface ParsedMessage {
  role: MessageAuthorRole;
  /** 메시지 본문 (서버 내부 전용 — 응답에 넣지 말 것) */
  text: string;
  /** ISO 8601 문자열. 원본에 시각이 없으면 null */
  createdAt: string | null;
  /** 대략적인 글자 수 */
  charCount: number;
}

/** 정리된 대화 한 개 (서버 내부 전용) */
export interface ParsedConversation {
  id: string;
  title: string;
  createdAt: string | null;
  updatedAt: string | null;
  messages: ParsedMessage[];
  /** 이 대화에서 사용자가 쓴 메시지 수 */
  userMessageCount: number;
  /** 이 대화의 전체 메시지 수 */
  messageCount: number;
}

/** 업로드한 파일 전체를 훑어본 요약 — 이 타입은 화면에 보여줘도 안전합니다. */
export interface ConversationStats {
  /** 대화(스레드) 개수 */
  conversationCount: number;
  /** 전체 메시지 수 */
  messageCount: number;
  /** 그중 사용자가 쓴 메시지 수 */
  userMessageCount: number;
  /** 사용자가 쓴 글의 총 글자 수 */
  userCharCount: number;
  /** 가장 오래된 대화 시각 (ISO 8601, 없으면 null) */
  firstConversationAt: string | null;
  /** 가장 최근 대화 시각 (ISO 8601, 없으면 null) */
  lastConversationAt: string | null;
  /** 첫 대화부터 마지막 대화까지 며칠인지 */
  spanDays: number;
  /** 사용자 메시지 1개당 평균 글자 수 */
  averageUserMessageLength: number;
  /** 하루 평균 대화 수 (spanDays가 0이면 conversationCount와 같음) */
  conversationsPerDay: number;
}

/** 파일을 읽는 중 생긴 문제 (치명적이지 않은 것) */
export interface ParseWarning {
  code: "UNKNOWN_FORMAT" | "EMPTY_CONVERSATION" | "MISSING_TIMESTAMP" | "TRUNCATED";
  message: string;
  /** 이 문제가 몇 건 발생했는지 */
  count: number;
}

// ---------------------------------------------------------------------------
// 3. 사고 프로필 — 성향 점수 · 관심사 · 사고 스타일
// ---------------------------------------------------------------------------

/**
 * 성향 축 6개. 각 축은 0~100 점수 하나로 표현합니다.
 * 점수가 높다 = 왼쪽 성향, 낮다 = 오른쪽 성향 (양극단 모두 의미 있음)
 *
 *   analytical  분석적   ↔ 직관적
 *   exploratory 탐색적   ↔ 수렴적
 *   systematic  체계적   ↔ 즉흥적
 *   skeptical   검증적   ↔ 수용적
 *   pragmatic   실용적   ↔ 이론적
 *   relational  관계중심 ↔ 과업중심
 */
export type TraitKey =
  | "analytical"
  | "exploratory"
  | "systematic"
  | "skeptical"
  | "pragmatic"
  | "relational";

/** 성향 축 6개의 고정된 순서. 화면에서 순회할 때 쓰세요. */
export const TRAIT_KEYS: readonly TraitKey[] = [
  "analytical",
  "exploratory",
  "systematic",
  "skeptical",
  "pragmatic",
  "relational",
] as const;

/** 성향 축 하나에 대한 한국어 이름표 (화면 표시용) */
export interface TraitLabel {
  key: TraitKey;
  /** 축 이름 — 예: "사고 방식" */
  name: string;
  /** 점수가 높을 때의 이름 — 예: "분석적" */
  highLabel: string;
  /** 점수가 낮을 때의 이름 — 예: "직관적" */
  lowLabel: string;
  /** 이 축이 무엇을 재는지 한 문장 설명 */
  description: string;
}

/** 화면에서 쓰는 성향 축 이름표 모음 */
export const TRAIT_LABELS: Record<TraitKey, TraitLabel> = {
  analytical: {
    key: "analytical",
    name: "사고 방식",
    highLabel: "분석적",
    lowLabel: "직관적",
    description: "문제를 쪼개어 따져 보는 편인지, 감각으로 한 번에 잡는 편인지",
  },
  exploratory: {
    key: "exploratory",
    name: "관심 폭",
    highLabel: "탐색적",
    lowLabel: "수렴적",
    description: "새로운 주제로 넓게 뻗어 가는 편인지, 한 주제를 깊게 파는 편인지",
  },
  systematic: {
    key: "systematic",
    name: "일하는 방식",
    highLabel: "체계적",
    lowLabel: "즉흥적",
    description: "순서와 구조를 먼저 세우는 편인지, 일단 부딪히며 만들어 가는 편인지",
  },
  skeptical: {
    key: "skeptical",
    name: "받아들이는 자세",
    highLabel: "검증적",
    lowLabel: "수용적",
    description: "근거를 되묻고 확인하는 편인지, 먼저 받아들이고 써 보는 편인지",
  },
  pragmatic: {
    key: "pragmatic",
    name: "목적 지향",
    highLabel: "실용적",
    lowLabel: "이론적",
    description: "바로 쓸 답을 찾는 편인지, 원리와 배경을 알고 싶어 하는 편인지",
  },
  relational: {
    key: "relational",
    name: "관심의 대상",
    highLabel: "관계중심",
    lowLabel: "과업중심",
    description: "사람과 맥락을 함께 보는 편인지, 일 자체에 집중하는 편인지",
  },
};

/** 성향 점수 하나 */
export interface TraitScore {
  key: TraitKey;
  /** 0~100 */
  score: number;
  /**
   * 이 점수를 얼마나 믿을 수 있는지 0~1.
   * 대화량이 적으면 낮아집니다. 화면에서 낮으면 흐리게 표시하세요.
   */
  confidence: number;
  /** 왜 이 점수가 나왔는지 한 문장 (원문 금지, 재서술만) */
  rationale: string;
}

/** 성향 점수 6개 묶음 */
export type TraitScores = Record<TraitKey, TraitScore>;

/** 관심사 한 덩어리 */
export interface InterestSlice {
  /** 관심사 이름 — 예: "기술·개발" */
  label: string;
  /** 전체에서 차지하는 비중 0~100. 모두 더하면 100에 가깝게 맞춰 주세요. */
  weight: number;
  /** 이 관심사를 대표하는 세부 주제 (원문 아님, 요약된 키워드) */
  keywords: string[];
}

/** 질문 유형 하나 */
export interface QuestionPattern {
  /** 유형 이름 — 예: "왜 그런지 되묻기" */
  label: string;
  /** 전체 질문 중 이 유형의 비율 0~100 */
  share: number;
  /** 이 유형이 무엇을 뜻하는지 한 문장 */
  meaning: string;
}

/** 질문 패턴에서 뽑아낸 사고 스타일 설명 */
export interface ThinkingStyle {
  /** 한 줄 별명 — 예: "구조를 먼저 세우는 탐험가" */
  title: string;
  /** 2~4문장 설명 */
  summary: string;
  /** 자주 나타난 질문 패턴 (원문 아님, 유형 이름) */
  questionPatterns: QuestionPattern[];
}

/** 사고 프로필 전체 */
export interface ThinkingProfile {
  traits: TraitScores;
  interests: InterestSlice[];
  style: ThinkingStyle;
  /**
   * 프로필 전체 신뢰도 0~1.
   * 대화가 적으면 낮게 잡고, 화면에 정확도가 낮다는 안내를 띄우세요.
   */
  confidence: number;
}

// ---------------------------------------------------------------------------
// 4. 강점 · 맹점 — 관찰 → 원인 → 대응 구조
// ---------------------------------------------------------------------------

/** 관찰-원인-대응 구조를 가진 항목 */
export interface Insight {
  /** 짧은 제목 — 예: "질문을 다시 정의한다" */
  title: string;
  /** 관찰: 대화에서 무엇이 보였는지 (원문 금지, 재서술과 숫자만) */
  observation: string;
  /** 원인: 왜 그런 모습이 나타나는지 */
  cause: string;
  /** 대응: 그래서 무엇을 하면 좋은지 */
  response: string;
  /** 이 항목과 관련이 깊은 성향 축 */
  relatedTraits: TraitKey[];
}

/** 강점 3개 + 맹점 1개 */
export interface StrengthsAndBlindSpots {
  /** 강점 3개 */
  strengths: Insight[];
  /** 맹점 1개 */
  blindSpot: Insight;
}

// ---------------------------------------------------------------------------
// 5. 인물 데이터와 매칭 결과
//    인물 원본 데이터는 data/persons.json (architect·feature-developer 공동 관리)
// ---------------------------------------------------------------------------

/** 인물 후보 한 명 (data/persons.json 의 한 항목) */
export interface Person {
  /** 영문 소문자-하이픈 식별자 — 예: "richard-feynman" */
  id: string;
  /** 한국어 이름 */
  name: string;
  /** 원어 이름 */
  nameOriginal: string;
  /** 한 줄 소개 — 예: "물리학자, 파인만 다이어그램의 창시자" */
  headline: string;
  /** 활동 시기 — 예: "1918–1988" */
  era: string;
  /** 분야 태그 — 예: ["과학", "물리학", "교육"] */
  fields: string[];
  /** 이 인물의 성향 점수 0~100 (사용자와 같은 6축) */
  traits: Record<TraitKey, number>;
  /** 이 인물을 설명하는 2~3문장 */
  description: string;
  /** 이 인물의 사고를 요약하는 특징 3~4개 */
  signatureTraits: string[];
  /** 이 인물의 태도를 한 줄로 요약한 문장 (인용문이 아니라 요약) */
  hallmark: string;
  /** 이 인물과 함께 추천하기 좋은 책 id 목록 (data/books.json 참고) */
  relatedBookIds?: string[];
}

/** 닮은 인물 한 명에 대한 매칭 결과 */
export interface PersonMatch {
  person: Person;
  /** 0~100. 높을수록 닮음 */
  matchScore: number;
  /** 순위 1, 2, 3 */
  rank: number;
  /** 왜 닮았는지 2~3문장 */
  reason: string;
  /** 특히 잘 맞은 성향 축과 그 이유 */
  matchingTraits: Array<{
    key: TraitKey;
    /** 사용자 점수 */
    userScore: number;
    /** 인물 점수 */
    personScore: number;
    /** 이 축에서 왜 닮았는지 한 문장 */
    note: string;
  }>;
  /** 닮지 않은 부분 한 문장 — 결과를 더 믿게 만드는 장치 */
  difference: string;
}

// ---------------------------------------------------------------------------
// 6. 추천 도서 — 강화 / 도전 / 탐색 각 1권
// ---------------------------------------------------------------------------

/**
 * reinforce 강화 — 지금의 강점을 더 날카롭게
 * challenge 도전 — 맹점을 정면으로 건드림
 * explore   탐색 — 관심사 바깥으로 넓힘
 */
export type BookPurpose = "reinforce" | "challenge" | "explore";

/** 추천 목적의 한국어 이름표 (화면 표시용) */
export const BOOK_PURPOSE_LABELS: Record<BookPurpose, string> = {
  reinforce: "강화",
  challenge: "도전",
  explore: "탐색",
};

/**
 * 책 목록에 들어 있는 책 한 권 (data/books.json 의 한 항목)
 * 개인에 맞춘 추천 이유는 없습니다 — 그건 아래 BookRecommendation 이 만듭니다.
 */
export interface BookCatalogEntry {
  /** 영문 소문자-하이픈 식별자 */
  id: string;
  /** 한국어 제목 (국내 미출간이면 원제를 그대로) */
  title: string;
  /** 원제 */
  titleOriginal: string;
  author: string;
  /** 주제 태그 — 예: ["사고법", "과학"] */
  topics: string[];
  /** 이 책이 어떤 책인지 1~2문장 */
  summary: string;
  /**
   * 이 책이 어떤 성향에 어떻게 작용하는지.
   * 값이 양수면 그 축이 높은 사람에게 맞고(강화),
   * 음수면 그 축이 높은 사람의 반대쪽을 건드립니다(도전). 범위 -100~100
   */
  traitAffinity: Partial<Record<TraitKey, number>>;
  /** 이 책을 어떤 목적으로 쓰기 좋은지 (여러 개 가능) */
  suitablePurposes: BookPurpose[];
}

/** 추천 도서 한 권 (사용자에게 실제로 보여지는 모양) */
export interface BookRecommendation {
  /** BookCatalogEntry.id 와 같은 값 */
  id: string;
  title: string;
  author: string;
  purpose: BookPurpose;
  /** 왜 이 사람에게 이 책인지 2~3문장 */
  reason: string;
  /** 이 책이 건드리는 성향 축 */
  relatedTraits: TraitKey[];
}

// ---------------------------------------------------------------------------
// 7. 최종 리포트 — 화면이 받는 최종 모양
//    이 타입 안에는 사용자의 대화 원문이 절대 들어가면 안 됩니다.
// ---------------------------------------------------------------------------

/** 공유 카드(이미지로 저장하는 요약본)에 들어갈 최소한의 값 */
export interface ShareCardData {
  /** 사고 스타일 별명 */
  styleTitle: string;
  /** 한 줄 요약 */
  oneLiner: string;
  /** 가장 두드러진 성향 3개 */
  topTraits: Array<{ key: TraitKey; label: string; score: number }>;
  /** 1위 닮은 인물 이름 */
  topPersonName: string;
  /** 1위 닮은 인물 일치율 0~100 */
  topPersonScore: number;
}

/** 결과 리포트 전체 */
export interface Report {
  /** 결과 식별자 (공유 카드 등에서 사용). 개인정보가 아닌 무작위 값 */
  id: string;
  /** 리포트를 만든 시각 (ISO 8601) */
  createdAt: string;
  /** 이 리포트가 어떤 형태 버전인지. 형태가 바뀌면 올립니다. */
  schemaVersion: 1;
  /** 업로드한 파일 요약 */
  stats: ConversationStats;
  /** 사고 프로필 */
  profile: ThinkingProfile;
  /** 강점 3개 + 맹점 1개 */
  insights: StrengthsAndBlindSpots;
  /** 닮은 인물 Top 3 (rank 오름차순) */
  matches: PersonMatch[];
  /** 추천 도서 3권 (강화·도전·탐색 각 1권) */
  books: BookRecommendation[];
  /** 공유 카드에 쓸 짧은 요약 */
  shareCard: ShareCardData;
  /** 파일을 읽는 중 있었던 사소한 문제들 (있으면 화면에 안내) */
  warnings?: ParseWarning[];
}

// ---------------------------------------------------------------------------
// 8. API 요청 / 응답 형태
//    실제 라우트 구현은 기능 개발 담당(app/api/**)이 맡습니다.
// ---------------------------------------------------------------------------

/** 모든 API가 실패할 때 돌려주는 공통 모양 */
export interface ApiError {
  ok: false;
  error: {
    code:
      | "INVALID_FILE"
      | "FILE_TOO_LARGE"
      | "UNSUPPORTED_FORMAT"
      | "NOT_ENOUGH_DATA"
      | "ANALYSIS_FAILED"
      | "INTERNAL_ERROR";
    /** 사용자에게 그대로 보여줘도 되는 한국어 문장 */
    message: string;
  };
}

/** 성공 응답의 공통 모양 */
export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

/** API 응답 = 성공 또는 실패 */
export type ApiResponse<T> = ApiSuccess<T> | ApiError;

/**
 * POST /api/parse
 * 보내는 법: multipart/form-data, 필드 이름 "file" 에 conversations.json
 * 받는 것: 대화 개수 · 기간 · 분량
 */
export type ParseResponse = ApiResponse<{
  stats: ConversationStats;
  warnings: ParseWarning[];
}>;

/**
 * POST /api/analyze
 * 보내는 법: multipart/form-data, 필드 이름 "file" 에 conversations.json
 * 받는 것: 완성된 리포트 전체 (프로필 + 강점/맹점 + 닮은 인물 + 추천 도서)
 * 화면은 기본적으로 이 하나만 호출하면 됩니다.
 */
export type AnalyzeResponse = ApiResponse<Report>;

/**
 * POST /api/match
 * 보내는 법: application/json, 본문 { profile, limit? }
 * 받는 것: 닮은 인물 3명
 */
export interface MatchRequest {
  profile: ThinkingProfile;
  /** 몇 명까지 받을지. 기본값 3 */
  limit?: number;
}
export type MatchResponse = ApiResponse<{ matches: PersonMatch[] }>;

/**
 * POST /api/books
 * 보내는 법: application/json, 본문 { profile, insights }
 * 받는 것: 추천 도서 3권
 */
export interface BooksRequest {
  profile: ThinkingProfile;
  insights: StrengthsAndBlindSpots;
}
export type BooksResponse = ApiResponse<{ books: BookRecommendation[] }>;

/** 업로드 허용 한도 — 화면과 분석 코드가 같은 값을 씁니다. */
export const UPLOAD_LIMITS = {
  /** 파일 크기 상한 (바이트). 50MB */
  maxFileBytes: 50 * 1024 * 1024,
  /** 허용 확장자 */
  allowedExtensions: [".json"] as const,
  /** 내가 쓴 메시지가 이보다 적으면 분석하지 않고 되돌려보냅니다. */
  minUserMessages: 20,
} as const;

/**
 * 결과를 얼마나 믿을 만한지 나누는 기준 — 화면 여러 곳이 같은 값을 씁니다.
 * 예전에는 화면마다 따로 적어 두어 값이 서로 어긋나 있었습니다.
 */
export const CONFIDENCE_THRESHOLDS = {
  /** 프로필 전체 신뢰도가 이보다 낮으면 "정확도가 낮다"고 안내합니다. */
  report: 0.55,
  /** 축 하나의 신뢰도가 이보다 낮으면 "근거가 얇다"고 표시합니다. */
  trait: 0.5,
} as const;

// ---------------------------------------------------------------------------
// 9. 화면 흐름
// ---------------------------------------------------------------------------

/** 서비스의 화면 단계 */
export type ScreenStep = "landing" | "upload" | "analyzing" | "report" | "share";

/** 분석 중 화면에서 순서대로 보여줄 단계 */
export type AnalysisStageId =
  | "reading"
  | "profiling"
  | "insights"
  | "matching"
  | "books"
  | "done";

/** 분석 중 화면 단계 하나 */
export interface AnalysisStage {
  id: AnalysisStageId;
  /** 화면에 보여줄 문구 */
  label: string;
  /** 대략 몇 초쯤 걸리는지 (진행 표시용 어림값) */
  estimatedSeconds: number;
}

/** 분석 중 화면에서 쓸 기본 단계 목록 */
export const ANALYSIS_STAGES: readonly AnalysisStage[] = [
  { id: "reading", label: "대화 기록을 읽고 있어요", estimatedSeconds: 3 },
  { id: "profiling", label: "사고 성향을 계산하고 있어요", estimatedSeconds: 5 },
  { id: "insights", label: "강점과 맹점을 찾고 있어요", estimatedSeconds: 5 },
  { id: "matching", label: "닮은 인물을 찾고 있어요", estimatedSeconds: 4 },
  { id: "books", label: "추천 도서를 고르고 있어요", estimatedSeconds: 3 },
  { id: "done", label: "리포트를 완성했어요", estimatedSeconds: 1 },
] as const;

/** 분석 진행 상태 (화면이 들고 있는 값) */
export interface AnalysisProgress {
  stage: AnalysisStageId;
  /** 0~100 */
  percent: number;
  /** 실패했을 때만 채워집니다 */
  error?: ApiError["error"];
}
