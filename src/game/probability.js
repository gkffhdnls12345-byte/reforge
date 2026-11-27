/**
 * 강화 확률.
 *
 * 표의 한 칸은 "지금 이 강화에서 한 번 더 두드릴 때"의 확률이다.
 *   success : 강화 +1. 이미 +5면 다음 단계의 +0으로 진화.
 *   destroy : 칼이 부서지고 0단계 +0으로 돌아간다. (수호 횟수가 있으면 막힌다)
 *   fail    : 100% - 성공 - 파괴. 강화 수치는 그대로다.
 *
 * 숫자의 단위는 퍼센트(정수)다. 내부 계산은 1/10000(basis point)로 바꿔
 * 0.1% 단위 가감이 부동소수점으로 흔들리지 않게 한다.
 *
 * 디자인 의도
 * - 0단계 +0은 성공 100%, 파괴 0%로 고정한다. 시작 칼은 팔 수 없어서,
 *   이 칸이 실패하면 골드가 0인 채 영원히 막힌다. 테스트가 이 칸을 잠근다.
 * - +2까지는 거의 부서지지 않는다. 규칙을 배우기 전에 칼을 잃지 않게.
 * - 같은 단계 안에서는 강화가 오를수록 성공은 줄고 파괴는 늘거나 같다.
 * - 단계가 오르면 같은 강화 수치도 더 위험하다. 후반 +5는 성공이 한 자릿수다.
 * - 애드온은 표를 바꾸지 않는다. 안정 룬은 파괴를 깎아 실패로 넘기고,
 *   축복의 룬은 실패(모자라면 파괴)를 깎아 성공으로 넘긴다.
 *   그래서 안정은 '안전', 축복은 '한 방'으로 역할이 갈린다.
 *
 * 행 순서는 stages.js의 STAGES와 같다.
 * 열 순서는 +0, +1, +2, +3, +4, +5.
 * +5에서 성공하면 다음 단계로 진화한다. 마지막 단계의 +5는 강화할 수 없다.
 */

import { STAGE_COUNT, MAX_ENHANCE } from "./stages.js";

/** 축복의 룬 1레벨당 성공 확률. 실패에서 먼저 가져온다. */
export const BLESSING_PER_LEVEL = 0.02;
/** 안정 룬 1레벨당 파괴 확률 감소. 줄어든 몫은 실패가 된다. */
export const STABILITY_PER_LEVEL = 0.025;
/**
 * 도약의 룬 1레벨당 대성공 확률.
 * 성공·실패·파괴와 따로 굴린다. +5에서 진화에 성공했을 때만 본다.
 */
export const GREAT_PER_LEVEL = 0.04;

const BP = 10000;
const BLESSING_BP = Math.round(BLESSING_PER_LEVEL * BP);
const STABILITY_BP = Math.round(STABILITY_PER_LEVEL * BP);

/**
 * [성공%, 파괴%]
 * 실패% = 100 - 성공 - 파괴
 */
export const PROBABILITY_TABLE = [
  // 0 녹슨 단검 — 튜토리얼. +2까지 파괴 없음. +0은 반드시 성공.
  [[100, 0], [96, 0], [90, 0], [78, 1], [64, 4], [50, 7]],
  // 1 무딘 철검
  [[94, 0], [86, 1], [76, 2], [66, 4], [54, 7], [42, 11]],
  // 2 제련된 강철검
  [[88, 0], [78, 2], [68, 4], [56, 7], [46, 11], [36, 15]],
  // 3 보초의 도 — 파괴가 강화 초반부터 보이기 시작한다.
  [[84, 1], [74, 3], [64, 6], [52, 10], [42, 14], [32, 19]],
  // 4 기사단의 장검
  [[80, 1], [70, 4], [58, 7], [48, 12], [38, 17], [30, 22]],
  // 5 은빛 세검
  [[76, 2], [66, 5], [54, 8], [44, 13], [36, 19], [28, 25]],
  // 6 마력 깃든 검 — 수호 없이 진화를 밀기 부담스러운 구간.
  [[72, 2], [62, 6], [50, 10], [40, 15], [32, 21], [26, 27]],
  // 7 의식의 검
  [[68, 3], [58, 7], [46, 11], [38, 17], [30, 23], [24, 29]],
  // 8 심연을 베는 검
  [[64, 3], [54, 8], [44, 12], [36, 18], [28, 25], [22, 31]],
  // 9 화룡의 송곳니
  [[60, 4], [50, 9], [40, 14], [33, 20], [26, 27], [20, 33]],
  // 10 용비늘 장검
  [[56, 4], [46, 10], [38, 15], [31, 21], [24, 29], [19, 35]],
  // 11 새벽의 성검
  [[52, 5], [44, 11], [36, 16], [29, 23], [22, 31], [18, 37]],
  // 12 성소의 대검
  [[48, 5], [40, 12], [34, 17], [27, 24], [21, 32], [17, 38]],
  // 13 전설로 남은 검
  [[46, 6], [38, 13], [32, 18], [26, 25], [20, 33], [16, 39]],
  // 14 왕관의 검
  [[44, 6], [36, 14], [30, 19], [24, 26], [19, 34], [15, 40]],
  // 15 성좌의 검 — 진화 시도의 파괴가 성공을 넘긴다.
  [[42, 7], [34, 15], [28, 20], [23, 27], [18, 35], [14, 40]],
  // 16 뇌전의 검
  [[40, 7], [32, 16], [26, 21], [22, 28], [17, 36], [13, 40]],
  // 17 거울날 검
  [[38, 8], [30, 16], [25, 22], [21, 29], [16, 36], [12, 40]],
  // 18 유리날 검
  [[36, 8], [28, 17], [24, 23], [20, 30], [15, 37], [11, 40]],
  // 19 신을 벤 칼 — 마지막 +4→+5는 성공 10%, 파괴 40%.
  [[34, 9], [26, 18], [22, 24], [18, 31], [14, 38], [10, 40]],
];

