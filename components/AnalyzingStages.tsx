"use client";

/**
 * 분석 중 화면 — 실제 분석이 끝날 때까지 단계를 보여 줍니다.
 *
 * 하는 일
 *   1. 업로드 화면이 넘겨 준 파일을 **이 기기 안에서** 분석합니다 (서버로 보내지 않음).
 *   2. 분석하는 동안 단계를 순서대로 넘깁니다 (마지막 단계 직전에서 멈춰 대기).
 *   3. 끝나면 결과를 저장하고 결과 화면으로 넘깁니다.
 *
 * 분석은 작업자(worker)에서 돌아가므로 큰 파일에도 화면이 멈추지 않습니다.
 * 파일은 메모리에만 있다가 분석이 끝나면 지웁니다.
 * 결과 리포트에는 대화 원문이 없으므로 저장해 두어도 안전합니다.
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ANALYSIS_STAGES, type ApiError } from "@/lib/types";
import { clearPendingFiles, getPendingFiles } from "./pending-file";
import { clearReport, saveReport } from "./report-store";
import { runAnalysis } from "./run-analysis";
import { CheckIcon, cx } from "./ui";

/** 단계를 넘기는 속도 (실제 예상 시간보다 빠르게 보여 줍니다) */
const STAGE_SPEED = 0.28;

/**
 * 결과가 이미 왔을 때 남은 단계를 넘기는 속도.
 * 분석이 대개 몇 초 만에 끝나기 때문에, 중간 단계를 건너뛰고 곧장 "완성"으로
 * 점프하면 순서대로 보여 준다는 말이 무색해집니다. 빠르게라도 훑고 지나갑니다.
 */
const FAST_FORWARD_MS = 260;

/** 이 시간이 지나도 끝나지 않으면 포기합니다 */
const ANALYSIS_TIMEOUT_MS = 180_000;

/** 이만큼 기다리면 "대화가 많아 오래 걸린다"고 알려 줍니다 */
const SLOW_NOTICE_MS = 15_000;

/** 마지막 "완료" 단계의 번호 */
const DONE_INDEX = ANALYSIS_STAGES.length - 1;

type ApiErrorBody = ApiError["error"];

