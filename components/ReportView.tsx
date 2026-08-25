"use client";

/**
 * 결과 리포트 화면.
 *
 * 지금은 저장된 분석 결과가 없으면 예시 리포트를 보여 줍니다.
 * 3단계에서 업로드 화면이 실제 결과를 저장하면 이 화면은 그대로 진짜 결과를 씁니다.
 *
 * 구획 순서는 docs/architecture.md 에 정해진 순서입니다.
 * 특히 맹점은 강점 **뒤에** 와야 합니다 — 먼저 보면 방어적으로 읽힙니다.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { CONFIDENCE_THRESHOLDS, type Report } from "@/lib/types";
import { BookList } from "./BookList";
import { InsightCard } from "./InsightCard";
import { InterestMap } from "./InterestMap";
import { PersonMatches } from "./PersonMatches";
import { QuestionPatterns } from "./QuestionPatterns";
import { readStoredReport } from "./report-store";
import { SaveAllSections } from "./SaveAllSections";
import { SaveSectionButton } from "./SaveSectionButton";
import { SAMPLE_REPORT } from "./sample-report";
import { TraitBars } from "./TraitBars";
import { TraitRadar } from "./TraitRadar";
import { ButtonLink, Card, Container, Section } from "./ui";

function formatDate(iso: string | null): string {
  if (!iso) return "―";
  return new Date(iso).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function StatsRow({ report }: { report: Report }) {
  const { stats } = report;
  const items = [
    { label: "분석한 대화", value: `${stats.conversationCount.toLocaleString("ko-KR")}개` },
    { label: "내가 쓴 메시지", value: `${stats.userMessageCount.toLocaleString("ko-KR")}개` },
    { label: "기간", value: `${stats.spanDays.toLocaleString("ko-KR")}일` },
    { label: "평균 길이", value: `${stats.averageUserMessageLength}자` },
  ];

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="bg-surface px-4 py-3.5">
          <dt className="text-[12px] text-faint">{item.label}</dt>
          <dd className="mt-0.5 text-[16px] font-semibold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Skeleton() {
  return (
    <Container className="py-16">
      <div className="h-3 w-24 animate-pulse rounded bg-surface-2" />
      <div className="mt-4 h-9 w-3/4 animate-pulse rounded bg-surface-2" />
      <div className="mt-3 h-4 w-full animate-pulse rounded bg-surface-2" />
      <div className="mt-10 h-64 animate-pulse rounded-2xl bg-surface-2" />
    </Container>
  );
}

export function ReportView() {
  // sessionStorage 는 브라우저에만 있으므로 화면이 붙은 뒤에 읽습니다.
  const [state, setState] = useState<{ report: Report; isSample: boolean } | null>(null);

  useEffect(() => {
    const stored = readStoredReport();
    setState(
      stored
        ? { report: stored, isSample: false }
        : { report: SAMPLE_REPORT, isSample: true },
    );
  }, []);

  if (!state) return <Skeleton />;

  const { report, isSample } = state;
  const { profile, insights, matches, books, stats } = report;

  return (
    <Container className="pb-20">
      {isSample && (
        <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-accent-line bg-accent-soft px-4 py-3 text-[13px]">
          <span className="font-semibold text-accent">예시 리포트입니다</span>
          <span className="text-muted">
            실제 결과를 보려면 내 대화 파일을 올려 주세요.
          </span>
          <Link
            href="/upload"
            className="font-semibold text-accent underline underline-offset-4"
          >
            분석하러 가기
          </Link>
        </div>
      )}

      {/* 1. 사고 스타일 별명 */}
      <header className="rise pt-10 pb-8">
        <p className="text-[12px] font-semibold tracking-[0.14em] text-accent">
          나의 사고 프로필
        </p>
        <h1 className="mt-3 text-[32px] leading-[1.25] font-bold tracking-tight sm:text-[40px]">
          {profile.style.title}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          {report.shareCard.oneLiner}
        </p>
        {/* 시각 정보가 없는 파일이면 "― ~ ―" 처럼 깨져 보이므로 줄째로 감춥니다 */}
        {stats.firstConversationAt && stats.lastConversationAt && (
          <p className="mt-4 text-[12.5px] text-faint">
            {formatDate(stats.firstConversationAt)} ~{" "}
            {formatDate(stats.lastConversationAt)}의 대화를 바탕으로 만들었습니다
          </p>
        )}
      </header>

      <StatsRow report={report} />

      {profile.confidence < CONFIDENCE_THRESHOLDS.report && (
        <p className="mt-4 rounded-xl bg-warm-soft px-4 py-3 text-[13px] leading-relaxed text-warm">
          대화가 많지 않아 결과의 정확도가 낮을 수 있습니다. 참고용으로만 봐 주세요.
        </p>
      )}

      <div className="mt-14 space-y-14">
        {/* 2. 성향 점수 6축 */}
        <Section
          id="report-section-01"
          action={<SaveSectionButton targetId="report-section-01" fileName="thinkalike-01-사고성향6축" />}
          step="01"
          title="사고 성향 6축"
          hint="가운데(50)가 기준입니다. 양쪽 끝이 다 의미 있는 값이라, 낮다고 부족한 게 아닙니다."
        >
          <Card>
            <TraitRadar traits={profile.traits} />
            <div className="mt-8 border-t border-line pt-8">
              <TraitBars traits={profile.traits} />
            </div>
          </Card>
        </Section>

        {/* 3. 관심사 지도 */}
        <Section id="report-section-02"
          action={<SaveSectionButton targetId="report-section-02" fileName="thinkalike-02-관심사지도" />}
          step="02" title="관심사 지도" hint="어떤 주제에 시간을 썼는지.">
          <Card>
            <InterestMap interests={profile.interests} />
          </Card>
        </Section>

        {/* 4. 사고 스타일 설명 */}
        <Section id="report-section-03"
          action={<SaveSectionButton targetId="report-section-03" fileName="thinkalike-03-사고스타일" />}
          step="03" title="사고 스타일" hint="어떤 식으로 묻는 사람인지.">
          <Card>
            <p className="text-[15.5px] leading-[1.8]">{profile.style.summary}</p>
            {profile.style.questionPatterns.length > 0 && (
              <div className="mt-7 border-t border-line pt-7">
                <p className="mb-4 text-[12px] font-semibold tracking-wider text-faint">
                  질문 패턴
                </p>
                <QuestionPatterns patterns={profile.style.questionPatterns} />
              </div>
            )}
          </Card>
        </Section>

        {/* 5. 닮은 인물 Top 3 */}
        <Section
          id="report-section-04"
          action={<SaveSectionButton targetId="report-section-04" fileName="thinkalike-04-닮은인물Top3" />}
          step="04"
          title="닮은 인물 Top 3"
          hint="성향 6축을 견주어 가장 가까운 사람을 찾았습니다."
        >
          <PersonMatches matches={matches} />
        </Section>

        {/* 6. 강점 3개 */}
        <Section
          id="report-section-05"
          action={<SaveSectionButton targetId="report-section-05" fileName="thinkalike-05-강점" />}
          step="05"
          title="강점"
          hint="대화에서 반복해 나타난 것을 관찰 → 원인 → 대응 순으로 풀었습니다."
        >
          <div className="space-y-4">
            {insights.strengths.map((insight, index) => (
              <InsightCard key={insight.title} insight={insight} index={index} />
            ))}
          </div>
        </Section>

        {/* 7. 맹점 1개 — 강점 뒤에 오는 자리입니다 */}
        <Section
          id="report-section-06"
          action={<SaveSectionButton targetId="report-section-06" fileName="thinkalike-06-맹점" />}
          step="06"
          title="맹점"
          hint="가장 큰 강점이 치르는 대가입니다. 고칠 결점이라기보다 알고 있으면 되는 것입니다."
        >
          <InsightCard insight={insights.blindSpot} tone="blindSpot" />
        </Section>

        {/* 8. 추천 도서 3권 */}
        <Section
          id="report-section-07"
          action={<SaveSectionButton targetId="report-section-07" fileName="thinkalike-07-추천도서" />}
          step="07"
          title="다음에 읽을 책"
          hint="지금을 밀어 주는 책, 흔드는 책, 넓히는 책 한 권씩."
        >
          <BookList books={books} />
        </Section>
      </div>

      {/* 구획별 이미지 저장 */}
      <SaveAllSections />

      {/* 9. 공유 카드로 */}
      <div className="mt-16 rounded-2xl border border-line bg-surface-2/60 p-7 text-center">
        <h2 className="text-lg font-semibold tracking-tight">
          결과를 카드로 저장하기
        </h2>
        <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-muted">
          별명과 두드러진 성향, 가장 닮은 인물을 담은 그림으로 만들어 드립니다.
          대화 내용은 그림에 들어가지 않습니다.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/share">공유 카드 만들기</ButtonLink>
          <ButtonLink href="/upload" variant="secondary">
            다른 파일로 다시 하기
          </ButtonLink>
        </div>
      </div>

      {report.warnings && report.warnings.length > 0 && (
        <div className="mt-8 rounded-xl border border-line px-4 py-3.5">
          <p className="text-[12px] font-semibold tracking-wider text-faint">
            읽는 중 있었던 일
          </p>
          <ul className="mt-2 space-y-1">
            {report.warnings.map((warning) => (
              <li key={warning.code} className="text-[13px] text-muted">
                {warning.message} ({warning.count.toLocaleString("ko-KR")}건)
              </li>
            ))}
          </ul>
        </div>
      )}
    </Container>
  );
}
