/**
 * 분석 중 화면 — 단계를 순서대로 보여 줍니다.
 */
import type { Metadata } from "next";
import { AnalyzingStages } from "@/components/AnalyzingStages";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "분석 중 — Thinkalike",
};

export default function AnalyzingPage() {
  return (
    <Container className="max-w-lg pt-20 pb-24">
      <div className="text-center">
        <h1 className="text-[26px] leading-tight font-bold tracking-tight">
          대화를 읽고 있습니다
        </h1>
        <p className="mt-2.5 text-[14.5px] text-muted">
          잠시만 기다려 주세요. 곧 결과가 나옵니다.
        </p>
      </div>

      <div className="mt-12">
        <AnalyzingStages />
      </div>
    </Container>
  );
}
