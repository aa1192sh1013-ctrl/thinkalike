/**
 * 관심사 지도 — 어떤 주제에 시간을 얼마나 썼는지.
 * 맨 위에 전체 비중을 한 줄로 보여 주고, 아래에 갈래별로 풀어 씁니다.
 */
import type { InterestSlice } from "@/lib/types";

/** 갈래마다 다른 진하기를 줍니다 (같은 색 계열로 통일감 유지) */
const SHADES = [0.95, 0.78, 0.62, 0.48, 0.36, 0.26];

export function InterestMap({ interests }: { interests: InterestSlice[] }) {
  return (
    <div>
      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-surface-2"
        role="img"
        aria-label={`관심사 비중: ${interests
          .map((slice) => `${slice.label} ${slice.weight}%`)
          .join(", ")}`}
      >
        {interests.map((slice, index) => (
          <div
            key={slice.label}
            style={{
              width: `${slice.weight}%`,
              backgroundColor: "var(--accent)",
              opacity: SHADES[index] ?? 0.2,
            }}
          />
        ))}
      </div>

      <ul className="mt-5 space-y-3.5">
        {interests.map((slice, index) => (
          <li key={slice.label} className="flex items-start gap-3">
            <span
              aria-hidden
              className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: "var(--accent)",
                opacity: SHADES[index] ?? 0.2,
              }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[14.5px] font-medium">{slice.label}</span>
                <span className="text-[13px] font-semibold tabular-nums text-muted">
                  {slice.weight}%
                </span>
              </div>
              {slice.keywords.length > 0 && (
                <p className="mt-0.5 text-[13px] text-faint">
                  {slice.keywords.join(" · ")}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
