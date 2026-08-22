/**
 * 관심사 비중을 계산합니다.
 *
 * label 과 keywords 는 모두 lexicon.ts 에 미리 적어 둔 값에서만 가져옵니다.
 * 사용자의 대화에서 뽑아낸 말은 쓰지 않습니다.
 */
import type { InterestSlice } from "@/lib/types";
import { INTEREST_CATEGORIES } from "./lexicon";
import type { CorpusSignals } from "./signals";

/** 최대 몇 갈래까지 보여줄지 */
const MAX_SLICES = 6;
/** 이 비중 아래는 묶어서 버립니다 */
const MIN_WEIGHT = 3;

/**
 * 비중 합이 정확히 100이 되도록 맞춥니다.
 * 반올림 때문에 생기는 1~2 차이를 가장 큰 갈래에 얹습니다.
 */
function normalizeToHundred(slices: InterestSlice[]): InterestSlice[] {
  if (slices.length === 0) return slices;
  const sum = slices.reduce((total, slice) => total + slice.weight, 0);
  if (sum === 100) return slices;

  const adjusted = [...slices];
  adjusted[0] = { ...adjusted[0], weight: adjusted[0].weight + (100 - sum) };
  return adjusted;
}

/**
 * 화면의 관심사 지도에 실제로 나타나는 갈래 수.
 *
 * 강점·근거 문장에서 "N개 주제 영역에 걸쳐 있다"고 말할 때 이 값을 씁니다.
 * 걸린 갈래를 전부 세면 스치듯 한 번 언급한 주제까지 "영역"으로 잡혀서,
 * 지도에는 6개만 보이는데 문장은 10개라고 말하는 일이 생깁니다.
 * 같은 함수로 세어 두 값이 어긋날 수 없게 합니다.
 */
export function countTopicAreas(signals: CorpusSignals): number {
  const slices = computeInterests(signals);
  // 주제를 못 찾았을 때 넣는 자리표시 한 개는 영역으로 세지 않습니다.
  if (slices.length === 1 && slices[0].keywords.length === 0) return 0;
  return slices.length;
}

/** 관심사 갈래를 비중 순으로 계산합니다. */
export function computeInterests(signals: CorpusSignals): InterestSlice[] {
  const total = signals.interestHits.reduce((sum, value) => sum + value, 0);

  if (total === 0) {
    return [
      {
        label: "주제가 뚜렷하지 않음",
        weight: 100,
        keywords: [],
      },
    ];
  }

  const ranked = INTEREST_CATEGORIES.map((category, index) => ({
    category,
    hits: signals.interestHits[index],
  }))
    .filter((entry) => entry.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, MAX_SLICES);

  // 상위 갈래만 남겼으므로 그 안에서 다시 비중을 계산합니다.
  const shown = ranked.reduce((sum, entry) => sum + entry.hits, 0);

  const slices: InterestSlice[] = ranked
    .map((entry) => ({
      label: entry.category.label,
      weight: Math.round((entry.hits / shown) * 100),
      keywords: entry.category.displayTopics,
    }))
    .filter((slice) => slice.weight >= MIN_WEIGHT);

  return normalizeToHundred(slices.length > 0 ? slices : [
    {
      label: ranked[0].category.label,
      weight: 100,
      keywords: ranked[0].category.displayTopics,
    },
  ]);
}
