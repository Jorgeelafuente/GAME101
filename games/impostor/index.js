import {Storage} from "../../assets/js/storage.js";
import {Settings} from "../../assets/js/settings.js";
import {categories,roles,modes,automatic,shuffle,choose,deal,verdict,tally} from "./rules.js";

let root, sheet, s, timer, audio, events;
const defaults={mode:"classic",count:0,cats:[],custom:false,level:"normal",
  loops:1,seconds:60,private:true,guess:true,safe:true,reveal:true,allies:false,skip:false,help:"hint"};
const active=()=>s.people.filter(p=>p.alive);
const person=id=>s.people.find(p=>p.id===id);
const escape=v=>String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const btn=(key,label,attrs="")=>`<button type="button" data-i="${key}" ${attrs}>${label}</button>`;
const main=(key,label)=>btn(key,label,'class="im-main"');
const names=players=>players.map(p=>escape(p.name)).join(", ");
const special={none:"Nadie",all:"Todos",pass:"Abstención"};
const name=id=>special[id]||person(id)?.name||"";
function signal(){
  try{if(s.settings.vibration) navigator.vibrate?.(70);}catch{}
  if(!s.settings.sound)return;
  try{
    audio??=new AudioContext();
    audio.resume().catch(()=>{});
    const o=audio.createOscillator(),g=audio.createGain();
    o.frequency.value=485;
    g.gain.setValueAtTime(.07,audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.19);
    o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.2);
  }catch{}
}
function view(step,html){
  clearInterval(timer);
  hide();
  s.step=step;
  root.innerHTML=`<header><strong><i>◈</i> IMPOSTOR</strong>${btn("exit","Salir ×")}</header>${html}`;
  window.scrollTo({top:0,behavior:"instant"});
}
function pick(field,entries){
  return `<select name="${field}">${entries.map(([value,label])=>
    `<option value="${value}" ${s.c[field]===value?"selected":""}>${label}</option>`).join("")}</select>`;
}
function toggle(field,title){
  return `<label class="im-check"><input name="${field}" type="checkbox" ${s.c[field]?"checked":""}> ${title}</label>`;
}
function profiles(){
  const games=Storage.getRecords().filter(g=>g?.gameId==="impostor" && Array.isArray(g.results));
  return s.players.map(p=>{
    const rows=games.flatMap(g=>g.results.filter(r=>r?.id===p.id));
    const wins=list=>list.filter(r=>r.outcome==="win").length;
    const sum=k=>rows.reduce((t,r)=>t+(Number.isFinite(r[k])?r[k]:0),0);
    let streak=0,best=0;
    for(const r of rows){streak=r.outcome==="win"?streak+1:0;best=Math.max(streak,best);}
    return `<details><summary>${escape(p.name)} · ${rows.length} PJ · ${sum("points")} pts</summary>
      <p>${wins(rows)} victorias · ${rows.filter(r=>r.outcome==="loss").length} derrotas · ${rows.filter(r=>r.outcome==="draw").length} empates</p>
      ${Object.keys(roles).map(role=>{
        const a=rows.filter(r=>r.role===role);
        return `<p>${roles[role]} · ${wins(a)}/${a.length} victorias ${a.length?"("+Math.round(100*wins(a)/a.length)+"%)":""}</p>`;
      }).join("")}
      <p>Votos a rivales o especiales acertados ${sum("correct")}/${sum("votes")} ${sum("votes")?"("+Math.round(100*sum("correct")/sum("votes"))+"%)":""} · Recibidos ${sum("received")} · Expulsiones ${rows.filter(r=>!r.alive).length}</p>
      <p>Palabras acertadas ${sum("guessed")} · Rondas superadas ${sum("survived")} · Racha actual ${streak} · Mejor racha ${best}</p></details>`;
  }).join("");
}
function setup(){
  const c=s.c,n=s.players.length;
  const fixed=["dual","chaos"].includes(c.mode);
  view("setup",`<div class="im-intro"><small>DEDUCCIÓN · ${n} JUGADORES</small>
    <h1>¿En quién confías?</h1>
    <div class="im-grid">${Object.entries(modes).map(([id,[label]])=>btn("mode-"+id,label,
    `aria-pressed="${c.mode===id}" ${id==="dual" && n<5?"disabled":""}`)).join("")}</div>
    <p>${modes[c.mode][1]}</p></div>
    <form>
    <div class="im-grid">
    ${fixed?"":`<label>${c.mode==="hidden"?"Infiltrados":"Impostores"}${pick("count",[[0,"Auto · "+automatic(n)],...Array.from({length:Math.floor((n-1)/2)},(_,i)=>[i+1,i+1])])}</label>`}
    <label>Dificultad${pick("level",[["easy","Fácil"],["normal","Normal"],["hard","Difícil"],["mix","Mixta"]])}</label>
    <label>Vueltas de pistas${pick("loops",[[1,1],[2,2],[3,3]])}</label>
    <label>Debate${pick("seconds",[[30,"30 s"],[60,"1 min"],[120,"2 min"],[180,"3 min"],[300,"5 min"],[0,"Libre"]])}</label>
    ${c.mode==="hint"?`<label>Ayuda${pick("help",[["hint","Pista"],["category","Categoría"]])}</label>`:""}
    </div>
    <p>Fácil muestra la categoría a todos. Normal la oculta. Difícil limita las pistas a una palabra y el debate a 30 s. Mixta sortea la dificultad.</p>
    ${c.mode==="place"?"<p>Baraja activa · Lugares</p>":`<details><summary>Categorías y palabras propias</summary>
    <p>Sin selección se incluyen todas. Las parejas propias tienen prioridad al activarlas.</p>
    <div class="im-grid">${categories.map((x,i)=>`<label class="im-check"><input type="checkbox" name="cat" value="${i}" ${c.cats.includes(x)?"checked":""}> ${x}</label>`).join("")}</div>
    ${toggle("custom","Usar solo mis parejas")}
    <label>Una pareja y su pista por línea, separadas por |<textarea name="customText" maxlength="8000" placeholder="Tren | Metro | Raíles">${escape(s.customText)}</textarea></label>
    <p>Se guardan en este navegador al empezar. Quien las escriba conocerá las opciones.</p></details>`}
    <details><summary>Reglas avanzadas</summary>
    ${toggle("private","Votación secreta (desactiva para votar a mano alzada)")}
    ${toggle("safe","Evitar que empiece alguien sin palabra")}
    ${toggle("reveal","Revelar rol al expulsar")}
    ${toggle("guess","Última oportunidad del impostor")}
    ${toggle("allies","Los impostores se conocen (excepto en Caos)")}
    ${toggle("skip","Permitir abstenciones")}
    </details>
    <details><summary>Cómo ganar</summary>
    <p>Da una pista por vuelta sin decir la palabra ni repetir. En Interrogatorio, pregunta al siguiente. Votad tras debatir. Si hay empate, repetid entre los empatados. Si persiste, nadie sale.</p>
    <p>Los civiles ganan al expulsar a todos los rivales. Cada bando rival busca igualar o superar a los civiles siendo el único rival activo. Si quedan los dos bandos rivales sin civiles, empatan todos.</p>
    <p>El impostor expulsado puede ganar diciendo la palabra en voz alta si se activa esa opción. El grupo valida el intento. Esto revela que era impostor.</p>
    <p>Caos permite votar Nadie o Todos. Si todos reciben palabra idéntica o todos son impostores, solo ganáis al detectar el caso en la primera votación resuelta. Votar esas opciones por error da la victoria a los rivales.</p>
    <p>Tres votaciones consecutivas sin expulsión terminan en empate. Victoria 3 puntos, empate 1 y derrota 0.</p></details>
    </form><p role="alert"></p>${main("start","Repartir identidades →")}
    <h3>Historial individual</h3>${profiles()}`);
  root.querySelector("form").onsubmit=e=>e.preventDefault();
}
function readForm(){
  const data=new FormData(root.querySelector("form"));
  for(const field of ["count","loops","seconds"])if(data.has(field))s.c[field]=Number(data.get(field));
  for(const field of ["level","help"])if(data.has(field))s.c[field]=data.get(field);
  for(const field of ["private","safe","reveal","guess","allies","skip"])s.c[field]=data.has(field);
  if(data.has("customText")){
    s.customText=data.get("customText");
    s.c.custom=data.has("custom");
    s.c.cats=data.getAll("cat").map(i=>categories[Number(i)]);
  }
}
function begin(){
  readForm();
  const c=s.c;
  const custom=s.customText.split("\n").filter(x=>x.trim()).map(line=>["Personalizada",...line.split("|").map(x=>x.trim())]);
  if(c.custom && c.mode!=="place" && (!custom.length || custom.some(row=>row.length!==4 ||
    row.some(x=>!x || x.length>50) || new Set(row.map(x=>x.toLowerCase())).size!==4))){
    root.querySelector("[role=alert]").textContent="Revisa tus parejas. Cada línea necesita dos palabras y una pista distintas, de hasta 50 caracteres.";
    return;
  }
  s.level=c.level==="mix"?shuffle(["easy","normal","hard"])[0]:c.level;
  s.card=choose(c,custom,s.recent);
  s.people=deal(s.players,c,s.prior);
  s.round=1;s.stalls=0;s.position=0;
  if(c.mode!=="place")Storage.setGameData("impostor",{version:1,customText:s.customText,recent:s.recent,prior:s.prior});
  hand();
}
function hand(){
  const p=s.people[s.position];
  s.seen=false;
  view("hand",`<section><small>PRIVADO · ${s.position+1} / ${s.people.length}</small>
    <h1>${escape(p.name)}</h1><p>Solo tú debes mirar la pantalla.</p>
    <button class="im-card" type="button" aria-label="Mantén pulsado para ver tu identidad"></button>
    <p>Al soltar se oculta la tarjeta. Con teclado, mantén pulsado Espacio.</p>
    ${btn("confirm","He visto mi tarjeta",'disabled class="im-main"')}</section>`);
  hide();
}
function show(){
  if(s.step!=="hand" || s.open)return;
  const p=s.people[s.position], c=s.c, card=s.card;
  const spy=p.role==="spy";
  const tip=c.mode==="hint" ? card[c.help] : "";
  const allies=c.allies && c.mode!=="chaos" ? s.people.filter(x=>x!==p && x.role==="spy"):[];
  const value=p.role==="other"?card.alternate:card.word;
  const secret=spy ? "Impostor" : value.charAt(0).toUpperCase()+value.slice(1);
  root.querySelector(".im-card").innerHTML=`<small>${spy?"SIN PALABRA":"TU PALABRA"}</small>
    <strong>${escape(secret)}</strong>
    ${s.level==="easy" && tip!==card.category?escape(card.category):""}
    ${spy && tip?" · "+escape(tip):""}
    ${spy && allies.length?"<br>Aliados · "+names(allies):""}`;
  s.seen=true;s.open=true;
}
function hide(){
  const card=root?.querySelector(".im-card");
  if(!card)return;
  card.innerHTML="<b>◈</b>Mantén pulsado para ver";
  s.open=false;
  root.querySelector('[data-i="confirm"]').disabled=!s.seen;
}
function turn(){
  const order=shuffle(active());
  if(s.c.safe && order[0].role==="spy"){
    const j=order.findIndex(p=>p.role!=="spy");
    if(j>0)[order[0],order[j]]=[order[j],order[0]];
  }
  s.order=order;s.turn=0;
  clue();
}
function clue(){
  const order=s.order, i=s.turn%order.length, place=s.c.mode==="place";
  view("clue",`<section><small>RONDA ${s.round} · VUELTA ${1+Math.floor(s.turn/order.length)} / ${s.c.loops}</small>
    <h1>${escape(order[i].name)}</h1>
    <p>${place?"Pregunta a "+escape(order[(i+1)%order.length].name)+" por el lugar sin nombrarlo.":
      s.level==="hard"?"Di una sola palabra.":"Da una pista breve sin repetir ni decir la palabra secreta."}</p>
    ${main("clue",s.turn+1===order.length*s.c.loops?"Abrir debate":"Siguiente →")}</section>
    <h3>Orden de intervención</h3><p>${names(order)}</p>`);
}
function debate(){
  const seconds=s.level==="hard"?30:s.c.seconds;
  view("debate",`<section><small>DEBATE · ${active().length} EN JUEGO</small>
    <h1>¿Quién improvisa?</h1><h2 role="timer">${seconds?seconds+" s":"Tiempo libre"}</h2>
    <p>Contrastad las pistas antes de votar.</p>${main("vote","Abrir votación")}</section>`);
  if(!seconds)return;
  const end=Date.now()+1000*seconds;
  timer=setInterval(()=>{
    const left=Math.ceil((end-Date.now())/1000);
    root.querySelector('[role="timer"]').textContent=left>0?left+" s":"Tiempo agotado";
    if(left<=0){clearInterval(timer);signal();}
  },200);
}
function ballot(finalists=null){
  s.finalists=finalists;
  s.ballots=[];s.voters=active();
  ask();
}
function ask(){
  const voter=s.voters[s.ballots.length];
  if(!voter)return count();
  if(!s.c.private)return choices();
  view("pass",`<section><small>VOTO SECRETO · ${s.ballots.length+1} / ${s.voters.length}</small>
    <h1>${escape(voter.name)}</h1><p>Pasa el móvil sin mostrar tu elección.</p>${main("choices","Soy yo · Votar")}</section>`);
}
function choices(){
  const voter=s.voters[s.ballots.length];
  const ids=s.finalists || [...active().map(p=>p.id),...(s.c.mode==="chaos"?["all","none"]:[])];
  s.ids=ids.filter(id=>id!==voter.id);
  if(s.c.skip)s.ids.push("pass");
  view("choices",`<small>${s.finalists?"DESEMPATE":"VOTACIÓN"} · ${s.c.private?"PRIVADA":"PÚBLICA"}</small>
    <h1>${escape(voter.name)}</h1><p>${s.c.private?"Tu voto quedará oculto.":"Anota el voto anunciado en voz alta."}</p>
    <div class="im-grid">${s.ids.map((id,i)=>btn("v"+i,escape(name(id)))).join("")}</div>`);
}
function count(){
  const list=s.ballots.filter(id=>id!=="pass");
  const high=tally(list);
  for(const [i,id] of s.ballots.entries()){
    if(id==="pass")continue;
    const voter=s.voters[i],target=person(id);
    voter.votes++;
    if(target)target.received++;
    if(target ? target.role!==voter.role : specialCase()===id)voter.correct++;
  }
  const tallyText=[...new Set(s.ballots)].map(id=>escape(name(id))+" · "+s.ballots.filter(b=>b===id).length).join(" / ");
  // En privado no se desglosa el voto individual.
  s.ballots=[];
  if(high.length>1 && !s.finalists){
    s.tie=high;
    return view("tie",`<section><h1>Empate</h1><p>${tallyText}</p>${main("tie","Votar solo entre empatados")}</section>`);
  }
  const winner=high.length===1?high[0]:null;
  if(!winner){
    if(++s.stalls>=3)return finish("draw","Tres rondas sin expulsión");
    return view("next",`<section><h1>Nadie sale</h1><p>${tallyText}</p>${main("round","Otra ronda")}</section>`);
  }
  s.stalls=0;
  const kind=specialCase();
  if(kind)return finish(winner===kind?"everyone":"nobody",kind==="all"?"Todos eran impostores":"Todos tenían la misma palabra");
  if(!person(winner))return finish("rivals","Acusación colectiva incorrecta");
  s.out=person(winner);s.out.alive=false;
  active().forEach(p=>p.survived++);
  const guess=s.c.guess && s.out.role==="spy";
  view("out",`<section><small>EXPULSIÓN</small><h1>${escape(s.out.name)}</h1>
    <p>${tallyText}</p><h2>${s.c.reveal || guess?roles[s.out.role]:"Rol oculto"}</h2>
    ${guess?"<p>Di una sola respuesta en voz alta. El grupo valida el intento sin mostrar la palabra.</p>"+main("correct","Ha acertado")+btn("wrong","Ha fallado"):main("wrong","Continuar")}</section>`);
}
function specialCase(){
  return s.people.every(p=>p.role==="civil")?"none":s.people.every(p=>p.role==="spy")?"all":null;
}
function finish(winner,reason){
  const results=s.people.map(p=>{
    const win=winner===p.role || winner==="everyone" || (winner==="rivals" && p.role!=="civil");
    return {...p,outcome:win?"win":winner==="draw"?"draw":"loss",points:win?3:winner==="draw"?1:0};
  });
  const title=({draw:"Empate",everyone:"Victoria colectiva",nobody:"Derrota colectiva",rivals:"Ganan los rivales",
    civil:"Ganan los civiles",spy:"Ganan los impostores",other:"Ganan los infiltrados"})[winner];
  const mode=modes[s.c.mode][0];
  const saved=Storage.addRecord({gameId:"impostor",gameName:"IMPOSTOR",version:1,sessionId:s.sessionId,
    mode:s.c.mode,rounds:s.round,results,description:mode+" · "+title+" · "+results.filter(p=>p.outcome==="win").map(p=>p.name).join(", ")});
  s.recent=[...s.recent,s.card.key].slice(-35);
  s.prior=results.filter(p=>p.role!=="civil").map(p=>p.id);
  if(saved)Storage.setGameData("impostor",{version:1,recent:s.recent,customText:s.customText,prior:s.prior});
  signal();
  view("done",`<section><small>FINAL · ${mode}</small><h1>${title}</h1><p>${reason}</p>
    <h2>${escape(s.card.word)}</h2>${results.some(p=>p.role==="other")?"Alternativa · "+escape(s.card.alternate):""}
    <p>${saved?"Guardado en Récords":"No se pudo guardar el resultado"}</p>${main("again","Otra partida")}</section>
    ${results.map(p=>`<p>${escape(p.name)} · ${roles[p.role]} · ${p.points} pts</p>`).join("")}`);
}
function click(e){
  const button=e.target.closest("[data-i]");
  if(!button || !root.contains(button))return;
  const k=button.dataset.i;
  if(k==="exit"){
    if(!["setup","done"].includes(s.step) && !confirm("¿Salir sin guardar la partida?"))return;
    return window.dispatchEvent(new CustomEvent("game101:exit"));
  }
  if(k.startsWith("mode-")){readForm();s.c.mode=k.slice(5);return setup();}
  if(k.startsWith("v") && s.step==="choices"){
    s.ballots.push(s.ids[Number(k.slice(1))]);return ask();
  }
  switch(k){
    case "start":return begin();
    case "confirm":if(!s.open && s.seen)return ++s.position===s.people.length?turn():hand();break;
    case "clue":return ++s.turn>=s.order.length*s.c.loops?debate():clue();
    case "vote":return ballot();
    case "choices":return choices();
    case "tie":return ballot(s.tie);
    case "round":s.round++;return turn();
    case "correct":s.out.guessed++;return finish("spy","Palabra adivinada");
    case "wrong":{
      const result=verdict(s.people);
      if(result)return finish(result,"Fin de la votación");
      s.round++;return turn();
    }
    case "again":return setup();
  }
}
export default {
  id:"impostor",name:"IMPOSTOR",
  getConfig(){return {...defaults,cats:[]};},
  start({players,sessionId,config}){
    if(players.length<3 || players.length>20 || new Set(players.map(p=>p.id)).size!==players.length)
      throw new Error("Selecciona de 3 a 20 jugadores distintos.");
    const saved=Storage.getGameData("impostor");
    s={players,sessionId,c:{...defaults,...config},settings:Settings.getAll(),
      prior:Array.isArray(saved.prior)?saved.prior:[],recent:Array.isArray(saved.recent)?saved.recent:[],
      customText:typeof saved.customText==="string"?saved.customText:""};
    sheet=document.createElement("link");sheet.rel="stylesheet";
    sheet.href=new URL("./impostor.css",import.meta.url).href;document.head.append(sheet);
  },
  render(container){
    root=document.createElement("section");root.className="im101"+(s.settings.animations?" im-motion":"");
    container.replaceChildren(root);
    events=new AbortController();
    const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal});
    on(root,"click",click);
    on(root,"pointerdown",e=>{
      if(!e.target.closest(".im-card") || !e.isPrimary || e.button!==0)return;
      e.preventDefault();e.target.closest(".im-card").setPointerCapture(e.pointerId);show();
    });
    on(root,"contextmenu",e=>{if(e.target.closest(".im-card"))e.preventDefault();});
    on(root,"keydown",e=>{
      if(e.target.closest(".im-card") && [" ","Enter"].includes(e.key)){e.preventDefault();if(!e.repeat)show();}
    });
    for(const type of ["pointerup","pointercancel","keyup","blur","pagehide"])on(window,type,hide);
    on(root,"focusout",hide);
    on(document,"visibilitychange",hide);
    setup();
  },
  destroy(){
    clearInterval(timer);events?.abort();sheet?.remove();root?.remove();audio?.close().catch(()=>{});
    events=audio=root=sheet=s=null;
  }
};
