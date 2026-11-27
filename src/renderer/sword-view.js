/**
 * 칼 실루엣.
 * 색은 stages.js의 CSS 변수로만 바뀐다.
 * 단계마다 실루엣이 다르고, 40단계는 흰 날과 겹친 각진 날개 가드다.
 * 참고 그림의 초승달 가드와 꽃 문양은 따르지 않는다.
 */

import { STAGES } from "../game/stages.js";
import { LATE_BLADES } from "./late-blades.js";

const SVG = `
<svg viewBox="0 0 360 720" aria-hidden="true">
  <g class="back">
    <ellipse class="aura-glow" cx="180" cy="310" rx="52" ry="150"></ellipse>
    <g class="extra extra-dawn rays">
      <path d="M180 300 L180 40"></path>
      <path d="M180 300 L300 120"></path>
      <path d="M180 300 L340 300"></path>
      <path d="M180 300 L300 480"></path>
      <path d="M180 300 L180 560"></path>
      <path d="M180 300 L60 480"></path>
      <path d="M180 300 L20 300"></path>
      <path d="M180 300 L60 120"></path>
    </g>
  </g>

  <g class="blade blade-rust">
    <path class="steel" d="M180 214 L196 286 L186 430 L180 468 L174 430 L164 286 Z"></path>
    <path class="chip" d="M166 318 L176 330 L164 346 Z"></path>
    <path class="ridge" d="M180 240 L184 300 L180 440 L176 300 Z"></path>
    <rect class="guard" x="126" y="462" width="108" height="14"></rect>
    <rect class="grip" x="170" y="480" width="20" height="62" rx="2"></rect>
    <path class="wrap" d="M170 494 L190 506 M170 514 L190 526 M170 534 L190 546"></path>
    <circle class="pommel" cx="180" cy="556" r="13"></circle>
    <circle class="gem" cx="180" cy="556" r="4"></circle>
  </g>

  <g class="blade blade-iron">
    <path class="steel" d="M158 86 H202 L196 468 L180 498 L164 468 Z"></path>
    <path class="ridge" d="M180 110 L188 190 L180 450 L172 190 Z"></path>
    <rect class="guard" x="104" y="490" width="152" height="20"></rect>
    <rect class="grip" x="164" y="514" width="32" height="88"></rect>
    <path class="wrap" d="M164 530 L196 548 M164 558 L196 576 M164 586 L196 604"></path>
    <rect class="pommel" x="156" y="608" width="48" height="24"></rect>
  </g>

  <g class="blade blade-steel">
    <path class="steel" d="M180 46 L206 156 L194 468 L180 518 L166 468 L154 156 Z"></path>
    <path class="fuller" d="M180 168 L185 198 L185 420 L180 444 L175 420 L175 198 Z"></path>
    <path class="ridge" d="M180 78 L188 160 L180 490 L172 160 Z"></path>
    <path class="guard" d="M92 506 H268 L248 530 H112 Z"></path>
    <rect class="grip" x="166" y="530" width="28" height="82" rx="3"></rect>
    <path class="wrap" d="M166 546 L194 562 M166 568 L194 584 M166 590 L194 606"></path>
    <circle class="pommel" cx="180" cy="630" r="18"></circle>
    <circle class="gem" cx="180" cy="630" r="6"></circle>
  </g>

  <g class="blade blade-saber">
    <path class="steel" d="M150 78 Q214 150 214 250 Q214 390 186 500 L168 486 Q196 370 194 250 Q190 150 140 96 Z"></path>
    <path class="ridge" d="M156 110 Q196 180 196 270 Q194 380 176 470"></path>
    <path class="guard" d="M128 492 H214 Q258 492 258 548 Q258 600 200 604 H164 V520 H128 Z"></path>
    <rect class="grip" x="164" y="520" width="26" height="78" rx="8"></rect>
    <circle class="pommel" cx="176" cy="612" r="16"></circle>
    <circle class="gem" cx="176" cy="612" r="5"></circle>
  </g>

  <g class="blade blade-knight">
    <path class="steel" d="M180 40 L208 150 L196 470 L180 522 L164 470 L152 150 Z"></path>
    <path class="fuller" d="M180 160 L184 190 L184 430 L180 452 L176 430 L176 190 Z"></path>
    <path class="ridge" d="M180 70 L188 160 L180 490 L172 160 Z"></path>
    <path class="guard" d="M48 512 L150 496 L164 522 L180 508 L196 522 L210 496 L312 512 L214 536 L180 548 L146 536 Z"></path>
    <circle class="gem" cx="180" cy="518" r="7"></circle>
    <rect class="grip" x="166" y="546" width="28" height="78" rx="3"></rect>
    <path class="wrap" d="M166 560 L194 574 M166 582 L194 596 M166 604 L194 618"></path>
    <circle class="pommel" cx="180" cy="642" r="18"></circle>
  </g>

  <g class="blade blade-rapier">
    <path class="steel" d="M174 28 H186 L184 520 H176 Z"></path>
    <path class="ridge" d="M180 48 L182 200 L180 500 L178 200 Z"></path>
    <ellipse class="guard" cx="180" cy="528" rx="46" ry="16"></ellipse>
    <rect class="grip" x="172" y="544" width="16" height="96" rx="8"></rect>
    <circle class="pommel" cx="180" cy="654" r="12"></circle>
    <circle class="gem" cx="180" cy="654" r="4"></circle>
  </g>

  <g class="blade blade-mystic">
    <path class="steel" d="M180 42 L204 140 L194 470 L180 520 L166 470 L156 140 Z"></path>
    <path class="chip" d="M180 190 l10 16 l-10 16 l-10 -16 Z"></path>
    <path class="chip" d="M180 280 l12 18 l-12 18 l-12 -18 Z"></path>
    <path class="chip" d="M180 370 l10 16 l-10 16 l-10 -16 Z"></path>
    <path class="guard" d="M70 508 L150 492 L180 530 L210 492 L290 508 L214 528 L180 548 L146 528 Z"></path>
    <circle class="gem" cx="180" cy="512" r="8"></circle>
    <rect class="grip" x="168" y="546" width="24" height="76" rx="3"></rect>
    <path class="pommel" d="M180 624 L196 648 L180 672 L164 648 Z"></path>
  </g>

  <g class="blade blade-ritual">
    <path class="steel" d="M180 70 L214 200 L206 460 L180 520 L154 460 L146 200 Z"></path>
    <path class="fuller" d="M180 190 L186 230 L186 420 L180 450 L174 420 L174 230 Z"></path>
    <circle class="guard ring-guard" cx="180" cy="528" r="42"></circle>
    <circle class="guard ring-guard" cx="180" cy="528" r="26"></circle>
    <circle class="gem" cx="180" cy="528" r="8"></circle>
    <rect class="grip" x="168" y="568" width="24" height="64" rx="3"></rect>
    <circle class="pommel" cx="180" cy="650" r="16"></circle>
  </g>

  <g class="blade blade-abyss">
    <path class="steel" d="M150 70 L196 40 L186 180 L204 320 L168 500 L180 548 L198 470 L176 300 L210 160 L176 90 Z"></path>
    <path class="ridge" d="M178 90 L190 200 L176 420"></path>
    <path class="guard" d="M70 500 L160 518 L180 500 L200 534 L250 520 L200 560 L180 540 L120 580 L70 500 Z"></path>
    <rect class="grip" x="166" y="548" width="26" height="74" rx="3"></rect>
    <path class="wrap" d="M166 562 L192 576 M166 584 L192 598"></path>
    <circle class="pommel" cx="180" cy="640" r="16"></circle>
    <circle class="gem" cx="180" cy="640" r="5"></circle>
  </g>

  <g class="blade blade-fang">
    <path class="steel" d="M180 30 L176 78 L208 108 L174 150 L214 196 L170 246 L218 300 L168 360 L214 420 L172 478 L180 528 L188 478 L146 420 L192 360 L142 300 L190 246 L146 196 L186 150 L152 108 L184 78 Z"></path>
    <path class="ridge" d="M180 70 L186 160 L180 500 L174 160 Z"></path>
    <path class="guard" d="M78 518 L160 500 L180 536 L200 500 L282 518 L200 552 L180 530 L160 552 Z"></path>
    <rect class="grip" x="166" y="548" width="28" height="76" rx="3"></rect>
    <path class="wrap" d="M166 562 L194 576 M166 586 L194 600"></path>
    <circle class="pommel" cx="180" cy="642" r="17"></circle>
    <circle class="gem" cx="180" cy="642" r="5"></circle>
  </g>

${LATE_BLADES}
  <g class="runes">
    <path class="rune" d="M180 236 l5 9 l-5 9 l-5 -9 Z"></path>
    <path class="rune" d="M180 286 l5 9 l-5 9 l-5 -9 Z"></path>
    <path class="rune" d="M180 336 l5 9 l-5 9 l-5 -9 Z"></path>
    <path class="rune" d="M180 386 l5 9 l-5 9 l-5 -9 Z"></path>
    <path class="rune" d="M180 436 l5 9 l-5 9 l-5 -9 Z"></path>
  </g>
</svg>`;

export function paintSword(root, stageIndex, enhance = 0) {
  const stage = STAGES[stageIndex];
  if (!stage || !root) return;
  root.classList.add("sword-rig");
  if (!root.querySelector("svg")) root.innerHTML = SVG;
  const svg = root.querySelector("svg");
  svg.dataset.variant = stage.variant;
  svg.querySelectorAll(".blade").forEach((node) => {
    node.classList.toggle("on", node.classList.contains(`blade-${stage.variant}`));
  });
  svg.dataset.aura = stage.aura;
  svg.dataset.enhance = String(enhance);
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

export function createSwordView(root) {
  root.classList.add("sword-rig");
  root.innerHTML = `<div class="sword-float">${SVG}</div>`;
  let clearTimer = 0;

  function set(view) {
    paintSword(root, view.stage, view.enhance);
  }

  function play(kind) {
    root.classList.remove("strike", "success", "fail", "destroy", "guard", "evolve", "great", "sell");
    void root.offsetWidth;
    root.classList.add(kind);
    window.clearTimeout(clearTimer);
    const life = kind === "destroy" || kind === "evolve" || kind === "great" ? 1400 : 720;
    clearTimer = window.setTimeout(() => root.classList.remove(kind), life);
  }

  return { set, play };
}
