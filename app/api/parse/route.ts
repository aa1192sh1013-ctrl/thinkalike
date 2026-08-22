/**
 * POST /api/parse
 *
 * 보내는 법: multipart/form-data, 필드 이름 "file" 에 conversations.json
 * 받는 것:   대화 개수 · 기간 · 분량 (ParseResponse)
 *
 * 파일을 제대로 골랐는지 빠르게 확인할 때 씁니다.
 * 결과 리포트가 필요하면 /api/analyze 를 부르세요.
 */
import { readUploadedConversations } from "@/lib/parser/read-upload";
import { fail, failFromUnknown, ok, readFormData } from "../_lib/responses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const formData = await readFormData(request);
    if (!formData) {
      return fail(
        "INVALID_FILE",
        "업로드된 파일이 없습니다. conversations.json 파일을 선택해 주세요.",
      );
    }

    const read = await readUploadedConversations(formData);

    if (!read.ok) return fail(read.code, read.message);

    return ok({
      stats: read.result.stats,
      warnings: read.result.warnings,
    });
  } catch (error) {
    return failFromUnknown("api/parse", error);
  }
}
