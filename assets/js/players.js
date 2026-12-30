import { Storage } from "./storage.js";

const COLORS = [
  "#00D9FF",
  "#A855F7",
  "#FF9B42",
  "#35D39A",
  "#FF5577",
  "#FFD166",
  "#5B8CFF",
  "#F472B6"
];

function createId() {
  return "player_" +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

export const Players = {
  getAll() {
    return Storage.getPlayers();
  },

  add(name) {
    const cleanName = String(name || "").trim();

    if (!cleanName) {
      return {
        success: false,
        message: "Escribe un nombre."
      };
    }

    if (cleanName.length > 22) {
      return {
        success: false,
        message: "El nombre no puede superar 22 caracteres."
      };
    }

    const players = Storage.getPlayers();

    const duplicate = players.some(
      player =>
        player.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate) {
      return {
        success: false,
        message: "Ese jugador ya existe."
      };
    }

    const player = {
      id: createId(),
      name: cleanName,
      color: COLORS[players.length % COLORS.length],
      createdAt: new Date().toISOString()
    };

    players.push(player);

    Storage.setPlayers(players);

    return {
      success: true,
      player
    };
  },

  rename(id, name) {
    const cleanName = String(name || "").trim();

    if (!cleanName || cleanName.length > 22) {
      return false;
    }

    const players = Storage.getPlayers();

    const duplicate = players.some(
      player =>
        player.id !== id &&
        player.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate) {
      return false;
    }

    const player = players.find(item => item.id === id);

    if (!player) {
      return false;
    }

    player.name = cleanName;

    return Storage.setPlayers(players);
  },

  remove(id) {
    const players = Storage.getPlayers();

    const updated = players.filter(
      player => player.id !== id
    );

    if (updated.length === players.length) {
      return false;
    }

    return Storage.setPlayers(updated);
  }
};
