import { burn, makeFuse } from "./fuse.js";
let stopFuse;
import { decks } from "./challenges.js";
import { Storage } from "../../assets/js/storage.js";
import { Settings } from "../../assets/js/settings.js";

decks.initials=decks.letters.filter(v=>v.startsWith("Empieza por "));
const labels = { initials:"Iniciales", fixed:"Fijo", change:"Por pase", multiple:"2 o 3 por pase", rounds:"Rondas", lives:"Supervivencia", topics:"Categorías",
  letters:"Letras", mix:"Mixto", fast:"Exprés", normal:"Normal", long:"Larga" };
const durations = { fast:[15,30], normal:[30,60], long:[45,90] };
const defaults = { mode:"rounds", rounds:5, lives:2, deck:"mix", pace:"normal", flow:"fixed" };
let root, sheet, state, timer, audio;

function escape(value) {
  const temp = document.createElement("span");
  temp.textContent = value;
  return temp.innerHTML;
}
function button(key, text, attrs = "") {
  return `<button type="button" data-bomb="${key}" ${attrs}>${text}</button>`;
}
function options(field, list) {
  return `<div class="bm-options">${list.map(v => button(field+"-"+v, labels[v] || v,
    `aria-pressed="${state.config[field] === v}"`)).join("")}</div>`;
}
function shell(phase, content) {
  stopFuse?.();
  const keepScroll = state.phase === phase;
  state.phase = phase;
  root.innerHTML = `<header><strong>LA <em>BOMBA</em></strong>
    ${phase === "live" ? button("pause","Ⅱ Pausa") : button("exit","Salir ×")}</header>${content}`;
  if (!keepScroll) window.scrollTo({top:0,behavior:"instant"});
}
function isSurvival() { return state.config.mode === "lives"; }
function signature() {
  const c = state.config;
  return [c.mode, c[c.mode], c.deck, c.pace, state.players.length,...(c.flow==="fixed"?[]:[c.flow])].join("/");
}
function profiles() {
  const history = Storage.getRecords().filter(r => r?.gameId === "bomb" && Array.isArray(r.results));
  return state.players.map(p => {
    let count=0, wins=0, draws=0, points=0, best=null;
    for (const match of history) {
      const row = match.results.find(r => r?.id === p.id);
      if (!Number.isFinite(row?.points)) continue;
      count++;
      points += row.points;
      if (row.outcome === "win") wins++;
      if (row.outcome === "draw") draws++;
      if (match.signature === signature()) best=Math.max(best ?? 0,row.points);
    }
    return `<details><summary>${escape(p.name)} · ${count} PJ · ${points} pts</summary>
      <p>${wins} victorias · ${draws} empates · ${count-wins-draws} derrotas</p>
      Mejor marca con estos ajustes y número de jugadores · ${best ?? "—"}</details>`;
  }).join("");
}
function setup() {
  const c = state.config;
  const [min,max] = durations[c.pace];
  shell("setup", `<section>
    <h1>Que no te pille</h1>
    <h3>Partida</h3>${options("mode",["rounds","lives"])}
    <p>${isSurvival() ? "Cada explosión cuesta una vida. Gana quien quede en pie." :
    "Si sobrevives a la ronda, sumas un punto. Gana quien más puntos tenga."}</p>
    <h3>${isSurvival() ? "Vidas por persona" : "Número de rondas"}</h3>
    ${isSurvival() ? options("lives",[1,2,3]) : options("rounds",[3,5,10])}
    <h3>Retos</h3>${options("deck",["topics","initials","letters","mix"])}
    <h3>Cambio de reto</h3>${options("flow",["fixed","change","multiple"])}
    <p>${c.flow==="fixed" ? "Una respuesta por persona. Mismo reto hasta la explosión." : c.flow==="change" ? "Una respuesta y un reto diferente al pasar." : "Di dos o tres respuestas antes de pasar. El reto cambia en cada pase."}</p>
    <h3>Mecha oculta · ${min}–${max} s</h3>${options("pace",["fast","normal","long"])}
    <details><summary>Cómo se juega</summary>
    <p>Seguid el orden de la lista. Da las respuestas indicadas en voz alta, pulsa Pasar y entrega el móvil. El tiempo sigue corriendo.</p>
    <p>El grupo decide si vale. Si se repite una respuesta o hay un error, prueba otra antes de pasar. En Letras, usa palabras en español sin nombres propios.</p>
    <p>Al pulsar, la responsabilidad pasa al nombre que aparece en pantalla. Si explota durante la entrega, cuenta ese nombre. El inicio rota entre los jugadores activos.</p>
    </details></section>
    ${button("ready","Preparar partida →",'class="bm-main"')}
    <h3>Orden de juego · Estadísticas</h3>${profiles()}`);
}
function active() { return state.players.filter(p => p.lives > 0); }
function nextPlayer(p) {
  const order=state.players;
  let index=order.indexOf(p);
  do { index=(index+1)%order.length; } while (order[index].lives <= 0);
  return order[index];
}
function prepare() {
  state.round=0;
  state.players.forEach(p => Object.assign(p,{points:0, passes:0, explosions:0, lives:state.config.lives}));
  state.starter=state.players[Math.floor(Math.random()*state.players.length)];
  state.pool=[];
  ready();
}
function ready() {
  state.round++;
  state.current=state.starter;
  shell("ready", `<section class="bm-stage"><h3>Ronda ${state.round} · ${labels[state.config.deck]}</h3>
    <canvas width="640" height="520" aria-hidden="true"></canvas><p>Empieza</p>
    <h1>${escape(state.current.name)}</h1>
    <p>Responde en voz alta sin repetir y pulsa Pasar. La mecha sigue encendida.</p>
    ${button("light","Encender mecha",'class="bm-main"')}</section>${scoreboard()}`);
  stopFuse=burn(root.querySelector("canvas"),()=>[1,false],false);
}
function initAudio() {
  if (!state.settings.sound || audio) return;
  try { audio = new AudioContext(); } catch {}
}
function tone(hz, seconds, boom=false) {
  if (!audio || audio.state !== "running") return;
  try {
    const t=audio.currentTime;
    const osc=audio.createOscillator(), gain=audio.createGain();
    osc.type=boom ? "triangle" : "sine";
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(boom ? 42 : hz*0.7,t+seconds);
    gain.gain.setValueAtTime(boom ? 0.32 : 0.08,t);
    gain.gain.exponentialRampToValueAtTime(0.001,t+seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(); osc.stop(t+seconds);
  } catch {}
}
function newPrompt() {
  if (!state.pool.length) {
    state.pool=[...decks[state.config.deck]];
    if(state.config.flow==="multiple" && ["topics","mix"].includes(state.config.deck))
      state.pool.push("Palabras sobre la muerte","Objetos que se rompen al caer","Cosas que se derriten","Cosas que brillan en la oscuridad");
  }
  let i=Math.floor(Math.random()*state.pool.length);
  if(state.pool[i]===state.previous) i=(i+1)%state.pool.length;
  const raw=state.previous=state.pool.splice(i,1)[0];
  const count=state.config.flow==="multiple" ? 2+Math.floor(Math.random()*2) : 1;
  const first=raw.startsWith("Empieza por ");
  const inside=raw.startsWith("Contiene ");
  const what=count===1 ? "una palabra" : count+" palabras";
  state.prompt=first ? "Di "+what+" que "+(count===1?"empiece":"empiecen")+" por "+raw.slice(12)
    : inside ? "Di "+what+" que "+(count===1?"contenga":"contengan")+" "+raw.slice(9)
    : count===1 ? raw : (/^(Palabras|Objetos|Cosas|Animales|Países|Lugares|Instrumentos|Nombres|Frutas|Profesiones|Platos|Deportes|Prendas|Marcas|Personajes|Sitios|Ciudades|Excusas|Títulos|Regalos|Tipos|Comidas|Sabores|Capitales|Medios|Destinos|Ingredientes|Juegos) /.test(raw)
      ? "Di "+count+" "+raw[0].toLowerCase()+raw.slice(1)
      : "Di "+count+" ejemplos · "+raw);
}
function light() {
  newPrompt();
  const [min,max]=durations[state.config.pace];
  state.remaining=1000*(min+Math.random()*(max-min));
  state.duration=state.remaining;
  state.fuse=makeFuse(state.duration);
  resume();
}
function resume() {
  initAudio();
  audio?.resume().catch(()=>{});
  shell("live", `<section class="bm-stage">
    <h3>Ronda ${state.round} · Sin repetir</h3>
    <h1>${escape(state.prompt)}</h1>
    <canvas width="640" height="520" aria-hidden="true"></canvas>
    <h3>La tiene</h3><h2 aria-live="polite"></h2>
    ${button("pass","",'class="bm-main"')}</section>`);
  displayHolder();
  state.deadline=Date.now()+state.remaining;
  stopFuse=burn(root.querySelector("canvas"),()=>state.fuse(1-(state.deadline-Date.now())/state.duration),state.settings.animations);
  let tick=0;
  timer=setInterval(()=>{
    if (Date.now()>=state.deadline) return explode();
    if (Date.now()>=tick) { tone(790,0.07); tick=Date.now()+800; }
  },70);
}
function displayHolder() {
  root.querySelector("h2").textContent=state.current.name;
  root.querySelector('[data-bomb="pass"]').textContent="Pasar a "+nextPlayer(state.current).name+" →";
}
function pause() {
  if (state.phase !== "live") return;
  clearInterval(timer);
  state.remaining=state.deadline-Date.now();
  if (state.remaining<=0) return explode();
  shell("paused",`<section class="bm-stage"><h1>En pausa</h1>
    <p>La tiene ${escape(state.current.name)}</p>${button("resume","Continuar",'class="bm-main"')}</section>`);
}
function scoreboard() {
  return state.players.map(p => `<div class="bm-score"><b>${escape(p.name)}</b>
    <em>${isSurvival() ? (p.lives ? p.lives+" ♥" : "Fuera") : p.points+(p.points===1 ? " pt" : " pts")}</em></div>`).join("");
}
function explode() {
  clearInterval(timer);
  const loser=state.current;
  for (const p of active()) if (p!==loser) p.points++;
  loser.explosions++;
  if (isSurvival()) loser.lives--;
  tone(240,0.65,true);
  try { if (state.settings.vibration) navigator.vibrate?.([140,60,180]); } catch {}
  const finished=isSurvival() ? active().length===1 : state.round===state.config.rounds;
  state.starter=nextPlayer(state.starter);
  const message=isSurvival() ? (loser.lives ? "Pierde una vida" : "Se queda sin vidas") : "El resto suma un punto";
  const result=finished ? finish() : button("next","Siguiente ronda →",'class="bm-main"');
  shell(finished ? "done" : "between",`<section class="bm-stage bm-burst">
    <h3>¡BOOM! · Ronda ${state.round}</h3><h1>${escape(loser.name)}</h1><p>${message}</p>
    ${result}</section>${scoreboard()}`);
}
function finish() {
  const {players,config,sessionId}=state;
  const high=Math.max(...players.map(p=>p.points));
  const winners=isSurvival() ? active() : players.filter(p=>p.points===high);
  const title=(winners.length>1 ? "Empate · " : "Gana ")+winners.map(p=>p.name).join(", ");
  const results=players.map(p=>({...p, outcome:!winners.includes(p) ? "loss" : winners.length>1 ? "draw" : "win"}));
  const saved=Storage.addRecord({
    version:1,gameId:"bomb",gameName:"LA BOMBA",sessionId,signature:signature(),
    ...config,rounds:state.round,results,
    description:[labels[config.mode],labels[config.deck],labels[config.flow],title,...players.map(p=>p.name+" "+p.points+(p.points===1 ? " pt" : " pts"))].join(" · ")
  });
  return `<h2>${escape(title)}</h2><p>${saved ? "Guardado en Récords" : "No se pudo guardar el resultado"}</p>
    ${button("again","Volver a jugar",'class="bm-main"')}`;
}
function click(event) {
  const btn=event.target.closest("[data-bomb]");
  if (!btn || !root.contains(btn)) return;
  const key=btn.dataset.bomb;
  const phase=state.phase;
  if (key==="exit") {
    if (!["setup","done"].includes(phase) && !confirm("¿Salir sin guardar esta partida?")) return;
    return window.dispatchEvent(new CustomEvent("game101:exit"));
  }
  if (phase==="setup") {
    if (key==="ready") return prepare();
    const [field,v]=key.split("-");
    state.config[field]=["rounds","lives"].includes(field) ? Number(v) : v;
    setup();
    root.querySelector('[data-bomb="'+key+'"]')?.focus({preventScroll:true});
  } else if (phase==="ready" && key==="light") light();
  else if (phase==="paused" && key==="resume") resume();
  else if (phase==="live" && key==="pause") pause();
  else if (phase==="live" && key==="pass") {
    if (Date.now()>=state.deadline) return explode();
    if (Date.now()-state.lastPass<400) return;
    state.lastPass=Date.now();
    state.current.passes++;
    state.current=nextPlayer(state.current);
    if(state.config.flow!=="fixed"){
      newPrompt();
      root.querySelector("h1").textContent=state.prompt;
    }
    tone(1150,0.09);
    displayHolder();
  } else if (phase==="between" && key==="next") ready();
  else if (phase==="done" && key==="again") setup();
}
function visibility() { if (document.hidden) pause(); }

export default {
  id:"bomb",name:"LA BOMBA",
  getConfig() { return {...defaults}; },
  start({players,config,sessionId}) {
    if (players.length<2 || players.length>20 || new Set(players.map(p=>p.id)).size!==players.length)
      throw new Error("Selecciona entre 2 y 20 jugadores distintos.");
    state={players:players.map(({id,name})=>({id,name})),sessionId,settings:Settings.getAll(),
      lastPass:0,config:{...defaults,...config}};
    sheet=document.createElement("link");
    sheet.rel="stylesheet";
    sheet.href=new URL("./bomb.css",import.meta.url).href;
    document.head.append(sheet);
  },
  render(container) {
    root=document.createElement("section");
    root.className="bm101"+(state.settings.animations ? " bm-motion" : "");
    container.replaceChildren(root);
    root.addEventListener("click",click);
    document.addEventListener("visibilitychange",visibility);
    setup();
  },
  destroy() {
    stopFuse?.(); stopFuse=null;
    clearInterval(timer);
    document.removeEventListener("visibilitychange",visibility);
    root?.removeEventListener("click",click);
    root?.remove();
    sheet?.remove();
    audio?.close().catch(()=>{});
    audio=root=sheet=state=null;
  }
};
