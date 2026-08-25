/**
 * 업로드된 파일을 검사하고 JSON으로 읽습니다.
 * 브라우저 분석(components/analyze-core.ts)과 /api 라우트가 똑같이 씁니다.
 *
 * 대화가 많은 계정은 내보내기가 `conversations-000.json`, `conversations-001.json`
 * 처럼 **여러 개로 쪼개져** 나옵니다. 그래서 파일을 여러 개 받아 합칠 수 있어야 합니다.
 */
import { UPLOAD_LIMITS, type ApiError } from "@/lib/types";
import {
  extractConversationArray,
  looksLikeChatGptExport,
  parseConversations,
  type ParseResult,
} from "./parse-conversations";
import type { RawConversation } from "@/lib/types";

type ErrorCode = ApiError["error"]["code"];

/** 파일 읽기 결과 */
export type ReadUploadResult =
  | { ok: true; result: ParseResult; usedFileCount: number; skippedFileNames: string[] }
  | { ok: false; code: ErrorCode; message: string };

function fail(code: ErrorCode, message: string): ReadUploadResult {
  return { ok: false, code, message };
}

/** 대화를 식별하는 값 (같은 대화가 두 번 들어오면 한 번만 세기 위해) */
function conversationKey(conversation: RawConversation, index: number): string {
  return conversation.conversation_id ?? conversation.id ?? `no-id-${index}`;
}

/**
 * 고른 파일들을 읽어 하나의 대화 목록으로 합칩니다.
 *
 * 내보내기 폴더에는 대화가 아닌 JSON(`ads.json`, `export_manifest.json` 등)도 함께
 * 들어 있습니다. 사용자가 그것까지 한꺼번에 고르는 일이 흔하므로,
 * 대화 파일이 아닌 것은 **오류로 막지 않고 조용히 건너뜁니다.**
 */
export async function readUploadedFiles(files: File[]): Promise<ReadUploadResult> {
  if (files.length === 0) {
    return fail(
      "INVALID_FILE",
      "파일이 오지 않았습니다. conversations.json 파일을 선택해 주세요.",
    );
  }

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  if (totalBytes === 0) {
    return fail("INVALID_FILE", "빈 파일입니다. 파일을 다시 선택해 주세요.");
  }

  if (totalBytes > UPLOAD_LIMITS.maxFileBytes) {
    const limitMb = Math.round(UPLOAD_LIMITS.maxFileBytes / (1024 * 1024));
    return fail(
      "FILE_TOO_LARGE",
      `파일이 너무 큽니다. 모두 합쳐 ${limitMb}MB 이하만 올릴 수 있습니다.`,
    );
  }

  for (const file of files) {
    const name = file.name.toLowerCase();
    const allowed = UPLOAD_LIMITS.allowedExtensions.some((ext) => name.endsWith(ext));
    if (!allowed) {
      return fail(
        "UNSUPPORTED_FORMAT",
        `JSON 파일만 올릴 수 있습니다. "${file.name}" 은 JSON이 아닙니다.`,
      );
    }
  }

  const merged: RawConversation[] = [];
  const seen = new Set<string>();
  const skippedFileNames: string[] = [];
  let usedFileCount = 0;

  for (const file of files) {
    let raw: unknown;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      return fail(
        "INVALID_FILE",
        `"${file.name}" 을 읽을 수 없습니다. 내용이 손상되었는지 확인해 주세요.`,
      );
    }

    const conversations = extractConversationArray(raw);
    // 대화 내보내기가 아닌 파일(ads.json 등)은 건너뜁니다.
    if (!conversations || !looksLikeChatGptExport(conversations)) {
      skippedFileNames.push(file.name);
      continue;
    }

    usedFileCount += 1;
    for (const [index, conversation] of conversations.entries()) {
      const key = conversationKey(conversation, merged.length + index);
      if (seen.has(key)) continue; // 같은 파일을 두 번 골랐을 때 중복 방지
      seen.add(key);
      merged.push(conversation);
    }
  }

  if (merged.length === 0) {
    return fail(
      "UNSUPPORTED_FORMAT",
      files.length === 1
        ? "ChatGPT 대화 내보내기 파일이 아닌 것 같습니다. 압축파일 안의 conversations.json 을 올려 주세요."
        : "고른 파일 중에 대화 기록이 없습니다. 이름이 conversations 로 시작하는 파일을 골라 주세요.",
    );
  }

  const result = parseConversations(merged);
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

  return { ok: true, result, usedFileCount, skippedFileNames };
}

/**
 * multipart/form-data 의 "file" 필드를 읽어 정리된 대화로 바꿉니다.
 * 여러 개를 보냈다면 모두 합칩니다. (`app/api/**` 가 씁니다)
 */
export async function readUploadedConversations(
  formData: FormData,
): Promise<ReadUploadResult> {
  const files = formData
    .getAll("file")
    .filter((entry): entry is File => typeof entry !== "string");

  return readUploadedFiles(files);
}
