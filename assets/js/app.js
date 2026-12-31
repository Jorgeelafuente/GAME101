
import { GameLauncher } from "./game-launcher.js";
import { Router } from "./router.js";
import { GameRegistry } from "./registry.js";
import { Players } from "./players.js";
import { Settings } from "./settings.js";
import { Storage } from "./storage.js";

const main = document.getElementById("main-content");
const toastContainer = document.getElementById("toast-container");

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

function toast(message) {
  const element = document.createElement("div");
  element.className = "toast";
  element.textContent = message;

  toastContainer.appendChild(element);

  window.setTimeout(() => {
    element.remove();
  }, 2600);
}

function renderGames() {
  const games = GameRegistry.getAll();
  const featured = GameRegistry.getFeatured();

  const cards = games.map(game => {
    const ready = game.status === "ready";

    return `
      <button
        class="game-card"
        type="button"
        style="--game-color: ${escapeHTML(game.color)}"
        data-game-id="${escapeHTML(game.id)}"
        ${ready ? "" : "disabled"}
        aria-label="${escapeHTML(game.name)}: ${
          ready ? "Disponible" : "En preparación"
        }"
      >
        <span class="game-card-icon">${escapeHTML(game.icon)}</span>
        <h3>${escapeHTML(game.name)}</h3>
        <p>${escapeHTML(game.description)}</p>
        <span class="game-card-footer">
          <span>
            ${game.players.min}+ JUGADORES
            · ${ready ? "DISPONIBLE" : "EN PREPARACIÓN"}
          </span>
          <span class="game-card-arrow">${ready ? "→" : "···"}</span>
        </span>
      </button>
    `;
  }).join("");

  main.innerHTML = `
    <section class="page">
      <div class="page-heading">
        <div class="eyebrow">THE PARTY STARTS HERE</div>
        <h1 class="page-title">¿A qué jugamos?</h1>
        <p class="page-subtitle">
          Reúne a tus amigos, elige tu juego y prepárate
          para una partida inolvidable.
        </p>
      </div>

      ${
        featured
          ? `
            <section class="hero-card">
              <div class="hero-content">
                <div class="hero-label">
                  ✦ JUEGO DESTACADO
                </div>
                <h2 class="hero-title">
                  ${escapeHTML(featured.name)}
                </h2>
                <p class="hero-description">
                  ${escapeHTML(featured.shortDescription)}
                </p>
                <button
                  class="button button-secondary"
                  type="button"
                  ${featured.status==="ready" ? `data-game-id="${escapeHTML(featured.id)}"` : "disabled"}
                >
                  ${featured.status==='ready'?'JUGAR →':'PRÓXIMAMENTE'}
                </button>
              </div>
            </section>
          `
          : ""
      }

      <div class="section-heading">
        <h2>Todos los juegos</h2>
        <span class="eyebrow">${games.length} JUEGOS</span>
      </div>

      <div class="game-grid">
        ${cards}
      </div>
    </section>
  `;

  main.querySelectorAll("[data-game-id]").forEach(button => {
    button.addEventListener("click", () => {
      const game = GameRegistry.getById(button.dataset.gameId);

      if (!game || game.status !== "ready") {
        return;
      }

      GameLauncher.open(game, () => {
        Router.navigate("games");
      });
    });
  });
}

function renderPlayers() {
  const players = Players.getAll();

  const playerHTML = players.map(player => `
    <div class="player-row">
      <div
        class="player-avatar"
        style="--avatar-color: ${escapeHTML(player.color)}"
      >
        ${escapeHTML(player.name.charAt(0).toUpperCase())}
      </div>

      <span class="player-name">${escapeHTML(player.name)}</span>

      <div class="player-actions">
        <button
          class="small-action"
          type="button"
          data-edit-player="${escapeHTML(player.id)}"
          aria-label="Editar ${escapeHTML(player.name)}"
        >✎</button>

        <button
          class="small-action"
          type="button"
          data-remove-player="${escapeHTML(player.id)}"
          aria-label="Eliminar ${escapeHTML(player.name)}"
        >✕</button>
      </div>
    </div>
  `).join("");

  main.innerHTML = `
    <section class="page">
      <div class="page-heading">
        <div class="eyebrow">TU GRUPO</div>
        <h1 class="page-title">Jugadores</h1>
        <p class="page-subtitle">
          Guarda a tus amigos para tenerlos siempre preparados
          para la próxima partida.
        </p>
      </div>

      <div class="panel">
        <form id="add-player-form">
          <div class="form-group">
            <label class="form-label" for="player-name">
              NOMBRE DEL JUGADOR
            </label>
            <input
              class="form-input"
              id="player-name"
              name="playerName"
              type="text"
              maxlength="22"
              autocomplete="off"
              placeholder="Escribe un nombre..."
              required
            >
          </div>

          <button class="button button-primary button-full" type="submit">
            + AÑADIR JUGADOR
          </button>
        </form>
      </div>

      <div class="section-heading">
        <h2>Tu grupo</h2>
        <span class="eyebrow">${players.length} JUGADORES</span>
      </div>

      ${
        players.length
          ? `<div class="player-list">${playerHTML}</div>`
          : `
            <div class="empty-state">
              <div class="empty-state-icon">♙</div>
              <h3>Tu grupo empieza aquí</h3>
              <p>Añade a los participantes para preparar tus partidas.</p>
            </div>
          `
      }
    </section>
  `;

  document.getElementById("add-player-form").addEventListener(
    "submit",
    event => {
      event.preventDefault();

      const input = document.getElementById("player-name");
      const result = Players.add(input.value);

      if (!result.success) {
        toast(result.message);
        return;
      }

      toast("Jugador añadido");
      renderPlayers();
    }
  );

  main.querySelectorAll("[data-remove-player]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.removePlayer;

      if (Players.remove(id)) {
        toast("Jugador eliminado");
        renderPlayers();
      }
    });
  });

  main.querySelectorAll("[data-edit-player]").forEach(button => {
    button.addEventListener("click", () => {
      const player = Players.getAll().find(
        item => item.id === button.dataset.editPlayer
      );

      if (!player) return;

      const name = window.prompt("Nuevo nombre:", player.name);

      if (name === null) return;

      if (Players.rename(player.id, name)) {
        toast("Nombre actualizado");
        renderPlayers();
      } else {
        toast("Nombre no válido o ya utilizado");
      }
    });
  });
}

