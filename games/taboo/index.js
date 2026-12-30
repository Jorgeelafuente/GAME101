
/*
 * =========================================================
 * GAME 101 — TABOO
 * Módulo independiente
 * =========================================================
 */

const WORDS = [
  { word: "PLAYA", forbidden: ["ARENA", "MAR", "VERANO", "OLAS", "TOALLA"] },
  { word: "AVIÓN", forbidden: ["VOLAR", "AEROPUERTO", "PILOTO", "ALAS", "VIAJE"] },
  { word: "PIZZA", forbidden: ["QUESO", "TOMATE", "ITALIA", "MASA", "HORNO"] },
  { word: "ORDENADOR", forbidden: ["TECLADO", "RATÓN", "PANTALLA", "INTERNET", "PORTÁTIL"] },
  { word: "FÚTBOL", forbidden: ["BALÓN", "GOL", "PORTERÍA", "JUGADOR", "EQUIPO"] },
  { word: "ELEFANTE", forbidden: ["TROMPA", "GRANDE", "ANIMAL", "AFRICA", "OREJAS"] },
  { word: "CUMPLEAÑOS", forbidden: ["TARTA", "VELAS", "REGALO", "FIESTA", "AÑOS"] },
  { word: "HELADO", forbidden: ["FRÍO", "VERANO", "SABOR", "CUCHARA", "CONO"] },
  { word: "CINE", forbidden: ["PELÍCULA", "PANTALLA", "PALOMITAS", "ACTOR", "ENTRADAS"] },
  { word: "BICICLETA", forbidden: ["RUEDAS", "PEDALES", "CASCO", "MANILLAR", "MONTAR"] },
  { word: "MÉDICO", forbidden: ["HOSPITAL", "ENFERMO", "CONSULTA", "RECETA", "SALUD"] },
  { word: "GUITARRA", forbidden: ["MÚSICA", "CUERDAS", "TOCAR", "INSTRUMENTO", "ACORDES"] },
  { word: "NAVIDAD", forbidden: ["ÁRBOL", "REGALOS", "PAPÁ NOEL", "DICIEMBRE", "REYES"] },
  { word: "ASCENSOR", forbidden: ["SUBIR", "BAJAR", "EDIFICIO", "BOTONES", "PLANTAS"] },
  { word: "PIRATA", forbidden: ["BARCO", "TESORO", "PARCHE", "MAR", "ESPADA"] },
  { word: "FOTOGRAFÍA", forbidden: ["CÁMARA", "FOTO", "IMAGEN", "FLASH", "RETRATO"] },
  { word: "DENTISTA", forbidden: ["DIENTES", "BOCA", "MÉDICO", "CARIES", "SILLA"] },
  { word: "SEMÁFORO", forbidden: ["ROJO", "VERDE", "AMARILLO", "COCHE", "CALLE"] },
  { word: "BIBLIOTECA", forbidden: ["LIBROS", "LEER", "SILENCIO", "ESTUDIAR", "PRESTAR"] },
  { word: "CHOCOLATE", forbidden: ["DULCE", "CACAO", "TABLETA", "LECHE", "POSTRE"] },
  { word: "ASTRONAUTA", forbidden: ["ESPACIO", "LUNA", "COHETE", "NASA", "TRAJE"] },
  { word: "PARAGUAS", forbidden: ["LLUVIA", "MOJARSE", "AGUA", "ABRIR", "TORMENTA"] },
  { word: "COCINERO", forbidden: ["COMIDA", "RESTAURANTE", "CHEF", "SARTÉN", "RECETA"] },
  { word: "MONOPOLY", forbidden: ["JUEGO", "DINERO", "CALLES", "CASAS", "HOTELES"] },
  { word: "DRAGÓN", forbidden: ["FUEGO", "ALAS", "FANTASÍA", "VOLADOR", "MONSTRUO"] },
  { word: "ESPEJO", forbidden: ["REFLEJO", "MIRAR", "CRISTAL", "CARA", "BAÑO"] },
  { word: "PISCINA", forbidden: ["AGUA", "NADAR", "VERANO", "CLORO", "BAÑADOR"] },
  { word: "MICROONDAS", forbidden: ["CALENTAR", "COMIDA", "COCINA", "PLATO", "MINUTOS"] },
  { word: "SUPERMERCADO", forbidden: ["COMPRAR", "CARRITO", "COMIDA", "CAJA", "PASILLOS"] },
  { word: "VOLCÁN", forbidden: ["LAVA", "FUEGO", "MONTAÑA", "ERUPCIÓN", "ROCAS"] },
  { word: "PAYASO", forbidden: ["CIRCO", "NARIZ", "ROJA", "RISA", "MAQUILLAJE"] },
  { word: "TREN", forbidden: ["VÍAS", "ESTACIÓN", "VAGONES", "LOCOMOTORA", "BILLETE"] },
  { word: "RELOJ", forbidden: ["HORA", "TIEMPO", "MINUTOS", "MUÑECA", "AGUJAS"] },
  { word: "BODA", forbidden: ["NOVIOS", "MATRIMONIO", "ANILLO", "VESTIDO", "CELEBRACIÓN"] },
  { word: "GAFAS", forbidden: ["OJOS", "VER", "LENTES", "MONTURA", "SOL"] },
  { word: "BOMBERO", forbidden: ["FUEGO", "MANGUERA", "INCENDIO", "CAMIÓN", "RESCATE"] },
  { word: "DESIERTO", forbidden: ["ARENA", "CALOR", "CAMELLO", "SECO", "DUNAS"] },
  { word: "PINGÜINO", forbidden: ["HIELO", "FRÍO", "ANTÁRTIDA", "AVE", "BLANCO"] },
  { word: "ASCENSOR", forbidden: ["SUBIR", "BAJAR", "BOTONES", "EDIFICIO", "PLANTA"] },
  { word: "TORTILLA", forbidden: ["HUEVO", "PATATA", "CEBOLLA", "SARTÉN", "COMIDA"] }
];

