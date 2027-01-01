import {Players} from "./players.js";
import {Storage} from "./storage.js";
import {Router} from "./router.js";
import {groupPage} from "./groups.js";
import {cupPage,lockedPlayer} from "./championship.js";
import {progress,rewardsPanel,milestones} from "./rewards.js";
import {Access,GameRegistry} from "./registry.js";
import {avatar,icons,palette,extraColors,escapeHTML as esc} from "./avatars.js";
import {indexResults,totals,byGame,personalBests,breakdown,label,avg} from "./statistics.js";

const date=value=>Number.isFinite(Date.parse(value))?new Date(value).toLocaleDateString("es-ES",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}):"Sin fecha";
const number=n=>n===1?"1 partida":n+" partidas";
const stats=items=>`<div class="pf-stats">${items.map(([name,value])=>`<div><b>${esc(value)}</b><span>${esc(name)}</span></div>`).join("")}</div>`;
const faces=p=>`<div class="pf-preview">${avatar(p,78)}<strong>${esc(p.name||"Tu avatar")}</strong></div>`;
const mini=rows=>{
  const t=totals(rows);
  return t.played?number(t.played)+" · "+t.wins+" V · "+t.rate:"Sin partidas aún";
};
function editor(root,player,done,tier=0){
  const draft={...player};
  const dialog=document.createElement("dialog");
  dialog.className="pf pf-dialog";
  dialog.setAttribute("aria-label","Personalizar jugador");
  root.append(dialog);
  dialog.innerHTML=`<form>
    <div class="pf-flex"><h2>Personaliza tu perfil</h2><button class="pf-icon" type="button" aria-label="Cerrar">×</button></div>
    <div data-preview></div>
    <label class="form-label">NOMBRE<input class="form-input" name="name" required maxlength="22" autocomplete="off"></label>
    <h3>Avatar</h3><div class="pf-sprites"></div>
    <h3>Color</h3><div class="pf-colors"></div>
    <h3>Marco</h3><select class="form-input" name="frame" aria-label="Marco">
    ${["Original","Menta","Nebulosa","Lima","Oro","Estelar"].map((x,i)=>`<option value="${i}" ${i>tier?"disabled":""} ${(player.frame||0)===i?"selected":""}>${x}${i>tier?" · Nivel "+milestones[i-1]:""}</option>`).join("")}</select>
    <small>${milestones[tier]?"Próximo avatar, marco y color en el nivel "+milestones[tier]:"Toda la colección desbloqueada"}</small>
    <p role="alert"></p>
    <button class="button button-primary button-full">${player.id?"Guardar cambios":"Crear jugador"}</button></form>`;
  const form=dialog.querySelector("form"), input=form.elements.namedItem("name");
  input.value=draft.name;
  const paint=()=>{
    dialog.querySelector("[data-preview]").innerHTML=faces(draft);
    dialog.querySelector(".pf-sprites").innerHTML=icons.slice(0,icons.length-milestones.length+tier).map((icon,i)=>
      `<button type="button" data-face="${i}" aria-label="${icon}" title="${icon}" aria-pressed="${(draft.avatar||"Inicial")===icon}">${avatar({...draft,avatar:icon},41)}</button>`).join("");
    dialog.querySelector(".pf-colors").innerHTML=[...palette,...extraColors.slice(0,tier)].map((color,i)=>
      `<button type="button" data-color="${i}" style="--swatch:${color}" aria-label="${["Cian","Violeta","Naranja","Verde","Coral","Amarillo","Azul","Rosa","Menta","Chicle","Lima","Champán","Nieve"][i]}" aria-pressed="${draft.color===color}"></button>`).join("");
  };
  form.elements.namedItem("frame").onchange=e=>{draft.frame=Number(e.target.value);paint();};
  paint();
  dialog.querySelector(".pf-icon").onclick=()=>dialog.close();
  input.oninput=()=>{
    draft.name=input.value.trim();
    dialog.querySelector("[data-preview]").innerHTML=faces(draft);
    dialog.querySelector(".pf-sprites button").innerHTML=avatar({...draft,avatar:"Inicial"},41);
  };
  dialog.onclick=e=>{
    const button=e.target.closest("[data-face],[data-color]");
    if(!button)return;
    const field=button.hasAttribute("data-face")?"face":"color";
    const i=button.dataset[field];
    if(field==="face")draft.avatar=icons[i];else draft.color=[...palette,...extraColors][i];
    paint();
    dialog.querySelector(`[data-${field}="${i}"]`).focus({preventScroll:true});
  };
  form.onsubmit=e=>{
    e.preventDefault();
    draft.name=input.value.trim();
    if(!draft.name){dialog.querySelector("[role=alert]").textContent="Escribe un nombre.";return;}
    const message=done(draft,input.value);
    if(message)dialog.querySelector("[role=alert]").textContent=message;
    else dialog.close();
  };
  dialog.onclose=()=>dialog.remove();
  dialog.showModal();
  dialog.querySelector(".pf-icon").focus({preventScroll:true});
}

