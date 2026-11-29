/**
 * 화면과 입력.
 * 판정은 game.js가 끝내고, 여기서는 그 결과를 칼, 숫자, 연출로 옮긴다.
 * 강화 연출이 끝나기 전에는 다음 망치질을 받지 않는다.
 */

import { formatGold } from "../game/economy.js";
import { eulReul } from "../game/korean.js";
import {
  START_GOLD,
  buyAddon,
  dismissIntro,
  enhance,
  formatLogTime,
  getView,
  hydrate,
  maxDungeonFloor,
  resetGame,
  resetProgress,
  sell,
  sellStored,
  setVolume,
  storeSword,
  takeSword,
} from "../game/game.js";
import { createSwordView, paintSword } from "./sword-view.js";
import { createParticles } from "./particles.js";
import { createAudio } from "./audio.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const $ = (id) => document.getElementById(id);

const els = {
  boot: $("boot"),
  app: $("app"),
  lifetime: $("lifetime"),
  gold: $("gold"),
  plaque: $("plaque"),
  settings: $("settings"),
  settingsOpen: $("settings-open"),
  settingsClose: $("settings-close"),
  soundNote: $("sound-note"),
  volume: $("volume"),
  volumeRead: $("volume-read"),
  reset: $("reset"),
  resetGame: $("reset-game"),
  shopSell: $("shop-sell"),
  greatFx: $("great-fx"),
  watermark: $("watermark"),
  lore: $("lore"),
  stageLabel: $("stage-label"),
  nameText: $("name-text"),
  plus: $("plus"),
  epithet: $("epithet"),
  pips: $("pips"),
  next: $("next"),
  greatLine: $("great-line"),
  odds: $("odds"),
  oddSuccess: $("odd-success"),
  oddFail: $("odd-fail"),
  oddDestroy: $("odd-destroy"),
  bar: $("bar"),
  barS: $("bar-s"),
  barF: $("bar-f"),
  barD: $("bar-d"),
  danger: $("danger"),
  enhance: $("enhance"),
  enhanceCost: $("enhance-cost"),
  sell: $("sell"),
  sellPrice: $("sell-price"),
  note: $("note"),
  guard: $("guard-line"),
  log: $("log"),
  addons: $("addons"),
  forge: $("forge"),
  lobby: $("lobby"),
  lobbyStage: $("lobby-stage"),
  lobbyHint: $("lobby-hint"),
  hero: $("hero"),
  leave: $("leave"),
  floorGate: $("floor-gate"),
  gateFloorDown: $("gate-floor-down"),
  gateFloorUp: $("gate-floor-up"),
  gateFloorLabel: $("gate-floor-label"),
  gateFloorNote: $("gate-floor-note"),
  dungeon: $("dungeon"),
  dungeonTitle: $("dungeon-title"),
  dungeonLead: $("dungeon-lead"),
  dungeonClose: $("dungeon-close"),
  dungeonSword: $("dungeon-sword"),
  floorDown: $("floor-down"),
  floorUp: $("floor-up"),
  floorLabel: $("floor-label"),
  floorNote: $("floor-note"),
  shop: $("shop"),
  shopClose: $("shop-close"),
  tabAddon: $("tab-addon"),
  tabItem: $("tab-item"),
  shopAddon: $("shop-addon"),
  shopItem: $("shop-item"),
  vault: $("vault"),
  vaultOpen: $("vault-open"),
  vaultCount: $("vault-count"),
  vaultClose: $("vault-close"),
  vaultNow: $("vault-now"),
  vaultList: $("vault-list"),
  vaultLead: $("vault-lead"),
  inspect: $("inspect"),
  inspectSword: $("inspect-sword"),
  inspectName: $("inspect-name"),
  inspectMark: $("inspect-mark"),
  codex: $("codex"),
  codexOpen: $("codex-open"),
  codexCount: $("codex-count"),
  codexClose: $("codex-close"),
  codexList: $("codex-list"),
  codexLead: $("codex-lead"),
  flash: $("flash"),
  live: $("live"),
  impact: $("impact"),
  impactWord: $("impact-word"),
  cracks: $("cracks"),
  ceremony: $("ceremony"),
  ceremonyKicker: $("ceremony-kicker"),
  ceremonyTitle: $("ceremony-title"),
  ceremonySub: $("ceremony-sub"),
  modal: $("modal"),
  modalTitle: $("modal-title"),
  modalBody: $("modal-body"),
  modalCancel: $("modal-cancel"),
  modalOk: $("modal-ok"),
  intro: $("intro"),
  introTitle: $("intro-title"),
  introStart: $("intro-start"),
};

