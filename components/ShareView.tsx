"use client";

/**
 * 공유 카드 화면.
 * 결과 화면과 같은 자리에서 리포트를 읽습니다 — 저장된 게 없으면 예시로 보여 줍니다.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Report } from "@/lib/types";
import { readStoredReport } from "./report-store";
import { SAMPLE_REPORT } from "./sample-report";
import { ShareCardExport } from "./ShareCardExport";
import { CARD_HEIGHT, CARD_WIDTH } from "./ShareCard";
import { ButtonLink, Container } from "./ui";

export function ShareView() {
  const [state, setState] = useState<{ report: Report; isSample: boolean } | null>(null);

  useEffect(() => {
    const stored = readStoredReport();
    setState(
      stored
        ? { report: stored, isSample: false }
        : { report: SAMPLE_REPORT, isSample: true },
    );
  }, []);

  return (
    <Container className="max-w-xl pt-14 pb-20">
      <h1 className="text-center text-[26px] leading-tight font-bold tracking-tight">
        공유 카드
      </h1>
      <p className="mt-2.5 text-center text-[14.5px] leading-relaxed text-muted">
        결과 요약을 그림으로 저장해 보세요.
      </p>

      <div className="mt-10">
        {state ? (
          <ShareCardExport report={state.report} />
        ) : (
          <div
            className="mx-auto animate-pulse rounded-2xl bg-surface-2"
            style={{ width: CARD_WIDTH, height: CARD_HEIGHT, maxWidth: "100%" }}
          />
        )}
      </div>

      {state?.isSample && (
        <p className="mt-6 rounded-xl border border-accent-line bg-accent-soft px-4 py-3 text-center text-[13px] leading-relaxed">
          <span className="font-semibold text-accent">예시 카드입니다.</span>{" "}
          <Link href="/upload" className="text-accent underline underline-offset-4">
            내 대화를 올리면
          </Link>{" "}
          내 결과로 만들어 드립니다.
        </p>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/report" variant="secondary">
          리포트로 돌아가기
        </ButtonLink>
      </div>
    </Container>
  );
}
