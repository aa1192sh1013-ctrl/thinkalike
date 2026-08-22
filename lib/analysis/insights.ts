/**
 * 강점 3개와 맹점 1개를 만듭니다.
 *
 * 구조: 관찰(observation) → 원인(cause) → 대응(response)
 * 관찰에는 실제로 계산된 숫자만 넣습니다. 대화 원문은 넣지 않습니다.
 *
 * 강점은 50에서 가장 많이 벗어난 축 3개에서 뽑고,
 * 맹점은 그중 1위 축의 **그림자**에서 뽑습니다 — 가장 큰 강점이 치르는 대가입니다.
 */
import type { Insight, TraitKey, TraitScores } from "@/lib/types";
import { countTopicAreas } from "./interests";
import type { CorpusSignals } from "./signals";
import { rankByDeviation } from "./traits";

/** 관찰 문장을 만들 때 쓸 재료 */
interface InsightContext {
  signals: CorpusSignals;
  traits: TraitScores;
}

/** 축 하나·한쪽 방향에 대한 강점/맹점 한 쌍 */
interface InsightEntry {
  title: string;
  observation: (c: InsightContext) => string;
  cause: string;
  response: string;
  relatedTraits: TraitKey[];
}

function n(value: number): string {
  return Math.round(value).toLocaleString("ko-KR");
}