const state = {
  initialized: false,
  context: null,
  container: null,
  phase: "setup",
  config: null,
  teams: [],
  round: 1,
  turnCount: 0,
  turnSeconds: 0,
  remainingSeconds: 0,
  timer: null,
  deck: [],
  currentCard: null,
  lastTurn: null
};

let styleElement = null;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function shuffle(items) {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function getTotalTurns() {
  return state.config.rounds * 2;
}

function getActiveTeamIndex() {
  return state.turnCount % 2;
}

function getActivePlayer() {
  const team = state.teams[getActiveTeamIndex()];
  if (!team || !team.players.length) return null;

  const playerIndex =
    Math.floor(state.turnCount / 2) % team.players.length;

  return team.players[playerIndex];
}

function getNextCard() {
  if (!state.deck.length) {
    state.deck = shuffle(WORDS);
  }

  return state.deck.pop();
}

function loadStylesheet() {
  if (styleElement && styleElement.isConnected) return;

  styleElement = document.createElement("link");
  styleElement.rel = "stylesheet";
  styleElement.href = new URL("./taboo.css", import.meta.url).href;
  styleElement.dataset.game101Taboo = "true";

  document.head.appendChild(styleElement);
}

function stopTimer() {
  if (state.timer !== null) {
    window.clearInterval(state.timer);
    state.timer = null;
  }
}

function createTeams(players) {
  const shuffledPlayers = shuffle(players);

  state.teams = [
    {
      id: "team-a",
      name: "EQUIPO CIAN",
      color: "cyan",
      score: 0,
      players: []
    },
    {
      id: "team-b",
      name: "EQUIPO PÚRPURA",
      color: "purple",
      score: 0,
      players: []
    }
  ];

  shuffledPlayers.forEach((player, index) => {
    state.teams[index % 2].players.push({ ...player });
  });
}

function startTurn() {
  stopTimer();

  state.currentCard = getNextCard();
  state.remainingSeconds = state.config.turnDuration;
  state.phase = "playing";

  renderCurrent();

  state.timer = window.setInterval(() => {
    state.remainingSeconds -= 1;

    const timerElement = state.container?.querySelector(
      "[data-taboo-timer]"
    );

    if (timerElement) {
      timerElement.textContent = state.remainingSeconds;
      timerElement.classList.toggle(
        "taboo-timer-danger",
        state.remainingSeconds <= 10
      );
    }

    if (state.remainingSeconds <= 0) {
      finishTurn("time");
    }
  }, 1000);
}

function finishTurn(result) {
  if (state.phase !== "playing") return;

  stopTimer();

  const team = state.teams[getActiveTeamIndex()];
  const player = getActivePlayer();

  let points = 0;
  let label = "";

  if (result === "correct") {
    points = 1;
    label = "¡PALABRA ACERTADA!";
  } else if (result === "taboo") {
    points = -1;
    label = "¡PALABRA PROHIBIDA!";
  } else if (result === "pass") {
    label = "PALABRA PASADA";
  } else {
    label = "¡TIEMPO AGOTADO!";
  }

  team.score += points;

  state.lastTurn = {
    teamName: team.name,
    playerName: player?.name || "Jugador",
    word: state.currentCard?.word || "",
    result,
    label,
    points
  };

  state.turnCount += 1;

  if (state.turnCount >= getTotalTurns()) {
    state.phase = "finished";
  } else {
    state.phase = "between";
    state.round = Math.floor(state.turnCount / 2) + 1;
  }

  renderCurrent();
}

function beginGame() {
  const roundsInput = state.container.querySelector("#taboo-rounds");
  const durationInput = state.container.querySelector("#taboo-duration");

  const rounds = Number(roundsInput?.value);
  const duration = Number(durationInput?.value);

  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 10) {
    showMessage("Selecciona entre 1 y 10 rondas.");
    return;
  }

  if (!Number.isInteger(duration) || duration < 30 || duration > 120) {
    showMessage("La duración debe estar entre 30 y 120 segundos.");
    return;
  }

  state.config.rounds = rounds;
  state.config.turnDuration = duration;

  createTeams(state.context.players);
  state.round = 1;
  state.turnCount = 0;
  state.deck = shuffle(WORDS);
  state.phase = "ready";

  renderCurrent();
}

