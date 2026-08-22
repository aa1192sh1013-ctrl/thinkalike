/**
 * 지금까지의 조각들을 모아 최종 리포트를 만듭니다.
 * /api/analyze 가 부르는 유일한 입구입니다.
 */
import { collectUserMessages } from "@/lib/parser/parse-conversations";
import type { ParseResult } from "@/lib/parser/parse-conversations";
import { matchPersons } from "@/lib/matching/match-persons";
import { recommendBooks } from "@/lib/matching/recommend-books";
import type { Report, ShareCardData, ThinkingProfile, TraitScores } from "@/lib/types";
import { TRAIT_LABELS } from "@/lib/types";
import { computeInsights } from "./insights";
import { computeInterests } from "./interests";
import { checkForRawTextLeak } from "./privacy";
import { collectSignals } from "./signals";
import { buildOneLiner, computeStyle } from "./style";
import { computeTraits, overallConfidence, rankByDeviation } from "./traits";

/** 원문이 결과에 새어 나갔을 때 던지는 오류 */
export class RawTextLeakError extends Error {
  constructor() {
    super("결과에 대화 원문이 포함되어 응답을 중단했습니다.");
    this.name = "RawTextLeakError";
  }
}

/** 공유 카드에 넣을 요약을 만듭니다 */
function buildShareCard(
  traits: TraitScores,
  styleTitle: string,
  topPersonName: string,
  topPersonScore: number,
): ShareCardData {
  const topTraits = rankByDeviation(traits)
    .slice(0, 3)
    .map((key) => {
      const label = TRAIT_LABELS[key];
      const score = traits[key].score;
      return {
        key,
        label: score >= 50 ? label.highLabel : label.lowLabel,
        score,
      };
    });

  return {
    styleTitle,
    oneLiner: buildOneLiner(traits),
    topTraits,
    topPersonName,
    topPersonScore,
  };
}

/** 사고 프로필만 따로 만듭니다 (/api/match, /api/books 시험용으로도 씁니다) */
export function buildProfile(parsed: ParseResult): ThinkingProfile {
  const signals = collectSignals(parsed.conversations);
  const traits = computeTraits(signals);

  return {
    traits,
    interests: computeInterests(signals),
    style: computeStyle(traits, signals),
    confidence: overallConfidence(traits),
  };
}

/**
 * 정리된 대화에서 완성된 리포트를 만듭니다.
 *
 * 마지막에 원문 유출 검사를 돌리고, 걸리면 리포트를 내보내지 않고 오류를 던집니다.
 * (검사에 걸릴 일이 없도록 만들었지만, 확인 없이 내보내지는 않습니다.)
 */
export function buildReport(parsed: ParseResult): Report {
  const signals = collectSignals(parsed.conversations);
  const traits = computeTraits(signals);

  const profile: ThinkingProfile = {
    traits,
    interests: computeInterests(signals),
    style: computeStyle(traits, signals),
    confidence: overallConfidence(traits),
  };

  const insights = computeInsights(traits, signals);
  const matches = matchPersons(profile, 3);
  const books = recommendBooks(profile, insights);

  const report: Report = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    schemaVersion: 1,
    stats: parsed.stats,
    profile,
    insights,
    matches,
    books,
    shareCard: buildShareCard(
      traits,
      profile.style.title,
      matches[0]?.person.name ?? "",
      matches[0]?.matchScore ?? 0,
    ),
    ...(parsed.warnings.length > 0 ? { warnings: parsed.warnings } : {}),
  };

  const leak = checkForRawTextLeak(report, collectUserMessages(parsed.conversations));
  if (leak.leaked) throw new RawTextLeakError();

  return report;
}