export function playersPage(main,toast){
  const players=Players.getAll();
  const index=indexResults(Storage.getRecords());
  let draft={name:"",color:palette[players.length%palette.length],avatar:"Inicial"};
  main.innerHTML=`<section class="page pf">
    <div class="eyebrow">TU GRUPO</div><h1 class="page-title">Jugadores</h1>
    <p class="page-subtitle">Elige tu avatar y consulta tus marcas.</p>
    <div class="club-line club-tools">
    <button class="button button-secondary" data-groups>♙ Grupos</button>
    ${Access.active()?"":'<button class="button button-secondary" data-championship>♛ Campeonatos</button>'}</div>
    <form class="pf-add panel" id="add-player-form">
      <button type="button" data-new aria-label="Personalizar nuevo jugador"></button>
      <label class="form-label">NOMBRE DEL JUGADOR<input class="form-input" id="player-name" maxlength="22" required autocomplete="off" placeholder="Escribe un nombre…"></label>
      <button class="button button-primary button-full">+ AÑADIR JUGADOR</button>
    </form>
    <div class="section-heading"><h2>Tu grupo</h2><span class="eyebrow">${players.length} JUGADORES</span></div>
    <div class="pf-list">${players.map((p,i)=>`<div class="pf-row">
      <button class="pf-user" data-profile="${i}">${avatar(p,48)}<span><strong>${esc(p.name)}</strong><small>Niv. ${progress(index.get(p.id)).level} · ${mini(index.get(p.id)||[])}</small></span></button>
      <button class="pf-icon" data-edit="${i}" aria-label="Editar perfil de ${esc(p.name)}">✎</button>
      <button class="pf-icon" data-delete="${i}" aria-label="Eliminar a ${esc(p.name)}">×</button>
    </div>`).join("")||'<div class="empty-state">Añade al primer participante para empezar.</div>'}</div>
    </section>`;
  const root=main.querySelector(".pf"),input=root.querySelector("#player-name");
  const add=(raw=input.value)=>{
    if(Access.activate(raw)){
      input.value="";
      Router.navigate("games",false);
      return "";
    }
    const result=Players.add(input.value,draft);
    if(!result.success)return result.message;
    playersPage(main,toast);
    main.querySelector("#player-name").focus({preventScroll:true});
    return "";
  };
  const showDraft=()=>root.querySelector("[data-new]").innerHTML=avatar({...draft,name:input.value},54)+"<small>Elegir</small>";
  showDraft();input.oninput=showDraft;
  root.querySelector("form").onsubmit=e=>{e.preventDefault();const msg=add();if(msg)toast(msg);};
  root.onclick=e=>{
    const b=e.target.closest("button");
    if(!b || b.closest("dialog"))return;
    const back=()=>{playersPage(main,toast);window.scrollTo({top:0,behavior:"instant"});};
    if(b.hasAttribute("data-groups"))return groupPage(main,back,toast);
    if(b.hasAttribute("data-championship"))return cupPage(main,back,toast);
    if(b.hasAttribute("data-new")){
      // Permite elegir un avatar antes de escribir el nombre.
      editor(root,{...draft,name:input.value},(p,raw)=>{
        draft=p;input.value=p.name;showDraft();return add(raw);
      });
    }
    if(b.dataset.edit!==undefined){
      const p=players[b.dataset.edit];
      editor(root,p,updated=>{
        const result=Players.update(p.id,updated);
        if(!result.success)return result.message;
        playersPage(main,toast);toast("Perfil actualizado");return "";
      },progress(index.get(p.id)).tier);
    }
    if(b.dataset.delete!==undefined){
      const p=players[b.dataset.delete];
      if(lockedPlayer(p.id))return toast("Termina o cancela el campeonato antes de eliminar a este jugador.");
      if(confirm("¿Eliminar a "+p.name+" del grupo? Sus partidas seguirán en el historial, pero un jugador nuevo tendrá otro perfil.")){
        if(Players.remove(p.id))playersPage(main,toast);else toast("No se pudo guardar el cambio.");
      }
    }
    if(b.dataset.profile!==undefined)recordsPage(main,players[b.dataset.profile].id,()=>playersPage(main,toast));
  };
}

