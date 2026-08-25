"use client";

/**
 * 분석을 실행하고 결과를 돌려줍니다.
 *
 * 되도록 작업자(worker)에서 돌리고, 만들 수 없는 환경이면 화면 쪽에서 그대로 돌립니다.
 * 어느 쪽이든 결과는 같습니다 — 작업자는 화면이 멈추지 않게 하려는 것뿐입니다.
 */
import { analyzeConversationsFiles, type AnalysisOutcome } from "./analyze-core";

/** 분석 실행 손잡이 — 중간에 그만두려면 cancel() */
export interface AnalysisRun {
  result: Promise<AnalysisOutcome>;
  cancel: () => void;
}

export function runAnalysis(files: File[]): AnalysisRun {
  let worker: Worker | null = null;
  let cancelled = false;

  const result = new Promise<AnalysisOutcome>((resolve) => {
    const runHere = () => {
      analyzeConversationsFiles(files).then((outcome) => {
        if (!cancelled) resolve(outcome);
      });
    };

    try {
      worker = new Worker(new URL("./analyze.worker.ts", import.meta.url));
    } catch {
      worker = null;
    }

    if (!worker) {
      runHere();
      return;
    }

    worker.onmessage = (event: MessageEvent<AnalysisOutcome>) => {
      worker?.terminate();
      worker = null;
      if (!cancelled) resolve(event.data);
    };

    // 작업자를 만들었는데 안에서 실패하면 화면 쪽에서 다시 시도합니다.
    worker.onerror = () => {
      worker?.terminate();
      worker = null;
      if (!cancelled) runHere();
    };

    worker.postMessage(files);
  });

  return {
    result,
    cancel: () => {
      cancelled = true;
      worker?.terminate();
      worker = null;
    },
  };
}
