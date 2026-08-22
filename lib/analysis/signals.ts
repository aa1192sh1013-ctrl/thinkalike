/**
 * 대화에서 신호를 세는 곳.
 *
 * 여기서 나오는 값은 전부 **숫자**입니다. 원문 조각은 밖으로 나가지 않습니다.
 * 성향·관심사·사고 스타일 계산은 모두 이 숫자들만 보고 이뤄집니다.
 */
import type { ParsedConversation, TraitKey } from "@/lib/types";
import { TRAIT_KEYS } from "@/lib/types";
import {
  INTEREST_CATEGORIES,
  QUESTION_PATTERNS,
  TRAIT_LEXICON,
} from "./lexicon";

/** 정규식 특수문자 이스케이프 */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * 단어 묶음 하나를 빠르게 찾는 도구.
 * 영어는 단어 경계를 지켜 하나의 정규식으로 합치고 (show 안의 how 같은 오탐 방지),
 * 한국어는 조사가 붙기 때문에 부분 문자열로 찾습니다.
 */
class KeywordSet {
  private readonly asciiPattern: RegExp | null;
  private readonly plainWords: string[];

  constructor(keywords: string[]) {
    const ascii: string[] = [];
    const plain: string[] = [];

    for (const keyword of keywords) {
      const lower = keyword.toLowerCase();
      // eslint-disable-next-line no-control-regex
      if (/^[\x00-\x7F]+$/.test(lower)) ascii.push(escapeRegExp(lower));
      else plain.push(lower);
    }

    this.asciiPattern =
      ascii.length > 0 ? new RegExp(`\\b(?:${ascii.join("|")})\\b`) : null;
    this.plainWords = plain;
  }

  /** 소문자로 바꾼 글에 이 묶음의 단어가 하나라도 있으면 true */
  test(lowerText: string): boolean {
    if (this.asciiPattern?.test(lowerText)) return true;
    for (const word of this.plainWords) {
      if (lowerText.includes(word)) return true;
    }
    return false;
  }
}

/** 사전을 미리 컴파일해 둡니다 (요청마다 다시 만들지 않도록 모듈 수준에서 한 번) */
const TRAIT_MATCHERS: Record<TraitKey, { high: KeywordSet; low: KeywordSet }> =
  Object.fromEntries(
    TRAIT_KEYS.map((key) => [
      key,
      {
        high: new KeywordSet(TRAIT_LEXICON[key].high),
        low: new KeywordSet(TRAIT_LEXICON[key].low),
      },
    ]),
  ) as Record<TraitKey, { high: KeywordSet; low: KeywordSet }>;

const INTEREST_MATCHERS = INTEREST_CATEGORIES.map(
  (category) => new KeywordSet(category.keywords),
);

const QUESTION_MATCHERS = QUESTION_PATTERNS.map(
  (pattern) => new KeywordSet(pattern.keywords),
);

/** 물음표가 없어도 한국어 의문형이면 질문으로 봅니다. */
const KOREAN_QUESTION_ENDING = /(까요|까|나요|은지|는지|을까|ㄹ까|어때|뭐야|뭔가|알려줘|해줘)\s*[.!]?$/;

/** 번호 목록이나 글머리표가 들어간 글인지 */
const STRUCTURED_TEXT = /(^|\n)\s*(\d+[.)]|[-*•])\s+/;

/** 이 길이를 넘으면 "긴 메시지"로 봅니다 */
const LONG_MESSAGE_CHARS = 300;
/** 이 길이 아래면 "짧은 메시지"로 봅니다 */
const SHORT_MESSAGE_CHARS = 40;
/** 사용자 메시지가 이 개수 이상이면 "파고든 대화"로 봅니다 */
const FOLLOW_UP_MESSAGES = 4;

