import {Players} from "./players.js";
import {Storage} from "./storage.js";
import {avatar,escapeHTML as esc} from "./avatars.js";

export function groups(){
  const data=Storage.getGameData("groups").items;
  const ids=new Set(Players.getAll().map(p=>p.id));
  return Array.isArray(data)?data.filter(g=>g && typeof g.name==="string" && Array.isArray(g.ids))
    .map(g=>({name:g.name,ids:[...new Set(g.ids.filter(id=>ids.has(id)))]})):[];
}

export function groupPicker(){
  const items=groups();
  if(!items.length)return "";
  return `<label class="club-picker">Grupo de amigos
    <select class="form-input" data-group-picker>
      <option value="">Selección manual</option>
      <option value="all">Todos los jugadores</option>
      ${items.map((g,i)=>`<option value="${i}">${esc(g.name)} · ${g.ids.length}</option>`).join("")}
    </select></label>`;
}

export function memberList(players,ids){
  return `<div class="club-members">${players.map(p=>`<label>
    ${avatar(p,34)} <strong>${esc(p.name)}</strong>
    <input type="checkbox" name="member" value="${esc(p.id)}" ${ids.includes(p.id)?"checked":""}>
  </label>`).join("")}</div>`;
}

export function groupPage(main,back,toast){
  const players=Players.getAll();
  const items=groups();
  main.innerHTML='<section class="pf page club"></section>';
  const root=main.firstElementChild;
  function save(list){
    if(!Storage.setGameData("groups",{version:1,items:list})){
      toast("No se pudo guardar el grupo.");return;
    }
    groupPage(main,back,toast);
  }
  function edit(i){
    const g=items[i]||{name:"",ids:[]};
    root.innerHTML=`<button class="pf-back" data-list>← Grupos</button>
      <h1>${items[i]?"Editar":"Crear"} grupo</h1>
      <form class="panel"><label class="form-label">NOMBRE DEL GRUPO
        <input class="form-input" name="groupName" maxlength="32" required value="${esc(g.name)}" placeholder="Amigos, familia…"></label>
      <h3>Participantes</h3>${memberList(players,g.ids)}
      <p role="alert"></p><button class="button button-full button-primary">Guardar grupo</button>
      </form>`;
    window.scrollTo({top:0,behavior:"instant"});
    root.querySelector("form").onsubmit=e=>{
      e.preventDefault();
      const f=new FormData(e.target);
      const name=f.get("groupName").trim(),ids=f.getAll("member");
      let msg="";
      if(!name)msg="Escribe un nombre.";
      else if(items.some((item,j)=>j!==i && item.name.toLowerCase()===name.toLowerCase()))msg="Ese grupo ya existe.";
      else if(ids.length<2 || ids.length>20)msg="Selecciona entre 2 y 20 personas.";
      if(msg){root.querySelector("[role=alert]").textContent=msg;return;}
      const next=[...items];next[i]={name,ids};save(next);
    };
  }
  root.innerHTML=`<button class="pf-back" data-return>← Jugadores</button>
    <div class="eyebrow">TU GRUPO</div><h1>Grupos de amigos</h1>
    <p>Guarda varias listas para elegirlas al preparar una partida o un campeonato.</p>
    ${items.map((g,i)=>`<div class="pf-panel"><h2>${esc(g.name)}</h2>
      <p>${players.filter(p=>g.ids.includes(p.id)).map(p=>esc(p.name)).join(", ")||"Sin jugadores"}</p>
      <div class="club-line"><button class="button button-secondary" data-change="${i}">Editar grupo</button>
      <button class="button button-danger" data-drop="${i}">Eliminar</button></div></div>`).join("")}
    ${players.length<2?"<p>Añade al menos dos jugadores.</p>":`<button class="button button-full button-primary" data-change="${items.length}">+ Crear grupo</button>`}`;
  root.onclick=e=>{
    const b=e.target.closest("button");if(!b)return;
    const d=b.dataset;
    if(d.return!==undefined)back();
    if(d.list!==undefined)groupPage(main,back,toast);
    if(d.change!==undefined)edit(Number(d.change));
    if(d.drop!==undefined && confirm("¿Eliminar el grupo? Se conservarán los jugadores y sus partidas."))save(items.filter((_,i)=>i!==Number(d.drop)));
  };
  window.scrollTo({top:0,behavior:"instant"});
}
