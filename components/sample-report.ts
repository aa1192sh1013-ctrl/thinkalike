/**
 * 예시 리포트.
 *
 * 서버 화면(랜딩 등)에서도 쓸 수 있도록 "use client" 없이 둡니다.
 * 실제 분석 결과와 같은 모양(Report)이라, 3단계에서 실제 응답으로 바꿔도
 * 화면 코드는 그대로 둘 수 있습니다.
 */
import sample from "@/data/sample-report.json";
import type { Report } from "@/lib/types";

export const SAMPLE_REPORT = sample as unknown as Report;
