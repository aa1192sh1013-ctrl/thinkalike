/**
 * 업로드된 파일을 검사하고 JSON으로 읽습니다.
 * /api/parse 와 /api/analyze 가 똑같이 씁니다.
 */
import { UPLOAD_LIMITS, type ApiError } from "@/lib/types";
import { parseConversations, type ParseResult } from "./parse-conversations";

type ErrorCode = ApiError["error"]["code"];

/** 파일 읽기 결과 */
export type ReadUploadResult =
  | { ok: true; result: ParseResult }
  | { ok: false; code: ErrorCode; message: string };

function fail(code: ErrorCode, message: string): ReadUploadResult {
  return { ok: false, code, message };
}

/**
 * multipart/form-data 의 "file" 필드를 읽어 정리된 대화로 바꿉니다.
 * 실패하면 사용자에게 그대로 보여줄 수 있는 한국어 문장을 함께 돌려줍니다.
 */
export async function readUploadedConversations(
  formData: FormData,
): Promise<ReadUploadResult> {
  const file = formData.get("file");

  if (!file || typeof file === "string") {
    return fail("INVALID_FILE", "파일이 오지 않았습니다. conversations.json 파일을 선택해 주세요.");
  }

  const upload = file as File;

  if (upload.size === 0) {
    return fail("INVALID_FILE", "빈 파일입니다. conversations.json 파일을 다시 선택해 주세요.");
  }

  if (upload.size > UPLOAD_LIMITS.maxFileBytes) {
    const limitMb = Math.round(UPLOAD_LIMITS.maxFileBytes / (1024 * 1024));
    return fail(
      "FILE_TOO_LARGE",
      `파일이 너무 큽니다. ${limitMb}MB 이하만 올릴 수 있습니다.`,
    );
  }

  const name = upload.name.toLowerCase();
  const allowed = UPLOAD_LIMITS.allowedExtensions.some((ext) => name.endsWith(ext));
  if (!allowed) {
    return fail(
      "UNSUPPORTED_FORMAT",
      "JSON 파일만 올릴 수 있습니다. 내려받은 압축파일을 풀고 그 안의 conversations.json 을 올려 주세요.",
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(await upload.text());
  } catch {
    return fail(
      "INVALID_FILE",
      "파일을 읽을 수 없습니다. 내용이 손상되지 않은 conversations.json 인지 확인해 주세요.",
    );
  }

  const result = parseConversations(raw);
  if (!result) {
    return fail(
      "UNSUPPORTED_FORMAT",
      "ChatGPT 대화 내보내기 파일이 아닌 것 같습니다. 압축파일 안의 conversations.json 을 올려 주세요.",
    );
  }

  if (result.stats.userMessageCount < UPLOAD_LIMITS.minUserMessages) {
    return fail(
      "NOT_ENOUGH_DATA",
      `분석하기에 대화가 너무 적습니다. 내가 보낸 메시지가 ${UPLOAD_LIMITS.minUserMessages}개 이상 필요한데 ${result.stats.userMessageCount}개를 찾았습니다.`,
    );
  }

  return { ok: true, result };
}
