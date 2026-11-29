/**
 * 게임 상태와 행동.
 *
 * UI는 이 모듈이 돌려주는 state와 event만 그린다.
 * 확률 판정, 가격, 파산 방지(밑천)는 여기 밖으로 새지 않는다.
 *
 * 밑천
 * 팔 수 없는 칼을 든 채 골드가 다음 강화 비용보다 적으면 게임이 멈춘다.
 * 판매가가 0인 칸은 0단계 +0뿐이고, 그 칸의 성공은 98%다. 실패가 겹치면 골드가 비용 아래로 떨어질 수 있다.
 * 그래도 파괴 직후 골드가 0이면 그 한 번을 칠 돈이 없으므로,
 * 칼이 새로 생겼을 때(파괴, 판매, 불러오기) 모자란 밑천만 메운다.
 * 상점에서는 이 밑천을 쓸 수 없다. 메운 돈을 상점에 넣고 다시 메우는 구멍을 막기 위해서다.
 *
 * 수호 횟수
 * 최대치는 수호의 부적 레벨과 같다.
 * 파괴가 나오면 횟수를 1 소모하고 칼을 유지한다. 횟수가 0이면 정말로 부서진다.
 * 판매나 진짜 파괴로 칼을 새로 받으면 횟수는 최대치로 돌아온다.
 * 게임을 진행하는 중에 부적 레벨을 올리면, 오른 만큼만 지금 칼에 더해진다.
 */

import { STAGES, STAGE_COUNT, MAX_ENHANCE } from "./stages.js";
import { PROBABILITY_TABLE, getBaseOdds, applyAddons, rollOutcome, rollGreat, greatChance, canLeap, displayPercents, formatPercent } from "./probability.js";
import { sellPrice, enhanceCost, baseSellPrice, formatGold, formatGoldExact } from "./economy.js";
import { ADDONS, addonById, emptyAddonLevels, nextAddonCost, addonEffectText } from "./addons.js";
import { eulReul, eunNeun, iGa } from "./korean.js";

export const START_GOLD = 400;
export const SAVE_VERSION = 2;
/** 마음에 드는 칼을 넣어 두는 칸. 가득 차면 하나를 팔거나 꺼내야 한다. */
export const VAULT_LIMIT = 8;
const LOG_LIMIT = 30;

const STAT_KEYS = [
  "attempts",
  "successes",
  "fails",
  "destroys",
  "guarded",
  "evolves",
  "greats",
  "sold",
  "goldEarned",
  "goldSpent",
  "loans",
  "bestStage",
  "bestEnhance",
];

