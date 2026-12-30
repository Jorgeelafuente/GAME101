
let currentSession = null;
let isStarting = false;
let isStopping = false;

function createSessionId() {
  return (
    "session_" +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 9)
  );
}

function validateGameDefinition(game) {
  return Boolean(
    game &&
    typeof game.id === "string" &&
    /^[a-z0-9-]+$/.test(game.id) &&
    typeof game.name === "string" &&
    game.players &&
    Number.isInteger(game.players.min) &&
    Number.isInteger(game.players.max) &&
    game.players.min >= 1 &&
    game.players.max >= game.players.min
  );
}

function validateModule(module) {
  return Boolean(
    module &&
    typeof module === "object" &&
    typeof module.id === "string" &&
    typeof module.name === "string" &&
    typeof module.getConfig === "function" &&
    typeof module.start === "function" &&
    typeof module.render === "function" &&
    typeof module.destroy === "function"
  );
}

function clonePlayers(players) {
  return players.map(player => ({ ...player }));
}

function createContext(session) {
  return Object.freeze({
    sessionId: session.id,
    gameId: session.gameId,
    players: clonePlayers(session.players),
    config: { ...session.config },
    startedAt: session.startedAt
  });
}

export const GameEngine = {
  getCurrentSession() {
    if (!currentSession) return null;

    return {
      id: currentSession.id,
      gameId: currentSession.gameId,
      gameName: currentSession.gameName,
      startedAt: currentSession.startedAt,
      players: clonePlayers(currentSession.players),
      config: { ...currentSession.config }
    };
  },

  isPlaying() {
    return currentSession !== null;
  },

  async start(gameDefinition, module, players, customConfig = {}) {
    if (isStarting || isStopping) {
      throw new Error("El motor está ocupado.");
    }

    if (currentSession) {
      throw new Error("Ya existe una partida activa.");
    }

    if (!validateGameDefinition(gameDefinition)) {
      throw new Error("La definición del juego no es válida.");
    }

    if (!validateModule(module)) {
      throw new Error(
        "El módulo no cumple el contrato GAME 101."
      );
    }

    if (module.id !== gameDefinition.id) {
      throw new Error(
        "El identificador del módulo no coincide con el registro."
      );
    }

    if (!Array.isArray(players)) {
      throw new Error("La lista de jugadores no es válida.");
    }

    if (
      players.length < gameDefinition.players.min ||
      players.length > gameDefinition.players.max
    ) {
      throw new Error(
        `Este juego necesita entre ${gameDefinition.players.min} y ${gameDefinition.players.max} jugadores.`
      );
    }

    if (
      players.some(player =>
        !player ||
        typeof player.id !== "string" ||
        typeof player.name !== "string"
      )
    ) {
      throw new Error("Hay jugadores con datos no válidos.");
    }

    isStarting = true;

    let session = null;

    try {
      const defaultConfig = module.getConfig();

      if (
        !defaultConfig ||
        typeof defaultConfig !== "object" ||
        Array.isArray(defaultConfig)
      ) {
        throw new Error(
          "La configuración predeterminada del juego no es válida."
        );
      }

      if (
        !customConfig ||
        typeof customConfig !== "object" ||
        Array.isArray(customConfig)
      ) {
        throw new Error("La configuración personalizada no es válida.");
      }

      session = {
        id: createSessionId(),
        gameId: gameDefinition.id,
        gameName: gameDefinition.name,
        players: clonePlayers(players),
        config: {
          ...defaultConfig,
          ...customConfig
        },
        startedAt: new Date().toISOString(),
        module,
        status: "starting"
      };

      currentSession = session;

      await module.start(createContext(session));

      session.status = "playing";

      return this.getCurrentSession();

    } catch (error) {
      if (session) {
        try {
          await module.destroy();
        } catch (cleanupError) {
          console.error(
            "GAME 101: error limpiando un inicio fallido",
            cleanupError
          );
        }
      }

      currentSession = null;
      throw error;

    } finally {
      isStarting = false;
    }
  },

  async render(container) {
    if (!currentSession) {
      throw new Error("No hay ninguna partida activa.");
    }

    if (!(container instanceof HTMLElement)) {
      throw new Error("El contenedor del juego no es válido.");
    }

    return currentSession.module.render(container);
  },

  async stop() {
    if (!currentSession || isStopping || isStarting) {
      return false;
    }

    isStopping = true;

    const session = currentSession;
    currentSession = null;

    try {
      await session.module.destroy();
      return true;

    } catch (error) {
      console.error(
        "GAME 101: error al cerrar el juego",
        error
      );

      return false;

    } finally {
      isStopping = false;
    }
  }
};
