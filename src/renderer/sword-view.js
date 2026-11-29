/**
 * 칼은 단계 id와 같은 이름의 픽셀 스프라이트다.
 * 강화 빛은 CSS 변수로만 세진다.
 * 같은 파일 이름이면 게임이 예전 그림을 붙잡고 있으므로, 그림을 바꿀 때마다 번호를 올린다.
 */

import { STAGES } from "../game/stages.js";

const SPRITE_REV = "73";

function applyStage(root, stage, enhance) {
  root.style.setProperty("--blade", stage.blade);
  root.style.setProperty("--blade-dark", stage.bladeDark);
  root.style.setProperty("--edge", stage.edge);
  root.style.setProperty("--guard", stage.guard);
  root.style.setProperty("--grip", stage.grip);
  root.style.setProperty("--wrap", stage.wrap);
  root.style.setProperty("--pommel", stage.pommel);
  root.style.setProperty("--gem", stage.gem);
  root.style.setProperty("--glow", stage.glow);
  root.style.setProperty("--enhance-t", String(enhance / 5));
}

export function paintSword(root, stageIndex, enhance = 0) {
  const stage = STAGES[stageIndex];
  if (!stage || !root) return;
  root.classList.add("sword-rig");
  root.querySelector("svg")?.remove();
  let img = root.querySelector("img.sword-sprite");
  if (!img) {
    img = document.createElement("img");
    img.className = "sword-sprite";
    img.alt = "";
    const float = root.querySelector(".sword-float");
    (float || root).appendChild(img);
  }
  const next = `./sprites/${stage.id}.png?v=${SPRITE_REV}`;
  img.onload = () => fitSprite(img);
  if (img.dataset.sprite !== next) {
    img.dataset.sprite = next;
    img.src = next;
  } else if (img.complete) fitSprite(img);
  applyStage(root, stage, enhance);
}

// 작은 픽셀 검은 칸을 살려 확대하고, 크게 잘라 넣은 검은 화면 크기에 맞춰 줄인다.
function fitSprite(img) {
  const painted = img.naturalWidth > 280 || img.naturalHeight > 280;
  img.style.imageRendering = painted ? "auto" : "pixelated";
}

export function createSwordView(root) {
  root.classList.add("sword-rig");
  root.innerHTML = `<div class="sword-float"><img class="sword-sprite" alt="" /></div>`;
  let clearTimer = 0;

  function set(view) {
    paintSword(root, view.stage, view.enhance);
  }

  function play(kind) {
    root.classList.remove("strike", "success", "fail", "destroy", "guard", "evolve", "great", "sell");
    void root.offsetWidth;
    root.classList.add(kind);
    window.clearTimeout(clearTimer);
    const life = kind === "destroy" || kind === "guard" || kind === "evolve" || kind === "great" ? 1400 : 720;
    clearTimer = window.setTimeout(() => root.classList.remove(kind), life);
  }

  return { set, play };
}
