/**
 * 강점·맹점 카드 — 관찰 → 원인 → 대응 세 칸을 그대로 드러냅니다.
 * 세 칸을 나눠 보여 주는 게 핵심입니다. 뭉뚱그리면 "그냥 좋은 말"처럼 읽힙니다.
 */
import { TRAIT_LABELS, type Insight } from "@/lib/types";
import { Card, cx } from "./ui";

const STEPS = [
  { key: "observation", label: "관찰", hint: "대화에서 이렇게 보였습니다" },
  { key: "cause", label: "원인", hint: "왜 그런 모습이 나타나는지" },
  { key: "response", label: "대응", hint: "그래서 무엇을 하면 좋은지" },
] as const;

export function InsightCard({
  insight,
  index,
  tone = "strength",
}: {
  insight: Insight;
  index?: number;
  tone?: "strength" | "blindSpot";
}) {
  const isBlindSpot = tone === "blindSpot";

  return (
    <Card className={cx(isBlindSpot && "border-warm/35 bg-warm-soft/40")}>
      <div className="flex items-baseline gap-2.5">
        {typeof index === "number" && (
          <span className="text-[12px] font-bold tabular-nums text-faint">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
        <h3 className="text-[17px] font-semibold tracking-tight">{insight.title}</h3>
      </div>

      <dl className="mt-4 space-y-3.5">
        {STEPS.map((step) => (
          <div key={step.key} className="grid gap-1 sm:grid-cols-[4.5rem_1fr] sm:gap-4">
            <dt className="pt-0.5">
              <span
                className={cx(
                  "text-[11.5px] font-bold tracking-wider",
                  isBlindSpot ? "text-warm" : "text-accent",
                )}
              >
                {step.label}
              </span>
            </dt>
            <dd className="text-[14px] leading-[1.75] text-ink">{insight[step.key]}</dd>
          </div>
        ))}
      </dl>

      {insight.relatedTraits.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line pt-3.5">
          <span className="text-[11.5px] text-faint">관련 성향</span>
          {insight.relatedTraits.map((key) => (
            <span
              key={key}
              className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[12px] text-muted"
            >
              {TRAIT_LABELS[key].name}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}
