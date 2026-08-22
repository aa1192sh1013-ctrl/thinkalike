"use client";

/**
 * 결과 리포트를 화면들이 나눠 쓰는 곳.
 *
 * 지금은 예시 데이터(data/sample-report.json)로 동작합니다.
 * 3단계(실제 데이터 연결)에서 업로드 화면이 saveReport() 로 실제 응답을 넣으면,
 * 결과 화면과 공유 카드는 코드를 바꾸지 않고 그대로 진짜 결과를 보여 줍니다.
 */
import type { Report } from "@/lib/types";

const STORAGE_KEY = "thinkalike:report";

/** 분석 결과를 저장합니다 (탭을 닫으면 사라집니다) */
export function saveReport(report: Report): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(report));
  } catch {
    // 저장 공간이 막혀 있어도 화면은 계속 동작해야 합니다.
  }
}

/** 저장된 분석 결과를 꺼냅니다. 없으면 null */
export function readStoredReport(): Report | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Report) : null;
  } catch {
    return null;
  }
}

/** 저장된 결과를 지웁니다 */
export function clearReport(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 무시
  }
}
