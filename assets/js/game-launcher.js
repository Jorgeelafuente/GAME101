
import { Players } from "./players.js";
import { ModuleLoader } from "./module-loader.js";
import { GameEngine } from "./game-engine.js";

const main = document.getElementById("main-content");

let selectedGame = null;
let selectedPlayerIds = new Set();
let onExitCallback = null;
let isLaunching = false;
let isClosing = false;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function showMessage(message) {
  const element = main.querySelector("[data-launch-message]");

  if (element) {
    element.textContent = message;
  }
}

function getSelectedPlayers() {
  const allPlayers = Players.getAll();

  return allPlayers.filter(player =>
    selectedPlayerIds.has(player.id)
  );
}

function updateSelection() {
  const selected = getSelectedPlayers();
  const count = main.querySelector("[data-selected-count]");
  const button = main.querySelector("[data-launch-start]");

  if (count) {
    count.textContent = `${selected.length} seleccionados`;
  }

  if (button) {
    button.disabled = (
      selected.length < selectedGame.players.min ||
      selected.length > selectedGame.players.max ||
      isLaunching
    );
  }
}

function renderPlayerSelection() {
  const players = Players.getAll();

  main.innerHTML = `
    <section class="page">
      <div class="page-heading">
        <div class="eyebrow">GAME 101 · PREPARAR PARTIDA</div>
        <h1 class="page-title">${escapeHTML(selectedGame.name)}</h1>
        <p class="page-subtitle">
          Selecciona los participantes de esta partida.
          Necesitas entre ${selectedGame.players.min}
          y ${selectedGame.players.max} jugadores.
        </p>
      </div>

      <div class="panel">
        <div class="section-heading">
          <h2>Participantes</h2>
          <span class="eyebrow" data-selected-count>
            ${selectedPlayerIds.size} seleccionados
          </span>
        </div>

        ${
          players.length
            ? `
              <div class="player-list">
                ${players.map(player => `
                  <label class="player-row">
                    <div
                      class="player-avatar"
                      style="--avatar-color: ${escapeHTML(player.color || "#00D9FF")}"
                    >
                      ${escapeHTML(player.name.charAt(0).toUpperCase())}
                    </div>

                    <span class="player-name">
                      ${escapeHTML(player.name)}
                    </span>

                    <input
                      type="checkbox"
                      data-select-player="${escapeHTML(player.id)}"
                      ${selectedPlayerIds.has(player.id) ? "checked" : ""}
                      aria-label="Seleccionar ${escapeHTML(player.name)}"
                    >
                  </label>
                `).join("")}
              </div>
            `
            : `
              <div class="empty-state">
                <div class="empty-state-icon">♙</div>
                <h3>No tienes jugadores todavía</h3>
                <p>
                  Primero debes añadir al menos
                  ${selectedGame.players.min} jugadores.
                </p>
              </div>
            `
        }

        <p class="page-subtitle" data-launch-message aria-live="polite">
          ${
            players.length < selectedGame.players.min
              ? "Añade más jugadores desde la sección Jugadores."
              : "Puedes seleccionar o deseleccionar participantes."
          }
        </p>

        <button
          class="button button-primary button-full"
          type="button"
          data-launch-start
          ${selectedPlayerIds.size < selectedGame.players.min ? "disabled" : ""}
        >
          INICIAR PARTIDA
        </button>

        <button
          class="button button-secondary button-full"
          type="button"
          data-launch-cancel
          style="margin-top: 12px"
        >
          VOLVER
        </button>
      </div>
    </section>
  `;

  updateSelection();
}

async function startSelectedGame() {
  if (isLaunching || isClosing || !selectedGame) {
    return;
  }

  const players = getSelectedPlayers();

  if (
    players.length < selectedGame.players.min ||
    players.length > selectedGame.players.max
  ) {
    showMessage(
      `Selecciona entre ${selectedGame.players.min} y ${selectedGame.players.max} jugadores.`
    );
    return;
  }

  isLaunching = true;
  updateSelection();

  try {
    showMessage("Cargando juego...");

    const gameModule = await ModuleLoader.load(selectedGame);

    await GameEngine.start(
      selectedGame,
      gameModule,
      players
    );

    await GameEngine.render(main);

  } catch (error) {
    console.error("GAME 101: error iniciando partida", error);

    if (GameEngine.isPlaying()) {
      await GameEngine.stop();
    }

    showMessage(
      error instanceof Error
        ? error.message
        : "No se pudo iniciar la partida."
    );

  } finally {
    isLaunching = false;
    if (selectedGame) updateSelection();
  }
}

async function closeGame(notify = true) {
  if (isClosing) return;

  isClosing = true;

  try {
    if (GameEngine.isPlaying()) {
      await GameEngine.stop();
    }
    } finally {
    main.removeEventListener("click", handleClick);
    main.removeEventListener("change", handleChange);

    window.removeEventListener(
      "game101:exit",
      handleGameExit
    );

    selectedGame = null;
    selectedPlayerIds.clear();

    const callback = onExitCallback;
    onExitCallback = null;

    isClosing = false;

    if (notify && typeof callback === "function") {
      callback();
    }
  }
}

function handleGameExit() {
  closeGame();
}

function handleClick(event) {
  const startButton = event.target.closest("[data-launch-start]");
  const cancelButton = event.target.closest("[data-launch-cancel]");

  if (startButton && main.contains(startButton)) {
    startSelectedGame();
    return;
  }

  if (cancelButton && main.contains(cancelButton)) {
    if (!isLaunching) closeGame();
  }
}

function handleChange(event) {
  const checkbox = event.target.closest("[data-select-player]");

  if (!checkbox || !main.contains(checkbox)) return;

  const playerId = checkbox.dataset.selectPlayer;

  if (checkbox.checked) {
    selectedPlayerIds.add(playerId);
  } else {
    selectedPlayerIds.delete(playerId);
  }

  updateSelection();

  const selected = getSelectedPlayers();

  if (selected.length > selectedGame.players.max) {
    checkbox.checked = false;
    selectedPlayerIds.delete(playerId);
    updateSelection();

    showMessage(
      `Este juego permite un máximo de ${selectedGame.players.max} jugadores.`
    );
  } else if (selected.length < selectedGame.players.min) {
    showMessage(
      `Necesitas al menos ${selectedGame.players.min} jugadores.`
    );
  } else {
    showMessage("Participantes seleccionados correctamente.");
  }
}

// Mantener el router independiente y cerrar el módulo antes de navegar.
document.addEventListener("click", async event => {
  const button = event.target.closest(".topbar [data-page], .bottom-nav [data-page], .topbar [data-action=home]");
  if (!button || !selectedGame) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (isClosing || isLaunching) return;
  if (GameEngine.isPlaying() && !window.confirm("¿Salir del juego? Las partidas sin terminar no se guardan.")) return;
  await closeGame(false);
  button.click();
}, true);

export const GameLauncher = {
  open(game, onExit = null) {
    if (!game || game.status !== "ready") {
      return;
    }

    if (GameEngine.isPlaying() || isLaunching || isClosing) {
      return;
    }

    selectedGame = game;
    onExitCallback = onExit;

    const players = Players.getAll();

    selectedPlayerIds = new Set(
      players
        .slice(0, game.players.max)
        .map(player => player.id)
    );

    window.addEventListener(
      "game101:exit",
      handleGameExit
    );

    main.addEventListener("click", handleClick);
    main.addEventListener("change", handleChange);

    renderPlayerSelection();
    window.scrollTo(0, 0);
  },

  async close() {
    await closeGame();
  }
};
