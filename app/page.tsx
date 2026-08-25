/**
 * 랜딩 페이지 — 핵심 문구, 예시 결과, 시작하기 버튼.
 */
import Link from "next/link";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { SAMPLE_REPORT } from "@/components/sample-report";
import { TraitRadar } from "@/components/TraitRadar";
import { ButtonLink, Card, Container } from "@/components/ui";

const WHAT_YOU_GET = [
  {
    title: "사고 성향 6축",
    body: "분석적인지 직관적인지, 넓게 뻗는지 깊게 파는지. 여섯 가지 축으로 점수와 근거를 함께 봅니다.",
  },
  {
    title: "강점 3개와 맹점 1개",
    body: "대화에서 무엇이 보였고(관찰), 왜 그런지(원인), 그래서 뭘 하면 좋은지(대응)까지 나눠서 알려 드립니다.",
  },
  {
    title: "가장 닮은 인물 3명",
    body: "성향을 견주어 가까운 사람을 찾습니다. 닮은 점뿐 아니라 닮지 않은 점도 함께 짚어 줍니다.",
  },
  {
    title: "다음에 읽을 책 3권",
    body: "지금을 밀어 주는 책, 맹점을 흔드는 책, 관심사 바깥으로 넓히는 책 한 권씩.",
  },
];

const STEPS = [
  {
    title: "대화 기록 내려받기",
    body: "ChatGPT 설정 → 데이터 제어 → 데이터 내보내기. 메일로 받은 압축파일을 풀면 conversations 로 시작하는 JSON 파일이 들어 있습니다.",
  },
  {
    title: "파일 올리기",
    body: "끌어다 놓기만 하면 됩니다. 대화가 많아 파일이 여러 개로 나뉘어 있으면 전부 함께 고르세요. 회원가입도, 서버 전송도 없습니다.",
  },
  {
    title: "결과 읽기",
    body: "성향, 강점과 맹점, 닮은 인물, 추천 도서까지 한 번에. 카드로 저장해 공유할 수도 있습니다.",
  },
];

export default function LandingPage() {
  const { shareCard, profile, matches } = SAMPLE_REPORT;

  return (
    <>
      {/* 첫인상 */}
      <Container className="pt-16 pb-14 sm:pt-24">
        <p className="text-[12.5px] font-semibold tracking-[0.14em] text-accent">
          CHATGPT 대화 기록 분석
        </p>
        {/*
          줄을 나누면 화면 낭독기가 "질문이내가" 처럼 붙여 읽습니다.
          block 요소로 나누는 것만으로는 사이에 공백이 들어가지 않아서
          (접근성 트리로 확인함) 읽을 문장을 aria-label 로 직접 지정합니다.
        */}
        <h1
          aria-label="내가 던진 질문이 내가 누구인지 말해줍니다"
          className="mt-4 text-[34px] leading-[1.22] font-bold tracking-tight sm:text-[48px]"
        >
          <span className="block">내가 던진 질문이</span>
          <span className="block">내가 누구인지 말해줍니다</span>
        </h1>
        <p className="mt-5 max-w-xl text-[16px] leading-[1.75] text-muted">
          ChatGPT와 나눈 대화 기록을 올리면 사고 성향 여섯 축, 강점과 맹점, 가장 닮은
          인물, 다음에 읽을 책을 찾아 드립니다. 답이 아니라{" "}
          <strong className="font-semibold text-ink">질문하는 방식</strong>을 봅니다.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/upload">시작하기</ButtonLink>
          <ButtonLink href="/report" variant="secondary">
            예시 리포트 보기
          </ButtonLink>
        </div>

        <p className="mt-5 text-[13px] text-faint">
          회원가입 없음 · 파일이 기기 밖으로 나가지 않음 · 2분이면 끝
        </p>
      </Container>

      {/* 예시 결과 */}
      <Container className="pb-16">
        <div className="mb-4 flex items-baseline gap-2.5">
          <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11.5px] font-semibold text-muted">
            예시
          </span>
          <h2 className="text-[15px] font-semibold tracking-tight">
            이런 결과를 받게 됩니다
          </h2>
        </div>

        <Card className="overflow-hidden">
          <div className="grid gap-8 sm:grid-cols-[1fr_280px] sm:items-center">
            <div>
              <p className="text-[11.5px] font-semibold tracking-wider text-accent">
                사고 스타일
              </p>
              <p className="mt-2 text-[26px] leading-tight font-bold tracking-tight">
                {shareCard.styleTitle}
              </p>
              <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
                {profile.style.summary}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {shareCard.topTraits.map((trait) => (
                  <span
                    key={trait.key}
                    className="rounded-full bg-accent-soft px-3 py-1.5 text-[12.5px] font-semibold text-accent tabular-nums"
                  >
                    {trait.label} {trait.score}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-line pt-5">
                <div>
                  <p className="text-[12px] text-faint">가장 닮은 인물</p>
                  <p className="mt-0.5 text-[17px] font-semibold">
                    {matches[0].person.name}
                    <span className="ml-2 text-[13px] font-medium text-accent tabular-nums">
                      {matches[0].matchScore}% 일치
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="order-first sm:order-last">
              <TraitRadar traits={profile.traits} />
            </div>
          </div>
        </Card>

        <p className="mt-3 text-center text-[13px] text-faint">
          위 내용은 예시입니다.{" "}
          <Link
            href="/report"
            className="font-medium text-accent underline underline-offset-4"
          >
            예시 리포트 전체 보기
          </Link>
        </p>
      </Container>

      {/* 무엇을 알게 되나 */}
      <div className="border-y border-line bg-surface-2/40">
        <Container className="py-16">
          <h2 className="text-[22px] font-bold tracking-tight">
            무엇을 알게 되나요
          </h2>
          <div className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            {WHAT_YOU_GET.map((item, index) => (
              <div key={item.title}>
                <p className="text-[12px] font-bold tabular-nums text-faint">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-1.5 text-[16px] font-semibold tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </div>

      {/* 어떻게 하나 */}
      <Container className="py-16">
        <h2 className="text-[22px] font-bold tracking-tight">어떻게 하나요</h2>
        <ol className="mt-8 space-y-7">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-bold text-accent-ink">
                {index + 1}
              </span>
              <div className="pt-0.5">
                <h3 className="text-[16px] font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-1 text-[14px] leading-relaxed text-muted">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Container>

      {/* 개인정보 */}
      <Container className="pb-16">
        <PrivacyNotice />
      </Container>

      {/* 마지막 권유 */}
      <Container className="pb-24 text-center">
        <h2 className="text-[24px] font-bold tracking-tight">
          내 대화는 뭐라고 말할까요
        </h2>
        <p className="mt-2.5 text-[14.5px] text-muted">
          파일 하나만 올리면 됩니다.
        </p>
        <div className="mt-6">
          <ButtonLink href="/upload">시작하기</ButtonLink>
        </div>
      </Container>
    </>
  );
}