function showMessage(message) {
  const element = state.container?.querySelector(
    "[data-taboo-message]"
  );

  if (element) {
    element.textContent = message;
  }
}

function renderSetup() {
  const players = state.context.players;

  return `
    <section class="taboo-shell">
      <header class="taboo-header">
        <div class="taboo-eyebrow">GAME 101 · JUEGO DE PALABRAS</div>
        <h1 class="taboo-title">TABOO</h1>
        <p class="taboo-subtitle">
          Describe la palabra. ¡Pero cuidado con las prohibidas!
        </p>
      </header>

      <div class="taboo-panel">
        <h2>PREPARAR PARTIDA</h2>

        <div class="taboo-player-count">
          <span>JUGADORES</span>
          <strong>${players.length}</strong>
        </div>

        <div class="taboo-player-preview">
          ${players.map(player => `
            <span class="taboo-player-chip">
              ${escapeHTML(player.name)}
            </span>
          `).join("")}
        </div>

        <div class="taboo-form-grid">
          <label class="taboo-field">
            <span>NÚMERO DE RONDAS</span>
            <select id="taboo-rounds">
              ${[1, 2, 3, 4, 5, 6, 8, 10].map(value => `
                <option value="${value}" ${
                  value === state.config.rounds ? "selected" : ""
                }>${value} ${value === 1 ? "ronda" : "rondas"}</option>
              `).join("")}
            </select>
          </label>

          <label class="taboo-field">
            <span>TIEMPO POR TURNO</span>
            <select id="taboo-duration">
              ${[30, 45, 60, 75, 90, 120].map(value => `
                <option value="${value}" ${
                  value === state.config.turnDuration ? "selected" : ""
                }>${value} segundos</option>
              `).join("")}
            </select>
          </label>
        </div>

        <div class="taboo-rules">
          <h3>REGLAS</h3>
          <p><strong>+1 punto</strong> por cada palabra acertada.</p>
          <p><strong>−1 punto</strong> si se dice una palabra prohibida.</p>
          <p><strong>0 puntos</strong> si se decide pasar.</p>
          <p>Los equipos se forman automáticamente y se equilibran.</p>
        </div>

        <p class="taboo-message" data-taboo-message aria-live="polite"></p>

        <button class="taboo-button taboo-button-primary"
          type="button" data-action="begin">
          CREAR EQUIPOS Y CONTINUAR
        </button>
      </div>
    </section>
  `;
}