/** 대화 전체에서 센 숫자들 */
export interface CorpusSignals {
  userMessageCount: number;
  totalUserChars: number;
  averageMessageLength: number;
  /** 질문으로 보이는 메시지 수 */
  questionMessageCount: number;
  /** 번호 목록·글머리표를 쓴 메시지 수 */
  structuredMessageCount: number;
  /** 긴 메시지 수 */
  longMessageCount: number;
  /** 짧은 메시지 수 */
  shortMessageCount: number;
  /** 성향 축별로 양쪽 단어가 나온 메시지 수 */
  traitHits: Record<TraitKey, { high: number; low: number }>;
  /** 관심사 갈래별로 걸린 메시지 수 (INTEREST_CATEGORIES 순서) */
  interestHits: number[];
  /** 질문 유형별로 걸린 메시지 수 (QUESTION_PATTERNS 순서) */
  questionHits: number[];
  /** 대화(스레드) 수 */
  conversationCount: number;
  /** 대화 하나당 평균 사용자 메시지 수 */
  averageUserMessagesPerConversation: number;
  /** 사용자가 4번 이상 이어 물은 대화 수 */
  followUpConversationCount: number;
}

/**
 * 대화 목록을 한 번만 훑으며 필요한 숫자를 모두 셉니다.
 * 메시지 한 개당 사전 묶음을 29번 확인하므로 대화가 많아도 충분히 빠릅니다.
 */
export function collectSignals(conversations: ParsedConversation[]): CorpusSignals {
  const traitHits = Object.fromEntries(
    TRAIT_KEYS.map((key) => [key, { high: 0, low: 0 }]),
  ) as Record<TraitKey, { high: number; low: number }>;

  const interestHits = new Array<number>(INTEREST_MATCHERS.length).fill(0);
  const questionHits = new Array<number>(QUESTION_MATCHERS.length).fill(0);

  let userMessageCount = 0;
  let totalUserChars = 0;
  let questionMessageCount = 0;
  let structuredMessageCount = 0;
  let longMessageCount = 0;
  let shortMessageCount = 0;
  let followUpConversationCount = 0;

  for (const conversation of conversations) {
    if (conversation.userMessageCount >= FOLLOW_UP_MESSAGES) {
      followUpConversationCount += 1;
    }

    // 대화 제목도 주제 분류에 도움이 됩니다 (제목 자체는 결과에 나가지 않습니다).
    //
    // ⚠️ 제목은 **대화당 한 번만** 셉니다. 메시지마다 제목을 얹어 세면
    // 제목 한 줄이 그 대화의 메시지 전체와 같은 무게를 갖게 됩니다.
    // ChatGPT 제목은 사용자가 쓴 것이 아니라 AI가 붙인 것이라,
    // 그렇게 하면 실제로 하지도 않은 이야기가 관심사 지도의 절반을 차지합니다.
    // 여기서 제목의 무게는 "메시지 한 개"와 같습니다.
    const title = conversation.title.toLowerCase();
    if (title && conversation.userMessageCount > 0) {
      for (let i = 0; i < INTEREST_MATCHERS.length; i += 1) {
        if (INTEREST_MATCHERS[i].test(title)) interestHits[i] += 1;
      }
    }

    for (const message of conversation.messages) {
      if (message.role !== "user") continue;

      userMessageCount += 1;
      totalUserChars += message.charCount;

      const lower = message.text.toLowerCase();
      const trimmed = message.text.trim();

      if (lower.includes("?") || KOREAN_QUESTION_ENDING.test(trimmed)) {
        questionMessageCount += 1;
      }
      if (STRUCTURED_TEXT.test(message.text)) structuredMessageCount += 1;
      if (message.charCount >= LONG_MESSAGE_CHARS) longMessageCount += 1;
      if (message.charCount <= SHORT_MESSAGE_CHARS) shortMessageCount += 1;

      for (const key of TRAIT_KEYS) {
        const matcher = TRAIT_MATCHERS[key];
        if (matcher.high.test(lower)) traitHits[key].high += 1;
        if (matcher.low.test(lower)) traitHits[key].low += 1;
      }

      // 주제 분류는 메시지 본문만 봅니다 (제목은 위에서 대화당 한 번 셌습니다).
      for (let i = 0; i < INTEREST_MATCHERS.length; i += 1) {
        if (INTEREST_MATCHERS[i].test(lower)) interestHits[i] += 1;
      }

      for (let i = 0; i < QUESTION_MATCHERS.length; i += 1) {
        if (QUESTION_MATCHERS[i].test(lower)) questionHits[i] += 1;
      }
    }
  }

  const conversationCount = conversations.length;

  return {
    userMessageCount,
    totalUserChars,
    averageMessageLength:
      userMessageCount > 0 ? Math.round(totalUserChars / userMessageCount) : 0,
    questionMessageCount,
    structuredMessageCount,
    longMessageCount,
    shortMessageCount,
    traitHits,
    interestHits,
    questionHits,
    conversationCount,
    averageUserMessagesPerConversation:
      conversationCount > 0
        ? Math.round((userMessageCount / conversationCount) * 10) / 10
        : 0,
    followUpConversationCount,
  };
}