function pct(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/** 축 + 방향 → 강점 */
const STRENGTHS: Record<string, InsightEntry> = {
  "analytical-high": {
    title: "질문에 조건을 얹어 묻는다",
    observation: (c) =>
      `이유·근거·조건을 함께 적어 물은 메시지가 ${n(c.signals.traitHits.analytical.high)}개로, 내가 쓴 메시지의 ${pct(c.signals.traitHits.analytical.high, c.signals.userMessageCount)}%였습니다.`,
    cause: "원하는 답이 나오지 않을 때 답을 탓하는 대신 질문 쪽을 의심하는 습관이 있습니다.",
    response:
      "중요한 결정 앞에서는 처음 질문과 다시 쓴 질문을 나란히 적어 두세요. 무엇이 바뀌었는지가 그대로 판단 기준이 됩니다.",
    relatedTraits: ["analytical"],
  },
  "analytical-low": {
    title: "군더더기 없이 핵심을 던진다",
    observation: (c) =>
      `짧게 끊어 물은 메시지가 ${n(c.signals.shortMessageCount)}개(${pct(c.signals.shortMessageCount, c.signals.userMessageCount)}%)로, 길게 설명하는 질문보다 많았습니다.`,
    cause: "무엇이 핵심인지 먼저 감으로 잡아내기 때문에 설명을 길게 붙일 필요를 느끼지 않습니다.",
    response:
      "이 속도는 큰 무기입니다. 다만 남에게 넘길 일에는 판단의 근거를 한 줄만 덧붙여 두세요.",
    relatedTraits: ["analytical"],
  },
  "exploratory-high": {
    title: "관심이 분야를 넘어 뻗어 나간다",
    observation: (c) =>
      `대화가 ${n(countTopicAreas(c.signals))}개 주제 영역에 걸쳐 있고, 그 사이가 특정 한 곳으로 쏠리지 않았습니다.`,
    cause: "새로운 것을 만났을 때 그것이 지금 하는 일과 상관없어도 일단 열어 보는 성향이 있습니다.",
    response:
      "분기마다 깊게 판 주제 두세 개를 골라 짧은 글로 정리해 두세요. 흩어진 탐색이 자산으로 남습니다.",
    relatedTraits: ["exploratory"],
  },
  "exploratory-low": {
    title: "한 주제를 끝까지 파고든다",
    observation: (c) =>
      `대화 하나당 평균 ${c.signals.averageUserMessagesPerConversation}번을 이어 물었고, 네 번 이상 파고든 대화가 ${n(c.signals.followUpConversationCount)}개였습니다.`,
    cause: "어중간하게 아는 상태를 견디지 못해 이해가 닫힐 때까지 같은 자리를 붙듭니다.",
    response:
      "이 깊이가 곧 전문성입니다. 다만 반년에 한 번은 전혀 다른 분야를 일부러 건드려 보세요.",
    relatedTraits: ["exploratory"],
  },
  "systematic-high": {
    title: "세부보다 전체 지도를 먼저 확보한다",
    observation: (c) => {
      const asked = c.signals.traitHits.systematic.high;
      const wrote = c.signals.structuredMessageCount;
      const base = `목록·단계·순서를 요청한 메시지가 ${n(asked)}개(${pct(asked, c.signals.userMessageCount)}%)였습니다.`;
      // 직접 번호를 매겨 쓰는 일은 흔치 않으니, 있을 때만 덧붙입니다.
      return wrote > 0
        ? `${base} 그중 직접 번호를 매겨 정리한 메시지도 ${n(wrote)}개 있었습니다.`
        : base;
    },
    cause: "전체가 보이지 않는 상태에서 움직이면 나중에 되돌아온다는 것을 경험으로 알고 있습니다.",
    response:
      "구조를 세우는 시간에 상한을 두세요. 30분 안에 못 그린 지도는 실행하면서 그리는 편이 빠릅니다.",
    relatedTraits: ["systematic"],
  },
  "systematic-low": {
    title: "설명을 기다리지 않고 먼저 움직인다",
    observation: (c) =>
      `구조나 순서를 먼저 요청한 메시지가 ${n(c.signals.traitHits.systematic.high)}개(${pct(c.signals.traitHits.systematic.high, c.signals.userMessageCount)}%)에 그쳤고, 나머지는 곧장 본론으로 들어갔습니다.`,
    cause: "완성된 계획보다 움직이면서 얻는 정보가 더 정확하다고 보는 편입니다.",
    response:
      "이 추진력을 유지하되, 되돌리기 어려운 일 앞에서만 10분짜리 체크리스트를 만들어 두세요.",
    relatedTraits: ["systematic"],
  },
  "skeptical-high": {
    title: "받은 답을 한 번 더 검증한다",
    observation: (c) =>
      `근거·출처·반대 사례를 되물은 메시지가 ${n(c.signals.traitHits.skeptical.high)}개였고, 네 번 이상 이어 물은 대화가 ${n(c.signals.followUpConversationCount)}개였습니다.`,
    cause: "빠르게 얻은 결론일수록 빠뜨린 것이 있다고 보는 기준을 갖고 있습니다.",
    response:
      "이 습관을 체크리스트로 만들어 두면 좋습니다. 결론마다 반대 근거 하나를 적는 칸을 두세요.",
    relatedTraits: ["skeptical"],
  },
  "skeptical-low": {
    title: "받아들이고 곧바로 다음으로 넘어간다",
    observation: (c) =>
      `되묻기보다 답을 받고 바로 다음 주제로 넘어간 대화가 많아, 대화 하나당 평균 ${c.signals.averageUserMessagesPerConversation}번으로 짧게 끝났습니다.`,
    cause: "완벽한 확인보다 일이 진행되는 것을 더 중요하게 보는 판단 기준이 있습니다.",
    response:
      "속도는 그대로 두고, 되돌리기 어려운 결정에만 '출처 한 번 확인'을 규칙으로 걸어 두세요.",
    relatedTraits: ["skeptical"],
  },
  "pragmatic-high": {
    title: "대화를 다음 행동으로 끝맺는다",
    observation: (c) =>
      `방법·예시·적용을 묻는 메시지가 ${n(c.signals.traitHits.pragmatic.high)}개로, 원리를 묻는 메시지(${n(c.signals.traitHits.pragmatic.low)}개)보다 뚜렷하게 많았습니다.`,
    cause: "알게 된 것이 손에 잡히지 않으면 아직 안 것이 아니라고 여깁니다.",
    response:
      "쌓인 방법들을 한 곳에 모아 두세요. 비슷한 문제를 두 번째 만났을 때 걸리는 시간이 크게 줄어듭니다.",
    relatedTraits: ["pragmatic"],
  },
  "pragmatic-low": {
    title: "쓰기 전에 왜 그런지를 먼저 세운다",
    observation: (c) =>
      `원리·개념·의미를 묻는 메시지가 ${n(c.signals.traitHits.pragmatic.low)}개로, 방법을 묻는 메시지보다 많았습니다.`,
    cause: "바닥을 이해하지 못한 채 쓰면 응용할 수 없다는 것을 알고 있습니다.",
    response:
      "이해한 원리를 한 번씩 실제 사례에 적용해 적어 두세요. 이론이 도구로 바뀌는 지점이 거기입니다.",
    relatedTraits: ["pragmatic"],
  },
  "relational-high": {
    title: "결정을 사람의 반응까지 놓고 본다",
    observation: (c) =>
      `팀·동료·고객 등 사람이 함께 등장한 메시지가 ${n(c.signals.traitHits.relational.high)}개(${pct(c.signals.traitHits.relational.high, c.signals.userMessageCount)}%)였습니다.`,
    cause: "옳은 결정과 받아들여지는 결정이 다르다는 것을 겪어서 알고 있습니다.",
    response:
      "이 감각은 문서로 옮겨 둘 때 힘이 커집니다. 결정문에 '누가 어떻게 받아들일지' 한 줄을 넣어 보세요.",
    relatedTraits: ["relational"],
  },
  "relational-low": {
    title: "대상 자체에 깊이 몰입한다",
    observation: (c) =>
      `사람보다 다루는 대상(코드·데이터·설정 등)을 중심에 둔 메시지가 ${n(c.signals.traitHits.relational.low)}개로 더 많았습니다.`,
    cause: "문제 자체가 충분히 흥미로워서 주변 상황이 시야에서 잠시 사라집니다.",
    response:
      "몰입 시간을 지키되, 끝난 뒤 5분만 써서 '이걸 누구에게 어떻게 설명할지'를 적어 두세요.",
    relatedTraits: ["relational"],
  },
};

/** 축 + 방향 → 맹점 (그 강점이 치르는 대가) */
const BLIND_SPOTS: Record<string, InsightEntry> = {
  "analytical-high": {
    title: "따지다가 결정을 미룬다",
    observation: (c) =>
      `조건을 따지는 메시지가 ${n(c.signals.traitHits.analytical.high)}개인 데 비해, 그 대화가 실행을 묻는 질문으로 이어진 비율은 그보다 낮았습니다.`,
    cause: "빠뜨린 조건이 있을지 모른다는 감각이 강해서, 더 따질 거리가 계속 보입니다.",
    response:
      "결정에 마감 시각을 붙이세요. 그 시각에 아는 것까지만으로 정하고, 남은 조건은 되돌릴 방법을 대신 준비하면 됩니다.",
    relatedTraits: ["analytical", "systematic"],
  },
  "analytical-low": {
    title: "감이 틀렸을 때 알아채기 어렵다",
    observation: (c) =>
      `근거를 함께 적은 메시지가 ${n(c.signals.traitHits.analytical.high)}개로 적어, 판단의 이유가 기록으로 남지 않았습니다.`,
    cause: "판단이 빠르게 이뤄지다 보니 그 근거가 말이나 글로 남지 않고 지나갑니다.",
    response:
      "결정한 뒤 한 줄만 남기세요. 나중에 결과가 어긋났을 때 어디서 갈렸는지 찾을 수 있는 유일한 단서가 됩니다.",
    relatedTraits: ["analytical", "skeptical"],
  },
  "exploratory-high": {
    title: "벌인 것이 끝나지 않고 쌓인다",
    observation: (c) =>
      `대화가 ${n(countTopicAreas(c.signals))}개 영역에 퍼져 있지만, 네 번 이상 이어 판 대화는 ${n(c.signals.followUpConversationCount)}개(${pct(c.signals.followUpConversationCount, c.signals.conversationCount)}%)에 그쳤습니다.`,
    cause: "새로운 것을 여는 즐거움이 이미 연 것을 닫는 부담보다 크게 느껴집니다.",
    response:
      "새 주제를 열기 전에 열려 있는 것 하나를 닫는 규칙을 걸어 두세요. 닫는다는 것은 완성이 아니라 '한 문단으로 정리하기'면 충분합니다.",
    relatedTraits: ["exploratory"],
  },
  "exploratory-low": {
    title: "시야 밖의 답을 놓친다",
    observation: (c) =>
      `대화가 ${n(countTopicAreas(c.signals))}개 영역에만 머물러 있어, 다루는 주제의 폭이 좁은 편입니다.`,
    cause: "깊이 파는 방식이 잘 통해 왔기 때문에 굳이 바깥을 볼 이유를 느끼지 못합니다.",
    response:
      "막힌 문제를 만나면 그 분야 밖에서 비슷한 구조의 문제를 하나 찾아보세요. 답은 대개 옆 분야에 이미 있습니다.",
    relatedTraits: ["exploratory"],
  },
  "systematic-high": {
    title: "지도를 그리다 출발이 늦는다",
    observation: (c) =>
      `구조·목록을 먼저 요청한 메시지가 ${n(c.signals.traitHits.systematic.high)}개(${pct(c.signals.traitHits.systematic.high, c.signals.userMessageCount)}%)였고, 그만큼 첫 실행까지 거치는 단계가 많았습니다.`,
    cause: "전체를 파악해야 안심하는 성향이 강해서, 준비가 충분해지는 시점이 계속 뒤로 밀립니다.",
    response:
      "구조를 두 번 이상 다시 묻고 있다면 그것을 출발 신호로 삼으세요. 완성도 60% 상태로 한 번 내보내고, 나머지는 반응을 보고 채우는 편이 빠릅니다.",
    relatedTraits: ["systematic", "exploratory"],
  },
  "systematic-low": {
    title: "같은 문제를 매번 처음부터 푼다",
    observation: (c) =>
      `목록이나 절차를 요청하거나 직접 남긴 메시지가 ${n(c.signals.traitHits.systematic.high + c.signals.structuredMessageCount)}개로 적어, 해결 방법이 기록으로 쌓이지 않았습니다.`,
    cause: "그때그때 푸는 속도가 빠르다 보니 정리해 둘 필요를 느끼지 못합니다.",
    response:
      "두 번 이상 겪은 문제만 적으세요. 세 줄이면 충분하고, 그것만으로도 세 번째부터 시간이 크게 줄어듭니다.",
    relatedTraits: ["systematic"],
  },
  "skeptical-high": {
    title: "확인하느라 신뢰를 늦게 준다",
    observation: (c) =>
      `되묻는 메시지가 ${n(c.signals.traitHits.skeptical.high)}개로, 받아들이는 표현(${n(c.signals.traitHits.skeptical.low)}개)보다 많았습니다.`,
    cause: "검증되지 않은 것을 그대로 쓰는 위험을 크게 보기 때문에 확인이 먼저 나갑니다.",
    response:
      "무엇을 검증하지 않을지도 정해 두세요. 되돌릴 수 있는 일은 검증 없이 통과시키는 편이 전체 속도를 지킵니다.",
    relatedTraits: ["skeptical"],
  },
  "skeptical-low": {
    title: "틀린 전제를 오래 안고 간다",
    observation: (c) =>
      `근거를 되묻는 메시지가 ${n(c.signals.traitHits.skeptical.high)}개로 적어, 받은 답이 검증 없이 다음 단계로 넘어간 경우가 많았습니다.`,
    cause: "일을 굴리는 것이 우선이라 확인은 나중으로 미뤄지고, 미뤄진 확인은 대개 돌아오지 않습니다.",
    response:
      "되돌리기 어려운 결정 앞에서만 규칙을 하나 거세요 — '이게 틀렸다면 무엇이 무너지나'를 한 번 적어 보는 것입니다.",
    relatedTraits: ["skeptical", "analytical"],
  },
  "pragmatic-high": {
    title: "쓸 줄은 아는데 왜인지는 비어 있다",
    observation: (c) =>
      `방법을 묻는 메시지가 ${n(c.signals.traitHits.pragmatic.high)}개인 데 비해 원리를 묻는 메시지는 ${n(c.signals.traitHits.pragmatic.low)}개에 그쳤습니다.`,
    cause: "당장 돌아가는 답을 얻으면 대화가 끝나기 때문에, 그 아래를 볼 계기가 생기지 않습니다.",
    response:
      "잘 쓰고 있는 것 중 하나를 골라 '왜 이게 되는지'를 남에게 설명해 보세요. 응용은 거기서부터 열립니다.",
    relatedTraits: ["pragmatic"],
  },
  "pragmatic-low": {
    title: "이해는 깊은데 손에 남는 것이 적다",
    observation: (c) =>
      `원리를 묻는 메시지가 ${n(c.signals.traitHits.pragmatic.low)}개로 많았지만, 그것을 적용해 보는 질문으로 이어진 경우는 상대적으로 적었습니다.`,
    cause: "이해가 닫히는 순간 만족이 오기 때문에 그 뒤의 적용 단계가 생략됩니다.",
    response:
      "이해한 것마다 아주 작은 적용 하나를 붙이세요. 30분짜리로 충분하고, 그때 비로소 기억에 남습니다.",
    relatedTraits: ["pragmatic"],
  },
  "relational-high": {
    title: "사람을 보다 기준이 흔들린다",
    observation: (c) =>
      `사람이 함께 등장한 메시지가 ${n(c.signals.traitHits.relational.high)}개(${pct(c.signals.traitHits.relational.high, c.signals.userMessageCount)}%)로 많아, 판단에 사람의 반응이 자주 개입했습니다.`,
    cause: "받아들여지지 않는 결정은 실패한다는 것을 알기 때문에 합의 쪽으로 무게가 실립니다.",
    response:
      "결정 전에 '사람과 무관하게 옳은 답'을 먼저 적어 두세요. 그다음에 그것을 어떻게 전할지를 따로 정하면 둘 다 지킬 수 있습니다.",
    relatedTraits: ["relational"],
  },
  "relational-low": {
    title: "좋은 답이 전달되지 않고 끝난다",
    observation: (c) =>
      `사람·전달·설득을 다룬 메시지가 ${n(c.signals.traitHits.relational.high)}개(${pct(c.signals.traitHits.relational.high, c.signals.userMessageCount)}%)로 적어, 결론을 어떻게 전할지는 거의 다루지 않았습니다.`,
    cause: "답 자체가 충분히 설득력 있다고 느끼기 때문에 전달은 부차적인 일로 보입니다.",
    response:
      "결론을 낸 뒤 5분만 더 쓰세요. '가장 반대할 사람은 누구이고 무엇을 물을까'에 답을 준비하면 통과율이 달라집니다.",
    relatedTraits: ["relational"],
  },
};

/** 축과 점수로 사전 열쇠를 만듭니다 */
function keyOf(trait: TraitKey, score: number): string {
  return `${trait}-${score >= 50 ? "high" : "low"}`;
}

function toInsight(entry: InsightEntry, context: InsightContext): Insight {
  return {
    title: entry.title,
    observation: entry.observation(context),
    cause: entry.cause,
    response: entry.response,
    relatedTraits: entry.relatedTraits,
  };
}

/** 강점 3개와 맹점 1개를 만듭니다 */
export function computeInsights(
  traits: TraitScores,
  signals: CorpusSignals,
): { strengths: Insight[]; blindSpot: Insight } {
  const context: InsightContext = { signals, traits };
  const ranked = rankByDeviation(traits);

  const strengths = ranked
    .slice(0, 3)
    .map((trait) => STRENGTHS[keyOf(trait, traits[trait].score)])
    .filter((entry): entry is InsightEntry => Boolean(entry))
    .map((entry) => toInsight(entry, context));

  // 가장 두드러진 축의 그림자를 맹점으로 씁니다.
  const dominant = ranked[0];
  const blindSpotEntry = BLIND_SPOTS[keyOf(dominant, traits[dominant].score)];

  return {
    strengths,
    blindSpot: toInsight(blindSpotEntry, context),
  };
}