export function assertProbabilityTable() {
  if (PROBABILITY_TABLE.length !== STAGE_COUNT) {
    throw new Error("확률 표의 단계 수가 칼 단계 수와 다릅니다.");
  }
  for (const row of PROBABILITY_TABLE) {
    if (row.length !== MAX_ENHANCE + 1) {
      throw new Error("확률 표의 강화 칸 수가 맞지 않습니다.");
    }
    for (const [success, destroy] of row) {
      if (success < 0 || destroy < 0 || success + destroy > 100) {
        throw new Error("확률 칸이 0~100 범위를 벗어났습니다.");
      }
    }
  }
}

/** 표 그대로의 확률. 반환값은 1/10000 단위. */
export function getBaseOdds(stage, enhance) {
  const [successPercent, destroyPercent] = PROBABILITY_TABLE[stage][enhance];
  const success = successPercent * 100;
  const destroy = destroyPercent * 100;
  return { success, destroy, fail: BP - success - destroy };
}

/**
 * 각인을 반영한 최종 확률.
 * levels.blessing, levels.stability 는 0 이상의 정수.
 * 반환값은 0~1 실수. 셋의 합은 1이다.
 */
export function applyAddons(base, levels) {
  let success = base.success;
  let destroy = base.destroy;
  let fail = base.fail;

  const stability = Math.max(0, levels.stability | 0);
  const blessing = Math.max(0, levels.blessing | 0);

  // 안정: 파괴를 깎고, 깎인 만큼을 실패로 옮긴다. 성공은 그대로다.
  const cut = Math.min(destroy, stability * STABILITY_BP);
  destroy -= cut;
  fail += cut;

  // 축복: 성공을 올린다. 재원은 실패가 우선, 실패가 바닥나면 파괴에서 가져온다.
  let bonus = blessing * BLESSING_BP;
  const fromFail = Math.min(fail, bonus);
  fail -= fromFail;
  success += fromFail;
  bonus -= fromFail;
  const fromDestroy = Math.min(destroy, bonus);
  destroy -= fromDestroy;
  success += fromDestroy;

  return {
    success: success / BP,
    fail: fail / BP,
    destroy: destroy / BP,
  };
}

/**
 * 0~1 난수 하나를 성공/파괴/실패로 가른다.
 * 구간은 [0, 성공) 성공, [성공, 성공+파괴) 파괴, 그 외 실패.
 */
export function rollOutcome(odds, rng) {
  const r = rng();
  if (r < odds.success) return "success";
  if (r < odds.success + odds.destroy) return "destroy";
  return "fail";
}

/** 도약의 룬이 만드는 대성공 확률. 0~1. */
export function greatChance(level) {
  const steps = Math.max(0, level | 0);
  return Math.min(1, steps * GREAT_PER_LEVEL);
}

/** 지금 단계에서 대성공이 나면 도착할 단계가 있는지. 끝에서 두 번째 이하는 건너뛸 곳이 없다. */
export function canLeap(stage) {
  return stage + 2 < STAGE_COUNT;
}

/**
 * 진화에 성공한 뒤의 대성공 판정.
 * 확률이 0이면 난수를 뽑지 않는다. 룬이 없을 때 기존 판정이 흔들리지 않게.
 */
export function rollGreat(chance, rng) {
  if (!(chance > 0)) return false;
  return rng() < chance;
}

/** 화면 표시용. 소수 1자리까지 반올림한 퍼센트. 셋의 합이 100이 되게 실패를 맞춘다. */
export function displayPercents(odds) {
  const success = Math.round(odds.success * 1000);
  const destroy = Math.round(odds.destroy * 1000);
  const fail = Math.max(0, 1000 - success - destroy);
  return {
    success: success / 10,
    fail: fail / 10,
    destroy: destroy / 10,
  };
}

export function formatPercent(value) {
  const rounded = Math.round(value * 10) / 10;
  if (Number.isInteger(rounded)) return `${rounded}%`;
  return `${rounded.toFixed(1)}%`;
}
