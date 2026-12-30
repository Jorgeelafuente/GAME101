
const loadedModules = new Map();

export const ModuleLoader = {
  async load(gameDefinition) {
    if (
      !gameDefinition ||
      typeof gameDefinition.id !== "string" ||
      typeof gameDefinition.modulePath !== "string" ||
      !gameDefinition.modulePath.trim()
    ) {
      throw new Error(
        "El juego no tiene una ruta de módulo válida."
      );
    }

    const cachedModule = loadedModules.get(gameDefinition.id);

    if (cachedModule) {
      return cachedModule;
    }

    let importedModule;

    try {
      importedModule = await import(gameDefinition.modulePath);
    } catch (error) {
      console.error(
        `GAME 101: no se pudo cargar ${gameDefinition.id}`,
        error
      );

      throw new Error(
        `No se pudo cargar el módulo de ${gameDefinition.name}.`
      );
    }

    const gameModule = importedModule.default;

    if (!gameModule || typeof gameModule !== "object") {
      throw new Error(
        "El archivo del juego no exporta un módulo válido."
      );
    }

    if (
      gameModule.id !== gameDefinition.id ||
      typeof gameModule.start !== "function" ||
      typeof gameModule.render !== "function" ||
      typeof gameModule.destroy !== "function" ||
      typeof gameModule.getConfig !== "function"
    ) {
      throw new Error(
        "El módulo cargado no cumple el contrato GAME 101."
      );
    }

    loadedModules.set(gameDefinition.id, gameModule);

    return gameModule;
  },

  get(gameId) {
    return loadedModules.get(gameId) || null;
  },

  unload(gameId) {
    return loadedModules.delete(gameId);
  },

  clear() {
    loadedModules.clear();
  }
};
