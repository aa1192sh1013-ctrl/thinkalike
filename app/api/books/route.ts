/**
 * POST /api/books
 *
 * 보내는 법: application/json, 본문 { profile, insights }
 * 받는 것:   추천 도서 3권 (강화 / 도전 / 탐색)과 각각의 이유 (BooksResponse)
 *
 * /api/analyze 결과에 이미 books 가 들어 있습니다.
 * 이 주소는 도서 추천만 다시 뽑고 싶을 때 씁니다.
 */
import { recommendBooks } from "@/lib/matching/recommend-books";
import type { StrengthsAndBlindSpots, ThinkingProfile } from "@/lib/types";
import { fail, failFromUnknown, ok } from "../_lib/responses";
import { booksRequestSchema } from "../_lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail("INVALID_FILE", "요청 본문을 JSON으로 읽을 수 없습니다.");
    }

    const parsed = booksRequestSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "INVALID_FILE",
        "프로필 또는 강점·맹점의 모양이 올바르지 않습니다. /api/analyze 응답의 profile 과 insights 를 그대로 보내 주세요.",
      );
    }

    const books = recommendBooks(
      parsed.data.profile as ThinkingProfile,
      parsed.data.insights as StrengthsAndBlindSpots,
    );

    return ok({ books });
  } catch (error) {
    return failFromUnknown("api/books", error);
  }
}
