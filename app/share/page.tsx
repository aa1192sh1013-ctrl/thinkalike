/**
 * 공유 카드 화면.
 */
import type { Metadata } from "next";
import { ShareView } from "@/components/ShareView";

export const metadata: Metadata = {
  title: "공유 카드 — Thinkalike",
  description: "내 사고 프로필 요약을 그림으로 저장합니다.",
};

export default function SharePage() {
  return <ShareView />;
}
