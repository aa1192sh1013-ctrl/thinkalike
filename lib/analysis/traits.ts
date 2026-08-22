/**
 * 성향 점수 6축을 계산합니다.
 *
 * 각 축은 (1) 사전 단어가 양쪽에 얼마나 나왔는지와
 * (2) 글의 구조·길이·주제 분포 같은 형태 신호를 함께 봅니다.
 * 결과 문장은 고정 템플릿에 계산된 숫자만 채워 넣습니다 — 원문은 들어가지 않습니다.
 */
import type { TraitKey, TraitScore, TraitScores } from "@/lib/types";
import { TRAIT_KEYS } from "@/lib/types";
import { countTopicAreas } from "./interests";
import {
  clamp01,
  clampScore,
  normalizedEntropy,
  polarity,
  presence,
  type CorpusSignals,
} from "./signals";

/** 숫자를 한국식으로 (1234 → "1,234") */
function n(value: number): string {
  return Math.round(value).toLocaleString("ko-KR");
}

/** 비율을 퍼센트 정수로 */
function pct(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/** -1~1 신호를 만드는 재료들 */
interface TraitContext {
  signals: CorpusSignals;
  high: number;
  low: number;
  /** 사전 단어로 계산한 기울기 -1~1 */
  lexical: number;
  /** 관심사가 얼마나 고르게 퍼졌는지 0~1 */
  topicSpread: number;
  /** 대화 하나를 얼마나 깊게 파는지 0~1 */
  depth: number;
  /** 긴 글 ↔ 짧은 글 기울기 -1~1 */
  lengthPolarity: number;
  /** 목록·단계를 직접 쓴 정도 0~1 (없다고 감점하지는 않습니다) */
  structurePresence: number;
  /** 답을 받고 또 이어 물은 정도 0~1 (없다고 감점하지는 않습니다) */
  followUpPresence: number;
}

/**
 * 각 축의 최종 신호(-1~1)를 만드는 규칙.
 *
 * 형태 신호 중 **없다는 것이 반대쪽 증거가 되지 못하는 것**(목록을 직접 쓰지 않음,
 * 이어 묻지 않음)은 보너스로만 씁니다. 목록을 "요청"하는 사람과 "쓰는" 사람은
 * 다르기 때문에, 쓰지 않았다고 체계성을 깎으면 잘못된 점수가 나옵니다.
 */
const TRAIT_SIGNAL: Record<TraitKey, (ctx: TraitContext) => number> = {
  // 긴 글로 조건을 따져 쓸수록 분석적, 짧게 툭 던질수록 직관적입니다.
  analytical: (c) => c.lexical * 0.7 + c.lengthPolarity * 0.3,

  // 주제가 넓게 퍼져 있을수록 탐색적, 한 대화를 깊게 팔수록 수렴적입니다.
  exploratory: (c) =>
    (c.topicSpread * 2 - 1) * 0.45 + c.lexical * 0.35 - (c.depth * 2 - 1) * 0.2,

  // 목록·단계를 직접 쓰면 체계적인 쪽으로 조금 더 밀어 줍니다.
  systematic: (c) => c.lexical * 0.85 + c.structurePresence * 0.15,

  // 답을 받고 또 되묻는 대화가 많으면 검증적인 쪽으로 조금 더 밀어 줍니다.
  skeptical: (c) => c.lexical * 0.85 + c.followUpPresence * 0.15,

  pragmatic: (c) => c.lexical,
  relational: (c) => c.lexical,
};

/** 점수가 높게 나온 이유를 설명하는 문장 */
const RATIONALE_HIGH: Record<TraitKey, (c: TraitContext) => string> = {
  analytical: (c) =>
    `이유·근거·조건을 따지는 표현이 내가 쓴 메시지 ${n(c.signals.userMessageCount)}개 중 ${n(c.high)}개(${pct(c.high, c.signals.userMessageCount)}%)에서 나타났습니다.`,
  exploratory: (c) =>
    `대화가 ${n(countTopicAreas(c.signals))}개 주제 영역에 걸쳐 고르게 퍼져 있습니다.`,
  systematic: (c) =>
    `목록·단계·순서를 요청하거나 직접 쓴 메시지가 ${n(c.high)}개(${pct(c.high, c.signals.userMessageCount)}%)였습니다.`,
  skeptical: (c) =>
    `근거나 출처를 되묻는 표현이 ${n(c.high)}개 메시지에서 나타났고, 네 번 이상 이어 물은 대화가 ${n(c.signals.followUpConversationCount)}개였습니다.`,
  pragmatic: (c) =>
    `바로 쓸 방법이나 예시를 묻는 표현이 원리를 묻는 표현보다 ${n(Math.max(1, c.high - c.low))}개 메시지 더 많았습니다.`,
  relational: (c) =>
    `사람·팀·관계를 함께 다룬 메시지가 ${n(c.high)}개(${pct(c.high, c.signals.userMessageCount)}%)였습니다.`,
};

/** 점수가 낮게 나온 이유를 설명하는 문장 (낮은 쪽도 강점입니다) */
const RATIONALE_LOW: Record<TraitKey, (c: TraitContext) => string> = {
  analytical: (c) =>
    `짧게 감각적으로 묻는 메시지가 ${n(c.signals.shortMessageCount)}개로, 조건을 따지는 긴 질문보다 많았습니다.`,
  exploratory: (c) =>
    `대화 하나당 평균 ${c.signals.averageUserMessagesPerConversation}번을 이어 물으며 한 주제를 깊게 파고들었습니다.`,
  systematic: (c) =>
    `목록이나 단계를 요청하기보다 곧장 본론으로 들어간 메시지가 많았습니다.`,
  skeptical: (c) =>
    `받은 답을 되묻기보다 그대로 받아들이고 다음으로 넘어간 대화가 많았습니다.`,
  pragmatic: (c) =>
    `원리·개념·의미를 묻는 표현이 ${n(c.low)}개 메시지에서 나타나, 방법을 묻는 질문보다 많았습니다.`,
  relational: (c) =>
    `사람보다 대상 자체(코드·데이터·설정 등)를 다룬 메시지가 ${n(c.low)}개로 더 많았습니다.`,
};

/** 어느 쪽으로도 기울지 않았을 때의 문장 */
const RATIONALE_MID: Record<TraitKey, string> = {
  analytical: "따져 묻는 질문과 감각적으로 던지는 질문이 비슷한 비율로 섞여 있습니다.",
  exploratory: "새 주제로 넓히는 대화와 한 주제를 파는 대화가 비슷하게 나타납니다.",
  systematic: "구조를 먼저 세우는 대화와 바로 시작하는 대화가 비슷하게 섞여 있습니다.",
  skeptical: "받은 답을 되묻는 경우와 그대로 받아들이는 경우가 비슷했습니다.",
  pragmatic: "쓸 방법을 묻는 질문과 원리를 묻는 질문이 거의 같은 비율이었습니다.",
  relational: "사람을 다룬 대화와 일 자체를 다룬 대화가 비슷한 비중이었습니다.",
};

/** 점수가 이 폭 안에 들면 "어느 쪽도 아님"으로 봅니다. */
const NEUTRAL_BAND = 6;

/** 이 축의 점수를 얼마나 믿을 수 있는지 0~1 */
function traitConfidence(ctx: TraitContext): number {
  const { userMessageCount } = ctx.signals;
  // 메시지가 많을수록 안정적입니다. 300개쯤에서 1에 가까워집니다.
  const volume = clamp01(Math.sqrt(userMessageCount / 300));
  // 이 축에 대한 증거가 실제로 얼마나 잡혔는지
  const evidence = clamp01(
    (ctx.high + ctx.low) / Math.max(8, userMessageCount * 0.15),
  );
  // 규칙 기반 추정이므로 아무리 자료가 많아도 0.9 를 넘기지 않습니다.
  return Math.round(clamp01(0.15 + volume * 0.45 + evidence * 0.3) * 100) / 100;
}

/** 성향 점수 6축을 계산합니다. */
export function computeTraits(signals: CorpusSignals): TraitScores {
  const messages = Math.max(1, signals.userMessageCount);
  const topicSpread = normalizedEntropy(signals.interestHits);
  // 대화당 사용자 메시지 2번이면 얕고, 8번이면 깊다고 봅니다.
  const depth = clamp01((signals.averageUserMessagesPerConversation - 2) / 6);
  const followUpRatio =
    signals.conversationCount > 0
      ? signals.followUpConversationCount / signals.conversationCount
      : 0;

  // 긴 글과 짧은 글은 서로 반대 증거이므로 양쪽으로 잽니다.
  const lengthPolarity = polarity(
    signals.longMessageCount,
    signals.shortMessageCount,
    messages,
    0.25,
  );
  // 프롬프트에 직접 목록을 쓰는 일은 흔치 않으므로 기준을 낮게 잡습니다.
  const structurePresence = presence(signals.structuredMessageCount / messages, 0.08);
  const followUpPresence = presence(followUpRatio, 0.35);

  const entries = TRAIT_KEYS.map((key): [TraitKey, TraitScore] => {
    const { high, low } = signals.traitHits[key];
    const ctx: TraitContext = {
      signals,
      high,
      low,
      lexical: polarity(high, low, messages),
      topicSpread,
      depth,
      lengthPolarity,
      structurePresence,
      followUpPresence,
    };

    const score = clampScore(50 + TRAIT_SIGNAL[key](ctx) * 42);

    let rationale: string;
    if (Math.abs(score - 50) < NEUTRAL_BAND) rationale = RATIONALE_MID[key];
    else if (score >= 50) rationale = RATIONALE_HIGH[key](ctx);
    else rationale = RATIONALE_LOW[key](ctx);

    return [key, { key, score, confidence: traitConfidence(ctx), rationale }];
  });

  return Object.fromEntries(entries) as TraitScores;
}

/** 프로필 전체 신뢰도 — 축별 신뢰도의 평균 */
export function overallConfidence(traits: TraitScores): number {
  const sum = TRAIT_KEYS.reduce((total, key) => total + traits[key].confidence, 0);
  return Math.round((sum / TRAIT_KEYS.length) * 100) / 100;
}

/** 50에서 가장 많이 벗어난 축부터 정렬해 돌려줍니다. */
export function rankByDeviation(traits: TraitScores): TraitKey[] {
  return [...TRAIT_KEYS].sort(
    (a, b) => Math.abs(traits[b].score - 50) - Math.abs(traits[a].score - 50),
  );
}
