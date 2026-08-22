/**
 * 결과 리포트 화면.
 * 실제 내용은 components/ReportView.tsx 에 있습니다 (저장된 결과를 읽어야 해서 클라이언트 화면).
 */
import type { Metadata } from "next";
import { ReportView } from "@/components/ReportView";

export const metadata: Metadata = {
  title: "내 사고 프로필 — Thinkalike",
  description: "사고 성향 6축, 강점과 맹점, 닮은 인물, 추천 도서.",
};

export default function ReportPage() {
  return <ReportView />;
}
