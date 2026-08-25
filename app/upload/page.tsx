/**
 * 업로드 화면 — 끌어다 놓기 + 개인정보 보호 안내.
 */
import type { Metadata } from "next";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { UploadForm } from "@/components/UploadForm";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "대화 파일 올리기 — Thinkalike",
  description: "ChatGPT 대화 기록(conversations.json)을 올려 사고 프로필을 만들어 보세요.",
};

const HOW_TO_EXPORT = [
  "ChatGPT 웹에서 오른쪽 위 프로필을 누르고 설정으로 들어갑니다.",
  "데이터 제어 → 데이터 내보내기 → 내보내기를 누릅니다.",
  "메일로 오는 내려받기 링크를 엽니다 (보통 몇 분 걸립니다).",
  "받은 압축파일을 풉니다.",
  "이름이 conversations 로 시작하는 JSON 파일을 고릅니다. 대화가 많으면 conversations-000, -001 … 처럼 여러 개로 나뉘어 있으니 전부 함께 고르세요.",
];

export default function UploadPage() {
  return (
    <Container className="max-w-xl pt-14 pb-20">
      <h1 className="text-[28px] leading-tight font-bold tracking-tight">
        대화 기록을 올려 주세요
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        ChatGPT에서 내려받은 conversations 파일이 필요합니다. 여러 개로 나뉘어
        있으면 전부 함께 고르세요. 분석은 이 기기 안에서 이뤄지며 파일은 어디로도
        전송되지 않습니다.
      </p>

      <div className="mt-8">
        <UploadForm />
      </div>

      <details className="mt-8 rounded-2xl border border-line bg-surface px-5 py-4">
        <summary className="cursor-pointer text-[14.5px] font-semibold">
          conversations 파일은 어디서 받나요?
        </summary>
        <ol className="mt-4 space-y-2.5">
          {HOW_TO_EXPORT.map((step, index) => (
            <li key={step} className="flex gap-3 text-[13.5px] leading-relaxed text-muted">
              <span className="shrink-0 font-semibold text-faint tabular-nums">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </details>

      <div className="mt-6">
        <PrivacyNotice />
      </div>
    </Container>
  );
}
