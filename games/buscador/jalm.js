import {orders} from "./orders.js";
import {path} from "./book.js";

export function assistant(root,getDB,record,finish){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  const synth=window.speechSynthesis;
  const dialog=document.createElement("dialog");
  dialog.className="jalm";dialog.setAttribute("aria-label","Asistente JALM");root.append(dialog);
  const $=s=>dialog.querySelector(s);
  const memory={id:""};
  let engine,rec,voiceURI="",sound=true,voices=[],mode,local=false,online=false;
  let wake=null,turn=0,running=false,session=0,timer,speechTimer,utterance,requested=false,history=[];
  const keep=()=>running&&mode!=="single";
  const set=(s,v)=>{if($(s))$(s).textContent=v;};
  function state(k,t){
    dialog.dataset.state=k;set("#phase",t);
    set("#talk",running?"Detener micrófono":k==="speak"?"Interrumpir":"Hablar");
    if($("#talk"))$("#talk").disabled=!running&&k!=="speak"&&!local&&!online;
  }
  function stop(){
    ++turn;running=false;clearTimeout(timer);clearTimeout(speechTimer);
    if(rec){rec.onresult=rec.onend=rec.onerror=rec.onstart=rec.onnomatch=null;try{rec.abort();}catch{}rec=null;}
    if(utterance){utterance.onend=utterance.onerror=null;synth?.cancel();utterance=null;}
    if(dialog.open)state("idle","En espera");
  }
  function sleep(){wake?.release().catch(()=>{});wake=null;set("#awake","");}
  async function stay(){
    if(!dialog.open||document.hidden||wake||requested||mode==="single")return;
    if(!navigator.wakeLock){set("#awake","Bloqueo de pantalla normal");return;}
    requested=true;
    try{
      const lock=await navigator.wakeLock.request("screen");
      if(!dialog.open||document.hidden||mode==="single"){await lock.release();return;}
      wake=lock;set("#awake","Pantalla activa");
      lock.addEventListener("release",()=>{if(wake===lock){wake=null;set("#awake","Bloqueo normal");}});
    }catch{set("#awake","Bloqueo normal");}finally{requested=false;}
  }
  function updateVoices(){
    if(!$("#speaker"))return;
    voices=(synth?.getVoices()||[]).filter(v=>v.localService&&/^es[-_]|^es$/i.test(v.lang));
    voices.sort((a,b)=>Number(b.lang==="es-ES")-Number(a.lang==="es-ES"));
    const chosen=voices.find(v=>v.voiceURI===voiceURI)||voices.find(v=>/masculin|\bmale\b|jorge|pablo|diego|carlos|miguel/i.test(v.name))||voices[0];
    $("#speaker").replaceChildren(...voices.map((v,i)=>new Option(v.name+" · "+v.lang,String(i))));
    if(chosen){$("#speaker").value=String(voices.indexOf(chosen));voiceURI=chosen.voiceURI;}
    else $("#speaker").add(new Option("Sin voz local en español",""));
    $("#demo").disabled=!chosen;$("#speaker").disabled=!chosen;$("#sound").disabled=!chosen;$("#sound").checked=!!chosen&&sound;
  }
  function speak(text,demo=false){
    const v=voices.find(v=>v.voiceURI===voiceURI),epoch=turn;
    const next=()=>{
      if(epoch!==turn||!dialog.open)return;
      if(keep()){state("wait","Preparando escucha");timer=setTimeout(listen,480);}
      else{running=false;state("idle",engine.pending?"Esperando confirmación":"En espera");}
    };
    if(!v||(!sound&&!demo)){next();return;}
    const u=new SpeechSynthesisUtterance(text.replace(/\s*›\s*/g,", ").replace(/ × (\d+)/g,(_,n)=>n==="1"?"":", "+n+" unidades"));
    utterance=u;u.voice=v;u.lang=v.lang;u.rate=1;
    state("speak","Hablando");
    u.onend=()=>{if(utterance!==u)return;clearTimeout(speechTimer);utterance=null;next();};
    u.onerror=()=>{if(utterance===u){stop();set("#tip","No se pudo reproducir la voz. Puedes leer la respuesta.");}};
    speechTimer=setTimeout(()=>{if(utterance===u)stop();},45000);
    try{synth.speak(u);}catch{stop();}
  }
  function refresh(){
    $("#yesno").hidden=!engine.pending;
    $("#optionsJ").replaceChildren();
    engine.options.forEach((v,i)=>{
      const b=document.createElement("button");b.type="button";b.textContent=(i+1)+". "+v;b.onclick=()=>process(String(i+1));
      $("#optionsJ").append(b);
    });
    if(engine.options.length){
      const b=document.createElement("button");b.textContent="Cancelar";b.onclick=()=>process("cancelar");$("#optionsJ").append(b);
    }
    const p=engine.target;
    $("#tray").hidden=mode!=="batch";
    set("#whereJ",p?path(p):"Indica la ubicación o elígela abajo");
    $("#destJ").hidden=!!p||engine.pending;
    set("#sumJ",engine.batch.length+" fichas · "+engine.batch.reduce((n,x)=>n+x.qty,0)+" unidades");
    set("#linesJ",engine.batch.map(x=>x.qty+" × "+x.name).join(" · "));
    $("#undoJ").disabled=$("#endJ").disabled=!engine.batch.length||engine.pending;
    $("#changeJ").hidden=!p;
    $("#exportJ").disabled=!!engine.batch.length||engine.pending||!!engine.options.length;
    set("#logJ",history.join("\n\n")||"Todavía no hay consultas.");
  }
  function process(raw,spoken=false){
    if(!raw?.trim()||!dialog.open)return;
    const loop=spoken&&keep();
    stop();set("#heard",raw);$("#cmd").value="";
    const q=raw.toLowerCase().replace(/[.¡!?¿,]/g,"").trim();
    if(["deja de escuchar","silencio","parar","para de escuchar","detener"].includes(q)){set("#response","Micrófono detenido.");return;}
    let answer;
    try{answer=engine.send(raw,mode);}catch{answer="Revisa la orden y los campos de tu inventario.";}
    history.unshift("Tú · "+raw+"\nJALM · "+answer);history=history.slice(0,20);
    set("#response",answer);$("#response").scrollTop=0;refresh();running=loop;
    speak(answer);
  }
  function listen(){
    if(!dialog.open||!running||document.hidden||(!local&&!online)){stop();return;}
    const epoch=++turn;
    try{
      const r=rec=new R();r.lang="es-ES";r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
      if(local){r.processLocally=true;if(r.processLocally!==true)throw Error();}
      else if(!online)throw Error();
      const fail=reason=>{if(epoch!==turn)return;stop();state("error","Escucha detenida");set("#tip",reason);};
      r.onstart=()=>{if(epoch===turn){state("listen","Escuchando");set("#tip",online?"Reconocimiento online autorizado":"Reconocimiento local · es-ES");}};
      r.onerror=e=>fail(({"not-allowed":"Revisa el permiso del micrófono en el navegador.","no-speech":"No he oído nada. Pulsa Hablar para continuar.","network":"No hay conexión con el reconocimiento online.","audio-capture":"El micrófono está ocupado o no disponible."})[e.error]||"No se pudo reconocer la voz. Prueba con texto.");
      r.onend=()=>fail("Pulsa Hablar para continuar.");
      r.onnomatch=()=>fail("Repite la frase o escríbela.");
      r.onresult=e=>{
        if(epoch!==turn)return;
        const result=e.results[e.resultIndex||0];
        set("#heard",result[0].transcript);
        if(result.isFinal)process(result[0].transcript,true);
      };
      state("wait","Preparando micrófono");r.start();
    }catch{stop();set("#tip","No se pudo iniciar el micrófono. Usa el teclado.");}
  }
  async function check(){
    const token=session;
    let status="unavailable";
    if(R&&"processLocally" in R.prototype&&R.available){
      try{status=await R.available({langs:["es-ES"],processLocally:true});}catch{}
    }
    if(session!==token||!dialog.open||online)return;
    local=status==="available";
    $("#installJ").hidden=!(R?.install&&status==="downloadable");
    $("#networkJ").hidden=!R||local;
    set("#tip",local?"Voz local disponible · es-ES":status==="downloadable"?"Puedes instalar el idioma español en Ajustes de voz.":"Sin reconocimiento local en español. Usa texto o revisa Ajustes de voz.");
    if(!running&&!utterance)state("idle","En espera");
  }
  function discard(){
    return !(engine.pending||engine.batch.length||engine.options.length)||confirm("¿Descartar la operación o lista pendiente? Los cambios confirmados se conservan en la sesión.");
  }
  function change(m,p=null){
    if(mode&&!discard())return;
    stop();sleep();engine.reset();mode=m;
    if(p)engine.start(p);
    for(const b of dialog.querySelectorAll("[data-mode]"))b.setAttribute("aria-pressed",String(b.dataset.mode===mode));
    set("#heard","");set("#response",m==="batch"?(p?"Dicta objetos y di «he terminado» para revisar.":"Di «Organiza el segundo cajón» o elige una ubicación."):m==="single"?"¿Dónde está la alfombra? Puedes hablar o escribir.":"Pulsa Hablar. Di «deja de escuchar» para parar.");
    $("#destJ").value="";$("#cmd").value="";refresh();stay();
  }
  function close(force=false,save=false){
    if(!dialog.open&&!dialog.dataset.paused)return;
    if(!force&&!discard())return;
    ++session;stop();sleep();online=local=false;synth?.removeEventListener("voiceschanged",updateVoices);
    engine.reset();engine=null;history=[];delete dialog.dataset.paused;dialog.close();dialog.replaceChildren();
    if(!force)finish(save);
  }
  function hide(){
    if(!dialog.open)return;
    stop();sleep();dialog.dataset.paused="yes";dialog.close();
    if(online){online=false;$("#net").checked=false;}
    state("idle","En espera");
  }
  function resume(){
    if(dialog.dataset.paused){delete dialog.dataset.paused;dialog.showModal();stay();check();}
  }
  function open(id){
    ++session;const db=getDB();engine=orders(db,record,memory);mode=null;
    dialog.innerHTML=`<header><div><small>INVENTARIO · VOZ</small><h2>JALM</h2></div><button id="leaveJ">Cerrar ×</button></header>
      <div class="jmodes"><button data-mode="single">Una orden</button><button data-mode="loop">Conversación</button><button data-mode="batch">Inventario</button></div>
      <div class="stage"><div class="orb" aria-hidden="true"><div>${Array.from({length:13},(_,i)=>`<i style="--d:-${i*117}ms"></i>`).join("")}</div></div>
      <strong id="phase" role="status"></strong><small id="awake"></small></div>
      <div id="heard"></div><div id="response" aria-live="polite"></div><div id="optionsJ"></div>
      <div id="tray"><strong id="whereJ"></strong><select id="destJ" aria-label="Lugar para inventariar"></select>
      <small id="sumJ"></small><div id="linesJ"></div><div class="jrow"><button id="changeJ">Cambiar</button><button id="undoJ">Deshacer</button><button id="endJ">Revisar</button></div></div>
      <div id="yesno" class="jrow"><button id="noJ">Cancelar</button><button id="yesJ" class="primary">Confirmar</button></div>
      <div class="jcontrols"><button id="talk" class="primary full">Hablar</button>
      <form class="jrow" autocomplete="off"><input id="cmd" type="text" maxlength="500" spellcheck="false" placeholder="Escribe una orden…" aria-label="Orden" required><button>Enviar</button></form></div>
      <p id="tip">Comprobando voz local…</p>
      <details><summary>Ajustes de voz</summary>
      <label class="inline"><input id="sound" type="checkbox">Responder en voz alta</label>
      <label>Voces locales en español<select id="speaker"></select></label>
      <button id="demo">Probar voz</button><button id="installJ" hidden>Instalar español local</button>
      <div id="networkJ" hidden><label class="inline"><input id="net" type="checkbox">Permitir reconocimiento online durante esta sesión de JALM</label>
      <p>El navegador puede enviar el audio, incluidos nombres y ubicaciones, a su proveedor. JALM no envía el archivo Excel.</p></div></details>
      <details><summary>Ejemplos de órdenes</summary><p>Busca el taladro · Muévelo al garaje · Cuántas pilas tengo · Qué hay en el trastero · Guarda una linterna en la cocina · Crea el baúl en el trastero · He prestado el taladro a Carlos.</p><p>En Inventario, elige el lugar y dicta «un reloj», «dos cargadores» o «una linterna y cuatro pilas». Di «deshacer» o «he terminado».</p></details>
      <details><summary>Conversación temporal</summary><p id="logJ"></p></details>
      <button class="full" id="exportJ">Cerrar y exportar Excel</button>
      <p>Al confirmar, los cambios quedan en memoria hasta que exportes.</p>`;
    for(const type of ["submit","click","change","input","keydown"])dialog["on"+type]=e=>e.stopPropagation();
    dialog.oncancel=e=>{e.preventDefault();close();};
    $("#leaveJ").onclick=()=>close();$("#exportJ").onclick=()=>close(false,true);
    $("#destJ").add(new Option("Elegir ubicación…",""));
    for(const p of db.places)$("#destJ").add(new Option(path(p),p.id));
    $("#destJ").onchange=e=>{const p=db.places.find(p=>p.id===e.target.value);if(p)change("batch",p);};
    for(const b of dialog.querySelectorAll("[data-mode]"))b.onclick=()=>{if(b.dataset.mode!==mode)change(b.dataset.mode);};
    $("#changeJ").onclick=()=>change("batch");
    $("#yesJ").onclick=()=>process("confirmar");$("#noJ").onclick=()=>process("cancelar");
    $("#endJ").onclick=()=>process("he terminado");$("#undoJ").onclick=()=>process("deshacer");
    $("form").onsubmit=e=>{e.preventDefault();e.stopPropagation();process($("#cmd").value);};
    $("#speaker").onchange=e=>{stop();voiceURI=voices[Number(e.target.value)]?.voiceURI||"";};
    $("#demo").onclick=()=>{stop();speak("Hola, soy JALM. ¿Qué quieres guardar hoy?",true);};
    $("#sound").onchange=e=>{stop();sound=e.target.checked;};
    $("#installJ").onclick=async()=>{
      const token=session;$("#installJ").disabled=true;set("#tip","Descargando idioma…");
      try{await R.install({langs:["es-ES"],processLocally:true});}catch{}
      if(token===session&&dialog.open){$("#installJ").disabled=false;check();}
    };
    $("#net").onchange=e=>{
      stop();online=e.target.checked&&confirm("¿Permites que el navegador pueda enviar tu voz a un servicio externo mientras JALM esté abierto?");
      e.target.checked=online;
      if(online){local=false;state("idle","En espera");set("#tip","Reconocimiento online autorizado");}else check();
    };
    $("#cmd").onfocus=()=>{if(running||utterance)stop();};
    $("#talk").onclick=()=>{if(running||utterance){stop();return;}stop();running=true;stay();listen();};
    dialog.showModal();dialog.scrollTop=0;updateVoices();synth?.addEventListener("voiceschanged",updateVoices);
    change(id?"batch":"single",db.places.find(p=>p.id===id));check();
  }
  return {open,hide,resume,destroy(){close(true);memory.id="";dialog.remove();},pending:()=>!!engine&&(engine.pending||engine.batch.length>0)};
}