let state;
let audio;
let sword;
let dungeonSword;
let particles;
let home = "lobby";
const keys = { left: false, right: false, up: false, down: false };
const hero = { x: 0, y: 0, vy: 0, placed: false };
let selectedFloor = 1;
let busy = false;
let playToken = 0;
let skipHold = null;
let modalHandler = null;
let shopTab = "addon";

function pace(ms) {
  return reduceMotion ? Math.min(140, ms) : ms;
}

function hold(ms) {
  return new Promise((resolve) => {
    const token = playToken;
    const timer = window.setTimeout(() => {
      skipHold = null;
      resolve(token === playToken);
    }, pace(ms));
    skipHold = () => {
      window.clearTimeout(timer);
      skipHold = null;
      resolve(false);
    };
  });
}

function loadRaw() {
  try {
    if (window.forgeAPI) return window.forgeAPI.load();
    const raw = localStorage.getItem("blade-forge");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persist() {
  try {
    if (window.forgeAPI) window.forgeAPI.write(state);
    else localStorage.setItem("blade-forge", JSON.stringify(state));
  } catch (error) {
    console.error(error);
  }
}

function render() {
  const view = getView(state);
  document.body.style.setProperty("--accent", view.accent);
  document.body.style.setProperty("--accent-deep", view.accentDeep);

  sword.set(view);
  particles.setTheme(view);

  syncFloorUi();
  els.watermark.textContent = view.watermark;
  els.lore.textContent = view.lore;
  els.stageLabel.textContent = view.stageLabel;
  els.nameText.textContent = view.name;
  els.plus.textContent = `+${view.enhance}`;
  els.epithet.textContent = view.epithet;
  els.next.textContent = view.nextLabel;
  els.greatLine.hidden = !view.showGreat;
  els.greatLine.textContent = view.greatText;
  els.note.textContent = view.note;
  els.danger.textContent = view.dangerText;
  els.danger.classList.toggle("is-hot", !view.isMaxed && view.odds.destroy >= 0.2);
  els.gold.textContent = view.goldText;
  els.gold.title = view.goldExact;
  els.plaque.title = view.goldExact;
  els.lifetime.textContent = `최고 ${view.bestLabel}  ·  시도 ${view.stats.attempts.toLocaleString("ko-KR")}  ·  파괴 ${view.stats.destroys.toLocaleString("ko-KR")}`;
  els.volume.value = String(view.volume);
  els.volumeRead.textContent = String(view.volume);
  els.soundNote.textContent = view.volume === 0
    ? "지금은 조용하다. 막대를 올리면 망치 소리가 돌아온다."
    : `소리 크기 ${view.volume}. 강화할 때 작은 쇳소리가 난다.`;
  els.live.textContent = view.log[0]?.message ?? "";

  els.pips.innerHTML = Array.from({ length: view.maxEnhance }, (_, index) => (
    `<i class="${index < view.enhance ? "on" : ""}"></i>`
  )).join("");

  els.odds.hidden = view.isMaxed;
  els.bar.hidden = view.isMaxed;
  if (!view.isMaxed) {
    els.oddSuccess.textContent = view.successText;
    els.oddFail.textContent = view.failText;
    els.oddDestroy.textContent = view.destroyText;
    els.barS.style.width = `${view.shown.success}%`;
    els.barF.style.width = `${view.shown.fail}%`;
    els.barD.style.width = `${view.shown.destroy}%`;
  }

  const enhanceStrong = els.enhance.querySelector("strong");
  enhanceStrong.textContent = view.enhanceLabel;
  els.enhanceCost.textContent = view.isMaxed ? "더 벼릴 수 없다" : view.costText;
  els.enhance.title = view.isMaxed ? "" : view.costExact;
  els.sell.querySelector("strong").textContent = "상점";
  els.sellPrice.textContent = view.canSell ? view.priceText : "거래";
  els.sell.title = view.canSell ? view.priceExact : "";

  if (view.maxCharges <= 0) {
    els.guard.textContent = "수호의 부적 없음. 파괴를 막을 수 없다.";
    els.guard.classList.remove("is-empty");
  } else if (view.charges <= 0) {
    els.guard.textContent = `수호 0 / ${view.maxCharges} · 부적이 모두 깨졌다. 칼을 새로 받으면 회복된다.`;
    els.guard.classList.add("is-empty");
  } else {
    els.guard.textContent = `수호 ${view.charges} / ${view.maxCharges} · 다음 파괴를 막아 준다.`;
    els.guard.classList.remove("is-empty");
  }

  els.shopSell.innerHTML = `
    <p class="eyebrow">판매</p>
    <h3>${escapeHtml(view.name)} +${view.enhance}</h3>
    <p class="shop-price">${view.canSell ? view.priceText : "아직 값을 매길 수 없다"}</p>
    <div class="sell-actions">
      <button type="button" data-sell ${view.canSell && !busy ? "" : "disabled"}>${view.canSell ? "판매하기" : "판매 불가"}</button>
    </div>
    <div class="sell-offer" aria-hidden="true"><div class="offer-blade" data-offer></div></div>
  `;

  els.log.innerHTML = view.log.length
    ? view.log.map((entry) => (
      `<li data-type="${entry.type}"><time>${formatLogTime(entry.at)}</time><span>${escapeHtml(entry.message)}</span></li>`
    )).join("")
    : `<li class="empty">아직 망치질이 없다.</li>`;

  els.vaultCount.textContent = `${view.vaultCount} / ${view.vaultLimit}`;
  els.codexCount.textContent = `${view.knownCount} / ${view.stageCount}`;
  els.vaultLead.textContent = `벽에 걸어 둔 칼은 강화해도 부서지지 않는다. ${view.vaultCount} / ${view.vaultLimit}`;
  els.codexLead.textContent = `손에 쥐어 본 칼 ${view.knownCount} / ${view.stageCount}`;
  els.vaultNow.innerHTML = `
    <button type="button" class="held-stage look" data-stage="${view.stage}" data-enhance="${view.enhance}" data-label="${escapeHtml(view.name)} +${view.enhance}" aria-label="지금 든 칼 크게 보기">
      <div class="lie-frame"><div class="lie-blade" data-held></div></div>
    </button>
    <div class="held-copy">
      <p class="eyebrow">지금 든 칼</p>
      <h3>${escapeHtml(view.name)} +${view.enhance}</h3>
      <p>걸면 이 칼은 벽에 남고, 손은 녹슨 단검으로 돌아간다.</p>
      <button type="button" class="store" data-store ${view.canStore && !busy ? "" : "disabled"}>${view.storeLabel}</button>
    </div>
  `;
  const pegs = view.vault.map((item) => `
    <article class="peg">
      <div class="hook"></div>
      <button type="button" class="look" data-stage="${item.stage}" data-enhance="${item.enhance}" data-label="${escapeHtml(item.label)}" aria-label="${escapeHtml(item.label)} 크게 보기">
        <div class="hung" data-stage="${item.stage}" data-enhance="${item.enhance}"></div>
      </button>
      <h3>${escapeHtml(item.label)}</h3>
      <p>${item.stageLabel} · 수호 ${item.charges}</p>
      <p class="price">${item.priceText}</p>
      <div class="kept-actions">
        <button type="button" data-take="${item.index}" ${busy ? "disabled" : ""}>꺼내기</button>
        <button type="button" data-sell-stored="${item.index}" ${item.canSell && !busy ? "" : "disabled"}>판매</button>
      </div>
    </article>
  `);
  while (pegs.length < view.vaultLimit) {
    pegs.push(`<article class="peg empty"><div class="hook"></div><div class="ghost"></div><p>빈 못</p></article>`);
  }
  els.vaultList.innerHTML = pegs.join("");
  paintSword(els.vaultNow.querySelector("[data-held]"), view.stage, view.enhance);
  paintSword(els.shopSell.querySelector("[data-offer]"), view.stage, view.enhance);
  els.vaultList.querySelectorAll(".hung").forEach((node) => {
    paintSword(node, Number(node.dataset.stage), Number(node.dataset.enhance));
  });
  if (!els.codex.hidden) paintCodex(view);

  els.addons.innerHTML = view.addons.map((addon) => `
    <article class="addon" data-maxed="${addon.maxed}">
      <header>
        <h3>${addon.name}</h3>
        <span class="lv">${addon.level} / ${addon.maxLevel}</span>
      </header>
      <div class="dots">${dotRow(addon.level, addon.maxLevel)}</div>
      <p class="flavor">${addon.flavor}</p>
      <p class="effect">${addon.effectText}</p>
      <p class="next-line">${addon.nextText}</p>
      <button type="button" data-addon="${addon.id}" ${addon.canBuy && !busy ? "" : "disabled"} title="${addon.costExact}">
        ${addon.maxed ? "최대" : `${addon.buyLabel} · ${addon.costText}`}
      </button>
    </article>
  `).join("");

  syncLocks(view);
}

function dotRow(level, max) {
  return Array.from({ length: max }, (_, index) => `<i class="${index < level ? "on" : ""}"></i>`).join("");
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function syncLocks(view = getView(state)) {
  const modalOpen = !els.modal.hidden || !els.ceremony.hidden || !els.intro.hidden;
  els.enhance.disabled = busy || modalOpen || !view.canEnhance;
  els.sell.disabled = busy || modalOpen;
  const shopSell = els.shopSell.querySelector("[data-sell]");
  if (shopSell) shopSell.disabled = busy || modalOpen || !view.canSell;
  els.reset.disabled = busy || modalOpen;
  els.resetGame.disabled = busy || modalOpen;
  els.volume.disabled = busy || modalOpen;
  els.addons.querySelectorAll("button").forEach((button) => {
    if (busy || modalOpen) button.disabled = true;
  });
  els.vaultList.querySelectorAll("button").forEach((button) => {
    if (busy || modalOpen) button.disabled = true;
  });
  const storeButton = els.vaultNow.querySelector("[data-store]");
  if (storeButton && (busy || modalOpen || !view.canStore)) storeButton.disabled = true;
}

function flash(kind) {
  els.flash.className = `flash ${kind} on`;
  const life = kind === "guarded" ? 1200 : 560;
  window.setTimeout(() => {
    els.flash.className = "flash";
  }, pace(life));
}

function showImpact(word, kind) {
  els.impact.hidden = false;
  els.impact.className = `impact ${kind}`;
  els.impactWord.textContent = word;
  void els.impact.offsetWidth;
  els.impact.classList.add(kind);
}

function hideImpact() {
  els.impact.hidden = true;
  els.impact.className = "impact";
}

function shake(hard) {
  const name = hard ? "shaking-hard" : "shaking";
  els.app.classList.remove("shaking", "shaking-hard");
  void els.app.offsetWidth;
  els.app.classList.add(name);
  window.setTimeout(() => els.app.classList.remove(name), hard ? 560 : 360);
}

async function present(event) {
  playToken += 1;
  busy = true;
  try {
    syncLocks();
    audio.unlock();
    audio.strike();
    sword.play("strike");
    shake(event.type === "destroy" || event.type === "great" || event.type === "guarded");
    await hold(240);

    if (event.type === "destroy") {
      els.cracks.hidden = false;
      audio.destroy();
      sword.play("destroy");
    } else if (event.type === "guarded") {
      audio.guard();
      sword.play("guard");
    } else if (event.type === "fail") {
      audio.fail();
      sword.play("fail");
    } else if (event.type === "great") {
      audio.leap();
      sword.play("great");
      els.greatFx.hidden = false;
      els.greatFx.classList.remove("play");
      void els.greatFx.offsetWidth;
      els.greatFx.classList.add("play");
    } else if (event.type === "evolve") {
      audio.evolve();
      sword.play("evolve");
    } else if (event.type === "success") {
      audio.success();
      sword.play("success");
    }

    particles.burst(event.type);
    if (event.type === "great" || event.type === "guarded") {
      window.setTimeout(() => particles.burst(event.type), pace(160));
    }
    flash(event.type);
    if (!event.ceremony) showImpact(event.impact, event.type);
    render();
    if (event.type === "guarded") els.guard.classList.add("is-spent");

    if (event.ceremony) {
      els.ceremony.hidden = false;
      els.ceremony.dataset.kind = event.type;
      els.ceremonyKicker.textContent = event.ceremony.kicker;
      els.ceremonyTitle.textContent = event.ceremony.title;
      els.ceremonySub.textContent = event.ceremony.sub;
      syncLocks();
      await hold(event.type === "great" ? 3400 : event.type === "evolve" ? 2400 : 2100);
    } else {
      await hold(160);
    }
  } finally {
    hideImpact();
    els.cracks.hidden = true;
    els.greatFx.hidden = true;
    els.greatFx.classList.remove("play");
    els.ceremony.hidden = true;
    busy = false;
    render();
    if (event.type === "guarded") {
      els.guard.classList.add("is-spent");
      window.setTimeout(() => els.guard.classList.remove("is-spent"), pace(1100));
    }
  }
}

async function actEnhance() {
  if (busy || !els.modal.hidden || !els.intro.hidden) return;
  const outcome = enhance(state);
  if (outcome.state === state) return;
  state = outcome.state;
  persist();
  await present(outcome.event);
}

function commitSell() {
  const outcome = sell(state);
  if (outcome.state === state) return;
  state = outcome.state;
  persist();
  audio.unlock();
  audio.sell();
  flash("sell");
  showImpact("판매", "sell");
  render();
  window.setTimeout(hideImpact, pace(700));
}

function actSell() {
  if (busy || !els.modal.hidden || !els.intro.hidden) return;
  const view = getView(state);
  if (!view.canSell) return;
  if (!view.needsConfirm) {
    commitSell();
    return;
  }
  openModal({
    title: "이 칼을 팔까요",
    body: `<p>${escapeHtml(view.name)} +${view.enhance}</p><p>판매가 ${escapeHtml(view.priceText)} (${escapeHtml(view.priceExact)})</p><p>팔면 골드를 받고, 손은 다시 녹슨 단검으로 돌아간다.</p>`,
    ok: "판다",
    cancel: "더 벼린다",
    onOk: commitSell,
  });
}

function applyQuiet(outcome) {
  if (outcome.state === state) {
    els.live.textContent = outcome.event.message;
    return;
  }
  state = outcome.state;
  persist();
  audio.unlock();
  render();
}

function actStore() {
  if (busy || !els.modal.hidden || !els.intro.hidden) return;
  applyQuiet(storeSword(state));
}

function actTake(index) {
  if (busy || !els.modal.hidden || !els.intro.hidden) return;
  applyQuiet(takeSword(state, Number(index)));
}

function actSellStored(index) {
  if (busy || !els.modal.hidden || !els.intro.hidden) return;
  const item = getView(state).vault.find((entry) => entry.index === Number(index));
  if (!item || !item.canSell) return;
  const commit = () => {
    const outcome = sellStored(state, item.index);
    if (outcome.state === state) return;
    state = outcome.state;
    persist();
    audio.unlock();
    audio.sell();
    flash("sell");
    render();
  };
  if (item.stage < 2) {
    commit();
    return;
  }
  openModal({
    title: "보관한 칼을 팔까요",
    body: `<p>${escapeHtml(item.label)}</p><p>판매가 ${escapeHtml(item.priceText)} (${escapeHtml(item.priceExact)})</p><p>칸만 비고, 지금 손에 든 칼은 그대로다.</p>`,
    ok: "판다",
    cancel: "둔다",
    onOk: commit,
  });
}

function actBuy(id) {
  if (busy || !els.modal.hidden) return;
  const outcome = buyAddon(state, id);
  if (outcome.state === state) return;
  state = outcome.state;
  persist();
  audio.unlock();
  audio.buy();
  render();
}

function paintCodex(view = getView(state)) {
  els.codexList.innerHTML = view.codex.map((entry) => {
    const figure = entry.known
      ? `<button type="button" class="look" data-stage="${entry.index}" data-enhance="5" data-label="${escapeHtml(entry.name)}" aria-label="${escapeHtml(entry.name)} 크게 보기"><div class="codex-blade" data-stage="${entry.index}"></div></button>`
      : `<div class="unknown">???</div>`;
    const name = entry.known ? escapeHtml(entry.name) : "???";
    return `<article class="entry" data-known="${entry.known ? "true" : "false"}">
        ${figure}
        <div class="codex-copy">
          <h3>${name}</h3>
          <p>${entry.stageLabel}</p>
          <p>${escapeHtml(entry.epithet)}</p>
        </div>
      </article>`;
  }).join("");
  els.codexList.querySelectorAll(".codex-blade").forEach((node) => {
    paintSword(node, Number(node.dataset.stage), 5);
  });
}

function closeModal() {
  els.modal.hidden = true;
  modalHandler = null;
  render();
}

function openModal({ title, body, ok, cancel, onOk }) {
  els.modalTitle.textContent = title;
  els.modalBody.innerHTML = body;
  els.modalCancel.textContent = cancel || "닫기";
  els.modalOk.hidden = !ok;
  if (ok) els.modalOk.textContent = ok;
  modalHandler = onOk || null;
  els.modal.hidden = false;
  els.modal.dataset.kind = ok ? "confirm" : "sheet";
  syncLocks();
  (ok ? els.modalOk : els.modalCancel).focus();
}

function openReset() {
  if (busy) return;
  openModal({
    title: "기록을 지울까요",
    body: "<p>칼, 골드, 각인, 보관함, 도감이 사라진다.</p><p>소리 설정은 남는다. 이 행동은 되돌릴 수 없다.</p>",
    ok: "기록을 지운다",
    cancel: "돌아간다",
    onOk: () => {
      state = resetProgress(state);
      persist();
      closeRooms();
      render();
    },
  });
}

function openGameReset() {
  if (busy) return;
  openModal({
    title: "게임을 처음 상태로 되돌릴까요",
    body: "<p>칼, 골드, 각인, 보관함, 도감, 소리 설정이 모두 사라진다.</p><p>처음 소개부터 다시 본다. 이 행동은 되돌릴 수 없다.</p>",
    ok: "처음 상태로",
    cancel: "돌아간다",
    onOk: () => {
      state = resetGame();
      audio.setVolume(state.volume);
      persist();
      closeRooms();
      render();
      els.intro.hidden = false;
      syncLocks();
    },
  });
}

function setShopTab(tab) {
  shopTab = tab === "item" ? "item" : "addon";
  const items = shopTab === "item";
  els.shopAddon.hidden = items;
  els.shopItem.hidden = !items;
  els.tabAddon.classList.toggle("on", !items);
  els.tabItem.classList.toggle("on", items);
  els.tabAddon.setAttribute("aria-selected", items ? "false" : "true");
  els.tabItem.setAttribute("aria-selected", items ? "true" : "false");
}

function showRoom(name) {
  const next = name;
  if (next === "lobby" || next === "forge") home = next;
  els.lobby.hidden = next !== "lobby";
  els.forge.hidden = next !== "forge";
  els.dungeon.hidden = next !== "dungeon";
  els.shop.hidden = next !== "shop";
  els.vault.hidden = next !== "vault";
  els.codex.hidden = next !== "codex";
  els.settings.hidden = next !== "settings";
  els.app.classList.toggle("in-lobby", next === "lobby");
  els.leave.hidden = next === "lobby";
  const back = home === "lobby" ? "로비로" : "대장간으로";
  els.shopClose.textContent = back;
  els.vaultClose.textContent = back;
  els.codexClose.textContent = back;
  els.settingsClose.textContent = back;
  els.dungeonClose.textContent = back;
  els.vaultOpen.setAttribute("aria-expanded", next === "vault" ? "true" : "false");
  els.codexOpen.setAttribute("aria-expanded", next === "codex" ? "true" : "false");
  els.settingsOpen.setAttribute("aria-expanded", next === "settings" ? "true" : "false");
  if (next === "codex") paintCodex();
  if (next === "shop") els.shopClose.focus();
  if (next === "vault") els.vaultClose.focus();
  if (next === "codex") els.codexClose.focus();
  if (next === "settings") els.settingsClose.focus();
  if (next === "dungeon") {
    syncFloorUi();
    dungeonSword.set(getView(state));
  }
  if (next !== "lobby") {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
    hero.vy = 0;
  }
  if (next === "lobby" && document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

function roomHidden(name) {
  if (name === "shop") return els.shop.hidden;
  if (name === "vault") return els.vault.hidden;
  if (name === "codex") return els.codex.hidden;
  return els.settings.hidden;
}

function toggleRoom(name) {
  showRoom(roomHidden(name) ? name : home);
}

function closeRooms() {
  showRoom(home);
}

function lobbyOpen() {
  return !els.lobby.hidden && els.intro.hidden && els.modal.hidden && els.ceremony.hidden;
}

function heroSize(stage) {
  const standH = stage.height * 0.383;
  const crouch = keys.down && hero.y <= 0;
  return { w: stage.width * 0.0667, h: crouch ? standH * 0.5 : standH };
}

function placeHero() {
  const stage = els.lobbyStage.getBoundingClientRect();
  if (stage.width < 2 || stage.height < 2) return;
  const size = heroSize(stage);
  if (!hero.placed) {
    hero.x = stage.width * 0.6161;
    hero.y = 0;
    hero.vy = 0;
    hero.placed = true;
  }
  hero.x = Math.max(0, Math.min(stage.width - size.w, hero.x));
  els.hero.style.width = `${size.w}px`;
  els.hero.style.height = `${size.h}px`;
  els.hero.style.left = `${hero.x}px`;
  els.hero.style.bottom = `${hero.y}px`;
}

function doorUnderHero() {
  const heroBox = els.hero.getBoundingClientRect();
  let best = "";
  let bestOverlap = 0;
  for (const door of els.lobbyStage.querySelectorAll("[data-door]")) {
    const box = door.getBoundingClientRect();
    const overlap = Math.min(heroBox.right, box.right) - Math.max(heroBox.left, box.left);
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      best = door.dataset.door;
    }
  }
  return bestOverlap > 8 ? best : "";
}

function floorNote(cap) {
  if (cap <= 1) return "아직 깬 층이 없다. 1층만 들어갈 수 있다.";
  return `${cap - 1}층까지 깼다. ${cap}층까지 들어갈 수 있다.`;
}

function syncFloorUi() {
  const cap = maxDungeonFloor(state);
  if (selectedFloor > cap) selectedFloor = cap;
  if (selectedFloor < 1) selectedFloor = 1;
  const label = `${selectedFloor}층`;
  const note = floorNote(cap);
  els.gateFloorLabel.textContent = label;
  els.floorLabel.textContent = label;
  els.dungeonTitle.textContent = label;
  els.gateFloorNote.textContent = `Space · ${label}`;
  els.floorNote.textContent = note;
  const view = getView(state);
  els.dungeonLead.textContent = `${eulReul(view.name)} 들고 ${label}에 들어왔다.`;
  for (const button of [els.gateFloorDown, els.floorDown]) button.disabled = selectedFloor <= 1;
  for (const button of [els.gateFloorUp, els.floorUp]) button.disabled = selectedFloor >= cap;
}

function setSelectedFloor(next) {
  selectedFloor = next;
  syncFloorUi();
  if (!els.dungeon.hidden) dungeonSword.set(getView(state));
}

function refreshLobbyHint() {
  const door = doorUnderHero();
  const atDungeon = door === "dungeon";
  els.floorGate.hidden = !atDungeon;
  els.lobbyHint.textContent = door === "forge"
    ? "Space · 대장간"
    : door === "shop"
      ? "Space · 상점"
      : "";
  if (atDungeon) syncFloorUi();
}

function enterDoor(door) {
  if (door === "forge") showRoom("forge");
  else if (door === "shop") showRoom("shop");
  else if (door === "dungeon") showRoom("dungeon");
}

let lobbyLast = 0;
function lobbyFrame(now) {
  requestAnimationFrame(lobbyFrame);
  const dt = Math.min(0.034, lobbyLast ? (now - lobbyLast) / 1000 : 0);
  lobbyLast = now;
  if (!lobbyOpen()) return;
  const stage = els.lobbyStage.getBoundingClientRect();
  if (stage.width < 2) return;
  const speed = stage.width * 0.42;
  if (keys.left) hero.x -= speed * dt;
  if (keys.right) hero.x += speed * dt;
  const gravity = stage.height * 3.4;
  if (hero.y > 0 || hero.vy > 0) {
    hero.vy -= gravity * dt;
    hero.y += hero.vy * dt;
    if (hero.y <= 0) {
      hero.y = 0;
      hero.vy = 0;
    }
  }
  placeHero();
  refreshLobbyHint();
}

function trackMoveKey(event, down) {
  if (event.code === "ArrowLeft") keys.left = down;
  if (event.code === "ArrowRight") keys.right = down;
  if (event.code === "ArrowUp") keys.up = down;
  if (event.code === "ArrowDown") keys.down = down;
  if (!down && event.code === "ArrowDown") placeHero();
}

function openInspect(stageIndex, enhance, label) {
  if (busy || !els.ceremony.hidden || !els.modal.hidden) return;
  els.inspectName.textContent = label;
  els.inspectMark.textContent = String(Number(stageIndex) + 1).padStart(2, "0");
  paintSword(els.inspectSword, Number(stageIndex), Number(enhance));
  els.inspect.hidden = false;
}

function closeInspect() {
  els.inspect.hidden = true;
}

function bind() {
  els.enhance.addEventListener("click", () => { actEnhance(); });
  els.sell.addEventListener("click", () => {
    audio.unlock();
    showRoom("shop");
  });
  els.settingsOpen.addEventListener("click", () => {
    audio.unlock();
    toggleRoom("settings");
  });
  els.settingsClose.addEventListener("click", closeRooms);
  els.volume.addEventListener("input", () => {
    state = setVolume(state, Number(els.volume.value));
    audio.setVolume(state.volume);
    els.volumeRead.textContent = String(state.volume);
    els.soundNote.textContent = state.volume === 0
      ? "지금은 조용하다. 막대를 올리면 망치 소리가 돌아온다."
      : `소리 크기 ${state.volume}. 강화할 때 작은 쇳소리가 난다.`;
    persist();
  });
  els.volume.addEventListener("change", () => {
    if (state.volume > 0) audio.strike();
  });
  els.reset.addEventListener("click", openReset);
  els.resetGame.addEventListener("click", openGameReset);
  els.introStart.addEventListener("click", () => {
    audio.unlock();
    state = dismissIntro(state);
    persist();
    els.intro.hidden = true;
    render();
  });
  els.vaultOpen.addEventListener("click", () => {
    audio.unlock();
    toggleRoom("vault");
  });
  els.codexOpen.addEventListener("click", () => {
    audio.unlock();
    toggleRoom("codex");
  });
  els.vaultClose.addEventListener("click", closeRooms);
  els.codexClose.addEventListener("click", closeRooms);
  els.vaultNow.addEventListener("click", (event) => {
    if (event.target.closest("[data-store]")) {
      actStore();
      return;
    }
    const look = event.target.closest("[data-stage]");
    if (look) openInspect(look.dataset.stage, look.dataset.enhance, look.dataset.label);
  });
  els.vaultList.addEventListener("click", (event) => {
    const take = event.target.closest("[data-take]");
    const sold = event.target.closest("[data-sell-stored]");
    if (take && !take.disabled) actTake(take.dataset.take);
    if (sold && !sold.disabled) actSellStored(sold.dataset.sellStored);
    if (take || sold) return;
    const look = event.target.closest("[data-stage]");
    if (look) openInspect(look.dataset.stage, look.dataset.enhance, look.dataset.label);
  });
  els.codexList.addEventListener("click", (event) => {
    const look = event.target.closest(".look");
    if (look) openInspect(look.dataset.stage, look.dataset.enhance, look.dataset.label);
  });
  els.inspect.addEventListener("click", closeInspect);
  els.gateFloorDown.addEventListener("click", () => setSelectedFloor(selectedFloor - 1));
  els.floorDown.addEventListener("click", () => setSelectedFloor(selectedFloor - 1));
  els.gateFloorUp.addEventListener("click", () => setSelectedFloor(selectedFloor + 1));
  els.floorUp.addEventListener("click", () => setSelectedFloor(selectedFloor + 1));
  els.dungeonClose.addEventListener("click", closeRooms);
  els.leave.addEventListener("click", () => {
    audio.unlock();
    showRoom("lobby");
  });
  els.shopClose.addEventListener("click", closeRooms);
  els.tabAddon.addEventListener("click", () => setShopTab("addon"));
  els.tabItem.addEventListener("click", () => setShopTab("item"));
  els.shopSell.addEventListener("click", (event) => {
    if (!event.target.closest("[data-sell]")) return;
    actSell();
  });
  els.addons.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-addon]");
    if (!button || button.disabled) return;
    actBuy(button.dataset.addon);
  });
  els.modalCancel.addEventListener("click", closeModal);
  els.modalOk.addEventListener("click", () => {
    const handler = modalHandler;
    closeModal();
    if (handler) handler();
  });
  els.modal.addEventListener("click", (event) => {
    if (event.target === els.modal) closeModal();
  });
  els.ceremony.addEventListener("click", () => {
    if (skipHold) skipHold();
  });

  window.addEventListener("keydown", (event) => {
    trackMoveKey(event, true);
    if (!els.lobby.hidden && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    if (event.code === "ArrowUp" && lobbyOpen() && hero.y <= 0) {
      const stage = els.lobbyStage.getBoundingClientRect();
      hero.vy = stage.height * 1.2;
      return;
    }
    if (event.code === "Space" && !els.ceremony.hidden) {
      event.preventDefault();
      if (skipHold) skipHold();
      return;
    }
    if (event.key === "Escape") {
      if (!els.ceremony.hidden && skipHold) skipHold();
      else if (!els.modal.hidden) closeModal();
      else if (!els.inspect.hidden) closeInspect();
      else if (!els.vault.hidden || !els.shop.hidden || !els.codex.hidden || !els.settings.hidden || !els.dungeon.hidden) closeRooms();
      return;
    }
    if (!els.intro.hidden) return;
    const typing = event.target.tagName === "BUTTON";
    const chord = !event.metaKey && !event.ctrlKey && !typing && els.modal.hidden && els.ceremony.hidden;
    if ((event.key === "a" || event.key === "A") && chord) {
      toggleRoom("codex");
      return;
    }
    if ((event.key === "b" || event.key === "B") && chord) {
      toggleRoom("vault");
      return;
    }
    if ((event.key === "s" || event.key === "S") && chord) {
      if (els.shop.hidden) showRoom("shop");
      else actSell();
      return;
    }
    if (!els.lobby.hidden) {
      if (event.code === "Space") enterDoor(doorUnderHero());
      return;
    }
    if (!els.shop.hidden || !els.vault.hidden || !els.codex.hidden || !els.settings.hidden || !els.dungeon.hidden || !els.modal.hidden) return;
    if (event.code === "Space" && !typing && els.forge.hidden === false) {
      event.preventDefault();
      actEnhance();
    }
  });
  window.addEventListener("keyup", (event) => {
    trackMoveKey(event, false);
  });
  window.addEventListener("blur", () => {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
  });

  window.addEventListener("beforeunload", persist);
}

function boot() {
  audio = createAudio();
  sword = createSwordView($("sword"));
  dungeonSword = createSwordView($("dungeon-sword"));
  particles = createParticles($("particles"));
  state = hydrate(loadRaw());
  audio.setVolume(state.volume);
  persist();
  bind();
  requestAnimationFrame(lobbyFrame);
  els.introTitle.textContent = `녹슨 단검 한 자루. 주머니에는 ${formatGold(START_GOLD).replace(" G", "")} 골드.`;
  render();
  showRoom("lobby");
  els.boot.hidden = true;
  els.app.hidden = false;
  if (!state.introSeen) {
    els.intro.hidden = false;
    syncLocks();
  }
}

try {
  boot();
} catch (error) {
  console.error(error);
  const line = document.querySelector("#boot p");
  if (line) line.textContent = "대장간을 열지 못했다. 게임을 다시 실행해 달라.";
}
