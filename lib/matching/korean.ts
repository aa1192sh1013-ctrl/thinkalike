/**
 * 한국어 조사를 앞말에 맞춰 골라 줍니다.
 * "파인만은 / 퀴리는" 처럼 받침 유무에 따라 달라지는 것을 처리합니다.
 */

/** 마지막 글자에 받침이 있는지 */
function hasFinalConsonant(word: string): boolean {
  const last = word.trim().at(-1);
  if (!last) return false;

  const code = last.charCodeAt(0);
  // 한글 완성형 음절 영역
  if (code >= 0xac00 && code <= 0xd7a3) {
    return (code - 0xac00) % 28 !== 0;
  }

  // 숫자는 읽는 소리를 기준으로 (0, 1, 3, 6, 7, 8 은 받침 있음)
  if (last >= "0" && last <= "9") {
    return ["0", "1", "3", "6", "7", "8"].includes(last);
  }

  // 그 외(영문 등)는 받침 없는 것으로 봅니다.
  return false;
}

/** 은/는 */
export function topicParticle(word: string): string {
  return hasFinalConsonant(word) ? "은" : "는";
}

/** 이/가 */
export function subjectParticle(word: string): string {
  return hasFinalConsonant(word) ? "이" : "가";
}

/** 과/와 */
export function withParticle(word: string): string {
  return hasFinalConsonant(word) ? "과" : "와";
}

/** 을/를 */
export function objectParticle(word: string): string {
  return hasFinalConsonant(word) ? "을" : "를";
}

/** 낱말에 을/를 을 붙여 돌려줍니다 */
export function withObject(word: string): string {
  return `${word}${objectParticle(word)}`;
}

/** 낱말에 은/는 을 붙여 돌려줍니다 */
export function withTopic(word: string): string {
  return `${word}${topicParticle(word)}`;
}