function clampInt(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function emptyStats() {
  return {
    attempts: 0,
    successes: 0,
    fails: 0,
    destroys: 0,
    guarded: 0,
    evolves: 0,
    greats: 0,
    sold: 0,
    goldEarned: 0,
    goldSpent: 0,
    loans: 0,
    bestStage: 0,
    bestEnhance: 0,
  };
}

export function createInitialState() {
  return {
    version: SAVE_VERSION,
    gold: START_GOLD,
    stage: 0,
    enhance: 0,
    charges: 0,
    addons: emptyAddonLevels(),
    stats: emptyStats(),
    log: [],
    vault: [],
    seen: blankSeen(),
    introSeen: false,
    muted: false,
    volume: 55,
    dungeonCleared: 0,
  };
}

/** 들어갈 수 있는 가장 높은 층. 1층은 항상 열려 있고, 깬 층의 다음 층까지다. */
export function maxDungeonFloor(state) {
  return clampInt(state?.dungeonCleared, 0, 999) + 1;
}

function blankSeen() {
  const seen = Array(STAGE_COUNT).fill(false);
  seen[0] = true;
  return seen;
}

function markSeen(state, stage) {
  if (!Array.isArray(state.seen) || state.seen.length !== STAGE_COUNT) state.seen = blankSeen();
  if (stage >= 0 && stage < STAGE_COUNT) state.seen[stage] = true;
}

function isKnown(state, stage) {
  if (stage < 0 || stage >= STAGE_COUNT) return false;
  if (stage === state.stage) return true;
  if (Array.isArray(state.vault) && state.vault.some((item) => item.stage === stage)) return true;
  return Boolean(state.seen?.[stage]);
}

function knownName(state, stage) {
  return isKnown(state, stage) ? STAGES[stage].name : "???";
}

function isBlankSword(stage, enhance) {
  return stage === 0 && enhance === 0;
}

function heldSword(state) {
  return { stage: state.stage, enhance: state.enhance, charges: state.charges };
}

function pushLog(state, type, message) {
  state.log.unshift({ type, message, at: Date.now() });
  if (state.log.length > LOG_LIMIT) state.log.length = LOG_LIMIT;
}

function oddsOf(state) {
  const base = getBaseOdds(state.stage, state.enhance);
  return applyAddons(base, {
    blessing: state.addons.blessing,
    stability: state.addons.stability,
  });
}

/** 팔 수 없는 칼을 팔 수 있는 칸까지 밀어 올리는 데 필요한 골드. */
export function stakeRequired(state) {
  let stage = state.stage;
  let enhance = state.enhance;
  let total = 0;
  for (let step = 0; step < STAGE_COUNT * (MAX_ENHANCE + 1); step += 1) {
    if (baseSellPrice(stage, enhance) > 0) break;
    total += enhanceCost(stage, enhance, state.addons.smith);
    if (enhance < MAX_ENHANCE) {
      enhance += 1;
    } else if (stage < STAGE_COUNT - 1) {
      stage += 1;
      enhance = 0;
    } else {
      break;
    }
  }
  return total;
}

/**
 * 새 칼을 받은 뒤 호출한다.
 * 밑천이 모자라면 그 차액만 채우고 true를 돌려준다.
 */
function ensureStake(state) {
  const need = stakeRequired(state);
  if (state.gold < need) {
    state.gold = need;
    state.stats.loans += 1;
    return true;
  }
  return false;
}

function refillCharges(state) {
  state.charges = state.addons.guard;
}

function replaceSword(state) {
  state.stage = 0;
  state.enhance = 0;
  refillCharges(state);
  return ensureStake(state);
}

function considerBest(state) {
  const best = state.stats;
  if (state.stage > best.bestStage || (state.stage === best.bestStage && state.enhance > best.bestEnhance)) {
    best.bestStage = state.stage;
    best.bestEnhance = state.enhance;
  }
}

function swordLabel(stage, enhance) {
  return `${STAGES[stage].name} +${enhance}`;
}

export function hydrate(raw) {
  const state = createInitialState();
  if (!raw || typeof raw !== "object") return state;

  state.stage = clampInt(raw.stage, 0, STAGE_COUNT - 1);
  state.enhance = clampInt(raw.enhance, 0, MAX_ENHANCE);
  state.seen = blankSeen();
  if (Array.isArray(raw.seen)) {
    raw.seen.forEach((flag, index) => {
      if (flag) markSeen(state, index);
    });
  } else {
    const best = clampInt(raw.stats && raw.stats.bestStage, 0, STAGE_COUNT - 1);
    const top = Math.max(best, state.stage);
    for (let index = 0; index <= top; index += 1) markSeen(state, index);
  }
  markSeen(state, state.stage);
  state.gold = clampInt(raw.gold, 0, Number.MAX_SAFE_INTEGER);
  // 예전 세이브에 introSeen이 없으면, 이미 망치를 든 적 있는 기록은 소개를 다시 보지 않는다.
  if (raw.introSeen == null) {
    const played = Boolean(raw.stats && raw.stats.attempts > 0) || clampInt(raw.stage, 0, STAGE_COUNT - 1) > 0 || clampInt(raw.enhance, 0, MAX_ENHANCE) > 0;
    state.introSeen = played;
  } else {
    state.introSeen = Boolean(raw.introSeen);
  }
  if (raw.volume == null) {
    state.muted = Boolean(raw.muted);
    state.volume = state.muted ? 0 : 55;
  } else {
    state.volume = clampInt(raw.volume, 0, 100);
    state.muted = state.volume === 0;
  }

  for (const addon of ADDONS) {
    const saved = raw.addons && typeof raw.addons === "object" ? raw.addons[addon.id] : 0;
    state.addons[addon.id] = clampInt(saved, 0, addon.maxLevel);
  }
  state.charges = Math.min(clampInt(raw.charges, 0, 99), state.addons.guard);
  state.vault = [];
  if (Array.isArray(raw.vault)) {
    for (const item of raw.vault) {
      if (state.vault.length >= VAULT_LIMIT) break;
      if (!item || typeof item !== "object") continue;
      const stage = clampInt(item.stage, 0, STAGE_COUNT - 1);
      const enhance = clampInt(item.enhance, 0, MAX_ENHANCE);
      if (isBlankSword(stage, enhance)) continue;
      state.vault.push({
        stage,
        enhance,
        charges: Math.min(clampInt(item.charges, 0, 99), state.addons.guard),
      });
      markSeen(state, stage);
    }
  }

  if (raw.stats && typeof raw.stats === "object") {
    for (const key of STAT_KEYS) {
      state.stats[key] = clampInt(raw.stats[key], 0, Number.MAX_SAFE_INTEGER);
    }
  }
  // 단위를 두 자리 줄이기 전 세이브다. 가진 골드도 가격과 같이 100으로 나누고 버린다.
  if (clampInt(raw.version, 0, 99) < 2) {
    state.gold = Math.floor(state.gold / 100);
    state.stats.goldEarned = Math.floor(state.stats.goldEarned / 100);
    state.stats.goldSpent = Math.floor(state.stats.goldSpent / 100);
  }
  state.dungeonCleared = clampInt(raw.dungeonCleared, 0, 999);
  state.version = SAVE_VERSION;
  state.stats.bestStage = clampInt(state.stats.bestStage, 0, STAGE_COUNT - 1);
  state.stats.bestEnhance = clampInt(state.stats.bestEnhance, 0, MAX_ENHANCE);

  if (Array.isArray(raw.log)) {
    state.log = raw.log.slice(0, LOG_LIMIT).flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      if (typeof entry.message !== "string" || typeof entry.type !== "string") return [];
      return [{
        type: entry.type.slice(0, 24),
        message: entry.message.slice(0, 200),
        at: clampInt(entry.at, 0, Number.MAX_SAFE_INTEGER),
      }];
    });
  }

  // 저장이 깨져 팔 수 없는 칼과 빈 주머니가 같이 있어도 한 번은 칠 수 있게 한다.
  const loaned = ensureStake(state);
  if (loaned) {
    pushLog(state, "loan", "빈 주머니를 채워 다시 망치를 들게 했다.");
  }
  return state;
}

