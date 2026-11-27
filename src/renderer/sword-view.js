/**
 * 칼 실루엣.
 * 색은 stages.js의 CSS 변수로만 바뀐다.
 * 단계마다 실루엣이 다르고, 20단계는 흰 날과 각진 날개 가드다.
 * 참고 그림의 초승달 가드와 꽃 문양은 따르지 않는다.
 */

import { STAGES } from "../game/stages.js";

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

  <g class="blade blade-scale">
    <path class="steel" d="M180 40 L210 150 L198 470 L180 526 L162 470 L150 150 Z"></path>
    <path class="inlay" d="M168 180 Q180 196 192 180 Q180 210 168 180 Z"></path>
    <path class="inlay" d="M166 240 Q180 258 194 240 Q180 274 166 240 Z"></path>
    <path class="inlay" d="M168 304 Q180 322 192 304 Q180 338 168 304 Z"></path>
    <path class="inlay" d="M170 366 Q180 382 190 366 Q180 396 170 366 Z"></path>
    <path class="guard" d="M64 508 L150 488 L180 530 L210 488 L296 508 L214 546 L180 558 L146 546 Z"></path>
    <rect class="grip" x="166" y="554" width="28" height="74" rx="3"></rect>
    <path class="wrap" d="M166 568 L194 582 M166 592 L194 606"></path>
    <circle class="pommel" cx="180" cy="646" r="17"></circle>
    <circle class="gem" cx="180" cy="646" r="5"></circle>
  </g>

  <g class="blade blade-holy">
    <path class="steel" d="M180 36 L206 148 L194 470 L180 528 L166 470 L154 148 Z"></path>
    <path class="ridge" d="M180 68 L188 160 L180 496 L172 160 Z"></path>
    <path class="fuller" d="M180 180 L183 210 L183 420 L180 444 L177 420 L177 210 Z"></path>
    <path class="guard" d="M70 512 C120 488 150 512 180 524 C210 512 240 488 290 512 C240 544 210 556 180 558 C150 556 120 544 70 512 Z"></path>
    <rect class="grip" x="166" y="556" width="28" height="74" rx="4"></rect>
    <path class="wrap" d="M166 570 L194 584 M166 594 L194 608"></path>
    <circle class="pommel" cx="180" cy="648" r="18"></circle>
    <circle class="gem" cx="180" cy="648" r="6"></circle>
  </g>

  <g class="blade blade-cathedral">
    <path class="steel" d="M180 44 L220 170 L204 468 L180 530 L156 468 L140 170 Z"></path>
    <path class="ridge" d="M180 80 L196 180 L180 490 L164 180 Z"></path>
    <path class="fuller" d="M180 200 L186 230 L186 410 L180 440 L174 410 L174 230 Z"></path>
    <path class="guard" d="M40 516 L150 496 L180 534 L210 496 L320 516 L220 552 L180 566 L140 552 Z"></path>
    <circle class="gem" cx="78" cy="522" r="8"></circle>
    <circle class="gem" cx="282" cy="522" r="8"></circle>
    <rect class="grip" x="164" y="562" width="32" height="72" rx="4"></rect>
    <path class="wrap" d="M164 576 L196 590 M164 600 L196 614"></path>
    <circle class="pommel" cx="180" cy="652" r="18"></circle>
  </g>

  <g class="blade blade-legend">
    <path class="steel" d="M180 34 L212 150 L198 468 L180 528 L162 468 L148 150 Z"></path>
    <path class="fuller" d="M168 200 L180 226 L192 200 L180 248 Z"></path>
    <path class="fuller" d="M166 270 L180 300 L194 270 L180 326 Z"></path>
    <path class="fuller" d="M168 350 L180 378 L192 350 L180 400 Z"></path>
    <path class="ridge" d="M180 70 L186 150 L180 490 L174 150 Z"></path>
    <path class="guard" d="M52 510 L148 488 L180 532 L212 488 L308 510 L220 548 L180 562 L140 548 Z"></path>
    <circle class="gem" cx="180" cy="516" r="7"></circle>
    <rect class="grip" x="166" y="558" width="28" height="74" rx="3"></rect>
    <path class="wrap" d="M166 572 L194 586 M166 596 L194 610"></path>
    <circle class="pommel" cx="180" cy="650" r="18"></circle>
  </g>

  <g class="blade blade-crown">
    <path class="steel" d="M180 40 L208 150 L196 468 L180 524 L164 468 L152 150 Z"></path>
    <path class="inlay-line" d="M180 120 L188 200 L180 280 L172 360 L180 450"></path>
    <path class="guard" d="M60 508 H140 L160 492 H200 L220 508 H300 L230 540 H130 Z"></path>
    <circle class="gem" cx="120" cy="516" r="6"></circle>
    <circle class="gem" cx="240" cy="516" r="6"></circle>
    <rect class="grip" x="168" y="540" width="24" height="70" rx="3"></rect>
    <path class="pommel" d="M158 612 H202 L192 628 H168 Z M164 628 H196 L188 648 H180 L172 648 Z M172 648 H188 L180 668 Z"></path>
    <circle class="gem" cx="180" cy="634" r="4"></circle>
  </g>

  <g class="blade blade-star">
    <path class="steel" d="M180 36 L200 150 L190 472 L180 524 L170 472 L160 150 Z"></path>
    <path class="inlay" d="M180 200 l6 10 l-6 10 l-6 -10 Z"></path>
    <path class="inlay" d="M180 280 l7 12 l-7 12 l-7 -12 Z"></path>
    <path class="inlay" d="M180 360 l6 10 l-6 10 l-6 -10 Z"></path>
    <path class="guard" d="M180 490 L210 530 L180 548 L150 530 Z M180 500 L250 518 L180 536 L110 518 Z"></path>
    <circle class="gem" cx="180" cy="518" r="7"></circle>
    <rect class="grip" x="170" y="552" width="20" height="78" rx="8"></rect>
    <path class="pommel" d="M180 632 L196 650 L180 668 L164 650 Z"></path>
  </g>

  <g class="blade blade-storm">
    <path class="steel" d="M168 40 Q210 120 164 210 Q214 300 162 400 Q200 460 176 524 L190 524 Q214 450 176 390 Q226 290 180 200 Q214 120 192 48 Z"></path>
    <path class="ridge" d="M180 80 Q196 160 176 240 Q200 330 178 430"></path>
    <path class="guard" d="M70 512 L150 496 L180 530 L210 496 L290 500 L250 470 L220 508 L180 492 L140 508 L110 468 Z"></path>
    <rect class="grip" x="168" y="534" width="24" height="78" rx="3"></rect>
    <path class="wrap" d="M168 548 L192 562 M168 572 L192 586"></path>
    <circle class="pommel" cx="180" cy="630" r="16"></circle>
    <circle class="gem" cx="180" cy="630" r="5"></circle>
  </g>

  <g class="blade blade-mirror">
    <path class="steel" d="M180 48 L224 190 L206 460 L180 534 L154 460 L136 190 Z"></path>
    <path class="ridge" d="M180 90 L196 200 L180 490 L164 200 Z"></path>
    <path class="guard" d="M86 516 H274 L250 542 H110 Z"></path>
    <ellipse class="gem" cx="180" cy="524" rx="16" ry="8"></ellipse>
    <rect class="grip" x="166" y="544" width="28" height="76" rx="6"></rect>
    <circle class="pommel" cx="180" cy="638" r="16"></circle>
  </g>

  <g class="blade blade-glass">
    <path class="steel" d="M180 24 L196 120 L188 500 L180 560 L172 500 L164 120 Z"></path>
    <path class="inlay-line" d="M168 150 L166 470"></path>
    <path class="inlay-line" d="M192 150 L194 470"></path>
    <path class="ridge" d="M180 60 L183 160 L180 520 L177 160 Z"></path>
    <path class="guard" d="M108 528 L156 508 L180 546 L204 508 L252 528 L204 552 L180 536 L156 552 Z"></path>
    <circle class="gem" cx="180" cy="528" r="6"></circle>
    <rect class="grip" x="172" y="554" width="16" height="72" rx="3"></rect>
    <path class="pommel" d="M180 628 L194 646 L180 664 L166 646 Z"></path>
  </g>

  <g class="blade blade-divine">
    <path class="steel" d="M180 28 L214 168 L198 470 L180 534 L162 470 L146 168 Z"></path>
    <path class="ridge" d="M180 64 L188 170 L180 500 L172 170 Z"></path>
    <path class="inlay" d="M196 210 l7 12 l-7 12 l-7 -12 Z"></path>
    <path class="inlay" d="M198 268 l8 13 l-8 13 l-8 -13 Z"></path>
    <path class="inlay" d="M196 328 l7 12 l-7 12 l-7 -12 Z"></path>
    <path class="inlay" d="M194 386 l6 11 l-6 11 l-6 -11 Z"></path>
    <path class="guard" d="M180 508 L102 430 L70 458 L146 536 L180 514 Z"></path>
    <path class="guard" d="M180 508 L258 430 L290 458 L214 536 L180 514 Z"></path>
    <path class="inlay-line" d="M104 444 L148 496 M256 444 L212 496"></path>
    <circle class="gem" cx="180" cy="508" r="9"></circle>
    <rect class="grip" x="168" y="528" width="24" height="78" rx="3"></rect>
    <rect class="inlay" x="166" y="544" width="28" height="5"></rect>
    <rect class="inlay" x="166" y="566" width="28" height="5"></rect>
    <rect class="inlay" x="166" y="588" width="28" height="5"></rect>
    <path class="pommel" d="M180 612 L198 634 L180 656 L162 634 Z"></path>
    <circle class="gem" cx="180" cy="634" r="4"></circle>
  </g>

  <g class="runes">
    <path class="rune" d="M180 236 l5 9 l-5 9 l-5 -9 Z"></path>
    <path class="rune" d="M180 286 l5 9 l-5 9 l-5 -9 Z"></path>
    <path class="rune" d="M180 336 l5 9 l-5 9 l-5 -9 Z"></path>
    <path class="rune" d="M180 386 l5 9 l-5 9 l-5 -9 Z"></path>
    <path class="rune" d="M180 436 l5 9 l-5 9 l-5 -9 Z"></path>
  </g>
</svg>`;

export function createSwordView(root) {
  root.classList.add("sword-rig");
  root.innerHTML = `<div class="sword-float">${SVG}</div>`;
  const svg = root.querySelector("svg");
  let clearTimer = 0;

  function set(view) {
    const stage = STAGES[view.stage];
    svg.dataset.variant = stage.variant;
    svg.dataset.aura = stage.aura;
    svg.dataset.enhance = String(view.enhance);
    root.style.setProperty("--blade", stage.blade);
    root.style.setProperty("--blade-dark", stage.bladeDark);
    root.style.setProperty("--edge", stage.edge);
    root.style.setProperty("--guard", stage.guard);
    root.style.setProperty("--grip", stage.grip);
    root.style.setProperty("--wrap", stage.wrap);
    root.style.setProperty("--pommel", stage.pommel);
    root.style.setProperty("--gem", stage.gem);
    root.style.setProperty("--glow", stage.glow);
    root.style.setProperty("--enhance-t", String(view.enhance / 5));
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
