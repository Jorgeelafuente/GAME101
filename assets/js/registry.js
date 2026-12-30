const games = [
  {
    id: "taboo",
    name: "TABOO",
    description: "Describe la palabra sin mencionar las palabras prohibidas.",
    shortDescription: "¡Que no se te escape ninguna palabra prohibida!",
    category: "PALABRAS",
    players: {
      min: 4,
      max: 20
    },
    color: "#00D9FF",
    icon: "▤",
    featured: false,
    modulePath: null,
    status: "preparing"
  },

  {
    id: "bomb",
    name: "LA BOMBA",
    description: "Responde rápido y pasa el móvil antes de que explote.",
    shortDescription: "¡Piensa rápido! El tiempo se acaba.",
    category: "RAPIDEZ",
    players: {
      min: 2,
      max: 20
    },
    color: "#FF9B42",
    icon: "✹",
    featured: false,
    modulePath: null,
    status: "preparing"
  },

  {
    id: "impostor",
    name: "IMPOSTOR",
    description: "Descubre quién no conoce la palabra secreta.",
    shortDescription: "Todos saben algo... menos uno.",
    category: "DED UCCIÓN",
    players: {
      min: 3,
      max: 20
    },
    color: "#A855F7",
    icon: "◉",
    featured: true,
    modulePath: null,
    status: "preparing"
  }
];

function validateGame(game) {
  return Boolean(
    game &&
    typeof game.id === "string" &&
    /^[a-z0-9-]+$/.test(game.id) &&
    typeof game.name === "string" &&
    typeof game.description === "string" &&
    game.players &&
    Number.isInteger(game.players.min) &&
    Number.isInteger(game.players.max) &&
    game.players.min >= 1 &&
    game.players.max >= game.players.min
  );
}

export const GameRegistry = {
  getAll() {
    return games.map(game => ({ ...game }));
  },

  getById(id) {
    const game = games.find(item => item.id === id);
    return game ? { ...game } : null;
  },

  getFeatured() {
    const game = games.find(item => item.featured);
    return game ? { ...game } : null;
  },

  getAvailable() {
    return games
      .filter(game => game.status === "ready")
      .map(game => ({ ...game }));
  },

  register(game) {
    if (!validateGame(game)) {
      throw new Error("GAME 101: definición de juego no válida.");
    }

    if (games.some(item => item.id === game.id)) {
      throw new Error(
        `GAME 101: el identificador ${game.id} ya existe.`
      );
    }

    const normalized = {
      ...game,
      status: game.status || "ready",
      featured: Boolean(game.featured)
    };

    games.push(normalized);

    return { ...normalized };
  }
};
