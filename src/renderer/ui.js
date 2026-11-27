/**
 * 화면과 입력.
 * 판정은 game.js가 끝내고, 여기서는 그 결과를 칼, 숫자, 연출로 옮긴다.
 * 강화 연출이 끝나기 전에는 다음 망치질을 받지 않는다.
 */

import { STAGES } from "../game/stages.js";
import { formatGold } from "../game/economy.js";
import {
  START_GOLD,
  buyAddon,
  dismissIntro,
  enhance,
  formatLogTime,
  getProbabilitySheet,
  getView,
  hydrate,
  resetProgress,
  sell,
  sellStored,
  setMuted,
  storeSword,
  takeSword,
} from "../game/game.js";
import { createSwordView } from "./sword-view.js";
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
  mute: $("mute"),
  reset: $("reset"),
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
  shop: $("shop"),
  addonOpen: $("addon-open"),
  addonClose: $("addon-close"),
  vault: $("vault"),
  vaultOpen: $("vault-open"),
  vaultClose: $("vault-close"),
  vaultNow: $("vault-now"),
  vaultList: $("vault-list"),
  vaultLead: $("vault-lead"),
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
  oddsOpen: $("odds-open"),
};

let state;
let audio;
let sword;
let particles;
let busy = false;
let playToken = 0;
let skipHold = null;
let modalHandler = null;
let sheetModified = false;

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
  els.mute.textContent = view.muted ? "소리 꺼짐" : "소리 켜짐";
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
    <p>${view.canSell ? "팔면 골드를 받고, 손은 녹슨 단검으로 돌아간다." : "한 번은 더 벼려야 값이 생긴다."}</p>
    <div class="sell-actions">
      <button type="button" data-sell ${view.canSell && !busy ? "" : "disabled"}>${view.canSell ? "판매하기" : "판매 불가"}</button>
    </div>
  `;

  els.log.innerHTML = view.log.length
    ? view.log.map((entry) => (
      `<li data-type="${entry.type}"><time>${formatLogTime(entry.at)}</time><span>${escapeHtml(entry.message)}</span></li>`
    )).join("")
    : `<li class="empty">아직 망치질이 없다.</li>`;

  els.vaultOpen.textContent = view.vaultCount > 0 ? `보관함 ${view.vaultCount}` : "보관함";
  els.vaultLead.textContent = `넣어 둔 칼은 강화해도 부서지지 않는다. ${view.vaultCount} / ${view.vaultLimit}`;
  els.vaultNow.innerHTML = `
    <div>
      <p class="eyebrow">지금 든 칼</p>
      <h3>${escapeHtml(view.name)} +${view.enhance}</h3>
      <p>보관하면 이 칼은 칸에 남고, 손은 녹슨 단검으로 돌아간다.</p>
    </div>
    <button type="button" class="store" data-store ${view.canStore && !busy ? "" : "disabled"}>${view.storeLabel}</button>
  `;
  els.vaultList.innerHTML = view.vault.length
    ? view.vault.map((item) => `
      <article class="kept">
        <h3>${escapeHtml(item.label)}</h3>
        <p>${item.stageLabel} · 수호 ${item.charges}</p>
        <p class="price">${item.priceText}</p>
        <div class="kept-actions">
          <button type="button" data-take="${item.index}" ${busy ? "disabled" : ""}>꺼내기</button>
          <button type="button" data-sell-stored="${item.index}" ${item.canSell && !busy ? "" : "disabled"}>판매</button>
        </div>
      </article>
    `).join("")
    : `<p class="vault-empty">아직 넣어 둔 칼이 없다.</p>`;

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
  window.setTimeout(() => {
    els.flash.className = "flash";
  }, pace(560));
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
    shake(event.type === "destroy" || event.type === "great");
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
    if (event.type === "great") window.setTimeout(() => particles.burst("great"), pace(160));
    flash(event.type);
    if (!event.ceremony) showImpact(event.impact, event.type);
    render();

    if (event.ceremony) {
      els.ceremony.hidden = false;
      els.ceremony.dataset.kind = event.type;
      els.ceremonyKicker.textContent = event.ceremony.kicker;
      els.ceremonyTitle.textContent = event.ceremony.title;
      els.ceremonySub.textContent = event.ceremony.sub;
      syncLocks();
      await hold(event.type === "great" ? 3400 : event.type === "evolve" ? 2400 : 2100);
    } else {
      await hold(event.type === "guarded" ? 900 : 720);
    }
  } finally {
    hideImpact();
    els.cracks.hidden = true;
    els.greatFx.hidden = true;
    els.greatFx.classList.remove("play");
    els.ceremony.hidden = true;
    busy = false;
    render();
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

function openSheet() {
  const rows = getProbabilitySheet(state, sheetModified);
  const head = ["+0", "+1", "+2", "+3", "+4", "+5 · 진화"].map((label) => `<th>${label}</th>`).join("");
  const body = rows.map((row, stage) => `
    <tr class="${stage === state.stage ? "now" : ""}">
      <td>${STAGES[stage].short}</td>
      ${row.map((cell) => `
        <td class="${cell.current ? "current" : ""}">
          <b class="s">${cell.success}</b>
          <b class="d">${cell.destroy}</b>
        </td>
      `).join("")}
    </tr>
  `).join("");
  openModal({
    title: "강화 확률표",
    cancel: "닫기",
    body: `
      <div class="sheet-tools">
        <p class="footnote" style="margin:0">위는 성공, 아래는 파괴. 나머지는 강화가 유지된다.</p>
        <label><input id="sheet-toggle" type="checkbox" ${sheetModified ? "checked" : ""}/> 내 각인 반영</label>
      </div>
      <div class="sheet-wrap">
        <table class="sheet">
          <thead><tr><th>단계</th>${head}</tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>
      <p class="footnote">+5에서 성공하면 다음 단계의 +0이 된다. 마지막 단계의 +5는 완성이다. 수호 부적은 확률을 바꾸지 않고, 파괴가 나온 뒤 칼을 한 번 지켜 준다.</p>
    `,
  });
  requestAnimationFrame(() => {
    els.modalBody.querySelector("td.current")?.scrollIntoView({ block: "center" });
  });
}

function openReset() {
  if (busy) return;
  openModal({
    title: "모든 것을 내려놓을까요",
    body: "<p>칼과 골드, 각인, 기록이 사라진다. 소리 설정만 남는다.</p><p>이 행동은 되돌릴 수 없다.</p>",
    ok: "내려놓는다",
    cancel: "돌아간다",
    onOk: () => {
      state = resetProgress(state);
      persist();
      render();
    },
  });
}

function setShop(open) {
  els.shop.hidden = !open;
  els.addonOpen.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) {
    els.vault.hidden = true;
    els.vaultOpen.setAttribute("aria-expanded", "false");
    els.addonClose.focus();
  }
}

function setVault(open) {
  els.vault.hidden = !open;
  els.vaultOpen.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) {
    els.shop.hidden = true;
    els.addonOpen.setAttribute("aria-expanded", "false");
    els.vaultClose.focus();
  }
}

function toggleVault() {
  setVault(els.vault.hidden);
}

function closeVault() {
  setVault(false);
}

function toggleShop() {
  setShop(els.shop.hidden);
}

function closeShop() {
  setShop(false);
}

function bind() {
  els.enhance.addEventListener("click", () => { actEnhance(); });
  els.sell.addEventListener("click", () => {
    audio.unlock();
    setShop(true);
  });
  els.mute.addEventListener("click", () => {
    state = setMuted(state, !state.muted);
    audio.setMuted(state.muted);
    persist();
    render();
  });
  els.reset.addEventListener("click", openReset);
  els.oddsOpen.addEventListener("click", openSheet);
  els.introStart.addEventListener("click", () => {
    audio.unlock();
    state = dismissIntro(state);
    persist();
    els.intro.hidden = true;
    render();
  });
  els.vaultOpen.addEventListener("click", () => {
    audio.unlock();
    toggleVault();
  });
  els.vaultClose.addEventListener("click", closeVault);
  els.vault.addEventListener("click", (event) => {
    if (event.target === els.vault) closeVault();
  });
  els.vaultNow.addEventListener("click", (event) => {
    if (!event.target.closest("[data-store]")) return;
    actStore();
  });
  els.vaultList.addEventListener("click", (event) => {
    const take = event.target.closest("[data-take]");
    const sold = event.target.closest("[data-sell-stored]");
    if (take && !take.disabled) actTake(take.dataset.take);
    if (sold && !sold.disabled) actSellStored(sold.dataset.sellStored);
  });
  els.addonOpen.addEventListener("click", () => {
    audio.unlock();
    toggleShop();
  });
  els.addonClose.addEventListener("click", closeShop);
  els.shop.addEventListener("click", (event) => {
    if (event.target === els.shop) closeShop();
  });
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
  els.modal.addEventListener("change", (event) => {
    if (event.target.id !== "sheet-toggle") return;
    sheetModified = event.target.checked;
    openSheet();
  });
  els.ceremony.addEventListener("click", () => {
    if (skipHold) skipHold();
  });

  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    if (event.key === "Escape") {
      if (!els.ceremony.hidden && skipHold) skipHold();
      else if (!els.modal.hidden) closeModal();
      else if (!els.vault.hidden) closeVault();
      else if (!els.shop.hidden) closeShop();
      return;
    }
    if (!els.intro.hidden) return;
    const typing = event.target.tagName === "BUTTON";
    const chord = !event.metaKey && !event.ctrlKey && !typing && els.modal.hidden && els.ceremony.hidden;
    if ((event.key === "a" || event.key === "A") && chord) {
      closeVault();
      toggleShop();
      return;
    }
    if ((event.key === "b" || event.key === "B") && chord) {
      closeShop();
      toggleVault();
      return;
    }
    if ((event.key === "s" || event.key === "S") && chord) {
      closeVault();
      if (els.shop.hidden) setShop(true);
      else actSell();
      return;
    }
    if (!els.shop.hidden || !els.vault.hidden || !els.modal.hidden) return;
    if (event.code === "Space" && !typing) {
      event.preventDefault();
      actEnhance();
    } else if ((event.key === "p" || event.key === "P") && els.modal.hidden) {
      openSheet();
    }
  });

  window.addEventListener("beforeunload", persist);
}

function boot() {
  audio = createAudio();
  sword = createSwordView($("sword"));
  particles = createParticles($("particles"));
  state = hydrate(loadRaw());
  audio.setMuted(state.muted);
  persist();
  bind();
  els.introTitle.textContent = `녹슨 단검 한 자루. 주머니에는 ${formatGold(START_GOLD).replace(" G", "")} 골드.`;
  render();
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
