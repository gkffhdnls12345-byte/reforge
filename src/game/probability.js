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
 * - 1~7단계 성공은 초반에 칼이 끊기지 않게 크게 올렸다. 파괴는 그대로다.
 *   1단계 +0은 98%, 파괴 0%다. 시작 칼은 팔 수 없어 이 칸을 계속 실패하면
 *   골드가 바닥난다. 시작 골드가 그 비용보다 커서, 테스트는 98%를 잠근다.
 * - 8~10단계는 그 높은 성공에서 11단계의 기존 곡선으로 내려앉는다.
 *   11단계부터는 이전에 80%로 낮춘 곡선을 유지한다.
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
export const BLESSING_PER_LEVEL = 0.015;
/** 안정 룬 1레벨당 파괴 확률 감소. 줄어든 몫은 실패가 된다. */
export const STABILITY_PER_LEVEL = 0.02;
/**
 * 도약의 룬 1레벨당 대성공 확률.
 * 성공·실패·파괴와 따로 굴린다. +5에서 진화에 성공했을 때만 본다.
 */
export const GREAT_PER_LEVEL = 0.03;

const BP = 10000;
const BLESSING_BP = Math.round(BLESSING_PER_LEVEL * BP);
const STABILITY_BP = Math.round(STABILITY_PER_LEVEL * BP);

/**
 * [성공%, 파괴%]
 * 실패% = 100 - 성공 - 파괴
 */
export const PROBABILITY_TABLE = [
  [[98, 0], [94, 0], [88, 0], [80, 1], [73, 4], [64, 7]], // 1
  [[96, 0], [92, 0], [86, 1], [79, 2], [72, 5], [63, 8]], // 2
  [[95, 1], [91, 1], [85, 1], [78, 3], [71, 6], [62, 9]], // 3
  [[94, 1], [89, 1], [84, 2], [76, 3], [70, 7], [62, 10]], // 4
  [[92, 1], [88, 2], [82, 2], [76, 4], [69, 7], [61, 10]], // 5
  [[91, 2], [87, 2], [81, 3], [74, 5], [68, 8], [60, 11]], // 6
  [[89, 2], [85, 3], [79, 4], [72, 6], [67, 9], [59, 12]], // 7
  [[82, 2], [78, 3], [72, 4], [65, 7], [59, 10], [50, 13]], // 8
  [[74, 2], [70, 4], [65, 5], [58, 7], [50, 11], [41, 14]], // 9
  [[67, 3], [63, 4], [59, 6], [51, 8], [42, 12], [33, 15]], // 10
  [[66, 3], [62, 5], [58, 6], [50, 9], [41, 13], [32, 15]], // 11
  [[64, 3], [61, 5], [56, 7], [49, 10], [40, 14], [31, 16]], // 12
  [[62, 4], [59, 6], [54, 7], [47, 11], [38, 14], [30, 17]], // 13
  [[62, 4], [58, 6], [54, 8], [46, 11], [38, 15], [30, 18]], // 14
  [[60, 4], [56, 6], [52, 9], [45, 12], [37, 16], [29, 19]], // 15
  [[58, 5], [54, 7], [50, 9], [43, 13], [35, 17], [28, 20]], // 16
  [[57, 5], [53, 7], [49, 10], [42, 14], [34, 18], [27, 21]], // 17
  [[55, 5], [52, 8], [47, 10], [41, 15], [34, 19], [26, 21]], // 18
  [[54, 6], [50, 8], [46, 11], [39, 15], [32, 20], [26, 22]], // 19
  [[53, 6], [49, 9], [45, 12], [38, 16], [31, 21], [25, 23]], // 20
  [[51, 6], [47, 9], [43, 12], [37, 17], [30, 21], [23, 24]], // 21
  [[50, 6], [46, 10], [42, 13], [36, 18], [30, 22], [22, 25]], // 22
  [[49, 7], [44, 10], [41, 14], [34, 18], [28, 23], [22, 26]], // 23
  [[47, 7], [43, 11], [39, 14], [33, 19], [27, 24], [21, 26]], // 24
  [[46, 7], [42, 11], [38, 15], [32, 20], [26, 25], [20, 27]], // 25
  [[44, 8], [40, 12], [36, 15], [30, 21], [25, 26], [19, 28]], // 26
  [[42, 8], [38, 12], [34, 16], [30, 22], [24, 27], [18, 29]], // 27
  [[42, 8], [37, 12], [34, 17], [28, 22], [23, 28], [18, 30]], // 28
  [[40, 9], [35, 13], [32, 17], [26, 23], [22, 28], [17, 31]], // 29
  [[38, 9], [34, 13], [30, 18], [26, 24], [21, 29], [16, 32]], // 30
  [[37, 9], [33, 14], [29, 18], [24, 25], [20, 30], [15, 32]], // 31
  [[35, 10], [31, 14], [27, 19], [23, 26], [18, 31], [14, 33]], // 32
  [[34, 10], [30, 15], [26, 20], [22, 26], [18, 32], [14, 34]], // 33
  [[33, 10], [28, 15], [25, 20], [21, 27], [17, 33], [13, 35]], // 34
  [[31, 10], [26, 16], [23, 21], [19, 28], [16, 34], [12, 36]], // 35
  [[30, 11], [25, 16], [22, 22], [18, 29], [14, 35], [11, 37]], // 36
  [[28, 11], [24, 17], [20, 22], [17, 30], [14, 35], [10, 37]], // 37
  [[27, 11], [22, 17], [19, 23], [15, 30], [13, 36], [10, 38]], // 38
  [[26, 12], [21, 18], [18, 23], [14, 31], [11, 37], [9, 39]], // 39
  [[24, 12], [19, 18], [16, 24], [13, 32], [10, 38], [8, 40]], // 40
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