/**
 * 어떤 글이 어떤 관심사 갈래에 걸리는지 돌려줍니다.
 * 책의 주제를 분류할 때 씁니다 (사용자 대화에는 쓰지 않습니다).
 */
export function interestLabelsFor(text: string): string[] {
  const lower = text.toLowerCase();
  return INTEREST_CATEGORIES.filter((_, index) =>
    INTEREST_MATCHERS[index].test(lower),
  ).map((category) => category.label);
}

/** 0~1 범위로 자릅니다. */
export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** 0~100 범위로 자르고 반올림합니다. */
export function clampScore(value: number): number {
  return Math.round(Math.min(100, Math.max(0, value)));
}

/** 이 정도 비율로 나타나면 그 신호가 "뚜렷하다"고 봅니다 */
const TYPICAL_RATE = 0.12;

/** 출현 비율을 0~1 로 눌러 줍니다. 비율이 typicalRate 일 때 0.5 가 됩니다. */
function saturate(rate: number, typicalRate = TYPICAL_RATE): number {
  return rate / (rate + typicalRate);
}

/**
 * 양쪽 신호가 **얼마나 자주** 나타나는지를 -1~1 기울기로 바꿉니다.
 *
 * 비율만 보면 한쪽이 0일 때 점수가 극단으로 튑니다.
 * ("팀"을 다섯 번 말하고 반대쪽 단어가 없다고 관계중심 95점이 되면 안 됩니다.)
 * 그래서 각 쪽의 출현 빈도를 따로 눌러 준 뒤 그 차이를 씁니다 —
 * 양쪽 다 드물면 자연스럽게 0(중립)에 머뭅니다.
 */
export function polarity(
  high: number,
  low: number,
  messages: number,
  typicalRate = TYPICAL_RATE,
): number {
  if (messages <= 0) return 0;
  return (
    saturate(high / messages, typicalRate) - saturate(low / messages, typicalRate)
  );
}

/** 비율 하나를 0~1 로 눌러 줍니다 (보너스 신호를 만들 때 씁니다) */
export function presence(rate: number, typicalRate = TYPICAL_RATE): number {
  return saturate(rate, typicalRate);
}

/** 비율 목록의 정규화된 엔트로피 0~1. 고르게 퍼져 있을수록 1에 가깝습니다. */
export function normalizedEntropy(counts: number[]): number {
  const total = counts.reduce((sum, value) => sum + value, 0);
  const nonZero = counts.filter((value) => value > 0);
  if (total === 0 || nonZero.length <= 1) return 0;

  let entropy = 0;
  for (const value of nonZero) {
    const p = value / total;
    entropy -= p * Math.log(p);
  }
  return clamp01(entropy / Math.log(counts.length));
}
