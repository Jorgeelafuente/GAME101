const STORAGE_PREFIX = "game101_";
const DATA_VERSION = 1;

const DEFAULT_DATA = {
  version: DATA_VERSION,
  players: [],
  settings: {
    sound: true,
    vibration: true,
    animations: true
  },
  records: [],
  gameData: {}
};

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_DATA));
}

function readRaw(key) {
  try {
    const value = localStorage.getItem(STORAGE_PREFIX + key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error("GAME 101: error leyendo almacenamiento", error);
    return null;
  }
}

function writeRaw(key, value) {
  try {
    localStorage.setItem(
      STORAGE_PREFIX + key,
      JSON.stringify(value)
    );
    return true;
  } catch (error) {
    console.error("GAME 101: error guardando almacenamiento", error);
    return false;
  }
}

function loadData() {
  const saved = readRaw("data");

  if (!saved || typeof saved !== "object") {
    const fresh = cloneDefault();
    writeRaw("data", fresh);
    return fresh;
  }

  const data = cloneDefault();

  if (Array.isArray(saved.players)) {
    data.players = saved.players.filter(
      player =>
        player &&
        typeof player.id === "string" &&
        typeof player.name === "string"
    );
  }

  if (saved.settings && typeof saved.settings === "object") {
    data.settings = {
      ...data.settings,
      ...saved.settings
    };
  }

  if (Array.isArray(saved.records)) {
    data.records = saved.records;
  }

  if (saved.gameData && typeof saved.gameData === "object") {
    data.gameData = saved.gameData;
  }

  data.version = DATA_VERSION;

  writeRaw("data", data);

  return data;
}

let state = loadData();

function save() {
  return writeRaw("data", state);
}

export const Storage = {
  getAll() {
    return JSON.parse(JSON.stringify(state));
  },

  getPlayers() {
    return JSON.parse(JSON.stringify(state.players));
  },

  setPlayers(players) {
    const previous = state.players;
    state.players = [...players];
    if (save()) return true;
    state.players = previous;
    return false;
  },

  getSettings() {
    return { ...state.settings };
  },

  setSetting(key, value) {
    if (!Object.hasOwn(state.settings, key)) {
      return false;
    }

    const old=state.settings[key];
    state.settings[key] = value;
    if(save())return true;
    state.settings[key]=old;
    return false;
  },

  getRecords() {
    return JSON.parse(JSON.stringify(state.records));
  },

  addRecord(record) {
    state.records.push({
      ...record,
      createdAt: new Date().toISOString()
    });

    if (save()) {
      window.dispatchEvent(new CustomEvent("game101:result",{detail:record.sessionId}));
      return true;
    }
    state.records.pop();
    return false;
  },

  getGameData(gameId) {
    return JSON.parse(
      JSON.stringify(state.gameData[gameId] || {})
    );
  },

  setGameData(gameId, value) {
    if (typeof gameId !== "string" || !gameId.trim()) {
      return false;
    }

    const old=state.gameData;
    state.gameData={...old,[gameId]:JSON.parse(JSON.stringify(value))};
    if(save())return true;
    state.gameData=old;
    return false;
  },

  exportData() {
    return JSON.stringify(state, null, 2);
  },

  importData(json) {
    try {
      const imported = JSON.parse(json);

      if (
        !imported ||
        typeof imported !== "object" ||
        !Array.isArray(imported.players) ||
        !imported.settings ||
        typeof imported.settings !== "object"
      ) {
        return false;
      }

      const fresh = cloneDefault();

      fresh.players = imported.players.filter(
        player =>
          player &&
          typeof player.id === "string" &&
          typeof player.name === "string"
      );

      fresh.settings = {
        ...fresh.settings,
        ...imported.settings
      };

      fresh.records = Array.isArray(imported.records)
        ? imported.records
        : [];

      fresh.gameData =
        imported.gameData &&
        typeof imported.gameData === "object"
          ? imported.gameData
          : {};

      state = fresh;

      return save();
    } catch (error) {
      console.error("GAME 101: importación no válida", error);
      return false;
    }
  },

  reset() {
    state = cloneDefault();
    return save();
  }
};
