/**
 * POST /api/analyze
 *
 * 보내는 법: multipart/form-data, 필드 이름 "file" 에 conversations.json
 * 받는 것:   완성된 리포트 전체 (AnalyzeResponse)
 *
 * 화면은 기본적으로 이 하나만 부르면 됩니다.
 *
 * 대화 원문은 이 요청을 처리하는 동안 메모리에만 있다가 사라집니다.
 * 파일로 저장하지 않고, 외부로 보내지 않고, 로그로 남기지 않습니다.
 */
import { buildReport, RawTextLeakError } from "@/lib/analysis/build-report";
import { readUploadedConversations } from "@/lib/parser/read-upload";
import { fail, failFromUnknown, ok, readFormData } from "../_lib/responses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** 대화가 많으면 분석에 시간이 걸립니다 */
export const maxDuration = 60;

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

    return ok(buildReport(read.result));
  } catch (error) {
    // 원문 유출 검사에 걸린 경우 — 리포트를 내보내지 않습니다.
    if (error instanceof RawTextLeakError) {
      console.error("[api/analyze] 원문 유출 검사에 걸려 응답을 중단했습니다.");
      return fail(
        "ANALYSIS_FAILED",
        "결과를 만드는 중 문제가 발견되어 중단했습니다. 다시 시도해 주세요.",
      );
    }

    return failFromUnknown("api/analyze", error);
  }
}