export function dismissIntro(prev) {
  const state = structuredClone(prev);
  state.introSeen = true;
  return state;
}

export function setMuted(prev, muted) {
  return setVolume(prev, muted ? 0 : (prev.volume > 0 ? prev.volume : 55));
}

export function setVolume(prev, volume) {
  const state = structuredClone(prev);
  state.volume = clampInt(volume, 0, 100);
  state.muted = state.volume === 0;
  return state;
}

export function resetProgress(prev) {
  const state = createInitialState();
  state.introSeen = true;
  state.volume = clampInt(prev.volume, 0, 100);
  state.muted = state.volume === 0;
  pushLog(state, "reset", "대장간을 비우고 처음부터 다시 시작한다.");
  return state;
}

/** 소리와 첫 소개까지 포함해, 게임을 처음 켠 상태로 되돌린다. */
export function resetGame() {
  return createInitialState();
}

function fail(prev, type, message) {
  return { state: prev, event: { type, message, impact: null, ceremony: null } };
}

/**
 * 강화 한 번.
 * rng는 0 이상 1 미만을 돌려주는 함수. 테스트에서 결과를 고정할 때 갈아 끼운다.
 */
export function enhance(prev, rng = Math.random) {
  if (prev.stage === STAGE_COUNT - 1 && prev.enhance >= MAX_ENHANCE) {
    return fail(prev, "maxed", "이 칼은 이미 완성되었다.");
  }

  const cost = enhanceCost(prev.stage, prev.enhance, prev.addons.smith);
  if (prev.gold < cost) {
    return fail(prev, "broke", "골드가 부족하다.");
  }

  const state = structuredClone(prev);
  const fromStage = state.stage;
  const fromEnhance = state.enhance;
  const fromName = STAGES[fromStage].name;
  state.gold -= cost;
  state.stats.goldSpent += cost;
  state.stats.attempts += 1;

  const outcome = rollOutcome(oddsOf(state), rng);

  if (outcome === "destroy" && state.charges > 0) {
    state.charges -= 1;
    state.stats.guarded += 1;
    const left = state.charges;
    const message = `수호 · 부적이 대신 갈라졌다. 남은 수호 ${left}회`;
    pushLog(state, "guarded", message);
    return {
      state,
      event: {
        type: "guarded",
        message,
        impact: "수호",
        ceremony: {
          kicker: "수호",
          title: left > 0 ? "수호가 하나 줄었다" : "수호가 모두 깨졌다",
          sub: left > 0
            ? `부적이 대신 갈라졌다. 남은 수호 ${left}회.`
            : "부적이 모두 깨졌다. 다음 파괴는 막을 수 없다.",
        },
        charges: left,
        cost,
      },
    };
  }

  if (outcome === "destroy") {
    state.stats.destroys += 1;
    markSeen(state, fromStage);
    const loaned = replaceSword(state);
    const broken = `${eunNeun(fromName)} +${fromEnhance}에서 부서졌다`;
    const message = loaned
      ? `파괴 · ${broken}. 쇠 값을 빌려 다시 시작한다.`
      : `파괴 · ${broken}.`;
    pushLog(state, "destroy", message);
    return {
      state,
      event: {
        type: "destroy",
        message,
        impact: "파괴",
        ceremony: {
          kicker: "파괴",
          title: "칼이 부서졌다",
          sub: `${eunNeun(fromName)} 여기까지였다. 녹슨 단검부터 다시 시작한다.`,
        },
        lostName: fromName,
        cost,
        loaned,
      },
    };
  }

  if (outcome === "fail") {
    state.stats.fails += 1;
    const message = `실패 · ${swordLabel(fromStage, fromEnhance)} 유지`;
    pushLog(state, "fail", message);
    return {
      state,
      event: {
        type: "fail",
        message,
        impact: "실패",
        ceremony: null,
        cost,
      },
    };
  }

  // 성공. +5면 진화, 아니면 강화 +1.
  // 대성공은 진화에 성공한 뒤에만 굴린다. 뜨면 다음이 아니라 다다음 단계로 간다.
  if (fromEnhance >= MAX_ENHANCE) {
    const chance = canLeap(fromStage) ? greatChance(state.addons.leap) : 0;
    const leaped = rollGreat(chance, rng);
    const skippedLabel = knownName(state, fromStage + 1);
    state.stage = fromStage + (leaped ? 2 : 1);
    state.enhance = 0;
    markSeen(state, state.stage);
    state.stats.successes += 1;
    state.stats.evolves += 1;
    if (leaped) state.stats.greats += 1;
    considerBest(state);
    const born = STAGES[state.stage];
    if (leaped) {
      const message = `대성공 · ${eulReul(skippedLabel)} 건너 ${born.name}`;
      pushLog(state, "great", message);
      return {
        state,
        event: {
          type: "great",
          message,
          impact: "대성공",
          ceremony: {
            kicker: "대성공",
            title: born.name,
            sub: `${eulReul(skippedLabel)} 건너뛰고, ${iGa(born.name)} 깨어났다. ${born.epithet}.`,
          },
          fromStage,
          toStage: state.stage,
          cost,
        },
      };
    }
    markSeen(state, state.stage);
    const message = `진화 · ${born.name}`;
    pushLog(state, "evolve", message);
    return {
      state,
      event: {
        type: "evolve",
        message,
        impact: "진화",
        ceremony: {
          kicker: "진화",
          title: born.name,
          sub: `${iGa(born.name)} 깨어났다. ${born.epithet}.`,
        },
        fromStage,
        toStage: state.stage,
        cost,
      },
    };
  }

  state.enhance = fromEnhance + 1;
  state.stats.successes += 1;
  considerBest(state);
  const message = `성공 · ${swordLabel(state.stage, state.enhance)}`;
  pushLog(state, "success", message);
  return {
    state,
    event: {
      type: "success",
      message,
      impact: "성공",
      ceremony: null,
      enhance: state.enhance,
      cost,
    },
  };
}