function recent(rows){
  return `<div class="pf-last" aria-label="Últimas diez partidas, la más reciente a la derecha">${rows.slice(-10).map(({r})=>
    `<span class="pf-${r.outcome}" title="${label(r.outcome)}">${{win:"V",loss:"D",draw:"E"}[r.outcome]}</span>`).join("")}</div>`;
}
function gamePanel(g,rows,open){
  const t=totals(rows);
  const modes=[...new Set(rows.map(x=>x.match.mode))];
  const row=(name,a)=>{
    const u=totals(a);
    return `<div class="pf-line"><strong>${esc(name)}</strong><span>${u.wins} de ${u.played} · ${u.rate}</span></div>`;
  };
  return `<details class="pf-panel" ${open?"open":""}>
    <summary>${esc(g.name)} <small>${number(t.played)} · ${t.wins} V · ${t.rate}</small></summary>
    ${stats([["Puntos",t.points],["Media de puntos",avg(t.points,t.played)],["Mejor racha",t.best],...breakdown(g.id,rows)])}
    <h3>Victorias por modo</h3>
    ${modes.map(m=>row(label(m),rows.filter(x=>x.match.mode===m))).join("")}
    ${g.id==="impostor"?'<h3>Victorias por rol</h3>'+["civil","spy","other"].map(role=>row(label(role),rows.filter(x=>x.r.role===role))).join(""):
    `<details><summary>Mejores marcas por configuración</summary>${personalBests(rows).map(b=>`<div class="pf-line"><span>${esc(b.key)}<small>${date(b.date)}</small></span><b>${b.points} pts</b></div>`).join("")}</details>`}
    </details>`;
}
function history(list,limit){
  return list.slice(0,limit).map(({match:m,r})=>`<details class="pf-panel">
    <summary>${esc(m.gameName||"Partida")} · ${date(m.createdAt)}
      <small>${r?esc(label(m.mode))+" · "+label(r.outcome)+" · "+esc(r.points??"—")+" pts":esc(m.description||"Ver resultado")}</small>
    </summary>
    ${r?`<p>${esc(m.description||"")}</p>`:""}
    ${Array.isArray(m.results)?m.results.filter(x=>x && typeof x.name==="string").map(x=>
    `<div class="pf-line"><span>${esc(x.name)} ${x.role?" · "+label(x.role):""}</span><b>${label(x.outcome)} · ${esc(x.points??"—")} pts</b></div>`).join(""):""}
  </details>`).join("")+(list.length>limit?'<button class="button button-full button-secondary" data-more>Ver más partidas</button>':"");
}

