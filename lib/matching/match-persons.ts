/**
 * 사용자의 성향 점수와 인물 데이터를 비교해 가장 닮은 인물을 찾습니다.
 *
 * 비교는 6축의 차이를 가중 평균한 거리로 합니다.
 *   - 사용자에게서 뚜렷하게 나타난 축(50에서 멀리 떨어진 축)에 더 큰 무게를 둡니다.
 *   - 신뢰도가 낮은 축은 무게를 줄입니다.
 * 결과 문장은 고정 템플릿 + 인물 데이터로만 만듭니다.
 */
import personsData from "@/data/persons.json";
import type { Person, PersonMatch, ThinkingProfile, TraitKey } from "@/lib/types";
import { TRAIT_KEYS, TRAIT_LABELS } from "@/lib/types";
import { withTopic } from "./korean";

/** data/persons.json 에서 읽어 온 인물 목록 */
export const PERSONS: Person[] = personsData.persons as Person[];

/** 축별로 "닮았다"고 설명하는 문장 (사용자 쪽 방향 기준) */
const SIMILARITY_NOTE: Record<TraitKey, { high: string; low: string }> = {
  analytical: {
    high: "문제를 조건별로 쪼개어 따져 보는 방식이 닮았습니다.",
    low: "길게 설명하기보다 감각으로 방향을 먼저 잡는 방식이 닮았습니다.",
  },
  exploratory: {
    high: "한 분야에 머물지 않고 옆 분야로 계속 넘어갑니다.",
    low: "한 주제를 붙들고 끝까지 내려가는 방식이 같습니다.",
  },
  systematic: {
    high: "세부로 들어가기 전에 전체 구조를 세우는 순서가 같습니다.",
    low: "계획을 길게 세우기보다 부딪히며 다듬는 방식이 같습니다.",
  },
  skeptical: {
    high: "답을 받고 나서 오히려 질문이 늘어나는 방향이 같습니다.",
    low: "받아들이고 곧장 다음으로 넘어가는 속도가 비슷합니다.",
  },
  pragmatic: {
    high: "쓸모로 앎을 검증하는 기준을 공유합니다.",
    low: "당장의 쓸모보다 원리를 먼저 세우려는 태도가 같습니다.",
  },
  relational: {
    high: "일과 함께 사람의 맥락을 놓고 보는 시야가 닮았습니다.",
    low: "주변보다 대상 자체에 몰입하는 방식이 같습니다.",
  },
};

/** 축별 한 줄 성향 묘사 — 닮은 점/다른 점 문장에 씁니다 */
const SIDE_DESCRIPTION: Record<TraitKey, { high: string; low: string }> = {
  analytical: { high: "조건을 따져 확인하는", low: "감각으로 방향을 잡는" },
  exploratory: { high: "여러 분야로 넓히는", low: "한 주제를 깊게 파는" },
  systematic: { high: "구조를 먼저 세우는", low: "일단 부딪히는" },
  skeptical: { high: "근거를 되묻는", low: "먼저 받아들이는" },
  pragmatic: { high: "바로 쓸 답을 찾는", low: "원리를 캐는" },
  relational: { high: "사람과 맥락을 함께 보는", low: "일 자체에 집중하는" },
};

function side(score: number): "high" | "low" {
  return score >= 50 ? "high" : "low";
}

/** 이 축이 이 사용자에게 얼마나 중요한지 (뚜렷할수록, 믿을 만할수록 큼) */
function axisWeight(profile: ThinkingProfile, key: TraitKey): number {
  const trait = profile.traits[key];
  const distinctiveness = Math.abs(trait.score - 50) / 50; // 0~1
  const reliability = trait.confidence; // 0~1
  return (0.5 + 0.5 * distinctiveness) * (0.5 + 0.5 * reliability);
}

/** 한 인물과의 축별 차이와 전체 거리 */
interface Distance {
  /** 축별 차이 0~1 (작을수록 닮음) */
  perAxis: Array<{ key: TraitKey; diff: number; weight: number }>;
  /** 가중 평균 거리 0~1 */
  weighted: number;
}