export function sell(prev) {
  const price = sellPrice(prev.stage, prev.enhance, prev.addons.merchant);
  if (price <= 0) {
    return fail(prev, "unsellable", "아직 값을 매길 수 없는 칼이다.");
  }

  const state = structuredClone(prev);
  const sold = swordLabel(prev.stage, prev.enhance);
  markSeen(state, prev.stage);
  state.gold += price;
  state.stats.goldEarned += price;
  state.stats.sold += 1;
  const loaned = replaceSword(state);
  const message = `판매 · ${sold} · ${formatGold(price)}`;
  pushLog(state, "sell", message);
  if (loaned) pushLog(state, "loan", "판매 대금이 밑천에 못 미쳐 차액을 채웠다.");
  return {
    state,
    event: {
      type: "sell",
      message,
      impact: null,
      ceremony: null,
      price,
      sold,
    },
  };
}

export function buyAddon(prev, addonId) {
  const addon = addonById(addonId);
  if (!addon) return fail(prev, "unknown", "없는 각인이다.");
  const level = prev.addons[addon.id];
  const cost = nextAddonCost(addon, level);
  if (cost == null) return fail(prev, "maxed-addon", `${addon.name}은 이미 끝까지 새겨져 있다.`);
  if (prev.gold < cost) return fail(prev, "broke", "골드가 부족하다.");

  const reserve = stakeRequired(prev);
  if (prev.gold - cost < reserve) {
    return fail(prev, "reserve", "강화 밑천은 상점에 쓸 수 없다.");
  }

  const state = structuredClone(prev);
  state.gold -= cost;
  state.stats.goldSpent += cost;
  state.addons[addon.id] = level + 1;

  // 부적은 '지금 이 칼'에도 새 횟수를 더한다. 최대치만 올리고 횟수를 비워 두지 않는다.
  if (addon.id === "guard") {
    state.charges = Math.min(state.addons.guard, state.charges + 1);
  }

  const message = `각인 · ${addon.name} ${state.addons[addon.id]}레벨`;
  pushLog(state, "buy", message);
  return {
    state,
    event: {
      type: "buy",
      message,
      impact: null,
      ceremony: null,
      addonId: addon.id,
      level: state.addons[addon.id],
      cost,
    },
  };
}

