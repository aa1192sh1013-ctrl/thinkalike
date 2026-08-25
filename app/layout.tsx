import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Thinkalike — 내 대화가 말해주는 사고 프로필",
  description:
    "ChatGPT 대화 기록을 올리면 사고 성향 6축, 강점과 맹점, 닮은 인물, 추천 도서를 찾아 드립니다. 대화 내용은 저장되지 않습니다.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0e12" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink"
        >
          본문으로 건너뛰기
        </a>

        <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
          <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-5">
            <Link href="/" className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-[13px] font-bold text-accent-ink"
              >
                T
              </span>
              <span className="text-[15px] font-semibold tracking-tight">
                Thinkalike
              </span>
            </Link>
            <Link
              href="/upload"
              className="rounded-full border border-line-strong px-3.5 py-1.5 text-[13px] font-medium text-muted transition hover:border-accent hover:text-accent"
            >
              내 대화 분석하기
            </Link>
          </div>
        </header>

        <main id="main" className="flex-1">
          {children}
        </main>

        <footer className="border-t border-line">
          <div className="mx-auto w-full max-w-5xl px-5 py-8 text-[13px] text-faint">
            <p>
              대화 파일은 이 기기 안에서만 분석되며 어디로도 전송되지 않습니다.
              결과에는 대화 원문이 들어가지 않습니다.
            </p>
            <p className="mt-1.5">
              Thinkalike — 내 질문이 말해주는 나의 사고 프로필
            </p>
          </div>
        </footer>

        {/*
          방문 통계 — 배포한 뒤 "쓰는 사람이 있는지" 정도를 보기 위한 것입니다.
          쿠키를 쓰지 않고 영구 식별자도 만들지 않으며(요청에서 만든 해시로 구분,
          24시간 뒤 폐기) 집계 값만 남습니다. 그래서 화면의 개인정보 안내
          ("누가 올렸는지 기록하지 않습니다")와 어긋나지 않습니다.
          대화 파일과 분석 결과는 여기에 전혀 포함되지 않습니다.
          Vercel 에 배포했을 때만 동작하고, 로컬에서는 아무 일도 하지 않습니다.
        */}
        <Analytics />
      </body>
    </html>
  );
}

