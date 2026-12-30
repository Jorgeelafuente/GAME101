
/* =========================================================
   GAME 101 — INTRO 1.0
   Control independiente de la presentación
   ========================================================= */

const INTRO_SESSION_KEY = "game101_intro_seen_v1";

const intro = document.getElementById("game101-intro");
const skipButton = document.getElementById("intro-skip");

let introFinished = false;
let introTimer = null;

function finishIntro() {
  if (!intro || introFinished) {
    return;
  }

  introFinished = true;

  if (introTimer !== null) {
    window.clearTimeout(introTimer);
    introTimer = null;
  }

  intro.classList.add("is-hidden");

  window.setTimeout(() => {
    intro.remove();
  }, 850);
}

function hasSeenIntro() {
  try {
    return sessionStorage.getItem(INTRO_SESSION_KEY) === "true";
  } catch (error) {
    return false;
  }
}

function markIntroAsSeen() {
  try {
    sessionStorage.setItem(INTRO_SESSION_KEY, "true");
  } catch (error) {
    // Si el almacenamiento no está disponible,
    // la intro seguirá funcionando normalmente.
  }
}

function initializeIntro() {
  if (!intro) {
    return;
  }

  /*
   * No mostrar de nuevo durante la misma sesión
   * de navegación de esta pestaña.
   */
  if (hasSeenIntro()) {
    intro.classList.add("is-hidden");
    intro.remove();
    return;
  }

  /*
   * Guardar la sesión antes de iniciar la animación.
   */
  markIntroAsSeen();

  /*
   * Para usuarios que prefieren movimiento reducido,
   * no reproducimos la secuencia animada.
   */
  const reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion) {
    finishIntro();
    return;
  }

  /*
   * El CSS tiene su propia salida automática.
   * Este temporizador actúa como respaldo para
   * evitar que la presentación bloquee la aplicación.
   */
  introTimer = window.setTimeout(() => {
    finishIntro();
  }, 5250);

  /*
   * También permitimos finalizar desde el botón.
   */
  if (skipButton) {
    skipButton.addEventListener("click", finishIntro);
  }

  /*
   * Si la animación CSS termina normalmente,
   * retiramos el elemento de la página.
   */
  intro.addEventListener("animationend", event => {
    if (event.animationName === "intro-overlay-exit") {
      finishIntro();
    }
  });

  /*
   * Permitir saltar con Escape.
   */
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !introFinished) {
      finishIntro();
    }
  });
}

initializeIntro();

