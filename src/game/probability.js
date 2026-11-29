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
  [[100, 0], [96, 0], [90, 0], [78, 1], [64, 4], [50, 7]], // 1
  [[98, 0], [94, 0], [88, 1], [76, 2], [63, 5], [49, 8]], // 2
  [[96, 1], [92, 1], [86, 1], [75, 3], [61, 6], [48, 9]], // 3
  [[95, 1], [90, 1], [85, 2], [73, 3], [60, 7], [47, 10]], // 4
  [[93, 1], [89, 2], [83, 2], [72, 4], [59, 7], [46, 10]], // 5
  [[91, 2], [87, 2], [81, 3], [70, 5], [57, 8], [45, 11]], // 6
  [[89, 2], [85, 3], [79, 4], [68, 6], [56, 9], [44, 12]], // 7
  [[87, 2], [83, 3], [77, 4], [67, 7], [55, 10], [43, 13]], // 8
  [[86, 2], [81, 4], [76, 5], [65, 7], [54, 11], [42, 14]], // 9
  [[84, 3], [79, 4], [74, 6], [64, 8], [52, 12], [41, 15]], // 10
  [[82, 3], [78, 5], [72, 6], [62, 9], [51, 13], [40, 15]], // 11
  [[80, 3], [76, 5], [70, 7], [61, 10], [50, 14], [39, 16]], // 12
  [[78, 4], [74, 6], [68, 7], [59, 11], [48, 14], [38, 17]], // 13
  [[77, 4], [72, 6], [67, 8], [57, 11], [47, 15], [37, 18]], // 14
  [[75, 4], [70, 6], [65, 9], [56, 12], [46, 16], [36, 19]], // 15
  [[73, 5], [68, 7], [63, 9], [54, 13], [44, 17], [35, 20]], // 16
  [[71, 5], [66, 7], [61, 10], [53, 14], [43, 18], [34, 21]], // 17
  [[69, 5], [65, 8], [59, 10], [51, 15], [42, 19], [33, 21]], // 18
  [[68, 6], [63, 8], [58, 11], [49, 15], [40, 20], [32, 22]], // 19
  [[66, 6], [61, 9], [56, 12], [48, 16], [39, 21], [31, 23]], // 20
  [[64, 6], [59, 9], [54, 12], [46, 17], [38, 21], [29, 24]], // 21
  [[62, 6], [57, 10], [52, 13], [45, 18], [37, 22], [28, 25]], // 22
  [[61, 7], [55, 10], [51, 14], [43, 18], [35, 23], [27, 26]], // 23
  [[59, 7], [54, 11], [49, 14], [41, 19], [34, 24], [26, 26]], // 24
  [[57, 7], [52, 11], [47, 15], [40, 20], [33, 25], [25, 27]], // 25
  [[55, 8], [50, 12], [45, 15], [38, 21], [31, 26], [24, 28]], // 26
  [[53, 8], [48, 12], [43, 16], [37, 22], [30, 27], [23, 29]], // 27
  [[52, 8], [46, 12], [42, 17], [35, 22], [29, 28], [22, 30]], // 28
  [[50, 9], [44, 13], [40, 17], [33, 23], [27, 28], [21, 31]], // 29
  [[48, 9], [42, 13], [38, 18], [32, 24], [26, 29], [20, 32]], // 30
  [[46, 9], [41, 14], [36, 18], [30, 25], [25, 30], [19, 32]], // 31
  [[44, 10], [39, 14], [34, 19], [29, 26], [23, 31], [18, 33]], // 32
  [[43, 10], [37, 15], [33, 20], [27, 26], [22, 32], [17, 34]], // 33
  [[41, 10], [35, 15], [31, 20], [26, 27], [21, 33], [16, 35]], // 34
  [[39, 10], [33, 16], [29, 21], [24, 28], [20, 34], [15, 36]], // 35
  [[37, 11], [31, 16], [27, 22], [22, 29], [18, 35], [14, 37]], // 36
  [[35, 11], [30, 17], [25, 22], [21, 30], [17, 35], [13, 37]], // 37
  [[34, 11], [28, 17], [24, 23], [19, 30], [16, 36], [12, 38]], // 38
  [[32, 12], [26, 18], [22, 23], [18, 31], [14, 37], [11, 39]], // 39
  [[30, 12], [24, 18], [20, 24], [16, 32], [13, 38], [10, 40]], // 40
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
