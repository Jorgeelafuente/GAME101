import {GameLauncher} from "./game-launcher.js";
import {GameRegistry} from "./registry.js";
import {Settings} from "./settings.js";
import {Players} from "./players.js";
import {Storage} from "./storage.js";
import {groupPicker,groups,memberList} from "./groups.js";
import {avatar,escapeHTML as esc} from "./avatars.js";

const read=()=>{
  const data=Storage.getGameData("cups");
  return Array.isArray(data.items)?data.items.filter(c=>c && Array.isArray(c.stages) &&
    Array.isArray(c.players) && c.players.length>=2 && c.stages.length &&
    c.players.every(p=>p && typeof p.id==="string") && c.stages.every(x=>x && typeof x.game==="string")):[];
};
const results=c=>{
  const matches=Storage.getRecords();
  return c.stages.map(stage=>stage.session && matches.find(m=>m?.sessionId===stage.session &&
    m.gameId===stage.game && Array.isArray(m.results) && m.results.length===c.players.length &&
    c.players.every(p=>m.results.some(r=>r?.id===p.id))));
};
export function lockedPlayer(id){
  const c=read()[0];
  return c && c.players.some(p=>p.id===id) && results(c).some(r=>!r);
}
export function leaderboard(players,done){
  const rows=players.map(p=>{
    const played=done.filter(Boolean).map(m=>m.results.find(x=>x.id===p.id));
    const wins=played.filter(r=>r.outcome==="win").length;
    const draws=played.filter(r=>r.outcome==="draw").length;
    return {...p,wins,draws,points:wins*3+draws};
  }).sort((a,b)=>b.points-a.points || b.wins-a.wins);
  let rank=0;
  rows.forEach((p,i)=>{
    const before=rows[i-1];
    if(!before || before.points!==p.points || before.wins!==p.wins)rank=i+1;
    p.rank=rank;
  });
  return rows;
}