function renderTeams() {
  return `
    <section class="taboo-shell">
      <header class="taboo-header">
        <div class="taboo-eyebrow">TABOO · EQUIPOS</div>
        <h1 class="taboo-title">¡QUE EMPIECE EL JUEGO!</h1>
        <p class="taboo-subtitle">
          Estos son los equipos de la partida.
        </p>
      </header>

      <div class="taboo-team-grid">
        ${state.teams.map(team => `
          <article class="taboo-team-card taboo-team-${team.color}">
            <h2>${team.name}</h2>
            <div class="taboo-team-score">${team.score}</div>
            <div class="taboo-team-members">
              ${team.players.map(player => `
                <span>${escapeHTML(player.name)}</span>
              `).join("")}
            </div>
          </article>
        `).join("")}
      </div>

      <div class="taboo-panel">
        <p class="taboo-instruction">
          Cada equipo tendrá un turno por ronda. El móvil irá pasando
          de un equipo al siguiente.
        </p>
        <button class="taboo-button taboo-button-primary"
          type="button" data-action="start-turn">
          COMENZAR PRIMER TURNO
        </button>
      </div>
    </section>
  `;
}

function renderPlaying() {
  const team = state.teams[getActiveTeamIndex()];
  const player = getActivePlayer();
  const card = state.currentCard;

  return `
    <section class="taboo-shell">
      <div class="taboo-game-top">
        <span class="taboo-round">RONDA ${state.round} / ${state.config.rounds}</span>
        <span class="taboo-team-indicator taboo-team-${team.color}">
          ${team.name}
        </span>
      </div>

      <div class="taboo-turn-player">
        <span>EXPLICA LA PALABRA</span>
        <strong>${escapeHTML(player?.name || "Jugador")}</strong>
      </div>

      <div class="taboo-timer" data-taboo-timer>
        ${state.remainingSeconds}
      </div>

      <article class="taboo-word-card">
        <div class="taboo-card-label">PALABRA A ADIVINAR</div>
        <h2>${escapeHTML(card.word)}</h2>

        <div class="taboo-forbidden">
          <span>NO PUEDES DECIR</span>
          <ul>
            ${card.forbidden.map(word => `
              <li>${escapeHTML(word)}</li>
            `).join("")}
          </ul>
        </div>
      </article>

      <div class="taboo-score-strip">
        ${state.teams.map(item => `
          <div class="taboo-score-item taboo-team-${item.color}">
            <span>${item.name}</span>
            <strong>${item.score}</strong>
          </div>
        `).join("")}
      </div>

      <div class="taboo-actions">
        <button class="taboo-button taboo-button-correct"
          type="button" data-action="correct">
          ✓ ACERTADA (+1)
        </button>

        <button class="taboo-button taboo-button-forbidden"
          type="button" data-action="taboo">
          ✕ PROHIBIDA (−1)
        </button>

        <button class="taboo-button taboo-button-pass"
          type="button" data-action="pass">
          PASAR PALABRA
        </button>
      </div>

      <p class="taboo-small-note">
        El turno termina automáticamente cuando el tiempo llega a cero.
      </p>
    </section>
  `;
}

function renderBetween() {
  const last = state.lastTurn;
  const roundFinished = state.turnCount % 2 === 0;
  const nextTeam = state.teams[getActiveTeamIndex()];

  return `
    <section class="taboo-shell">
      <header class="taboo-header">
        <div class="taboo-eyebrow">TABOO · RESULTADO DEL TURNO</div>
        <h1 class="taboo-title">${escapeHTML(last.label)}</h1>
        <p class="taboo-subtitle">
          ${escapeHTML(last.playerName)} · ${escapeHTML(last.teamName)}
        </p>
      </header>

      <div class="taboo-panel taboo-result-panel">
        <div class="taboo-result-word">${escapeHTML(last.word)}</div>
        <div class="taboo-result-points ${
          last.points > 0 ? "is-positive" :
          last.points < 0 ? "is-negative" : ""
        }">
          ${last.points > 0 ? "+1 punto" :
            last.points < 0 ? "−1 punto" : "Sin cambios"}
        </div>

        <div class="taboo-score-strip">
          ${state.teams.map(team => `
            <div class="taboo-score-item taboo-team-${team.color}">
              <span>${team.name}</span>
              <strong>${team.score}</strong>
            </div>
          `).join("")}
        </div>

        ${roundFinished ? `
          <h2 class="taboo-round-complete">RONDA ${state.round - 1} COMPLETADA</h2>
        ` : `
          <h2 class="taboo-next-team">PREPARAD EL MÓVIL</h2>
          <p>Ahora juega ${escapeHTML(nextTeam.name)}.</p>
        `}

        <button class="taboo-button taboo-button-primary"
          type="button" data-action="continue">
          ${roundFinished ? "CONTINUAR A LA SIGUIENTE RONDA" : "PASAR AL SIGUIENTE EQUIPO"}
        </button>
      </div>
    </section>
  `;
}

