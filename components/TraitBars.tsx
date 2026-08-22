/**
 * 성향 6축을 양쪽 저울 모양으로 보여 줍니다.
 *
 * 육각형이 전체 인상을 준다면, 이쪽은 축마다 "어느 쪽으로 얼마나" 기울었는지와
 * 그렇게 나온 근거를 읽게 해 줍니다. 가운데(50)가 기준선입니다.
 *
 * 이름표를 막대 옆이 아니라 위아래로 두었습니다.
 * 좁은 화면에서 옆에 두면 정작 봐야 할 막대가 100px 아래로 눌립니다.
 */
import { CONFIDENCE_THRESHOLDS, TRAIT_KEYS, TRAIT_LABELS, type TraitScores } from "@/lib/types";
import { cx } from "./ui";

export function TraitBars({ traits }: { traits: TraitScores }) {
  return (
    <ul className="space-y-6">
      {TRAIT_KEYS.map((key) => {
        const label = TRAIT_LABELS[key];
        const { score, confidence, rationale } = traits[key];
        const leans = score >= 50;
        // 50을 기준으로 어느 쪽으로 얼마나 갔는지
        const from = Math.min(score, 50);
        const width = Math.abs(score - 50);

        return (
          <li key={key}>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <span className="text-[12px] font-medium text-faint">{label.name}</span>
              <div className="flex items-baseline gap-2">
                {confidence < CONFIDENCE_THRESHOLDS.trait && (
                  <span className="text-[11px] text-faint">근거가 얇음</span>
                )}
                <span className="text-[15px] font-semibold tabular-nums">{score}</span>
              </div>
            </div>

            <div className="relative h-2.5 w-full rounded-full bg-surface-2">
              {/* 가운데 기준선 */}
              <div className="absolute top-1/2 left-1/2 h-4 w-px -translate-x-1/2 -translate-y-1/2 bg-line-strong" />
              <div
                className="absolute top-0 h-full rounded-full bg-accent"
                style={{ left: `${from}%`, width: `${width}%` }}
              />
              <div
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent"
                style={{ left: `${score}%` }}
              />
            </div>

            <div className="mt-1.5 flex justify-between gap-3 text-[12.5px]">
              <span className={cx(!leans ? "font-semibold text-ink" : "text-faint")}>
                {label.lowLabel}
              </span>
              <span className={cx(leans ? "font-semibold text-ink" : "text-faint")}>
                {label.highLabel}
              </span>
            </div>

            <p className="mt-2 text-[13px] leading-relaxed text-muted">{rationale}</p>
          </li>
        );
      })}
    </ul>
  );
}
