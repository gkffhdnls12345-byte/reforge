/**
 * 영구 애드온.
 *
 * 레벨은 칼이 아니라 대장간에 남는다. 판매와 파괴로 칼이 사라져도 유지된다.
 * 비용 배열의 길이가 최대 레벨이고, costs[0]이 0→1, costs[1]이 1→2의 가격이다.
 * 레벨이 오를수록 비싸지게 손으로 적었다. 배율 공식으로 올리면
 * 초반 가격과 후반 가격을 동시에 맞추기 어렵다.
 *
 * 효과 수치는 probability.js / economy.js의 상수를 그대로 읽어
 * 설명 문구와 실제 계산이 어긋나지 않게 한다.
 */

import { BLESSING_PER_LEVEL, GREAT_PER_LEVEL, STABILITY_PER_LEVEL } from "./probability.js";
import { MERCHANT_BONUS_PER_LEVEL, SMITH_DISCOUNT_PER_LEVEL } from "./economy.js";

export const ADDONS = [
  {
    id: "guard",
    name: "수호의 부적",
    flavor: "파괴가 확정되던 순간, 부적이 대신 갈라진다.",
    detail: "칼을 새로 받을 때마다 횟수가 최대치로 돌아온다. 강화 중에 부적을 사면 늘어난 횟수만큼 바로 채워진다.",
    maxLevel: 5,
    costs: [4000, 18000, 72000, 280000, 1100000],
  },
  {
    id: "stability",
    name: "안정 룬",
    flavor: "망치질이 과해도 검신이 덜 갈라진다.",
    detail: `파괴 확률이 레벨마다 ${(STABILITY_PER_LEVEL * 100).toLocaleString("ko-KR")}% 줄어든다. 줄어든 몫은 실패가 된다.`,
    maxLevel: 8,
    costs: [3200, 12000, 40000, 120000, 360000, 1000000, 2800000, 8000000],
  },
  {
    id: "blessing",
    name: "축복의 룬",
    flavor: "날이 서는 쪽으로 운이 기운다.",
    detail: `성공 확률이 레벨마다 ${BLESSING_PER_LEVEL * 100}% 오른다. 실패에서 먼저 가져오고, 실패가 없으면 파괴에서 가져온다.`,
    maxLevel: 8,
    costs: [3000, 11000, 36000, 110000, 320000, 900000, 2600000, 7200000],
  },
  {
    id: "merchant",
    name: "상인의 계약",
    flavor: "같은 칼이라도 값을 더 받아 낸다.",
    detail: `판매 가격이 레벨마다 ${MERCHANT_BONUS_PER_LEVEL * 100}% 오른다. 값이 없는 시작 칼에는 적용되지 않는다.`,
    maxLevel: 10,
    costs: [2800, 10000, 32000, 100000, 280000, 800000, 2200000, 6000000, 16000000, 42000000],
  },
  {
    id: "leap",
    name: "도약의 룬",
    flavor: "진화의 불꽃이 한 단계를 집어삼킨다.",
    detail: `+5에서 진화에 성공했을 때만 대성공을 굴린다. 레벨마다 ${GREAT_PER_LEVEL * 100}%. 대성공이면 다음 단계가 아니라 그다음 단계의 +0으로 간다. 건너뛸 단계가 없으면 나오지 않는다.`,
    maxLevel: 8,
    costs: [10000, 36000, 120000, 360000, 1100000, 3200000, 9000000, 25000000],
  },
  {
    id: "smith",
    name: "대장장이의 은혜",
    flavor: "모루가 손을 기억해 비용이 내려간다.",
    detail: `강화 비용이 레벨마다 ${SMITH_DISCOUNT_PER_LEVEL * 100}% 내려간다. 비용은 1골드 아래로 떨어지지 않는다.`,
    maxLevel: 8,
    costs: [4000, 14000, 48000, 150000, 440000, 1300000, 3800000, 11000000],
  },
];

export function addonById(id) {
  return ADDONS.find((addon) => addon.id === id) ?? null;
}

export function emptyAddonLevels() {
  return Object.fromEntries(ADDONS.map((addon) => [addon.id, 0]));
}

/** 다음 레벨의 가격. 만렙이면 null. */
export function nextAddonCost(addon, level) {
  if (level >= addon.maxLevel) return null;
  return addon.costs[level];
}

function percentLabel(rate) {
  const value = Math.round(rate * 1000) / 10;
  if (Number.isInteger(value)) return `${value}%`;
  return `${value.toFixed(1)}%`;
}

/** 카드에 찍는 현재 효과 한 줄. */
export function addonEffectText(id, level) {
  switch (id) {
    case "guard":
      return level <= 0 ? "파괴를 막지 못함" : `최대 ${level}회 수호`;
    case "stability":
      return level <= 0 ? "파괴 확률 감소 없음" : `파괴 확률 -${percentLabel(STABILITY_PER_LEVEL * level)}`;
    case "blessing":
      return level <= 0 ? "성공 확률 증가 없음" : `성공 확률 +${percentLabel(BLESSING_PER_LEVEL * level)}`;
    case "leap":
      return level <= 0 ? "대성공 없음" : `대성공 ${percentLabel(GREAT_PER_LEVEL * level)}`;
    case "merchant":
      return level <= 0 ? "판매 가격 증가 없음" : `판매 가격 +${percentLabel(MERCHANT_BONUS_PER_LEVEL * level)}`;
    case "smith":
      return level <= 0 ? "강화 비용 감소 없음" : `강화 비용 -${percentLabel(SMITH_DISCOUNT_PER_LEVEL * level)}`;
    default:
      return "";
  }
}

export function assertAddonTables() {
  const ids = new Set();
  for (const addon of ADDONS) {
    if (ids.has(addon.id)) throw new Error(`애드온 아이디가 중복되었습니다: ${addon.id}`);
    ids.add(addon.id);
    if (addon.costs.length !== addon.maxLevel) {
      throw new Error(`${addon.name}의 비용 칸 수가 최대 레벨과 다릅니다.`);
    }
    for (let i = 0; i < addon.costs.length; i += 1) {
      if (!(addon.costs[i] > 0)) throw new Error(`${addon.name} 비용이 비어 있습니다.`);
      if (i > 0 && addon.costs[i] <= addon.costs[i - 1]) {
        throw new Error(`${addon.name} 비용이 레벨에 따라 오르지 않습니다.`);
      }
    }
  }
}
