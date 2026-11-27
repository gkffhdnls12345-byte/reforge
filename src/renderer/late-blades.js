/**
 * 용비늘검부터 40단계까지의 실루엣.
 * 앞의 열 자루보다 장식이 많고, 뒤로 갈수록 겹이 늘어난다.
 * 초승달 가드와 꽃 문양, 흰 손잡이 감개, 양파형 포멜은 쓰지 않는다.
 */

export const LATE_BLADES = `
  <g class="blade blade-scale">
    <path class="steel" d="M180 36 L214 150 L200 470 L180 530 L160 470 L146 150 Z"></path>
    <path class="inlay" d="M150 190 Q168 210 150 230 Q168 250 150 270 Q168 290 150 310 Q168 330 150 350 Q168 370 150 390"></path>
    <path class="inlay" d="M210 190 Q192 210 210 230 Q192 250 210 270 Q192 290 210 310 Q192 330 210 350 Q192 370 210 390"></path>
    <path class="guard" d="M48 500 L150 486 L180 528 L210 486 L312 500 L250 470 L220 508 L180 492 L140 508 L110 470 Z"></path>
    <circle class="gem" cx="180" cy="512" r="8"></circle>
    <rect class="grip" x="166" y="536" width="28" height="78" rx="3"></rect>
    <path class="pommel" d="M180 618 L198 640 L180 662 L162 640 Z"></path>
  </g>

  <g class="blade blade-holy">
    <path class="steel" d="M180 28 L208 140 L196 468 L180 528 L164 468 L152 140 Z"></path>
    <path class="ridge" d="M180 60 L190 160 L180 500 L170 160 Z"></path>
    <circle class="guard ring-guard" cx="180" cy="500" r="54"></circle>
    <path class="guard" d="M70 520 H290 L250 548 H110 Z"></path>
    <circle class="gem" cx="180" cy="500" r="10"></circle>
    <rect class="grip" x="168" y="548" width="24" height="80" rx="3"></rect>
    <circle class="pommel" cx="180" cy="646" r="16"></circle>
  </g>

  <g class="blade blade-cathedral">
    <path class="steel" d="M180 48 L228 180 L208 460 L180 528 L152 460 L132 180 Z"></path>
    <path class="fuller" d="M180 190 L188 230 L188 400 L180 430 L172 400 L172 230 Z"></path>
    <path class="guard" d="M36 508 H150 L166 488 H194 L210 508 H324 L250 470 L220 516 L180 500 L140 516 L110 470 Z"></path>
    <rect class="gem" x="70" y="498" width="14" height="14"></rect>
    <rect class="gem" x="276" y="498" width="14" height="14"></rect>
    <rect class="grip" x="164" y="528" width="32" height="86" rx="2"></rect>
    <path class="pommel" d="M156 618 H204 L188 642 H172 Z M164 642 H196 L180 668 Z"></path>
  </g>

  <g class="blade blade-legend">
    <path class="steel" d="M180 30 L216 160 L198 468 L180 530 L162 468 L144 160 Z"></path>
    <path class="inlay" d="M166 200 L180 228 L194 200 L180 250 Z"></path>
    <path class="inlay" d="M162 280 L180 314 L198 280 L180 340 Z"></path>
    <path class="inlay" d="M166 370 L180 400 L194 370 L180 422 Z"></path>
    <path class="guard" d="M40 512 L148 488 L180 536 L212 488 L320 512 L230 548 L180 564 L130 548 Z"></path>
    <circle class="gem" cx="180" cy="516" r="8"></circle>
    <rect class="grip" x="166" y="560" width="28" height="72" rx="3"></rect>
    <circle class="pommel" cx="180" cy="650" r="18"></circle>
  </g>

  <g class="blade blade-crown">
    <path class="steel" d="M180 36 L210 150 L196 470 L180 526 L164 470 L150 150 Z"></path>
    <path class="inlay-line" d="M164 160 L162 460 M196 160 L198 460"></path>
    <path class="guard" d="M70 520 H130 L142 492 H160 L172 516 H188 L200 492 H218 L230 520 H290 L236 552 H124 Z"></path>
    <path class="pommel" d="M150 620 H210 L198 636 H162 Z M156 636 H204 L192 654 H168 Z M164 654 H196 L180 678 Z"></path>
    <rect class="grip" x="168" y="552" width="24" height="66" rx="2"></rect>
    <circle class="gem" cx="180" cy="640" r="5"></circle>
  </g>

  <g class="blade blade-star">
    <path class="steel" d="M180 24 L198 140 L188 470 L180 528 L172 470 L162 140 Z"></path>
    <path class="inlay" d="M180 180 l8 14 l-8 14 l-8 -14 Z"></path>
    <path class="inlay" d="M180 250 l10 16 l-10 16 l-10 -16 Z"></path>
    <path class="inlay" d="M180 330 l8 14 l-8 14 l-8 -14 Z"></path>
    <path class="inlay" d="M180 400 l7 12 l-7 12 l-7 -12 Z"></path>
    <path class="guard" d="M180 470 L230 520 L180 560 L130 520 Z"></path>
    <path class="guard" d="M180 488 L250 508 L180 528 L110 508 Z"></path>
    <circle class="gem" cx="180" cy="514" r="9"></circle>
    <rect class="grip" x="170" y="560" width="20" height="70" rx="8"></rect>
    <path class="pommel" d="M180 632 L198 652 L180 672 L162 652 Z"></path>
  </g>

  <g class="blade blade-storm">
    <path class="steel" d="M186 28 L150 90 L200 150 L146 220 L206 290 L142 370 L198 450 L168 530 L190 530 L214 440 L168 350 L220 270 L160 190 L214 120 L176 48 Z"></path>
    <path class="ridge" d="M176 80 L194 170 L168 260 L200 350 L174 450"></path>
    <path class="guard" d="M60 520 L150 500 L180 536 L210 500 L300 512 L250 468 L214 508 L180 488 L146 508 L110 466 Z"></path>
    <rect class="grip" x="168" y="540" width="24" height="74" rx="3"></rect>
    <circle class="pommel" cx="180" cy="632" r="16"></circle>
    <circle class="gem" cx="180" cy="632" r="5"></circle>
  </g>

  <g class="blade blade-mirror">
    <path class="steel" d="M180 40 L150 160 L162 250 L150 360 L168 470 L180 534 L192 470 L210 360 L198 250 L210 160 Z"></path>
    <path class="ridge" d="M180 80 L188 180 L180 490 L172 180 Z"></path>
    <path class="inlay-line" d="M164 170 L158 450 M196 170 L202 450"></path>
    <path class="guard" d="M78 516 H282 L248 546 H112 Z"></path>
    <polygon class="gem" points="180,500 194,516 180,532 166,516"></polygon>
    <rect class="grip" x="166" y="546" width="28" height="74" rx="4"></rect>
    <polygon class="pommel" points="180,624 198,644 180,664 162,644"></polygon>
  </g>

  <g class="blade blade-glass">
    <path class="steel" d="M180 18 L194 110 L186 500 L180 568 L174 500 L166 110 Z"></path>
    <path class="inlay-line" d="M168 140 L164 490 M192 140 L196 490"></path>
    <path class="guard" d="M100 536 L150 508 L180 552 L210 508 L260 536 L214 568 L180 552 L146 568 Z"></path>
    <path class="inlay" d="M118 528 l8 8 l-8 8 l-8 -8 Z M242 528 l8 8 l-8 8 l-8 -8 Z"></path>
    <circle class="gem" cx="180" cy="534" r="7"></circle>
    <rect class="grip" x="172" y="566" width="16" height="70" rx="2"></rect>
    <path class="pommel" d="M180 638 L196 658 L180 678 L164 658 Z"></path>
  </g>

  <g class="blade blade-divine">
    <path class="steel" d="M180 26 L216 160 L198 468 L180 532 L162 468 L144 160 Z"></path>
    <path class="inlay" d="M198 200 l8 12 l-8 12 l-8 -12 Z"></path>
    <path class="inlay" d="M200 260 l8 13 l-8 13 l-8 -13 Z"></path>
    <path class="inlay" d="M198 322 l7 12 l-7 12 l-7 -12 Z"></path>
    <path class="guard" d="M180 500 L96 430 L62 462 L140 532 L180 512 Z"></path>
    <path class="guard" d="M180 500 L264 430 L298 462 L220 532 L180 512 Z"></path>
    <path class="guard" d="M180 518 L120 560 L180 548 L240 560 Z"></path>
    <circle class="gem" cx="180" cy="508" r="9"></circle>
    <rect class="grip" x="168" y="548" width="24" height="72" rx="2"></rect>
    <rect class="inlay" x="166" y="562" width="28" height="4"></rect>
    <rect class="inlay" x="166" y="580" width="28" height="4"></rect>
    <path class="pommel" d="M180 624 L200 648 L180 672 L160 648 Z"></path>
  </g>

  <g class="blade blade-eclipse">
    <path class="steel" d="M180 34 L206 150 L196 470 L180 528 L164 470 L154 150 Z"></path>
    <circle class="fuller" cx="180" cy="250" r="28"></circle>
    <circle class="chip" cx="180" cy="250" r="14"></circle>
    <path class="guard" d="M64 512 Q180 470 296 512 Q180 560 64 512 Z"></path>
    <circle class="gem" cx="180" cy="516" r="8"></circle>
    <rect class="grip" x="168" y="548" width="24" height="74" rx="10"></rect>
    <circle class="pommel" cx="180" cy="640" r="16"></circle>
  </g>

  <g class="blade blade-frost">
    <path class="steel" d="M180 20 L200 120 L168 200 L206 280 L164 370 L198 460 L180 540 L162 460 L196 370 L154 280 L192 200 L160 120 Z"></path>
    <path class="ridge" d="M180 70 L186 180 L180 500 L174 180 Z"></path>
    <path class="guard" d="M70 520 L140 500 L160 540 L180 508 L200 540 L220 500 L290 520 L220 560 L180 548 L140 560 Z"></path>
    <path class="inlay" d="M108 512 l6 10 l-6 10 l-6 -10 Z M252 512 l6 10 l-6 10 l-6 -10 Z"></path>
    <rect class="grip" x="168" y="556" width="24" height="70" rx="2"></rect>
    <path class="pommel" d="M180 628 L196 650 L180 672 L164 650 Z"></path>
  </g>

  <g class="blade blade-tide">
    <path class="steel" d="M150 70 Q230 140 210 240 Q250 340 190 430 Q230 490 176 540 L160 520 Q210 470 176 400 Q230 320 176 230 Q196 150 140 96 Z"></path>
    <path class="ridge" d="M156 110 Q200 180 190 260 Q214 350 176 450"></path>
    <path class="guard" d="M90 500 Q180 470 270 510 Q220 470 180 530 Q140 470 100 530 Z"></path>
    <rect class="grip" x="164" y="530" width="26" height="78" rx="12"></rect>
    <circle class="pommel" cx="176" cy="624" r="16"></circle>
    <circle class="gem" cx="176" cy="624" r="5"></circle>
  </g>

  <g class="blade blade-obsidian">
    <path class="steel" d="M180 40 L230 190 L210 460 L180 530 L150 460 L130 190 Z"></path>
    <path class="ridge" d="M180 90 L196 200 L180 480 L164 200 Z"></path>
    <path class="guard" d="M50 516 L150 500 L170 536 L180 516 L190 536 L210 500 L310 516 L230 560 L180 548 L130 560 Z"></path>
    <path class="inlay" d="M70 508 L86 530 L70 552 L54 530 Z M290 508 L306 530 L290 552 L274 530 Z"></path>
    <circle class="gem" cx="180" cy="524" r="10"></circle>
    <rect class="grip" x="164" y="552" width="32" height="74"></rect>
    <rect class="pommel" x="156" y="630" width="48" height="22"></rect>
  </g>

  <g class="blade blade-plume">
    <path class="steel" d="M180 30 L208 140 L170 200 L214 270 L166 340 L210 420 L176 500 L180 534 L184 500 L194 420 L150 340 L186 270 L152 200 L166 140 Z"></path>
    <path class="guard" d="M180 500 L90 430 L70 470 L150 530 L180 514 Z"></path>
    <path class="guard" d="M180 500 L270 430 L290 470 L210 530 L180 514 Z"></path>
    <circle class="gem" cx="180" cy="508" r="8"></circle>
    <rect class="grip" x="168" y="532" width="24" height="76" rx="3"></rect>
    <circle class="pommel" cx="180" cy="626" r="16"></circle>
  </g>

  <g class="blade blade-trench">
    <path class="steel" d="M168 36 H192 L188 200 L210 280 L188 420 L176 530 L168 500 L156 400 L176 260 L160 180 Z"></path>
    <path class="guard" d="M80 500 L160 520 L150 560 L120 540 Z"></path>
    <path class="guard" d="M280 500 L200 520 L210 560 L240 540 Z"></path>
    <circle class="gem" cx="180" cy="524" r="7"></circle>
    <rect class="grip" x="166" y="548" width="28" height="72" rx="3"></rect>
    <circle class="pommel" cx="180" cy="640" r="18"></circle>
  </g>

  <g class="blade blade-seal">
    <path class="steel" d="M180 48 L220 170 L206 460 L180 526 L154 460 L140 170 Z"></path>
    <rect class="inlay" x="168" y="210" width="24" height="18"></rect>
    <rect class="inlay" x="168" y="260" width="24" height="18"></rect>
    <rect class="inlay" x="168" y="310" width="24" height="18"></rect>
    <rect class="inlay" x="168" y="360" width="24" height="18"></rect>
    <path class="guard" d="M48 500 H312 V548 H48 Z"></path>
    <rect class="gem" x="168" y="512" width="24" height="24"></rect>
    <rect class="grip" x="164" y="548" width="32" height="78"></rect>
    <rect class="pommel" x="152" y="630" width="56" height="24"></rect>
  </g>

  <g class="blade blade-twin">
    <path class="steel" d="M156 40 H172 L170 500 H158 Z"></path>
    <path class="steel" d="M188 40 H204 L202 500 H190 Z"></path>
    <path class="ridge" d="M164 70 L166 470 M196 70 L194 470"></path>
    <path class="guard" d="M70 508 H290 L250 544 H110 Z"></path>
    <circle class="gem" cx="180" cy="520" r="8"></circle>
    <rect class="grip" x="168" y="544" width="24" height="78" rx="3"></rect>
    <circle class="pommel" cx="180" cy="640" r="16"></circle>
  </g>

  <g class="blade blade-measure">
    <path class="steel" d="M172 24 H188 L186 520 H174 Z"></path>
    <path class="inlay-line" d="M168 80 H188 M168 140 H186 M168 200 H188 M168 260 H186 M168 320 H188 M168 380 H186 M168 440 H188"></path>
    <circle class="guard" cx="180" cy="534" r="36"></circle>
    <circle class="gem" cx="180" cy="534" r="8"></circle>
    <rect class="grip" x="170" y="570" width="20" height="70" rx="2"></rect>
    <circle class="pommel" cx="180" cy="656" r="14"></circle>
  </g>

  <g class="blade blade-night">
    <path class="steel" d="M180 32 L210 160 L196 470 L180 530 L164 470 L150 160 Z"></path>
    <path class="fuller" d="M180 140 L188 200 L172 280 L190 360 L170 450 L180 490"></path>
    <path class="guard" d="M60 512 H300 L240 548 H120 Z"></path>
    <circle class="gem" cx="180" cy="520" r="9"></circle>
    <rect class="grip" x="166" y="548" width="28" height="74" rx="3"></rect>
    <circle class="pommel" cx="180" cy="640" r="16"></circle>
  </g>

  <g class="blade blade-drake">
    <path class="steel" d="M180 28 L220 140 L200 470 L180 532 L160 470 L140 140 Z"></path>
    <path class="inlay" d="M154 180 Q170 200 154 220 Q170 240 154 260 Q170 280 154 300 Q170 320 154 340 Q170 360 154 380 Q170 400 154 420"></path>
    <path class="inlay" d="M206 180 Q190 200 206 220 Q190 240 206 260 Q190 280 206 300 Q190 320 206 340 Q190 360 206 380 Q190 400 206 420"></path>
    <path class="guard" d="M40 508 L150 488 L180 536 L210 488 L320 508 L240 460 L210 512 L180 492 L150 512 L120 460 Z"></path>
    <circle class="gem" cx="180" cy="514" r="11"></circle>
    <rect class="grip" x="164" y="544" width="32" height="74" rx="3"></rect>
    <path class="pommel" d="M180 622 L202 648 L180 674 L158 648 Z"></path>
  </g>

  <g class="blade blade-chapel">
    <path class="steel" d="M180 44 L236 190 L214 450 L180 520 L146 450 L124 190 Z"></path>
    <path class="fuller" d="M180 180 L190 230 L190 400 L180 430 L170 400 L170 230 Z"></path>
    <path class="guard" d="M30 500 L160 484 L180 530 L200 484 L330 500 L240 450 L200 512 L180 490 L160 512 L120 450 Z"></path>
    <circle class="gem" cx="70" cy="492" r="8"></circle>
    <circle class="gem" cx="290" cy="492" r="8"></circle>
    <rect class="grip" x="162" y="528" width="36" height="100" rx="3"></rect>
    <rect class="pommel" x="150" y="632" width="60" height="22"></rect>
  </g>

  <g class="blade blade-hour">
    <path class="steel" d="M150 50 L210 50 L196 180 L168 260 L196 360 L210 500 L180 540 L150 500 L164 360 L192 260 L164 180 Z"></path>
    <circle class="fuller" cx="180" cy="260" r="16"></circle>
    <path class="guard" d="M70 520 H290 L240 556 H120 Z"></path>
    <circle class="gem" cx="180" cy="528" r="8"></circle>
    <rect class="grip" x="168" y="556" width="24" height="60" rx="3"></rect>
    <circle class="guard ring-guard" cx="180" cy="640" r="22"></circle>
    <circle class="gem" cx="180" cy="640" r="6"></circle>
  </g>

  <g class="blade blade-throne">
    <path class="steel" d="M180 40 L224 170 L206 460 L180 524 L154 460 L136 170 Z"></path>
    <path class="ridge" d="M180 80 L196 180 L180 480 L164 180 Z"></path>
    <path class="guard" d="M50 530 H120 L132 492 H148 L160 524 H176 L188 492 H200 L212 524 H228 L240 492 H310 V546 H50 Z"></path>
    <circle class="gem" cx="180" cy="520" r="10"></circle>
    <rect class="grip" x="164" y="546" width="32" height="76"></rect>
    <path class="pommel" d="M150 626 H210 L198 644 H162 Z M156 644 H204 L180 672 Z"></path>
  </g>

  <g class="blade blade-galaxy">
    <path class="steel" d="M174 22 H186 L184 520 H176 Z"></path>
    <circle class="inlay" cx="180" cy="120" r="4"></circle>
    <circle class="inlay" cx="180" cy="180" r="3"></circle>
    <circle class="inlay" cx="180" cy="230" r="5"></circle>
    <circle class="inlay" cx="180" cy="290" r="3"></circle>
    <circle class="inlay" cx="180" cy="350" r="4"></circle>
    <circle class="inlay" cx="180" cy="420" r="3"></circle>
    <path class="guard" d="M180 500 C240 470 280 540 180 560 C80 540 120 470 180 500 Z"></path>
    <circle class="gem" cx="180" cy="528" r="8"></circle>
    <rect class="grip" x="172" y="560" width="16" height="78" rx="8"></rect>
    <circle class="pommel" cx="180" cy="654" r="12"></circle>
  </g>

  <g class="blade blade-solar">
    <path class="steel" d="M180 24 L206 90 L190 150 L214 210 L188 270 L216 340 L186 420 L204 490 L180 536 L156 490 L174 420 L144 340 L172 270 L146 210 L170 150 L154 90 Z"></path>
    <circle class="guard" cx="180" cy="530" r="48"></circle>
    <circle class="gem" cx="180" cy="530" r="16"></circle>
    <rect class="grip" x="168" y="578" width="24" height="64" rx="3"></rect>
    <circle class="pommel" cx="180" cy="658" r="16"></circle>
  </g>

  <g class="blade blade-unnamed">
    <path class="steel" d="M180 36 L208 160 L194 470 L180 528 L166 470 L158 180 Z"></path>
    <path class="guard" d="M40 500 L168 516 L180 548 L210 520 L250 536 L200 564 L160 540 L70 570 Z"></path>
    <circle class="gem" cx="196" cy="530" r="7"></circle>
    <rect class="grip" x="168" y="552" width="22" height="78" rx="2"></rect>
    <path class="pommel" d="M166 634 H206 L190 660 H174 Z"></path>
  </g>

  <g class="blade blade-pact">
    <path class="steel" d="M180 40 L212 160 L198 468 L180 526 L162 468 L148 160 Z"></path>
    <rect class="inlay" x="166" y="220" width="28" height="22"></rect>
    <path class="guard" d="M64 508 H296 L240 548 H120 Z"></path>
    <circle class="gem" cx="180" cy="520" r="8"></circle>
    <rect class="grip" x="168" y="548" width="24" height="70" rx="3"></rect>
    <circle class="guard ring-guard" cx="214" cy="570" r="8"></circle>
    <circle class="guard ring-guard" cx="214" cy="594" r="8"></circle>
    <circle class="guard ring-guard" cx="214" cy="618" r="8"></circle>
    <circle class="pommel" cx="180" cy="636" r="16"></circle>
  </g>

  <g class="blade blade-rift">
    <path class="steel" d="M148 40 L170 40 L166 520 L156 540 L148 500 Z"></path>
    <path class="steel" d="M190 40 L212 40 L212 500 L204 540 L194 520 Z"></path>
    <path class="ridge" d="M180 80 L184 200 L176 320 L184 440 L180 520"></path>
    <path class="guard" d="M50 508 H150 L180 548 L210 508 H310 L230 560 H130 Z"></path>
    <circle class="gem" cx="180" cy="524" r="8"></circle>
    <rect class="grip" x="166" y="556" width="28" height="72" rx="3"></rect>
    <path class="pommel" d="M180 632 L200 656 L180 680 L160 656 Z"></path>
  </g>

  <g class="blade blade-close">
    <path class="steel" d="M180 16 L222 150 L204 460 L180 528 L156 460 L138 150 Z"></path>
    <path class="inlay" d="M204 190 l8 12 l-8 12 l-8 -12 Z"></path>
    <path class="inlay" d="M206 250 l9 14 l-9 14 l-9 -14 Z"></path>
    <path class="inlay" d="M204 314 l8 12 l-8 12 l-8 -12 Z"></path>
    <path class="inlay" d="M202 376 l7 11 l-7 11 l-7 -11 Z"></path>
    <path class="guard" d="M180 492 L88 418 L48 456 L136 528 L180 506 Z"></path>
    <path class="guard" d="M180 492 L272 418 L312 456 L224 528 L180 506 Z"></path>
    <path class="guard" d="M180 508 L112 470 L92 496 L150 540 L180 522 Z"></path>
    <path class="guard" d="M180 508 L248 470 L268 496 L210 540 L180 522 Z"></path>
    <circle class="guard ring-guard" cx="180" cy="500" r="22"></circle>
    <circle class="gem" cx="180" cy="500" r="8"></circle>
    <rect class="grip" x="166" y="540" width="28" height="78" rx="2"></rect>
    <rect class="inlay" x="164" y="554" width="32" height="5"></rect>
    <rect class="inlay" x="164" y="574" width="32" height="5"></rect>
    <rect class="inlay" x="164" y="594" width="32" height="5"></rect>
    <path class="pommel" d="M180 622 L204 650 L180 678 L156 650 Z"></path>
    <circle class="gem" cx="180" cy="650" r="5"></circle>
  </g>
`;
