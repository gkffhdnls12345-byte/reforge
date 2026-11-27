/**
 * 한국어 조사.
 * 스테이지 이름이 늘어나도 연출 문장이 깨지지 않게, 마지막 글자의 받침으로 고른다.
 * 한글 음절이 아니면 받침이 있다고 보고 '은/이/을'을 붙인다.
 */

function hasBatchim(word) {
  if (!word) return true;
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return true;
  return (code - 0xac00) % 28 !== 0;
}

/** 은/는 — 주제 */
export function eunNeun(word) {
  return `${word}${hasBatchim(word) ? "은" : "는"}`;
}

/** 이/가 — 주어 */
export function iGa(word) {
  return `${word}${hasBatchim(word) ? "이" : "가"}`;
}

/** 을/를 — 목적어 */
export function eulReul(word) {
  return `${word}${hasBatchim(word) ? "을" : "를"}`;
}
