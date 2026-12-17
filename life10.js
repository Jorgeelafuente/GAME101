/* GAME 101 V1.0.1
   Única hoja de estilos del salón */

* {
  box-sizing: border-box;
}

:root {
  color-scheme: dark;
  font: 14px system-ui, sans-serif;
}

body {
  margin: 0;
  background: #101820;
  color: #e6eeef;
  overflow: hidden;
}

[hidden] {
  display: none !important;
}

button,
select,
input {
  font: inherit;
}

button,
select {
  color: #e6eeef;
  background: #263741;
  border: 1px solid #667d86;
  border-radius: 8px;
  padding: 9px 13px;
  cursor: pointer;
}

button:disabled {
  opacity: .45;
  cursor: default;
}

button:focus-visible {
  outline: 2px solid #73f7e6;
}

/* ESCENARIO */

#scene {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
}

body.room-dark #scene {
  filter: brightness(.38) saturate(.72);
}

/* CABECERA */

#topbar {
  position: fixed;
  inset: 0 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  z-index: 6;
  pointer-events: none;
}

#topbar nav {
  display: flex;
  gap: 8px;
  pointer-events: auto;
}

#topbar button {
  width: 42px;
  height: 42px;
  font-size: 20px;
  padding: 0;
  background: #18242bda;
}

.brand {
  font-weight: 900;
  font-size: 23px;
  letter-spacing: 1.5px;
  text-shadow: 0 2px 6px #000;
}

.brand i {
  font-style: normal;
  color: #83dfcf;
}

.brand small {
  display: block;
  font-size: 10px;
  letter-spacing: 2px;
}

#quality {
  position: fixed;
  bottom: 8px;
  left: 12px;
  color: #c1d4d7;
  font-size: 10px;
  pointer-events: none;
}

/* PANELES */

.panel {
  position: fixed;
  z-index: 9;
  border: 1px solid #61767f;
  background: #14222ef5;
  border-radius: 13px;
  padding: 14px;
  display: grid;
  gap: 8px;
  width: min(340px, 90vw);
  max-height: 80dvh;
  overflow: auto;
  touch-action: pan-y;
}

.panel h2,
.panel p {
  margin: 0;
}

#settings,
#directory {
  right: 12px;
  top: 66px;
}

#settings label {
  display: flex;
  align-items: center;
  gap: 8px;
}

#settings input[type=range] {
  min-width: 0;
  flex: 1;
}

#machines {
  display: grid;
  gap: 5px;
}

#zonePanel {
  left: 50%;
  bottom: 16px;
  transform: translateX(-50%);
  width: min(430px, 94vw);
  max-height: 57dvh;
}

#zoneActions {
  display: grid;
  gap: 6px;
}

#zoneActions label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

#zoneActions input[type=range] {
  min-width: 0;
  flex: 1;
}

/* PUNTO DE MIRA */

#cross {
  position: fixed;
  left: 50%;
  top: 50%;
  width: 7px;
  height: 7px;
  border: 1px solid white;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

#cross.ready {
  background: #7ce6cb;
  box-shadow: 0 0 8px #7ce6cb;
}

/* CONTROLES TÁCTILES */

#walkControls {
  pointer-events: none;
}

#joystick {
  position: fixed;
  bottom: 28px;
  left: 20px;
  width: 100px;
  height: 100px;
  border: 1px solid #b5c8cd77;
  border-radius: 50%;
  background: #172a3677;
  touch-action: none;
  pointer-events: auto;
}

#stick {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 40px;
  height: 40px;
  background: #c5d8dfaa;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

#interact,
#throwPaper,
#drink08 {
  position: fixed;
  right: 18px;
  bottom: 28px;
  width: 60px;
  height: 60px;
  font-size: 22px;
  border-radius: 50%;
  pointer-events: auto;
  touch-action: none;
  z-index: 8;
  background: #203746dc;
}

#throwPaper,
#drink08 {
  bottom: 100px;
  border-color: #e4cf9b;
}

#throwPaper.aiming {
  background: #9a7744;
}

#trajectory08 {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 3;
  pointer-events: none;
}

/* Se conservan las manos tridimensionales */

#paperHand,
#carryDrink08,
#walkHands,
#drinkHand {
  display: none !important;
}

#exitFade {
  position: fixed;
  inset: 0;
  z-index: 20;
  background: #000;
  opacity: 0;
  pointer-events: none;
}

/* ECONOMÍA Y EXPERIENCIA */

#notice08 {
  position: fixed;
  z-index: 19;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  max-width: 80vw;
  padding: 9px 14px;
  border-radius: 8px;
  background: #21313eee;
  color: #ffe3a2;
  pointer-events: none;
}

#wallet08,
#progress10 {
  position: fixed;
  z-index: 5;
  left: 14px;
  background: #101927dc;
  border: 1px solid #718a9255;
  padding: 7px 10px;
  border-radius: 9px;
  pointer-events: none;
}

