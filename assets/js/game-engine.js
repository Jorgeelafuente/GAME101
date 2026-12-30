let currentSession = null;

function createSessionId() {
  return "session_" +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

function validateModule(module) {
  const required = [
    "id",
    "name",
    "getConfig",
    "start",
    "render",
    "destroy"
  ];

  return required.every(key => key in module);
}

export const GameEngine = {
  getCurrentSession() {
    return currentSession;
  },

  isPlaying() {
    return currentSession !== null;
  },

  async start(gameDefinition, module, players, config = {}) {
    if (currentSession) {
      throw new Error("Ya existe una partida activa.");
    }

    if (!validateModule(module)) {
      throw new Error("El módulo no cumple el contrato GAME 101.");
    }

    if (module.id !== gameDefinition.id) {
      throw new Error("El identificador del módulo no coincide.");
    }

    if (
      players.length < gameDefinition.players.min ||
      players.length > gameDefinition.players.max
    ) {
      throw new Error("Número de jugadores no válido.");
    }

    const session = {
      id: createSessionId(),
      gameId: gameDefinition.id,
      players: players.map(player => ({ ...player })),
      config: { ...config },
      startedAt: new Date().toISOString(),
      module
    };

    currentSession = session;

    try {
      await module.start({
        sessionId: session.id,
        players: session.players,
        config: session.config
      });

      return session;
    } catch (error) {
      currentSession = null;
      throw error;
    }
  },

  async render(container) {
    if (!currentSession) {
      throw new Error("No hay una partida activa.");
    }

    return currentSession.module.render(container);
  },

  async stop() {
    if (!currentSession) {
      return;
    }

    const session = currentSession;

    currentSession = null;

    try {
      await session.module.destroy();
    } catch (error) {
      console.error(
        "GAME 101: error limpiando el juego",
        error
      );
    }
  }
};