export function recordsPage(main,initialId=null,back=null){
  const players=Players.getAll(),games=GameRegistry.getAvailable();
  const records=Storage.getRecords().filter(x=>x && typeof x==="object");
  const data=indexResults(records);
  let page="ranking",id=initialId,filter="",limit=10;
  main.innerHTML='<section class="pf page"></section>';
  const root=main.querySelector(".pf");
  const rows=p=>byGame(data.get(p.id)||[],filter);
  function paint(){
    const player=players.find(p=>p.id===id);
    const filters=`<div class="pf-games">${[{id:"",name:"Todos"},...games].map(g=>
      `<button data-filter="${esc(g.id)}" aria-pressed="${g.id===filter}">${esc(g.name)}</button>`).join("")}</div>`;
    if(player){
      const a=rows(player), t=totals(a);
      const favorite=games.map(g=>({name:g.name,n:byGame(a,g.id).length})).sort((x,y)=>y.n-x.n)[0];
      const summary=filter?label(filter):favorite?.n?"Más jugado · "+favorite.name:"Sin partidas";
      root.innerHTML=`<button class="pf-back" data-back>← ${back?"Jugadores":"Clasificación"}</button>
        <div class="pf-hero">${avatar(player,76)}<div><div class="eyebrow">FICHA DE JUGADOR</div>
        <h1>${esc(player.name)}</h1><small>${number(t.played)}<br>${esc(summary)}</small></div></div>
        ${rewardsPanel(data.get(player.id)||[])}
        ${filters}
        ${!a.length?'<div class="empty-state">Aún no hay partidas con esta selección.</div>':`
        ${stats([["Victorias",t.wins],["Empates",t.draws],["Derrotas",t.losses],["Racha actual",t.run],["Mejor racha",t.best],["% victorias",t.rate]])}
        <h3>Últimos resultados</h3>${recent(a)}<small>V victoria · E empate · D derrota · Última a la derecha</small>
        <h3>Detalle por juego</h3>
        ${games.map(g=>{
          const selected=byGame(a,g.id);
          return selected.length?gamePanel(g,selected,!!filter||selected.length===a.length):"";
        }).join("")}
        <h3>Partidas de ${esc(player.name)}</h3>${history([...a].reverse(),limit)}`}`;
      return;
    }
    const ranking=players.map((p,i)=>({p,i,...totals(rows(p))})).sort((a,b)=>
      b.wins-a.wins || (b.wins/(b.played||1))-(a.wins/(a.played||1)) || b.played-a.played);
    const gamesList=records.filter(m=>!filter||m.gameId===filter).reverse().map(match=>({match}));
    root.innerHTML=`<div class="eyebrow">GAME 101 · RESULTADOS</div><h1 class="page-title">Récords</h1>
      <div class="pf-tabs">
      <button data-tab="ranking" aria-pressed="${page==="ranking"}">Clasificación</button>
      <button data-tab="history" aria-pressed="${page==="history"}">Historial · ${records.length}</button></div>
      ${filters}
      ${page==="history"?history(gamesList,limit)||'<div class="empty-state">No hay partidas guardadas.</div>':
        `<p>Por victorias, porcentaje de victorias y partidas. Toca un nombre para ver su ficha.</p>
        <div class="pf-list">${ranking.map((x,j)=>`<button class="pf-row pf-rank" data-player="${x.i}">
          <b>${j+1}</b>${avatar(x.p,44)}<span><strong>${esc(x.p.name)}</strong><small>${number(x.played)} · ${x.rate}</small></span>
          <b>${x.wins} V ›</b></button>`).join("")||'<div class="empty-state">Añade jugadores para ver su clasificación.</div>'}</div>`}`;
  }
  root.onclick=e=>{
    const b=e.target.closest("button");
    if(!b)return;
    if(b.hasAttribute("data-more")){
      const player=players.find(p=>p.id===id);
      const list=player ? [...rows(player)].reverse() : records.filter(m=>!filter||m.gameId===filter).reverse().map(match=>({match}));
      b.insertAdjacentHTML("beforebegin",history(list.slice(limit),10));limit+=10;b.remove();return;
    }
    if(b.hasAttribute("data-filter"))filter=b.dataset.filter;
    if(b.dataset.tab)page=b.dataset.tab;
    if(b.dataset.player!==undefined)id=players[b.dataset.player].id;
    if(b.hasAttribute("data-back")){
      if(back){back();window.scrollTo({top:0,behavior:"instant"});return;}
      id=null;
    }
    limit=10;paint();window.scrollTo({top:0,behavior:"instant"});
  };
  paint();
  if(initialId)window.scrollTo({top:0,behavior:"instant"});
}