#wallet08 {
  top: 70px;
  color: #ffe3a2;
  font-weight: 800;
}

#progress10 {
  top: 108px;
  width: 144px;
  font-size: 11px;
}

#progress10 strong {
  display: block;
  color: #8ee4ce;
  font-size: 14px;
}

#progress10 span {
  display: block;
  margin: 4px 0;
}

#progress10 i {
  display: block;
  height: 5px;
  background: #344651;
  border-radius: 5px;
  overflow: hidden;
}

#progress10 b {
  display: block;
  height: 100%;
  background: #71d7b9;
}

/* TIENDA Y VESTUARIO */

.outfitTabs,
.outfitItems,
.vendorList {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}

.outfitItem {
  display: grid;
  justify-items: center;
  gap: 3px;
  font-size: 11px;
  padding: 6px 3px;
  min-width: 0;
}

.outfitItem i {
  width: 42px;
  height: 40px;
}

.outfitItem svg {
  width: 100%;
  height: 100%;
}

.outfitItem strong {
  overflow-wrap: anywhere;
}

.outfitItems {
  max-height: 24dvh;
  overflow: auto;
  touch-action: pan-y;
}

.outfitFilter {
  width: 100%;
  padding: 8px;
  border-radius: 7px;
  background: #253641;
  border: 1px solid #61767f;
  color: inherit;
}

.outfitTabs button[aria-pressed=true] {
  border-color: #73f7e6;
  background: #28504d;
}

.outfitPages {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.outfitTitle,
.vendorTitle {
  color: #84e4cf;
  font-weight: 800;
}

.outfitStatus,
.vendorStatus {
  font-size: 12px;
  color: #d5c9aa;
}

/* FUTUROS VIDEOJUEGOS */

#cabUI {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  z-index: 7;
}

#gameUI {
  position: fixed;
  inset: 0;
  z-index: 15;
  background: #101821;
  display: flex;
  flex-direction: column;
  padding: 8px;
  gap: 5px;
}

.gamebar {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}

.gamebar b {
  margin-right: auto;
}

#gameHelp {
  margin: 0;
  font-size: 12px;
}

#stage {
  flex: 1;
  min-height: 0;
  display: grid;
  place-items: center;
}

#playScreen {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  touch-action: none;
}

#pads {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.playerPad {
  display: grid;
  gap: 3px;
  text-align: center;
}

.playerPad button {
  touch-action: none;
  padding: 6px 10px;
}

#gameUI.cabinet {
  inset: auto 0 0;
  background: #14222eee;
}

#gameUI.cabinet #stage,
#gameUI.cabinet #pads {
  display: none;
}

/* ==========================================
   CLUB 101
========================================== */

#club10 {
  position: fixed;
  inset: 0;
  z-index: 10000;
  background: #101820;
  isolation: isolate;
}

#club10 canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
}

#club10 header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: #17232de8;
}

#club10 header span {
  margin-left: auto;
}

.clubCross {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.clubStatus {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
  padding: 6px 10px;
  border-radius: 8px;
  background: #14232ddd;
  pointer-events: none;
  max-width: 65%;
}

.clubPad {
  position: absolute;
  left: 18px;
  bottom: 45px;
  width: 98px;
  height: 98px;
  border-radius: 50%;
  border: 1px solid #d5dad766;
  background: #192934aa;
  display: grid;
  place-items: center;
  touch-action: none;
}

.clubPad i {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #c9d5d9bb;
  pointer-events: none;
}

.clubUse,
.clubDrink {
  position: absolute;
  right: 16px;
  bottom: 48px;
  max-width: 145px;
}

.clubDrink {
  bottom: 100px;
}

.clubPanel {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: min(420px, 90vw);
  max-height: 76dvh;
  overflow: auto;
  touch-action: pan-y;
  background: #17242ef5;
  border: 1px solid #a68f67;
  border-radius: 13px;
  padding: 14px;
  display: grid;
  gap: 8px;
}

.clubPanel h2,
.clubPanel p {
  margin: 0;
}

.clubReels {
  font-size: 24px;
  text-align: center;
}

/* ADAPTACIÓN A ORDENADOR */

@media (pointer: fine) {

  #joystick,
  #interact,
  .clubPad {
    display: none;
  }
}

/* ADAPTACIÓN A MÓVIL HORIZONTAL */

@media (max-height: 520px) {

  #wallet08 {
    top: 54px;
  }

  #progress10 {
    top: 88px;
    width: 118px;
  }

  #zonePanel {
    max-height: 80dvh;
    bottom: 8px;
  }

  .outfitItems {
    max-height: 105px;
  }

  .panel {
    padding: 9px;
    gap: 4px;
  }

  .clubPanel {
    max-height: 70dvh;
  }
}