export function AnalyzingStages() {
  const router = useRouter();

  const [current, setCurrent] = useState(0);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<ApiErrorBody | null>(null);
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // ── 1. 실제 분석 요청 ────────────────────────────────────────────────
  useEffect(() => {
    const files = getPendingFiles();

    // 파일 없이 이 주소로 바로 들어온 경우 (새로고침 등)
    if (files.length === 0) {
      router.replace("/upload");
      return;
    }

    // 이전 결과가 남아 있으면 지웁니다 — 실패했을 때 옛 결과가 보이면 안 됩니다.
    clearReport();

    setCurrent(0);
    setFinished(false);
    setSlow(false);

    let cancelled = false;
    const run = runAnalysis(files);

    const timeoutId = setTimeout(() => {
      if (cancelled) return;
      cancelled = true;
      run.cancel();
      setError({
        code: "INTERNAL_ERROR",
        message:
          "분석이 너무 오래 걸려 중단했습니다. 파일이 아주 크다면 잠시 후 다시 시도해 주세요.",
      });
    }, ANALYSIS_TIMEOUT_MS);

    const slowId = setTimeout(() => setSlow(true), SLOW_NOTICE_MS);

    run.result
      .then((outcome) => {
        if (cancelled) return;
        if (!outcome.ok) {
          setError(outcome.error);
          return;
        }
        saveReport(outcome.report);
        clearPendingFiles();
        setFinished(true);
      })
      .catch(() => {
        if (cancelled) return;
        setError({
          code: "INTERNAL_ERROR",
          message: "분석 중 문제가 생겼습니다. 파일을 다시 선택해 주세요.",
        });
      })
      .finally(() => {
        clearTimeout(timeoutId);
        clearTimeout(slowId);
      });

    return () => {
      cancelled = true;
      run.cancel();
      clearTimeout(timeoutId);
      clearTimeout(slowId);
    };
  }, [router, attempt]);

  // ── 2. 단계 넘기기 ──────────────────────────────────────────────────
  useEffect(() => {
    if (error) return;

    // 마지막 단계까지 왔으면 결과 화면으로.
    // push 가 아니라 replace 입니다 — 분석중 화면은 지나가는 화면이라
    // 기록에 남으면 결과에서 뒤로가기를 눌렀을 때 되돌아와 버립니다.
    if (current >= DONE_INDEX) {
      const timer = setTimeout(() => router.replace("/report"), 700);
      return () => clearTimeout(timer);
    }

    // 결과가 이미 왔으면 남은 단계를 빠르게 훑고 지나갑니다
    if (finished) {
      const timer = setTimeout(() => setCurrent((index) => index + 1), FAST_FORWARD_MS);
      return () => clearTimeout(timer);
    }

    // 아직 기다리는 중 — 마지막 단계 바로 앞에서 멈춰 대기합니다
    if (current >= DONE_INDEX - 1) return;

    const wait = ANALYSIS_STAGES[current].estimatedSeconds * 1000 * STAGE_SPEED;
    const timer = setTimeout(() => setCurrent((index) => index + 1), wait);
    return () => clearTimeout(timer);
  }, [current, finished, error, router]);

  const totalSeconds = useMemo(
    () => ANALYSIS_STAGES.reduce((sum, stage) => sum + stage.estimatedSeconds, 0),
    [],
  );

  const elapsedSeconds = useMemo(
    () =>
      ANALYSIS_STAGES.slice(0, current).reduce(
        (sum, stage) => sum + stage.estimatedSeconds,
        0,
      ),
    [current],
  );

  const percent = Math.round((elapsedSeconds / totalSeconds) * 100);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((value) => value + 1);
  }, []);

  // ── 실패 화면 ───────────────────────────────────────────────────────
  if (error) {
    const canRetry = getPendingFiles().length > 0;

    return (
      <div className="rounded-2xl border border-line bg-surface p-6 text-center">
        <h2 className="text-[17px] font-semibold tracking-tight">
          분석을 끝내지 못했습니다
        </h2>
        <p className="mx-auto mt-2.5 max-w-sm text-[14px] leading-relaxed text-muted">
          {error.message}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {canRetry && (
            <button
              type="button"
              onClick={retry}
              className="rounded-full bg-accent px-5 py-2.5 text-[14px] font-semibold text-accent-ink transition hover:opacity-90"
            >
              다시 시도
            </button>
          )}
          <button
            type="button"
            onClick={() => router.replace("/upload")}
            className="rounded-full border border-line-strong px-5 py-2.5 text-[14px] font-medium transition hover:border-accent hover:text-accent"
          >
            다른 파일 고르기
          </button>
        </div>

        <p className="mt-5 text-[12.5px] text-faint">
          대화 파일은 이 기기를 벗어나지 않았습니다.
        </p>
      </div>
    );
  }

  // ── 진행 화면 ───────────────────────────────────────────────────────
  return (
    <div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="분석 진행률"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out"
          style={{ width: `${Math.max(4, percent)}%` }}
        />
      </div>

      <ol className="mt-8 space-y-1">
        {ANALYSIS_STAGES.map((stage, index) => {
          const done = index < current;
          const active = index === current;

          return (
            <li
              key={stage.id}
              className={cx(
                "flex items-center gap-3.5 rounded-xl px-3 py-3 transition",
                active && "bg-surface",
              )}
            >
              <span
                aria-hidden
                className={cx(
                  "grid h-6 w-6 shrink-0 place-items-center rounded-full border transition",
                  done && "border-accent bg-accent text-accent-ink",
                  active && "border-accent text-accent",
                  !done && !active && "border-line text-faint",
                )}
              >
                {done ? (
                  <CheckIcon className="h-3 w-3" />
                ) : active ? (
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                ) : (
                  <span className="text-[11px] tabular-nums">{index + 1}</span>
                )}
              </span>

              <span
                className={cx(
                  "text-[14.5px] transition",
                  active && "font-semibold text-ink",
                  done && "text-muted",
                  !done && !active && "text-faint",
                )}
              >
                {stage.label}
              </span>

              {active && (
                <span className="ml-auto text-[12px] text-faint">진행 중</span>
              )}
            </li>
          );
        })}
      </ol>

      {slow && (
        <p className="mt-6 rounded-xl bg-surface-2 px-4 py-3 text-center text-[13px] leading-relaxed text-muted">
          대화가 많아 조금 더 걸리고 있습니다. 창을 닫지 말고 기다려 주세요.
        </p>
      )}

      <p className="mt-8 text-center text-[13px] leading-relaxed text-faint">
        분석은 이 기기 안에서 이뤄집니다. 대화 파일은 어디로도 전송되지 않습니다.
        <br />
        창을 닫으면 분석이 중단됩니다.
      </p>
    </div>
  );
}
