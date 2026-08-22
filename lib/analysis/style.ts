/**
 * 질문 패턴에서 사고 스타일 설명을 만듭니다.
 *
 * 별명과 설명 문장은 성향 점수에 따라 미리 적어 둔 조각을 골라 이어 붙입니다.
 * 대화 원문은 쓰지 않습니다.
 */
import type { QuestionPattern, ThinkingStyle, TraitKey, TraitScores } from "@/lib/types";
import { QUESTION_PATTERNS } from "./lexicon";
import type { CorpusSignals } from "./signals";
import { rankByDeviation } from "./traits";

/** 별명 앞부분 — 가장 두드러진 축에서 가져옵니다 */
const DESCRIPTOR: Record<TraitKey, { high: string; low: string }> = {
  analytical: { high: "쪼개어 보는", low: "감으로 잡는" },
  exploratory: { high: "넓게 뻗는", low: "한 우물을 파는" },
  systematic: { high: "구조를 먼저 세우는", low: "일단 부딪히는" },
  skeptical: { high: "되묻는", low: "먼저 받아들이는" },
  pragmatic: { high: "바로 써먹는", low: "원리를 캐는" },
  relational: { high: "사람을 먼저 보는", low: "일에 몰입하는" },
};

/** 별명 뒷부분 — 두 번째로 두드러진 축에서 가져옵니다 */
const NOUN: Record<TraitKey, { high: string; low: string }> = {
  analytical: { high: "분석가", low: "직관가" },
  exploratory: { high: "탐험가", low: "장인" },
  systematic: { high: "설계자", low: "즉흥가" },
  skeptical: { high: "검증가", low: "수용가" },
  pragmatic: { high: "실행가", low: "이론가" },
  relational: { high: "조율가", low: "몰입가" },
};

/** 설명에 쓸 축별 문장 */
const STYLE_SENTENCE: Record<TraitKey, { high: string; low: string }> = {
  analytical: {
    high: "무언가를 물을 때 조건과 근거를 함께 얹어 묻는 편이라, 답이 좁고 정확하게 돌아옵니다.",
    low: "긴 설명을 요구하기보다 감각적으로 방향을 먼저 잡고 움직이는 편입니다.",
  },
  exploratory: {
    high: "관심이 한 곳에 머물지 않고 여러 영역으로 계속 뻗어 나갑니다.",
    low: "한 번 잡은 주제를 여러 번 이어 물으며 끝까지 내려가는 편입니다.",
  },
  systematic: {
    high: "세부로 들어가기 전에 전체 구조나 목록을 먼저 확보해 두려 합니다.",
    low: "계획을 길게 세우기보다 일단 시작하고 부딪히며 다듬어 갑니다.",
  },
  skeptical: {
    high: "받은 답을 그대로 쓰지 않고 근거나 반대 사례를 한 번 더 확인합니다.",
    low: "받은 답을 일단 받아들이고 다음 단계로 빠르게 넘어갑니다.",
  },
  pragmatic: {
    high: "지금 손에 잡히는 다음 행동을 얻는 것이 대화의 목적인 경우가 많습니다.",
    low: "당장의 쓸모보다 그것이 왜 그런지를 먼저 이해하려 합니다.",
  },
  relational: {
    high: "결정이 사람들에게 어떻게 받아들여질지를 함께 놓고 생각합니다.",
    low: "사람의 반응보다 다루는 대상 자체에 집중해 파고듭니다.",
  },
};

/** 이 비중 아래의 질문 유형은 보여주지 않습니다 */
const MIN_SHARE = 4;

/** 질문 유형 비중을 계산합니다 (합이 100이 되도록 맞춤) */
export function computeQuestionPatterns(signals: CorpusSignals): QuestionPattern[] {
  const total = signals.questionHits.reduce((sum, value) => sum + value, 0);
  if (total === 0) return [];

  const ranked = QUESTION_PATTERNS.map((pattern, index) => ({
    pattern,
    hits: signals.questionHits[index],
  }))
    .filter((entry) => entry.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  const shown = ranked.reduce((sum, entry) => sum + entry.hits, 0);

  const patterns = ranked
    .map((entry) => ({
      label: entry.pattern.label,
      share: Math.round((entry.hits / shown) * 100),
      meaning: entry.pattern.meaning,
    }))
    .filter((pattern) => pattern.share >= MIN_SHARE);

  if (patterns.length === 0) return [];

  // 반올림 오차를 1위에 얹어 합을 100으로 맞춥니다.
  const sum = patterns.reduce((value, pattern) => value + pattern.share, 0);
  patterns[0] = { ...patterns[0], share: patterns[0].share + (100 - sum) };

  return patterns;
}

/** 축과 점수로 어느 쪽 표현을 쓸지 고릅니다 */
function side(score: number): "high" | "low" {
  return score >= 50 ? "high" : "low";
}

/** 사고 스타일 별명 — 1위 축의 수식어 + 2위 축의 명사 */
export function buildStyleTitle(traits: TraitScores): string {
  const [first, second] = rankByDeviation(traits);
  const descriptor = DESCRIPTOR[first][side(traits[first].score)];
  const noun = NOUN[second][side(traits[second].score)];
  return `${descriptor} ${noun}`;
}

/** 사고 스타일 설명 — 두드러진 축 3개의 문장을 이어 붙입니다 */
export function buildStyleSummary(
  traits: TraitScores,
  signals: CorpusSignals,
): string {
  const top3 = rankByDeviation(traits).slice(0, 3);
  const sentences = top3.map((key) => STYLE_SENTENCE[key][side(traits[key].score)]);

  const closing =
    signals.conversationCount > 0
      ? `대화 ${signals.conversationCount.toLocaleString("ko-KR")}개에서 이 결이 반복해서 나타났습니다.`
      : "";

  return [...sentences, closing].filter(Boolean).join(" ");
}

/** 사고 스타일 전체를 만듭니다 */
export function computeStyle(
  traits: TraitScores,
  signals: CorpusSignals,
): ThinkingStyle {
  return {
    title: buildStyleTitle(traits),
    summary: buildStyleSummary(traits, signals),
    questionPatterns: computeQuestionPatterns(signals),
  };
}

/** 공유 카드에 쓸 한 줄 요약 */
export function buildOneLiner(traits: TraitScores): string {
  const [first, second] = rankByDeviation(traits);
  const a = DESCRIPTOR[first][side(traits[first].score)];
  const b = DESCRIPTOR[second][side(traits[second].score)];
  return `${a} 동시에 ${b} 사람`;
}