function renderRecords() {
  const records = Storage.getRecords().filter(Boolean).reverse();

  main.innerHTML = `
    <section class="page">
      <div class="page-heading">
        <div class="eyebrow">HISTORIAL</div>
        <h1 class="page-title">Récords</h1>
        <p class="page-subtitle">
          Consulta los resultados y logros de tus partidas.
        </p>
      </div>

      ${
        records.length
          ? `
            <div class="player-list">
              ${records.map(record => `
                <div class="player-row">
                  <div class="player-avatar">★</div>
                  <div>
                    <div class="player-name">
                      ${escapeHTML(record.gameName || "Partida")} · ${record.createdAt && Number.isFinite(Date.parse(record.createdAt)) ? new Date(record.createdAt).toLocaleString("es-ES") : ""}
                    </div>
                    <div class="page-subtitle">
                      ${escapeHTML(record.description || "Resultado registrado")}
                    </div>
                  </div>
                </div>
              `).join("")}
            </div>
          `
          : `
            <div class="empty-state">
              <div class="empty-state-icon">♛</div>
              <h3>Aún no hay récords</h3>
              <p>
                Cuando termines tus primeras partidas,
                aquí podrás consultar sus resultados.
              </p>
            </div>
          `
      }
    </section>
  `;
}

function renderSettings() {
  const settings = Settings.getAll();

  const settingRow = (key, title, description) => `
    <div class="setting-row">
      <div class="setting-info">
        <strong>${title}</strong>
        <span>${description}</span>
      </div>

      <button
        class="toggle"
        type="button"
        role="switch"
        aria-checked="${settings[key]}"
        data-setting="${key}"
        aria-label="${title}"
      ></button>
    </div>
  `;

  main.innerHTML = `
    <section class="page">
      <div class="page-heading">
        <div class="eyebrow">PERSONALIZACIÓN</div>
        <h1 class="page-title">Ajustes</h1>
        <p class="page-subtitle">
          Configura la experiencia de GAME 101.
        </p>
      </div>

      <div class="panel">
        <div class="section-heading">
          <h2>Experiencia de juego</h2>
        </div>

        ${settingRow("sound", "Sonidos", "Efectos y sonidos de las partidas")}
        ${settingRow("vibration", "Vibración", "Vibración en dispositivos compatibles")}
        ${settingRow("animations", "Animaciones", "Transiciones y efectos visuales")}
      </div>

      <div class="section-heading">
        <h2>Información</h2>
      </div>

      <div class="panel">
        <div class="setting-row">
          <div class="setting-info">
            <strong>GAME 101</strong>
            <span>Versión del núcleo</span>
          </div>
          <span class="eyebrow">CORE 1.4.0</span>
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <strong>Datos locales</strong>
            <span>Guardados en este dispositivo</span>
          </div>
          <span class="eyebrow">LOCAL</span>
        </div>
      </div>

      <div class="section-heading">
        <h2>Datos</h2>
      </div>

      <div class="panel">
        <p class="page-subtitle">
          Puedes exportar una copia de tus jugadores,
          preferencias y resultados.
        </p>

        <button class="button button-secondary button-full" id="export-data">
          EXPORTAR MIS DATOS
        </button>
      </div>
    </section>
  `;

  main.querySelectorAll("[data-setting]").forEach(button => {
    button.addEventListener("click", () => {
      const key = button.dataset.setting;
      const newValue = !Settings.get(key);

      Settings.set(key, newValue);
      button.setAttribute("aria-checked", String(newValue));

      toast("Preferencia actualizada");
    });
  });

  document.getElementById("export-data").addEventListener(
    "click",
    () => {
      const blob = new Blob(
        [Storage.exportData()],
        { type: "application/json" }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "game101-backup.json";
      link.click();

      URL.revokeObjectURL(url);

      toast("Copia de seguridad preparada");
    }
  );
}

function renderPage(page) {
  switch (page) {
    case "games":
      renderGames();
      break;

    case "players":
      renderPlayers();
      break;

    case "records":
      renderRecords();
      break;

    case "settings":
      renderSettings();
      break;

    default:
      renderGames();
  }
}

function initializeServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  if (location.protocol !== "https:" && location.hostname !== "localhost") {
    return;
  }

  navigator.serviceWorker.register("./sw.js").catch(error => {
    console.error("GAME 101: no se pudo registrar el service worker", error);
  });
}

function initializeApp() {
  Router.init(renderPage);
  initializeServiceWorker();
}

initializeApp();
