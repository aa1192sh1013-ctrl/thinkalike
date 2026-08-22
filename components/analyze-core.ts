/**
 * 대화 파일을 **브라우저 안에서** 분석합니다.
 *
 * 왜 서버로 보내지 않나
 *   배포 환경(Vercel 함수)은 요청 본문을 4.5MB로 제한합니다. ChatGPT 내보내기는
 *   그보다 큰 경우가 흔해서, 서버로 보내면 상당수 사용자가 파일을 올리지 못합니다.
 *   분석 코드가 외부 호출도 비밀값도 쓰지 않는 순수 계산이라 기기에서 그대로 돌릴 수
 *   있고, 그렇게 하면 크기 제한이 사라지는 동시에 대화가 기기 밖으로 나가지 않습니다.
 *
 * 검사와 오류 문구는 서버(`lib/parser/read-upload.ts`)가 쓰는 것을 그대로 재사용합니다.
 * 같은 문구를 두 벌로 관리하면 반드시 어긋납니다.
 *
 * `app/api/**` 의 서버 API 는 그대로 남아 있습니다 (외부에서 쓰거나 시험할 때 사용).
 */
import { buildReport, RawTextLeakError } from "@/lib/analysis/build-report";
import { readUploadedConversations } from "@/lib/parser/read-upload";
import type { ApiError, Report } from "@/lib/types";

/** 분석 결과 — 성공이면 리포트, 실패면 화면에 그대로 보여 줄 오류 */
export type AnalysisOutcome =
  | { ok: true; report: Report }
  | { ok: false; error: ApiError["error"] };

/**
 * 파일 하나를 읽어 리포트까지 만듭니다.
 * 이 함수는 메인 스레드에서도, 작업자(worker) 안에서도 똑같이 돌아갑니다.
 */
export async function analyzeConversationsFile(file: File): Promise<AnalysisOutcome> {
  // 서버와 똑같은 검사를 태우기 위해 FormData 모양으로 맞춰 줍니다.
  // FormData 와 File 은 브라우저에도 있는 것이라 그대로 쓸 수 있습니다.
  const form = new FormData();
  form.append("file", file);

  const read = await readUploadedConversations(form);
  if (!read.ok) {
    return { ok: false, error: { code: read.code, message: read.message } };
  }

  try {
    return { ok: true, report: buildReport(read.result) };
  } catch (error) {
    if (error instanceof RawTextLeakError) {
      return {
        ok: false,
        error: {
          code: "ANALYSIS_FAILED",
          message: "결과를 만드는 중 문제가 발견되어 중단했습니다. 다시 시도해 주세요.",
        },
      };
    }
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "분석 중 문제가 생겼습니다. 파일을 다시 선택해 주세요.",
      },
    };
  }
}