function renderFinished() {
  const [teamA, teamB] = state.teams;
  let resultTitle = "¡EMPATE!";

  if (teamA.score > teamB.score) {
    resultTitle = `${teamA.name} GANA`;
  } else if (teamB.score > teamA.score) {
    resultTitle = `${teamB.name} GANA`;
  }

  return `
    <section class="taboo-shell">
      <header class="taboo-header">
        <div class="taboo-eyebrow">GAME 101 · TABOO</div>
        <h1 class="taboo-title">¡PARTIDA TERMINADA!</h1>
        <p class="taboo-subtitle">${resultTitle}</p>
      </header>

      <div class="taboo-final-scores">
        ${state.teams.map(team => `
          <article class="taboo-team-card taboo-team-${team.color}">
            <h2>${team.name}</h2>
            <div class="taboo-team-score">${team.score}</div>
            <div class="taboo-team-members">
              ${team.players.map(player => `
                <span>${escapeHTML(player.name)}</span>
              `).join("")}
            </div>
          </article>
        `).join("")}
      </div>

      <div class="taboo-panel">
        <h2>${resultTitle}</h2>
        <p class="taboo-instruction">
          Gracias por jugar a TABOO en GAME 101.
        </p>
        <button class="taboo-button taboo-button-primary"
          type="button" data-action="restart">
          JUGAR OTRA VEZ
        </button>
        <button class="taboo-button taboo-button-secondary"
          type="button" data-action="exit">
          VOLVER A LOS JUEGOS
        </button>
      </div>
    </section>
  `;
}

function renderCurrent() {
  if (!state.container) return;

  const screens = {
    setup: renderSetup,
    ready: renderTeams,
    playing: renderPlaying,
    between: renderBetween,
    finished: renderFinished
  };

  state.container.innerHTML = (
    screens[state.phase] || renderSetup
  )();
}

function handleClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button || !state.container.contains(button)) return;

  const action = button.dataset.action;

  switch (action) {
    case "begin":
      beginGame();
      break;

    case "start-turn":
      startTurn();
      break;

    case "correct":
      finishTurn("correct");
      break;

    case "taboo":
      finishTurn("taboo");
      break;

    case "pass":
      finishTurn("pass");
      break;

    case "continue":
      if (state.phase !== "between") return;

      if (state.turnCount >= getTotalTurns()) {
        state.phase = "finished";
        renderCurrent();
      } else {
        startTurn();
      }
      break;

    case "restart":
      stopTimer();
      state.phase = "setup";
      state.round = 1;
      state.turnCount = 0;
      state.teams = [];
      state.lastTurn = null;
      renderCurrent();
      break;

    case "exit":
      window.dispatchEvent(new CustomEvent("game101:exit"));
      break;
  }
}

const GameModule = {
  id: "taboo",
  name: "TABOO",

  getConfig() {
    return {
      rounds: 2,
      turnDuration: 60
    };
  },

  async start(context) {
    if (state.initialized) {
      throw new Error("TABOO ya está inicializado.");
    }

    if (
      !context ||
      !Array.isArray(context.players) ||
      context.players.length < 4 ||
      context.players.length > 20
    ) {
      throw new Error(
        "TABOO necesita entre 4 y 20 jugadores."
      );
    }

    state.context = context;
    state.config = {
      ...this.getConfig(),
      ...(context.config || {})
    };

    state.phase = "setup";
    state.initialized = true;

    loadStylesheet();
  },

  render(container) {
    if (!state.initialized) {
      throw new Error("TABOO no está inicializado.");
    }

    if (!(container instanceof HTMLElement)) {
      throw new Error("El contenedor de TABOO no es válido.");
    }

    state.container = container;
    state.container.addEventListener("click", handleClick);

    renderCurrent();
  },

  async destroy() {
    stopTimer();

    if (state.container) {
      state.container.removeEventListener("click", handleClick);
      state.container.replaceChildren();
    }

    if (styleElement) {
      styleElement.remove();
      styleElement = null;
    }

    state.initialized = false;
    state.context = null;
    state.container = null;
    state.config = null;
    state.teams = [];
    state.deck = [];
    state.currentCard = null;
    state.lastTurn = null;
    state.phase = "setup";
    state.round = 1;
    state.turnCount = 0;
    state.remainingSeconds = 0;
  }
};

export default GameModule;
