/**
 * 닮은 인물 Top 3.
 * 1위는 크게, 2·3위는 나란히 놓아 "누구를 가장 닮았나"가 한눈에 들어오게 합니다.
 */
import { TRAIT_LABELS, type PersonMatch } from "@/lib/types";
import { Card, cx } from "./ui";

/** 일치율을 원형 눈금으로 */
function ScoreRing({ score, size = 68 }: { score: number; size?: number }) {
  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span
          className="font-semibold tabular-nums"
          style={{ fontSize: size * 0.3 }}
        >
          {score}
        </span>
      </div>
    </div>
  );
}

/** 축 하나에서 나와 인물이 얼마나 가까운지 */
function TraitComparison({
  trait,
}: {
  trait: PersonMatch["matchingTraits"][number];
}) {
  const label = TRAIT_LABELS[trait.key];
  const sideOf = (score: number) => (score >= 50 ? label.highLabel : label.lowLabel);

  return (
    <li className="py-3">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-[12px] text-faint">{label.name}</span>
        <span className="text-[12px] tabular-nums text-muted">
          나 <strong className="font-semibold text-accent">{trait.userScore}</strong> · 인물{" "}
          <strong className="font-semibold text-warm">{trait.personScore}</strong>
        </span>
      </div>

      <div className="relative h-1.5 w-full rounded-full bg-surface-2">
        <div className="absolute top-1/2 left-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-line-strong" />
        <div
          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
          style={{ left: `${trait.userScore}%` }}
        />
        <div
          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-warm bg-surface"
          style={{ left: `${trait.personScore}%` }}
        />
      </div>

      <p className="mt-2 text-[12.5px] leading-relaxed text-faint">
        {sideOf(trait.userScore)} 쪽에서 만납니다 — {trait.note}
      </p>
    </li>
  );
}

function MatchCard({ match, featured }: { match: PersonMatch; featured: boolean }) {
  const { person } = match;

  return (
    <Card className={cx(featured && "border-accent-line")}>
      <div className="flex items-start gap-4">
        <ScoreRing score={match.matchScore} size={featured ? 72 : 56} />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold tracking-wider text-accent">
              {match.rank}위
            </span>
            <span className="text-[11.5px] text-faint">일치율 {match.matchScore}%</span>
          </div>

          <h3
            className={cx(
              "mt-1 font-semibold tracking-tight",
              featured ? "text-2xl" : "text-lg",
            )}
          >
            {person.name}
          </h3>
          <p className="mt-0.5 text-[12.5px] text-faint">
            {person.nameOriginal} · {person.era}
          </p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
            {person.headline}
          </p>
        </div>
      </div>

      <p className="mt-4 text-[14.5px] leading-[1.75]">{match.reason}</p>

      {featured && (
        <>
          <ul className="mt-4 divide-y divide-line border-t border-line pt-1">
            {match.matchingTraits.map((trait) => (
              <TraitComparison key={trait.key} trait={trait} />
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {person.signatureTraits.map((trait) => (
              <span
                key={trait}
                className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] text-muted"
              >
                {trait}
              </span>
            ))}
          </div>
        </>
      )}

      <div className="mt-4 rounded-xl bg-warm-soft px-3.5 py-3">
        <p className="text-[11px] font-semibold tracking-wider text-warm">
          닮지 않은 부분
        </p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-ink">{match.difference}</p>
      </div>
    </Card>
  );
}

export function PersonMatches({ matches }: { matches: PersonMatch[] }) {
  const [first, ...rest] = matches;
  if (!first) return null;

  return (
    <div className="space-y-4">
      <MatchCard match={first} featured />
      {rest.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {rest.map((match) => (
            <MatchCard key={match.person.id} match={match} featured={false} />
          ))}
        </div>
      )}
    </div>
  );
}