/**
 * 지금 칼을 보관하고 녹슨 단검으로 손을 비운다.
 * 수호 횟수는 그 칼에 붙어 보관된다. 새 단검은 부적 최대치로 시작한다.
 */
export function storeSword(prev) {
  if (isBlankSword(prev.stage, prev.enhance)) {
    return fail(prev, "blank", "녹슨 단검은 보관하지 않는다. 한 번은 벼린 뒤에 넣어라.");
  }
  if (prev.vault.length >= VAULT_LIMIT) {
    return fail(prev, "full", "보관함이 가득 찼다. 하나를 꺼내거나 팔아라.");
  }

  const state = structuredClone(prev);
  const kept = swordLabel(state.stage, state.enhance);
  markSeen(state, state.stage);
  state.vault.push(heldSword(state));
  const loaned = replaceSword(state);
  const message = loaned
    ? `보관 · ${kept}. 밑천을 채워 녹슨 단검으로 다시 시작한다.`
    : `보관 · ${kept}. 손은 녹슨 단검으로 돌아갔다.`;
  pushLog(state, "store", message);
  return {
    state,
    event: { type: "store", message, impact: null, ceremony: null, kept },
  };
}

/**
 * 보관함의 칼을 손으로 올린다.
 * 지금 칼이 녹슨 단검 +0이 아니면 그 자리에 넣어서 바꾼다.
 */
export function takeSword(prev, index) {
  const slot = clampInt(index, 0, VAULT_LIMIT);
  const item = prev.vault[slot];
  if (!item) return fail(prev, "empty", "그 칸은 비어 있다.");

  const state = structuredClone(prev);
  const picked = state.vault[slot];
  const swapped = !isBlankSword(state.stage, state.enhance);
  if (swapped) state.vault[slot] = heldSword(state);
  else state.vault.splice(slot, 1);

  state.stage = picked.stage;
  state.enhance = picked.enhance;
  state.charges = Math.min(picked.charges, state.addons.guard);
  markSeen(state, state.stage);
  considerBest(state);
  const name = swordLabel(state.stage, state.enhance);
  const message = swapped
    ? `꺼냄 · ${name}. 들고 있던 칼은 그 자리에 넣었다.`
    : `꺼냄 · ${name}`;
  pushLog(state, "take", message);
  return {
    state,
    event: { type: "take", message, impact: null, ceremony: null, name },
  };
}