export function cupPage(main,back,toast,which=0){
  const players=Players.getAll();
  const games=GameRegistry.getAvailable();
  const items=read();
  const names=new Map(games.map(g=>[g.id,g.name]));
  const save=list=>Storage.setGameData("cups",{version:1,items:list});
  const go=(i=0)=>cupPage(main,back,toast,i);
  main.innerHTML='<section class="page pf club"></section>';
  const root=main.firstElementChild;
  const top=`<button data-cup-back class="pf-back">← Jugadores</button>
    <div class="eyebrow">GAME 101 · COPA</div>`;
  function setup(){
    let schedule=games.map(g=>g.id);
    root.innerHTML=top+`<h1>Nuevo campeonato</h1>
      <p>Victoria +3 · Empate +1 · Derrota 0. En caso de igualdad deciden las victorias. Si sigue el empate, se comparte el puesto.</p>
      <form class="panel"><label class="form-label">NOMBRE
      <input class="form-input" name="title" value="Copa ${items.length+1}" maxlength="36" required></label>
      ${groupPicker()}<h3>Participantes</h3>${memberList(players,players.slice(0,20).map(p=>p.id))}
      <h3>Orden de juego</h3><div data-plan></div>
      <button class="button button-secondary button-full" type="button" data-append>+ Añadir ronda</button>
      <p>Cada ronda es una partida completa. Elige de 2 a 10. IMPOSTOR requiere al menos tres jugadores.</p>
      <p role="alert"></p><button class="button button-primary button-full">Crear campeonato</button></form>
      ${items.length?'<button class="pf-back" data-cup="0">Consultar campeonatos</button>':""}`;
    const form=root.querySelector("form");
    function plan(){
      form.querySelector("[data-plan]").innerHTML=schedule.map((id,i)=>`<div class="club-line">
        <b>${i+1}</b><select class="form-input" aria-label="Ronda ${i+1}" data-stage="${i}">
        ${games.map(g=>`<option value="${esc(g.id)}" ${id===g.id?"selected":""}>${esc(g.name)}</option>`).join("")}</select>
        <button type="button" class="pf-icon" aria-label="Quitar ronda ${i+1}" data-cut="${i}" ${schedule.length<=2?"disabled":""}>×</button></div>`).join("");
      form.querySelector("[data-append]").disabled=schedule.length>=10;
    }
    plan();
    form.onchange=e=>{
      const d=e.target.dataset;
      if(d.stage!==undefined)schedule[d.stage]=e.target.value;
      if(d.groupPicker!==undefined && e.target.value){
        const ids=groups()[e.target.value]?.ids;
        for(const box of form.querySelectorAll("[name=member]"))box.checked=!ids || ids.includes(box.value);
      }
      if(e.target.name==="member" && form.querySelector("[data-group-picker]"))form.querySelector("[data-group-picker]").value="";
    };
    form.onclick=e=>{
      if(e.target.dataset.append!==undefined){schedule.push(games[schedule.length%games.length].id);plan();}
      if(e.target.dataset.cut!==undefined){schedule.splice(Number(e.target.dataset.cut),1);plan();}
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const f=new FormData(form),title=f.get("title").trim(),ids=f.getAll("member");
      const invalid=schedule.map(id=>games.find(g=>g.id===id)).find(g=>ids.length<g.players.min || ids.length>g.players.max);
      if(!title || invalid){
        form.querySelector("[role=alert]").textContent=invalid?invalid.name+" necesita entre "+invalid.players.min+" y "+invalid.players.max+" participantes.":"Escribe un nombre.";
        return;
      }
      const c={title,date:new Date().toISOString(),players:players.filter(p=>ids.includes(p.id)),stages:schedule.map(game=>({game}))};
      if(save([c,...items]))go();else toast("No se pudo guardar la copa.");
    };
  }
  function board(c){
    const matches=results(c);
    const stage=matches.findIndex(m=>!m);
    const finished=stage===-1;
    const lineup=c.players.map(p=>players.find(x=>x.id===p.id)||p);
    const rows=leaderboard(lineup,matches);
    const previous=matches.filter(Boolean).at(-1);
    const podium=rows.filter(p=>p.rank<=3);
    root.innerHTML=top+`<h1>${esc(c.title)}</h1>
      <p>${finished?"Clasificación final":"Ronda "+(stage+1)+" de "+matches.length} · ${new Date(c.date).toLocaleDateString("es-ES")}</p>
      ${finished?`<div class="club-podium ${Settings.get("animations")?"club-animate":""}">
        ${podium.map(p=>`<div class="club-place place-${p.rank}">${avatar(p,48)}<strong>${esc(p.name)}</strong>
          <b>${p.rank}º · ${p.points} ${p.points===1?"pt":"pts"}</b></div>`).join("")}</div>`:
        `<div class="panel"><div class="eyebrow">SIGUIENTE PARTIDA</div>
         <h2>${esc(names.get(c.stages[stage].game))}</h2>
         <button class="button button-primary button-full" data-play>Preparar ronda →</button></div>`}
      ${previous?`<h3>Última partida</h3><p>${esc(previous.description)}</p>`:""}
      <h3>Clasificación</h3>
      ${rows.map(p=>`<div class="pf-line"><span>${p.rank}º</span>${avatar(p,38)}
        <strong style="flex:1">${esc(p.name)}<small>${p.wins} V · ${p.draws} E</small></strong><b>${p.points} ${p.points===1?"pt":"pts"}</b></div>`).join("")}
      <p>Victoria +3 · Empate +1 · Derrota 0</p>
      <h3>Calendario</h3>
      ${c.stages.map((x,i)=>`<details class="pf-panel"><summary>${i+1} · ${esc(names.get(x.game))} ${matches[i]?"✓":""}</summary>
        <p>${esc(matches[i]?.description||"Pendiente")}</p></details>`).join("")}
      ${which===0?(finished?'<button class="button button-primary button-full" data-create>Otra copa</button>':'<button class="button button-danger" data-abandon>Cancelar campeonato</button>'):""}
      ${items.length>1?'<h3>Otros campeonatos</h3>'+items.map((x,i)=>i===which?"":`<button class="pf-back" data-cup="${i}">${esc(x.title)} · ${new Date(x.date).toLocaleDateString("es-ES")} →</button><br>`).join(""):""}`;
    if(finished)return;
    root.querySelector("[data-play]").onclick=()=>{
      const game=GameRegistry.getById(c.stages[stage].game);
      GameLauncher.open(game,()=>go(which),{
        ids:lineup.map(p=>p.id),
        bind(session){
          c.stages[stage].session=session;
          return save(items);
        }
      });
    };
  }
  root.onclick=e=>{
    const b=e.target.closest("button");if(!b)return;
    const d=b.dataset;
    if(d.cupBack!==undefined)back();
    if(d.cup!==undefined)go(Number(d.cup));
    if(d.create!==undefined)setup();
    if(d.abandon!==undefined && confirm("¿Cancelar esta copa? Se conservarán las partidas terminadas.")){
      if(save(items.slice(1)))go();else toast("No se pudo guardar el cambio.");
    }
  };
  if(items[which])board(items[which]);
  else if(players.length<2)root.innerHTML=top+"<h1>Campeonatos</h1><p>Añade al menos dos jugadores.</p>";
  else setup();
  window.scrollTo({top:0,behavior:"instant"});
}
