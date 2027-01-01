import {Settings} from "./settings.js";

const extra={
  id:"buscador", name:"El buscador", category:"EXPLORACIÓN", icon:"◈",
  description:"La brújula marca el comienzo.", color:"#68F6DC", players:{min:1,max:1},
  modulePath:"../../games/buscador/index.js",status:"ready",preview:true,featured:false
};
let armed=false;
let exclusive=false;
const combination=()=>Settings.get("sound")===false && Settings.get("vibration")===true && Settings.get("animations")===true;
export const Access={
  close(){armed=false;exclusive=false;},
  settingsVisited(){
    armed=combination();
    if(!armed)exclusive=false;
  },
  activate(name){
    if(name!=="JALM" || !armed || !combination())return false;
    exclusive=true;
    return true;
  },
  active(){return exclusive && combination();}
};

const games = [
  {
    id: "taboo",
    name: "TABOO",
    description: "Describe la palabra sin mencionar las palabras prohibidas.",
    shortDescription: "¡Que no se te escape ninguna palabra prohibida!",
    category: "PALABRAS",
    players: {
      min: 2,
      max: 20
    },
    color: "#00D9FF",
    icon: "▤",
    featured: false,
    modulePath: "../../games/taboo/index.js",
    status: "ready"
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
    modulePath: "../../games/bomb/index.js",
    status: "ready"
  },
  {
    id: "impostor",
    name: "IMPOSTOR",
    description: "Descubre quién no conoce la palabra secreta.",
    shortDescription: "Todos saben algo... menos uno.",
    category: "DEDUCCIÓN",
    players: {
      min: 3,
      max: 20
    },
    color: "#A855F7",
    icon: "◉",
    featured: true,
    modulePath: "../../games/impostor/index.js",
    status: "ready"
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

function cloneGame(game) {
  return {
    ...game,
    players: { ...game.players }
  };
}

export const GameRegistry = {
  getAll() {
    return Access.active()?[cloneGame(extra)]:games.map(cloneGame);
  },

  getById(id) {
    if(Access.active())return id===extra.id?cloneGame(extra):null;
    const game = games.find(item => item.id === id);
    return game ? cloneGame(game) : null;
  },

  getFeatured() {
    if(Access.active())return null;
    const game = games.find(item => item.featured);
    return game ? cloneGame(game) : null;
  },

  getAvailable() {
    return games
      .filter(game => game.status === "ready")
      .map(cloneGame);
  },

  register(game) {
    if (!validateGame(game)) {
      throw new Error("GAME 101: definición de juego no válida.");
    }

    if (extra.id===game.id || games.some(item => item.id === game.id)) {
      throw new Error(
        `GAME 101: el identificador ${game.id} ya existe.`
      );
    }

    const normalized = {
      ...game,
      players: { ...game.players },
      status: game.status || "ready",
      featured: Boolean(game.featured)
    };

    games.push(normalized);

    return cloneGame(normalized);
  }
};
