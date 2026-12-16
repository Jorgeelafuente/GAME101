/* ==========================================
   GAME 101 V1.0
   Progresión, vestuario y CLUB 101
========================================== */

/* EXPERIENCIA */

#progress10 {
  position: fixed;
  top: max(107px, calc(env(safe-area-inset-top) + 98px));
  left: max(14px, env(safe-area-inset-left));
  z-index: 5;

  width: 146px;
  padding: 8px 10px;

  background: #101927df;
  border: 1px solid #718a9255;
  border-radius: 9px;

  color: #e8f4ef;
  font: 11px system-ui;

  pointer-events: none;
}

#progress10 strong {
  display: block;
  font-size: 15px;
  color: #89e3d4;
}

#progress10 span {
  display: block;
  margin: 4px 0;
  font-variant-numeric: tabular-nums;
}

#progress10 i {
  display: block;
  height: 5px;
  background: #33424d;
  border-radius: 5px;
  overflow: hidden;
}

#progress10 b {
  display: block;
  height: 100%;
  background: #70d5b9;
  border-radius: 5px;
}

#progress10[hidden] {
  display: none !important;
}

/* TIENDA E INVENTARIO */

.outfitTabs {
  grid-template-columns:
    repeat(3, minmax(0, 1fr));
}

.outfitItems {
  max-height: min(32vh, 240px);
  overflow: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
}

.outfitItem {
  min-height: 77px;
}

.outfitFilter {
  width: 100%;
  padding: 7px;
  background: #1b2935;
  color: #eee;
  border: 1px solid #52616d;
  border-radius: 6px;
}

.outfitItem i {
  background: transparent;
  box-shadow: none;
  border: 0;
  width: 44px;
  height: 40px;
}

.outfitItem i svg {
  width: 100%;
  height: 100%;
  display: block;
}

.outfitPages {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
}

/* ==========================================
   CLUB 101
========================================== */

#club10 {
  position: fixed;
  inset: 0;
  z-index: 10000;

  background: #10171d;
  color: #eee;

  font: 14px system-ui;

  isolation: isolate;
  touch-action: none;
}

#club10 canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
  filter: none !important;
}

/* CABECERA DEL CLUB */

#club10 header {
  position: absolute;
  inset: 0 0 auto;
  z-index: 2;

  display: flex;
  align-items: center;
  gap: 12px;

  padding: 12px max(
    16px,
    env(safe-area-inset-right)
  );

  background: #18232ddd;
  color: #f0dfb9;
}

#club10 header span {
  margin-left: auto;
  font-weight: 700;
}

/* BOTONES Y DESPLEGABLES */

#club10 button,
#club10 select {
  font: inherit;

  background: #253643;
  color: #f4ead7;

  border: 1px solid #8b806d;
  border-radius: 9px;

  padding: 10px;

  cursor: pointer;
}

#club10 button:disabled {
  opacity: .45;
  cursor: default;
}

/* PUNTO DE MIRA */

#club10 .clubCross {
  position: absolute;
  left: 50%;
  top: 50%;

  transform: translate(-50%, -50%);

  pointer-events: none;
  color: white;
}

/* MENSAJES */

#club10 .clubStatus {
  position: absolute;
  bottom: 15px;
  left: 50%;

  transform: translateX(-50%);

  max-width: 65%;
  margin: 0;
  padding: 7px 12px;

  border-radius: 9px;
  background: #14222cdd;

  text-align: center;
  pointer-events: none;
}

/* JOYSTICK */

#club10 .clubPad {
  position: absolute;

  bottom: max(
    50px,
    env(safe-area-inset-bottom)
  );

  left: 18px;

  width: 98px;
  height: 98px;

  border-radius: 50%;
  border: 1px solid #d5dad766;
  background: #192934aa;

  display: grid;
  place-items: center;

  touch-action: none;
}

#club10 .clubPad i {
  width: 40px;
  height: 40px;

  border-radius: 50%;
  background: #c9d5d9bb;

  pointer-events: none;
}

/* INTERACCIONES */

#club10 .clubUse,
#club10 .clubDrink {
  position: absolute;

  right: 18px;
  bottom: 60px;

  max-width: 145px;
}

#club10 .clubDrink {
  bottom: 118px;
}

/* PANELES DE JUEGO Y BAR */

#club10 .clubPanel {
  position: absolute;

  top: 50%;
  left: 50%;

  transform: translate(-50%, -50%);

  width: min(420px, 90vw);
  max-height: 76dvh;

  overflow: auto;
  overscroll-behavior: contain;

  touch-action: pan-y;

  background: #17242ef5;

  border: 1px solid #a68f67;
  border-radius: 14px;

  padding: 16px;

  box-shadow: 0 14px 60px #0009;

  display: grid;
  gap: 8px;

  z-index: 3;
}

#club10 .clubPanel h2,
#club10 .clubPanel p {
  margin: 0;
  line-height: 1.35;
}

/* RESULTADOS DE TRAGAPERRAS */

#club10 .clubReels {
  font-size: 26px;
  text-align: center;
  letter-spacing: 5px;
}

#club10 [hidden] {
  display: none !important;
}

/* ADAPTACIÓN A ORDENADOR */

@media (pointer: fine) {

  #club10 .clubPad {
    display: none;
  }
}

/* ADAPTACIÓN A MÓVIL HORIZONTAL */

@media (orientation: landscape)
and (max-height: 520px) {

  #progress10 {
    top: 87px;
    width: 118px;
    padding: 4px 7px;
  }

  #progress10 strong {
    font-size: 12px;
  }

  .outfitItems {
    max-height: 100px;
  }

  .outfitItem {
    min-height: 55px;
  }

  #zonePanel:has(.outfit09) {
    max-height: 86dvh;
    overflow: auto;
    touch-action: pan-y;
  }
}

@media (max-height: 520px) {

  #club10 .clubPanel {
    max-height: 70dvh;
    padding: 9px;
    gap: 5px;
  }

  #club10 button,
  #club10 select {
    padding: 7px;
  }
}
