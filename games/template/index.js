
/*
 * =========================================================
 * GAME 101 — OFFICIAL GAME MODULE TEMPLATE
 * =========================================================
 *
 * Este archivo es la plantilla base para desarrollar juegos.
 *
 * Cada juego debe implementar:
 * - id
 * - name
 * - getConfig()
 * - start(context)
 * - render(container)
 * - destroy()
 *
 * IMPORTANTE:
 * No incluir aquí lógica perteneciente a otros juegos.
 * No modificar el motor común desde un módulo.
 * Liberar todos los recursos al ejecutar destroy().
 */

const moduleState = {
  initialized: false,
  context: null,
  container: null
};

const GameModule = {
  id: "game-template",

  name: "GAME TEMPLATE",

  /*
   * CONFIGURACIÓN
   *
   * Devuelve los valores predeterminados del juego.
   * Los ajustes específicos se definirán aquí.
   */

  getConfig() {
    return {
      // Ejemplo:
      // rounds: 5,
      // difficulty: "normal"
    };
  },

  /*
   * INICIO
   *
   * Recibe el contexto proporcionado por GameEngine.
   *
   * context:
   * - sessionId
   * - gameId
   * - players
   * - config
   * - startedAt
   */

  async start(context) {
    if (moduleState.initialized) {
      throw new Error(
        "El módulo ya está inicializado."
      );
    }

    if (!context || !Array.isArray(context.players)) {
      throw new Error(
        "El contexto de partida no es válido."
      );
    }

    moduleState.context = context;
    moduleState.initialized = true;
  },

  /*
   * RENDERIZADO
   *
   * Recibe el contenedor principal donde se mostrará
   * la interfaz del juego.
   *
   * El módulo solo controla el contenido de ese contenedor.
   */

  render(container) {
    if (!moduleState.initialized) {
      throw new Error(
        "No se puede renderizar un juego sin inicializar."
      );
    }

    if (!(container instanceof HTMLElement)) {
      throw new Error(
        "El contenedor del juego no es válido."
      );
    }

    moduleState.container = container;

    const title = document.createElement("h2");
    title.textContent = this.name;

    const description = document.createElement("p");
    description.textContent =
      "Este módulo está preparado para desarrollar el juego.";

    const players = document.createElement("p");
    players.textContent =
      `Jugadores: ${moduleState.context.players.length}`;

    container.replaceChildren(
      title,
      description,
      players
    );
  },

  /*
   * DESTRUCCIÓN
   *
   * Debe liberar timers, listeners, sonidos y recursos
   * que se incorporen durante el desarrollo del juego.
   */

  async destroy() {
    if (moduleState.container) {
      moduleState.container.replaceChildren();
    }

    moduleState.container = null;
    moduleState.context = null;
    moduleState.initialized = false;
  }
};

export default GameModule;
