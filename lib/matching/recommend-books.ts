/**
 * 성향에 맞는 책 3권을 고릅니다 — 강화 / 도전 / 탐색 각 1권.
 *
 *   강화(reinforce) 이미 뚜렷한 성향과 같은 방향으로 밀어 줍니다.
 *   도전(challenge) 맹점으로 나온 축의 반대쪽을 건드립니다.
 *   탐색(explore)   지금 대화에서 거의 다루지 않은 영역으로 넓힙니다.
 */
import booksData from "@/data/books.json";
import { interestLabelsFor } from "@/lib/analysis/signals";
import type {
  BookCatalogEntry,
  BookPurpose,
  BookRecommendation,
  StrengthsAndBlindSpots,
  ThinkingProfile,
  TraitKey,
} from "@/lib/types";
import { TRAIT_KEYS, TRAIT_LABELS } from "@/lib/types";
import { objectParticle } from "./korean";

/** data/books.json 에서 읽어 온 책 목록 */
export const BOOKS: BookCatalogEntry[] = booksData.books as BookCatalogEntry[];

/** 책의 주제를 관심사 갈래로 미리 분류해 둡니다 (요청마다 다시 하지 않도록) */
const BOOK_LABELS = new Map<string, string[]>(
  BOOKS.map((book) => [
    book.id,
    interestLabelsFor(`${book.topics.join(" ")} ${book.summary} ${book.title}`),
  ]),
);

/**
 * 책이 사용자의 지금 성향과 같은 방향인지 -1~1 로 잽니다.
 * 양수면 지금 성향을 밀어 주고, 음수면 반대쪽을 건드립니다.
 */
function alignment(book: BookCatalogEntry, profile: ThinkingProfile): number {
  let sum = 0;
  let weight = 0;

  for (const key of TRAIT_KEYS) {
    const affinity = book.traitAffinity[key];
    if (affinity === undefined) continue;

    const userDeviation = (profile.traits[key].score - 50) / 50; // -1~1
    sum += (affinity / 100) * userDeviation;
    weight += Math.abs(affinity) / 100;
  }

  return weight > 0 ? sum / weight : 0;
}

/** 책이 다루는 성향 축 중 영향이 큰 순서 */
function influentialTraits(book: BookCatalogEntry, count = 2): TraitKey[] {
  return TRAIT_KEYS.filter((key) => book.traitAffinity[key] !== undefined)
    .sort(
      (a, b) =>
        Math.abs(book.traitAffinity[b] ?? 0) - Math.abs(book.traitAffinity[a] ?? 0),
    )
    .slice(0, count);
}

/** 이 책의 주제가 사용자가 이미 많이 다룬 영역인지 0~1 */
function familiarity(book: BookCatalogEntry, topLabels: Set<string>): number {
  const labels = BOOK_LABELS.get(book.id) ?? [];
  if (labels.length === 0) return 0;
  const overlap = labels.filter((label) => topLabels.has(label)).length;
  return overlap / labels.length;
}

/** 목적에 맞는 후보만 남깁니다. 후보가 없으면 전체에서 고릅니다. */
function candidates(
  purpose: BookPurpose,
  used: Set<string>,
): BookCatalogEntry[] {
  const unused = BOOKS.filter((book) => !used.has(book.id));
  const fitting = unused.filter((book) => book.suitablePurposes.includes(purpose));
  return fitting.length > 0 ? fitting : unused;
}

/** 가장 점수가 높은 책 하나 */
function pickBest(
  pool: BookCatalogEntry[],
  score: (book: BookCatalogEntry) => number,
): BookCatalogEntry {
  return pool.reduce((best, book) => (score(book) > score(best) ? book : best), pool[0]);
}

/** 강화 추천 이유 */
function reinforceReason(book: BookCatalogEntry, profile: ThinkingProfile): string {
  const [key] = influentialTraits(book, 1);
  const label = TRAIT_LABELS[key];
  const strong = profile.traits[key].score >= 50 ? label.highLabel : label.lowLabel;

  return `이미 ${strong}인 쪽이 뚜렷하게 나온 사람입니다. ${book.summary} 지금 잘하고 있는 방식을 더 날카롭게 만드는 쪽으로 골랐습니다.`;
}

/** 도전 추천 이유 */
function challengeReason(
  book: BookCatalogEntry,
  insights: StrengthsAndBlindSpots,
): string {
  const title = insights.blindSpot.title;
  // 조사는 따옴표 바깥에 붙습니다 — "…준다"를 (O) / "…준다를" (X)
  return `맹점으로 나온 "${title}"${objectParticle(title)} 정면으로 건드리는 책입니다. ${book.summary} 편하게 읽히지는 않겠지만, 그 불편함이 이 책을 고른 이유입니다.`;
}

/** 탐색 추천 이유 */
function exploreReason(book: BookCatalogEntry): string {
  return `지금까지의 대화에서 거의 다루지 않은 영역입니다. ${book.summary} 익숙한 주제 바깥으로 한 걸음 넓히려고 골랐습니다.`;
}

function toRecommendation(
  book: BookCatalogEntry,
  purpose: BookPurpose,
  reason: string,
): BookRecommendation {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    purpose,
    reason,
    relatedTraits: influentialTraits(book),
  };
}

/**
 * 추천 도서 3권을 고릅니다.
 * 순서는 항상 강화 → 도전 → 탐색 입니다.
 */
export function recommendBooks(
  profile: ThinkingProfile,
  insights: StrengthsAndBlindSpots,
): BookRecommendation[] {
  const used = new Set<string>();
  const topLabels = new Set(profile.interests.slice(0, 3).map((slice) => slice.label));
  const blindSpotTraits = new Set(insights.blindSpot.relatedTraits);

  // 강화 — 지금 성향과 가장 같은 방향인 책
  const reinforce = pickBest(candidates("reinforce", used), (book) =>
    alignment(book, profile),
  );
  used.add(reinforce.id);

  // 도전 — 지금 성향의 반대쪽을 건드리되, 맹점 축을 다루면 가산점
  const challenge = pickBest(candidates("challenge", used), (book) => {
    const opposing = -alignment(book, profile);
    const touchesBlindSpot = influentialTraits(book, 6).some((key) =>
      blindSpotTraits.has(key),
    );
    return opposing + (touchesBlindSpot ? 0.5 : 0);
  });
  used.add(challenge.id);

  // 탐색 — 익숙한 주제와 가장 덜 겹치는 책
  const explore = pickBest(candidates("explore", used), (book) => {
    const unfamiliar = 1 - familiarity(book, topLabels);
    // 성향과 너무 강하게 얽힌 책보다는 중립적인 책이 탐색에 어울립니다.
    const neutrality = 1 - Math.abs(alignment(book, profile));
    return unfamiliar + neutrality * 0.3;
  });

  return [
    toRecommendation(reinforce, "reinforce", reinforceReason(reinforce, profile)),
    toRecommendation(challenge, "challenge", challengeReason(challenge, insights)),
    toRecommendation(explore, "explore", exploreReason(explore)),
  ];
}
