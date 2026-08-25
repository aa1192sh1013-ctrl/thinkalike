"use client";

/**
 * 업로드 화면에서 고른 파일들을 분석중 화면으로 넘겨 주는 곳.
 *
 * 파일은 메모리에만 둡니다 — sessionStorage 같은 곳에 넣으면
 * 대화 내용이 브라우저에 남기 때문입니다.
 *
 * 대화가 많은 계정은 내보내기가 conversations-000.json, -001.json … 처럼
 * 여러 개로 쪼개져 나오므로 목록으로 들고 있습니다.
 */

let pendingFiles: File[] = [];

/** 고른 파일들을 담아 둡니다 */
export function setPendingFiles(files: File[]): void {
  pendingFiles = files;
}

/** 담아 둔 파일들을 봅니다 (없으면 빈 목록) */
export function getPendingFiles(): File[] {
  return pendingFiles;
}

/** 다 쓴 파일을 비웁니다 */
export function clearPendingFiles(): void {
  pendingFiles = [];
}