/** 보관함의 칼을 팔아 칸을 비운다. 지금 들고 있는 칼은 그대로다. */
export function sellStored(prev, index) {
  const slot = clampInt(index, 0, VAULT_LIMIT);
  const item = prev.vault[slot];
  if (!item) return fail(prev, "empty", "그 칸은 비어 있다.");
  const price = sellPrice(item.stage, item.enhance, prev.addons.merchant);
  if (price <= 0) return fail(prev, "unsellable", "값을 매길 수 없는 칼이다.");

  const state = structuredClone(prev);
  const sold = swordLabel(item.stage, item.enhance);
  markSeen(state, item.stage);
  state.vault.splice(slot, 1);
  state.gold += price;
  state.stats.goldEarned += price;
  state.stats.sold += 1;
  const message = `보관 판매 · ${sold} · ${formatGold(price)}`;
  pushLog(state, "sell", message);
  return {
    state,
    event: { type: "sell-stored", message, impact: null, ceremony: null, price, sold },
  };
}

function dangerText(destroy) {
  if (destroy >= 0.25) return "파괴가 가깝다. 판매를 먼저 헤아려라.";
  if (destroy >= 0.1) return "금이 가기 시작했다.";
  if (destroy > 0) return "아주 가끔, 금이 간다.";
  return "이 구간에서는 부서지지 않는다.";
}

