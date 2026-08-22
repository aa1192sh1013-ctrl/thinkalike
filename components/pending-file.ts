"use client";

/**
 * 업로드 화면에서 고른 파일을 분석중 화면으로 넘겨 주는 곳.
 *
 * 파일은 메모리에만 둡니다 — sessionStorage 같은 곳에 넣으면
 * 대화 내용이 브라우저에 남기 때문입니다.
 *
 * 지금(2단계)은 분석중 화면이 예시 데이터로 진행하므로 이 값을 쓰지 않지만,
 * 3단계에서 이 파일을 그대로 /api/analyze 로 보내면 됩니다.
 */

let pendingFile: File | null = null;

/** 고른 파일을 담아 둡니다 */
export function setPendingFile(file: File | null): void {
  pendingFile = file;
}

/** 담아 둔 파일을 봅니다 (없으면 null) */
export function getPendingFile(): File | null {
  return pendingFile;
}

/** 다 쓴 파일을 비웁니다 */
export function clearPendingFile(): void {
  pendingFile = null;
}
