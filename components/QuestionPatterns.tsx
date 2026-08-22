/**
 * 질문 패턴 — 어떤 식으로 묻는 사람인지.
 * 사고 스타일 설명 아래에 근거로 붙습니다.
 */
import type { QuestionPattern } from "@/lib/types";

export function QuestionPatterns({ patterns }: { patterns: QuestionPattern[] }) {
  if (patterns.length === 0) return null;

  return (
    <ul className="space-y-4">
      {patterns.map((pattern) => (
        <li key={pattern.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[14px] font-medium">{pattern.label}</span>
            <span className="text-[13px] font-semibold tabular-nums text-muted">
              {pattern.share}%
            </span>
          </div>
          <div
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
            role="img"
            aria-label={`${pattern.label} ${pattern.share}퍼센트`}
          >
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${pattern.share}%` }}
            />
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-faint">
            {pattern.meaning}
          </p>
        </li>
      ))}
    </ul>
  );
}