function measure(profile: ThinkingProfile, person: Person): Distance {
  const perAxis = TRAIT_KEYS.map((key) => ({
    key,
    diff: Math.abs(profile.traits[key].score - person.traits[key]) / 100,
    weight: axisWeight(profile, key),
  }));

  const weightSum = perAxis.reduce((sum, axis) => sum + axis.weight, 0);
  const weighted =
    weightSum > 0
      ? perAxis.reduce((sum, axis) => sum + axis.diff * axis.weight, 0) / weightSum
      : 0;

  return { perAxis, weighted };
}

/** 거리를 0~100 일치율로 바꿉니다 */
function toMatchScore(weighted: number): number {
  return Math.round(Math.min(99, Math.max(20, 100 - weighted * 155)));
}

/** 왜 닮았는지 2~3문장 */
function buildReason(
  profile: ThinkingProfile,
  person: Person,
  closest: TraitKey[],
): string {
  const sentences = closest
    .slice(0, 2)
    .map((key) => SIMILARITY_NOTE[key][side(profile.traits[key].score)]);

  return [...sentences, `${withTopic(person.name)} ${person.hallmark}`].join(" ");
}

/** 닮지 않은 부분 한 문장 */
function buildDifference(
  profile: ThinkingProfile,
  person: Person,
  farthest: TraitKey,
): string {
  const userSide = SIDE_DESCRIPTION[farthest][side(profile.traits[farthest].score)];
  const personSide = SIDE_DESCRIPTION[farthest][side(person.traits[farthest])];

  if (userSide === personSide) {
    // 같은 쪽이지만 정도가 다른 경우
    return `${TRAIT_LABELS[farthest].name} 축은 방향이 같지만, ${withTopic(person.name)} 그 정도가 훨씬 더 뚜렷했습니다.`;
  }

  return `${withTopic(person.name)} ${personSide} 쪽이고, 당신은 ${userSide} 쪽입니다.`;
}

/**
 * 가장 닮은 인물을 찾습니다.
 * @param limit 몇 명까지 받을지 (기본 3)
 */
export function matchPersons(profile: ThinkingProfile, limit = 3): PersonMatch[] {
  const scored = PERSONS.map((person) => {
    const distance = measure(profile, person);
    return { person, distance, matchScore: toMatchScore(distance.weighted) };
  }).sort((a, b) => b.matchScore - a.matchScore);

  // 세 인물의 설명이 똑같아 보이지 않도록, 앞 순위에서 이미 쓴 축은 뒤로 미룹니다.
  const narrated = new Set<TraitKey>();

  return scored.slice(0, Math.max(1, limit)).map((entry, index) => {
    // 차이가 작은 축부터 = 가장 닮은 축부터
    const byCloseness = [...entry.distance.perAxis].sort((a, b) => a.diff - b.diff);
    const closest = byCloseness.slice(0, 3).map((axis) => axis.key);

    // 이유 문장에 쓸 축은 아직 안 쓴 것을 먼저 고릅니다.
    // 가장 닮은 축 3개가 모두 쓰였을 수 있으니 4번째로 닮은 축까지 후보로 둡니다 —
    // 그렇게 하지 않으면 2위와 3위의 설명이 글자 그대로 같아집니다.
    const pool = byCloseness.slice(0, 4).map((axis) => axis.key);
    const forReason = [
      ...pool.filter((key) => !narrated.has(key)),
      ...pool.filter((key) => narrated.has(key)),
    ].slice(0, 2);
    forReason.forEach((key) => narrated.add(key));
    // 무게를 실어 봤을 때 가장 벌어진 축 = 가장 다른 점
    const farthest = [...entry.distance.perAxis].sort(
      (a, b) => b.diff * b.weight - a.diff * a.weight,
    )[0].key;

    return {
      person: entry.person,
      matchScore: entry.matchScore,
      rank: index + 1,
      reason: buildReason(profile, entry.person, forReason),
      matchingTraits: closest.map((key) => ({
        key,
        userScore: profile.traits[key].score,
        personScore: entry.person.traits[key],
        note: SIMILARITY_NOTE[key][side(profile.traits[key].score)],
      })),
      difference: buildDifference(profile, entry.person, farthest),
    };
  });
}
