/**
 * 화면 곳곳에서 반복해서 쓰는 작은 조각들.
 */
import Link from "next/link";
import type { ReactNode } from "react";

/** 여러 클래스 이름을 합칩니다 */
export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

/** 본문 폭을 맞춰 주는 껍데기 */
export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("mx-auto w-full max-w-3xl px-5", className)}>{children}</div>
  );
}

/** 번호가 붙은 리포트 구획 */
export function Section({
  id,
  step,
  title,
  hint,
  action,
  children,
  className,
}: {
  /** 구획별 이미지 저장에서 이 구획을 찾을 때 씁니다 */
  id?: string;
  step?: string;
  title: string;
  hint?: string;
  /** 제목 오른쪽에 놓을 것 (저장 버튼 등) */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cx("scroll-mt-20", className)}>
      <div className="mb-4 flex items-baseline gap-2.5">
        {step && (
          <span className="text-[11px] font-semibold tracking-[0.14em] text-faint tabular-nums">
            {step}
          </span>
        )}
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {hint && <p className="mb-4 text-[13.5px] leading-relaxed text-muted">{hint}</p>}
      {children}
    </section>
  );
}

/** 흰 카드 */
export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** 작은 이름표 */
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "warm" | "grow";
}) {
  const tones = {
    neutral: "bg-surface-2 text-muted",
    accent: "bg-accent-soft text-accent",
    warm: "bg-warm-soft text-warm",
    grow: "bg-grow-soft text-grow",
  } as const;

  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11.5px] font-semibold",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

/** 주요 동작 버튼 모양의 링크 */
export function ButtonLink({
  href,
  children,
  variant = "primary",
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const styles =
    variant === "primary"
      ? "bg-accent text-accent-ink hover:opacity-90"
      : "border border-line-strong text-ink hover:border-accent hover:text-accent";

  return (
    <Link
      href={href}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold transition",
        styles,
        className,
      )}
    >
      {children}
    </Link>
  );
}

/** 자물쇠 아이콘 */
export function LockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <rect x="4" y="10" width="16" height="10" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** 체크 아이콘 */
export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  );
}
