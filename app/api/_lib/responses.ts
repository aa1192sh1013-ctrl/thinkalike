/**
 * 모든 API가 같은 모양으로 응답하도록 돕는 도구.
 * lib/types.ts 의 ApiSuccess / ApiError 를 그대로 따릅니다.
 *
 * (폴더 이름 앞의 밑줄은 Next.js 에게 "이건 주소가 아니다"라고 알려 줍니다.)
 */
import { NextResponse } from "next/server";
import type { ApiError } from "@/lib/types";

type ErrorCode = ApiError["error"]["code"];

/** 오류 코드별 HTTP 상태 */
const STATUS: Record<ErrorCode, number> = {
  INVALID_FILE: 400,
  UNSUPPORTED_FORMAT: 400,
  NOT_ENOUGH_DATA: 400,
  FILE_TOO_LARGE: 413,
  ANALYSIS_FAILED: 500,
  INTERNAL_ERROR: 500,
};

/** 성공 응답 */
export function ok<T>(data: T): NextResponse {
  return NextResponse.json({ ok: true, data });
}

/** 실패 응답. message 는 사용자에게 그대로 보여줄 수 있는 한국어여야 합니다. */
export function fail(code: ErrorCode, message: string): NextResponse {
  return NextResponse.json({ ok: false, error: { code, message } }, { status: STATUS[code] });
}

/**
 * multipart 본문을 읽습니다.
 * 본문이 아예 없거나 모양이 다르면 formData() 가 예외를 던지는데,
 * 이건 서버 잘못이 아니라 요청 잘못이므로 400 으로 돌려줘야 합니다.
 */
export async function readFormData(request: Request): Promise<FormData | null> {
  try {
    return await request.formData();
  } catch {
    return null;
  }
}

/**
 * 예상 못 한 오류를 응답으로 바꿉니다.
 *
 * ⚠️ 오류 객체를 통째로 로그에 남기지 않습니다.
 * 업로드한 내용이 오류 메시지에 섞여 들어갈 수 있기 때문입니다.
 */
export function failFromUnknown(where: string, error: unknown): NextResponse {
  const name = error instanceof Error ? error.name : "UnknownError";
  console.error(`[${where}] 처리 중 오류: ${name}`);

  return fail(
    "INTERNAL_ERROR",
    "처리 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.",
  );
}