export function getView(state) {
  const stageInfo = STAGES[state.stage];
  const isMaxed = state.stage === STAGE_COUNT - 1 && state.enhance >= MAX_ENHANCE;
  const cost = isMaxed ? 0 : enhanceCost(state.stage, state.enhance, state.addons.smith);
  const price = sellPrice(state.stage, state.enhance, state.addons.merchant);
  const canAfford = !isMaxed && state.gold >= cost;
  const canSell = price > 0;
  const odds = isMaxed ? { success: 0, fail: 0, destroy: 0 } : oddsOf(state);
  const shown = displayPercents(odds);
  const reserve = stakeRequired(state);

  const leapReady = !isMaxed && state.enhance >= MAX_ENHANCE && canLeap(state.stage);
  const leapRate = leapReady ? greatChance(state.addons.leap) : 0;
  let nextLabel = "이 칼은 완성되었다.";
  if (!isMaxed && state.enhance >= MAX_ENHANCE) {
    const nextName = knownName(state, state.stage + 1);
    const leapName = canLeap(state.stage) ? knownName(state, state.stage + 2) : "";
    nextLabel = leapRate > 0
      ? `성공하면 ${nextName}. 대성공이면 ${leapName}`
      : `성공하면 진화 · ${nextName} +0`;
  } else if (!isMaxed) {
    nextLabel = `성공하면 ${stageInfo.name} +${state.enhance + 1}`;
  }
  const greatText = !leapReady
    ? ""
    : leapRate > 0
      ? `대성공 ${formatPercent(leapRate * 100)} · 진화에 성공하면 ${knownName(state, state.stage + 2)} +0`
      : "대성공 없음 · 도약의 룬을 새기면 한 단계를 건너뛴다";

  let note = "";
  if (isMaxed) note = "이 이상의 강화는 없다. 팔거나, 보관함에 두라.";
  else if (!canAfford && canSell) note = "골드가 부족하다. 이 칼을 팔면 다시 시도할 밑천이 생긴다.";
  else if (!canAfford) note = "골드가 부족하다.";
  else if (!canSell) note = "아직 값을 매길 수 없는 칼이다. 한 번은 더 벼려야 한다.";
  else note = `지금 팔면 ${formatGold(price)}`;

  const best = STAGES[state.stats.bestStage];

  return {
    stage: state.stage,
    enhance: state.enhance,
    stageCount: STAGE_COUNT,
    maxEnhance: MAX_ENHANCE,
    name: stageInfo.name,
    short: stageInfo.short,
    epithet: stageInfo.epithet,
    lore: stageInfo.lore,
    variant: stageInfo.variant,
    aura: stageInfo.aura,
    particle: stageInfo.particle,
    accent: stageInfo.accent,
    accentDeep: stageInfo.accentDeep,
    gold: state.gold,
    goldText: formatGold(state.gold),
    goldExact: formatGoldExact(state.gold),
    cost,
    costText: formatGold(cost),
    costExact: formatGoldExact(cost),
    price,
    priceText: formatGold(price),
    priceExact: formatGoldExact(price),
    canEnhance: canAfford,
    canSell,
    needsConfirm: canSell && state.stage >= 2,
    isMaxed,
    enhanceLabel: isMaxed ? "완성" : canAfford ? "강화하기" : "골드 부족",
    sellLabel: canSell ? "판매하기" : "판매 불가",
    note,
    nextLabel,
    showGreat: leapReady,
    greatText,
    odds,
    shown,
    successText: formatPercent(shown.success),
    failText: formatPercent(shown.fail),
    destroyText: formatPercent(shown.destroy),
    dangerText: isMaxed ? "더 두드릴 곳이 없다." : dangerText(odds.destroy),
    charges: state.charges,
    maxCharges: state.addons.guard,
    reserve,
    addons: ADDONS.map((addon) => {
      const level = state.addons[addon.id];
      const nextCost = nextAddonCost(addon, level);
      const maxed = nextCost == null;
      const canBuy = !maxed && state.gold >= nextCost && state.gold - nextCost >= reserve;
      let buyLabel = "새기기";
      if (maxed) buyLabel = "최대";
      else if (state.gold < nextCost) buyLabel = "골드 부족";
      else if (!canBuy) buyLabel = "밑천 유지";
      return {
        id: addon.id,
        name: addon.name,
        flavor: addon.flavor,
        detail: addon.detail,
        level,
        maxLevel: addon.maxLevel,
        effectText: addonEffectText(addon.id, level),
        nextText: maxed ? "더 새길 자리가 없다." : `다음 · ${addonEffectText(addon.id, level + 1)}`,
        cost: nextCost,
        costText: maxed ? "—" : formatGold(nextCost),
        costExact: maxed ? "" : formatGoldExact(nextCost),
        canBuy,
        maxed,
        buyLabel,
      };
    }),
    canStore: !isBlankSword(state.stage, state.enhance) && state.vault.length < VAULT_LIMIT,
    storeLabel: isBlankSword(state.stage, state.enhance)
      ? "단검은 보관 안 함"
      : state.vault.length >= VAULT_LIMIT
        ? "보관함 가득 참"
        : "이 칼 보관",
    vaultCount: state.vault.length,
    vaultLimit: VAULT_LIMIT,
    vault: state.vault.map((item, index) => {
      const info = STAGES[item.stage];
      const storedPrice = sellPrice(item.stage, item.enhance, state.addons.merchant);
      return {
        index,
        stage: item.stage,
        enhance: item.enhance,
        name: info.name,
        label: `${info.name} +${item.enhance}`,
        stageLabel: `${item.stage + 1}단계`,
        charges: item.charges,
        price: storedPrice,
        priceText: storedPrice > 0 ? formatGold(storedPrice) : "값 없음",
        priceExact: storedPrice > 0 ? formatGoldExact(storedPrice) : "",
        canSell: storedPrice > 0,
      };
    }),
    codex: STAGES.map((entry, index) => {
      const known = isKnown(state, index);
      return {
        index,
        known,
        name: known ? entry.name : "???",
        epithet: known ? entry.epithet : "아직 이 칼은 깨어 본 적이 없다.",
        stageLabel: `${index + 1}단계`,
      };
    }),
    knownCount: STAGES.filter((_, index) => isKnown(state, index)).length,
    stats: state.stats,
    bestLabel: `${best.name} +${state.stats.bestEnhance}`,
    log: state.log,
    introSeen: state.introSeen,
    muted: state.muted,
    volume: state.volume,
    stageLabel: `${state.stage + 1}단계 / ${STAGE_COUNT}단계`,
    watermark: String(state.stage + 1).padStart(2, "0"),
  };
}

/** 확률표 모달용. modified면 지금 각인(축복, 안정)을 모든 칸에 반영한다. 수호는 판정 뒤의 막기라 표가 바뀌지 않는다. */
export function getProbabilitySheet(state, modified) {
  const levels = {
    blessing: modified ? state.addons.blessing : 0,
    stability: modified ? state.addons.stability : 0,
  };
  return PROBABILITY_TABLE.map((row, stage) => row.map((_, enhance) => {
    const base = getBaseOdds(stage, enhance);
    const odds = applyAddons(base, levels);
    const shown = displayPercents(odds);
    return {
      success: formatPercent(shown.success),
      destroy: formatPercent(shown.destroy),
      current: stage === state.stage && enhance === state.enhance,
    };
  }));
}

export function formatLogTime(timestamp) {
  if (!timestamp) return "";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(timestamp));
}
