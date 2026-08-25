/**
 * 개인정보 보호 안내.
 * 사적인 대화 기록을 올려 달라고 하는 화면이므로, 무엇을 어떻게 다루는지
 * 두루뭉술한 말 대신 확인할 수 있는 사실로 적습니다.
 */
import { LockIcon } from "./ui";

const POINTS = [
  {
    title: "대화 파일이 이 기기를 벗어나지 않습니다",
    body: "분석이 브라우저 안에서 이뤄집니다. 파일을 서버로 올리지 않으니 저장될 곳 자체가 없습니다.",
  },
  {
    title: "결과에 대화 원문이 들어가지 않습니다",
    body: "리포트의 모든 문장은 미리 정해 둔 표현과 계산된 숫자로만 만들어집니다. 내가 쓴 문장이 그대로 나오는 일은 없습니다.",
  },
  {
    title: "대화는 다른 서비스로 보내지 않습니다",
    body: "외부 AI를 쓰지 않습니다. 인터넷이 끊겨도 분석은 그대로 끝납니다. 몇 명이 다녀갔는지 세는 익명 통계만 오가며, 쿠키도 식별자도 쓰지 않습니다.",
  },
  {
    title: "회원가입이 없습니다",
    body: "계정을 만들지 않아도 결과까지 볼 수 있습니다. 누가 올렸는지 기록하지 않습니다.",
  },
];

export function PrivacyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-2/60 p-5">
      <div className="flex items-center gap-2.5">
        <LockIcon className="h-4 w-4 text-accent" />
        <h2 className="text-[14.5px] font-semibold">개인정보는 이렇게 다룹니다</h2>
      </div>

      <ul className={compact ? "mt-3 space-y-2" : "mt-4 space-y-3.5"}>
        {POINTS.map((point) => (
          <li key={point.title}>
            <p className="text-[13.5px] font-medium text-ink">{point.title}</p>
            {!compact && (
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                {point.body}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
