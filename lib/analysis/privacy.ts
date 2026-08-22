/**
 * 결과에 대화 원문이 섞여 나가지 않았는지 실제로 검사합니다.
 *
 * 분석은 전부 고정 템플릿 + 계산된 숫자 + 사전 단어로만 문장을 만들기 때문에
 * 원문이 들어갈 자리가 원래 없습니다. 이 검사는 그 약속이 지켜졌는지
 * **코드로 확인**하는 마지막 안전장치입니다.
 *
 * 검사 방법: 리포트를 이어 붙인 글에서 24글자짜리 조각을 모두 모아 두고,
 * 사용자 메시지를 훑으며 같은 조각이 있는지 봅니다.
 * 실제로 새어 나갔을 때만 걸리고, 짧은 관용구에는 걸리지 않는 길이입니다.
 */
import booksData from "@/data/books.json";
import personsData from "@/data/persons.json";
import type { ParsedMessage, Report } from "@/lib/types";

/** 이 길이만큼 그대로 겹치면 원문이 새어 나간 것으로 봅니다 */
const SHINGLE_LENGTH = 24;

/** 검사에 쓸 사용자 글의 최대 길이 (아주 큰 파일에서 시간을 제한) */
const MAX_SCAN_CHARS = 2_000_000;

/** 띄어쓰기와 대소문자 차이를 없앤 형태로 맞춥니다 */
function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "");
}

/** 글에서 나올 수 있는 모든 조각을 모읍니다 */
function shinglesOf(text: string): Set<string> {
  const result = new Set<string>();
  for (let i = 0; i + SHINGLE_LENGTH <= text.length; i += 1) {
    result.add(text.slice(i, i + SHINGLE_LENGTH));
  }
  return result;
}

/**
 * 인물·도서 데이터에서 나온 조각들.
 *
 * 이 글은 우리가 미리 적어 둔 것이라 사용자 대화에서 온 것이 아닙니다.
 * 사용자가 마침 같은 인물 소개나 책 소개를 대화에 붙여 넣었을 때
 * 유출로 잘못 판정하지 않도록 검사 대상에서 빼 둡니다.
 */
const STATIC_SHINGLES = shinglesOf(
  normalize(JSON.stringify(personsData) + JSON.stringify(booksData)),
);

/** 리포트 검사 결과 */
export interface LeakCheckResult {
  /** 원문이 새어 나갔으면 true */
  leaked: boolean;
  /** 몇 글자가 그대로 겹쳤는지 (내용은 담지 않습니다) */
  overlapLength: number;
}

/**
 * 리포트에 사용자 대화 원문이 그대로 들어 있는지 검사합니다.
 * 새어 나간 내용 자체는 절대 돌려주지 않습니다 — 로그에도 남으면 안 되기 때문입니다.
 */
export function checkForRawTextLeak(
  report: Report,
  userMessages: ParsedMessage[],
): LeakCheckResult {
  const reportText = normalize(JSON.stringify(report));
  if (reportText.length < SHINGLE_LENGTH) {
    return { leaked: false, overlapLength: 0 };
  }

  // 리포트 조각에서 인물·도서 데이터 조각을 빼면, 남는 것은 분석이 만들어 낸 글뿐입니다.
  const shingles = shinglesOf(reportText);
  for (const shingle of STATIC_SHINGLES) shingles.delete(shingle);

  let scanned = 0;
  for (const message of userMessages) {
    const text = normalize(message.text);
    scanned += text.length;
    if (scanned > MAX_SCAN_CHARS) break;

    for (let i = 0; i + SHINGLE_LENGTH <= text.length; i += 1) {
      if (shingles.has(text.slice(i, i + SHINGLE_LENGTH))) {
        return { leaked: true, overlapLength: SHINGLE_LENGTH };
      }
    }
  }

  return { leaked: false, overlapLength: 0 };
}
