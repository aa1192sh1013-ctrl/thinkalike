/**
 * POST /api/match
 *
 * 보내는 법: application/json, 본문 { profile, limit? }
 * 받는 것:   닮은 인물 3명과 각각의 일치 이유 (MatchResponse)
 *
 * /api/analyze 결과에 이미 matches 가 들어 있습니다.
 * 이 주소는 프로필만 가지고 인물을 다시 뽑고 싶을 때 씁니다.
 */
import { matchPersons } from "@/lib/matching/match-persons";
import type { ThinkingProfile } from "@/lib/types";
import { fail, failFromUnknown, ok } from "../_lib/responses";
import { matchRequestSchema } from "../_lib/schemas";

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

    const parsed = matchRequestSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "INVALID_FILE",
        "사고 프로필의 모양이 올바르지 않습니다. /api/analyze 응답의 profile 을 그대로 보내 주세요.",
      );
    }

    const matches = matchPersons(
      parsed.data.profile as ThinkingProfile,
      parsed.data.limit ?? 3,
    );

    return ok({ matches });
  } catch (error) {
    return failFromUnknown("api/match", error);
  }
}
