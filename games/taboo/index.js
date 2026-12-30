import { WORDS } from "./words.js";
import { Storage } from "../../assets/js/storage.js";

const modes = { single: "Por turnos", speed: "Contrarreloj", teams: "Equipos" };
const actions = { hits: "+1 Acierto", skips: "Pasar", faults: "−1 Prohibida" };
const defaults = { mode: "single", rounds: 3, duration: 60 };
let root, style, timer, game;

function safe(value) {
  const span = document.createElement("span");
  span.textContent = value;
  return span.innerHTML;
}

function shuffled(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function draw() {
  if (!game.deck.length) {
    game.deck = shuffled(WORDS);
    if (game.deck.at(-1) === game.card) game.deck.reverse();
  }
  game.card = game.deck.pop();
}

function clock(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function button(key, label, attrs = "") {
  return `<button type="button" data-key="${key}" ${attrs}>${label}</button>`;
}

function screen(phase, content) {
  game.phase = phase;
  root.innerHTML = `<div class="t-head"><b>TABOO <i> / 101</i></b>
    ${button("exit", "Salir ×")}</div>${content}`;
  if (phase !== "setup" || !game.configuring) window.scrollTo({top:0, behavior:"instant"});
}

function options(field, values, format) {
  return `<div class="t-row">${values.map(value =>
    button(field + "-" + value, format(value),
      `aria-pressed="${game[field] === value}"`)).join("")}</div>`;
}

function profile(player, history, all) {
  const stats = all.flatMap(record => Array.isArray(record.results)
    ? record.results.filter(p => p?.id === player.id && Number.isFinite(p.points)) : []);
  const sum = key => stats.reduce((total, p) => total + (Number.isFinite(p[key]) ? p[key] : 0), 0);
  const count = key => stats.filter(p => p.outcome === key).length;
  const best = history.reduce((max, r) => {
    const result = Array.isArray(r.results) && r.results.find(p => p?.id === player.id);
    return Number.isFinite(result?.points) ? Math.max(max, result.points) : max;
  }, -Infinity);
  return `<details><summary>${safe(player.name)} <i>${stats.length} PJ · ${sum("points")} pts</i></summary>
    <p>${count("win")} ganadas · ${count("draw")} empatadas · ${count("loss")} perdidas</p>
    <p>${sum("hits")} aciertos · ${sum("faults")} prohibidas · ${sum("skips")} pases</p>
    Mejor puntuación con estos ajustes · ${Number.isFinite(best) ? best : "—"}</details>`;
}

function setup() {
  const speed = game.mode === "speed";
  const teams = game.mode === "teams";
  const all = Storage.getRecords().filter(r => r?.gameId === "taboo");
  const history = all.filter(r =>
    r.mode === game.mode && r.duration === game.duration && (speed || r.rounds === game.rounds));
  screen("setup", `
    <h1>Prepara la partida</h1>
    <div class="t-panel">
      <h3>Modo de juego</h3>
      ${options("mode", Object.keys(modes).filter(m => m !== "teams" || game.players.length >= 4), m => modes[m])}
      <p>${speed ? "Cada persona juega una vez. Encadena palabras sin parar el reloj." :
        teams ? "Dos equipos al azar. Una tarjeta por equipo y ronda. El portavoz va rotando." :
        "Una tarjeta por persona y ronda. El móvil cambia de manos tras cada palabra."}</p>
      ${speed ? "" : "<h3>Rondas</h3>" + options("rounds", [1,2,3,4,5,6,8,10], String)}
      <h3>Tiempo por turno</h3>
      ${options("duration", speed ? [30,60,120,300,600] : [30,45,60,75,90,120], clock)}
      <details><summary>Cómo jugar</summary>
        <p>Quien sostiene el móvil da pistas sin enseñar la pantalla. Adivina ${teams ? "su equipo" : "el resto del grupo"}. Evita la palabra, las cinco prohibidas, sus derivados, gestos y deletreos.</p>
        <p>Puntúa ${teams ? "el equipo" : "quien describe"}. Acierto +1, prohibida −1, pase o tiempo agotado 0. Marcad el resultado en el móvil. Gana la puntuación más alta.</p>
      </details>
    </div>
    ${button("prepare", "Preparar turnos →", 'class="t-go"')}
    <h3>Estadísticas de TABOO</h3>
    <div class="t-panel">${game.players.map(p => profile(p, history, all)).join("")}</div>`);
  game.configuring = true;
}

function prepare() {
  game.results = shuffled(game.players).map(({id,name}) =>
    ({id,name,points:0,hits:0,skips:0,faults:0}));
  const teams = game.mode === "teams";
  game.groups = teams ? ["Cian","Violeta"].map((name,i) => ({
    name, members: game.results.filter((_,j) => j % 2 === i), points:0
  })) : game.results.map(p => ({name:p.name, members:[p], points:0}));
  game.turn = 0;
  game.previous = "";
  game.total = game.groups.length * (game.mode === "speed" ? 1 : game.rounds);
  ready();
}

function ready() {
  const groups = game.groups;
  const round = Math.floor(game.turn / groups.length);
  game.group = groups[game.turn % groups.length];
  const members = game.group.members;
  game.player = members[round % members.length];
  screen("ready", `
    <div class="t-panel t-center">
      <h3>${modes[game.mode]} · Turno ${game.turn+1} de ${game.total}</h3>
      <p>${game.previous}</p>
      <p>Pasa el móvil a</p><h1>${safe(game.player.name)}</h1>
      <p>${game.mode === "teams" ? "Equipo " + game.group.name + " · " : ""}${clock(game.duration)} · Solo tú debes ver la tarjeta</p>
      ${button("play", "Estoy listo ▶", 'class="t-go"')}
    </div>
    ${scores()}`);
}

function scores() {
  return game.groups.map(g => `<div class="t-score"><span>${safe(g.name)}
    ${game.mode === "teams" ? "<br>" + g.members.map(p => safe(p.name)).join(", ") : ""}</span>
    <i>${g.points} pts</i></div>`).join("");
}

function play() {
  game.deadline = Date.now() + 1000 * game.duration;
  game.before = game.group.points;
  draw();
  screen("play", `
    <div class="t-score"><span>${safe(game.player.name)}</span><i data-score></i><strong data-clock></strong></div>
    <progress max="${game.duration}" aria-label="Tiempo restante"></progress>
    <div class="t-panel t-center"><h1 data-word></h1><h3>Palabras prohibidas</h3><div data-list></div></div>
    <div class="t-row">${["faults","skips","hits"].map(k => button(k,actions[k])).join("")}</div>`);
  showCard();
  timer = setInterval(tick, 100);
  tick();
}

function showCard() {
  root.querySelector("[data-word]").textContent = game.card.word;
  root.querySelector("[data-list]").innerHTML = game.card.forbidden.map(w => `<div>${safe(w)}</div>`).join("");
  root.querySelector("[data-score]").textContent = game.group.points + " pts";
}

function tick() {
  const left = (game.deadline - Date.now()) / 1000;
  if (left <= 0) return endTurn("Tiempo agotado");
  const display = root.querySelector("[data-clock]");
  display.textContent = clock(Math.ceil(left));
  display.classList.toggle("t-low",left <= 10);
  root.querySelector("progress").value = left;
}

function resolve(key) {
  if (Date.now() >= game.deadline) return tick();
  const delta = key === "hits" ? 1 : key === "faults" ? -1 : 0;
  game.player[key]++;
  game.player.points += delta;
  game.group.points += delta;
  if (game.mode !== "speed") return endTurn(actions[key]);
  draw();
  showCard();
}

function endTurn(label) {
  clearInterval(timer);
  game.previous = `${safe(game.player.name)} · ${label} · ${game.group.points - game.before} pts`;
  if (++game.turn < game.total) return ready();
  game.groups.sort((a,b) => b.points - a.points);
  const leaders = game.groups.filter(g => g.points === game.groups[0].points);
  for (const group of game.groups) {
    for (const player of group.members) {
      player.outcome = !leaders.includes(group) ? "loss" : leaders.length > 1 ? "draw" : "win";
      if (game.mode === "teams") player.team = group.name;
    }
  }
  const title = (leaders.length > 1 ? "Empate · " : "Gana ") + leaders.map(g => g.name).join(", ");
  const {mode, duration, rounds, results, sessionId} = game;
  const saved = Storage.addRecord({
    version:1, gameId:"taboo", gameName:"TABOO", sessionId, mode, duration,
    rounds: mode === "speed" ? 1 : rounds, results,
    description: [modes[mode], clock(duration), title, ...game.groups.map(g => g.name + " " + g.points)].join(" · ")
  });
  screen("done", `<h3>Resultado final</h3><h1>${safe(title)}</h1>
    ${scores()}<p role="status">${saved ? "Guardado en Récords" : "No se pudo guardar. Comprueba el espacio disponible."}</p>
    ${button("again","Jugar otra vez", 'class="t-go"')}`);
}

function click(event) {
  const target = event.target.closest("[data-key]");
  if (!target || !root.contains(target)) return;
  const key = target.dataset.key;
  if (key === "exit") {
    if (["play","ready"].includes(game.phase) && !confirm("¿Abandonar sin guardar la partida?")) return;
    return window.dispatchEvent(new CustomEvent("game101:exit"));
  }
  if (game.phase === "setup") {
    if (key === "prepare") return prepare();
    const [field,value] = key.split("-");
    game[field] = field === "mode" ? value : Number(value);
    if (field === "mode" && ![30,60,120].includes(game.duration)) game.duration = 60;
    setup();
    root.querySelector('[data-key="' + key + '"]')?.focus({preventScroll:true});
  } else if (game.phase === "ready" && key === "play") play();
  else if (game.phase === "play" && Object.hasOwn(actions,key)) resolve(key);
  else if (game.phase === "done" && key === "again") {
    game.configuring = false;
    setup();
  }
}

export default {
  id:"taboo", name:"TABOO",
  getConfig() { return {...defaults}; },
  start(context) {
    const {players,sessionId,config} = context;
    if (game || players.length < 2 || players.length > 20 || new Set(players.map(p => p.id)).size !== players.length)
      throw new Error("Se necesitan entre 2 y 20 jugadores distintos.");
    game = {...defaults,...config,players,sessionId,deck:[]};
    if (game.mode === "teams" && players.length < 4) game.mode = "single";
    style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = new URL("./taboo.css",import.meta.url).href;
    document.head.append(style);
  },
  render(container) {
    root = document.createElement("section");
    root.className = "tb101";
    container.replaceChildren(root);
    root.addEventListener("click",click);
    setup();
  },
  destroy() {
    clearInterval(timer);
    root?.removeEventListener("click",click);
    root?.remove();
    style?.remove();
    root = style = game = null;
  }
};
