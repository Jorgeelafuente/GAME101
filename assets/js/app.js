import { escapeHTML } from "./avatars.js";

import { GameLauncher } from "./game-launcher.js";
import { Router } from "./router.js";
import { Access, GameRegistry } from "./registry.js";
import { playersPage, recordsPage } from "./profiles.js";
import { Settings } from "./settings.js";
import { Storage } from "./storage.js";

const main = document.getElementById("main-content");
const toastContainer = document.getElementById("toast-container");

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
  if(Access.active()){
    const [game]=GameRegistry.getAll();
    main.innerHTML='<div class="page" data-preview></div>';
    const slot=main.firstElementChild;
    import("./module-loader.js").then(({ModuleLoader})=>ModuleLoader.load(game)).then(mod=>{
      if(!slot.isConnected || !Access.active())return;
      mod.start({players:[],config:mod.getConfig()});
      mod.render(slot);
    }).catch(()=>{slot.textContent="No se pudo cargar la pantalla. Vuelve a Juegos.";});
    window.scrollTo({top:0,behavior:"instant"});
    return;
  }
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

function renderSettings() {
  Access.settingsVisited();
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
          <span class="eyebrow">CORE 1.8.0</span>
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

      if(!Settings.set(key, newValue)){toast("No se pudo guardar la preferencia.");return;}
      Access.settingsVisited();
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
      playersPage(main,toast);
      break;

    case "records":
      recordsPage(main);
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
