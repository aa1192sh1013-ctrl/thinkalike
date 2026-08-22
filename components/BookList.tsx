/**
 * 추천 도서 3권 — 강화 / 도전 / 탐색.
 * 세 권이 각각 다른 일을 한다는 게 보이도록 목적 이름표를 앞세웁니다.
 */
import {
  BOOK_PURPOSE_LABELS,
  TRAIT_LABELS,
  type BookPurpose,
  type BookRecommendation,
} from "@/lib/types";
import { Badge, Card } from "./ui";

/** 목적마다 색과 한 줄 설명 */
const PURPOSE: Record<
  BookPurpose,
  { tone: "accent" | "warm" | "grow"; description: string }
> = {
  reinforce: { tone: "accent", description: "지금의 강점을 더 날카롭게" },
  challenge: { tone: "warm", description: "맹점을 정면으로 건드리는" },
  explore: { tone: "grow", description: "관심사 바깥으로 넓히는" },
};

export function BookList({ books }: { books: BookRecommendation[] }) {
  return (
    <ul className="space-y-4">
      {books.map((book) => {
        const purpose = PURPOSE[book.purpose];

        return (
          <li key={book.id}>
            <Card>
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge tone={purpose.tone}>{BOOK_PURPOSE_LABELS[book.purpose]}</Badge>
                <span className="text-[12.5px] text-faint">{purpose.description}</span>
              </div>

              <h3 className="mt-3 text-[17px] font-semibold tracking-tight">
                {book.title}
              </h3>
              <p className="mt-0.5 text-[13px] text-muted">{book.author}</p>

              <p className="mt-3 text-[14px] leading-[1.75]">{book.reason}</p>

              {book.relatedTraits.length > 0 && (
                <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11.5px] text-faint">건드리는 성향</span>
                  {book.relatedTraits.map((key) => (
                    <span
                      key={key}
                      className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[12px] text-muted"
                    >
                      {TRAIT_LABELS[key].name}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
