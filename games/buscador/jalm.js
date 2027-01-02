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
    if($("#talk")){
      $("#talk").setAttribute("aria-label",running?"Detener micrófono":k==="speak"?"Interrumpir":"Hablar");
      $("#talk").setAttribute("aria-pressed",String(running));
    }
  }
  function stop(){
    ++turn;clearTimeout(watchdog);releaseProbe();running=false;clearTimeout(timer);clearTimeout(speechTimer);
    if(rec){rec.onresult=rec.onend=rec.onerror=rec.onstart=rec.onnomatch=null;try{rec.abort();}catch{}rec=null;}
    if(utterance){utterance.onend=utterance.onerror=null;synth?.cancel();utterance=null;}
    if(dialog.open)state("idle","Toca para hablar");
  }
  function sleep(){wake?.release().catch(()=>{});wake=null;set("#awake","");}
  async function stay(){
    if(!dialog.open||document.hidden||wake||requested||mode==="single")return;
    if(!navigator.wakeLock){set("#awake","");return;}
    requested=true;
    try{
      const lock=await navigator.wakeLock.request("screen");
      if(!dialog.open||document.hidden||mode==="single"){await lock.release();return;}
      wake=lock;set("#awake","Pantalla activa");
      lock.addEventListener("release",()=>{if(wake===lock){wake=null;set("#awake","");}});
    }catch{set("#awake","");}finally{requested=false;}
  }
  function updateVoices(){
    if(!$("#speaker"))return;
    voices=(synth?.getVoices()||[]).filter(v=>(v.localService||networkVoice)&&/^es[-_]|^es$/i.test(v.lang));
    voices.sort((a,b)=>Number(b.lang==="es-ES")-Number(a.lang==="es-ES"));
    const chosen=voices.find(v=>v.voiceURI===voiceURI)||voices.find(v=>/masculin|\bmale\b|jorge|pablo|diego|carlos|miguel/i.test(v.name))||voices[0];
    $("#speaker").replaceChildren(...voices.map((v,i)=>new Option(v.name+" · "+v.lang+(v.localService?" · local":" · online"),String(i))));
    if(chosen){$("#speaker").value=String(voices.indexOf(chosen));voiceURI=chosen.voiceURI;}
    else $("#speaker").add(new Option("Sin voz local en español",""));
    $("#nextVoice").disabled=voices.length<2;
    set("#voiceInfo",voices.length?voices.length+" voces disponibles. Escucha el mismo ejemplo para comparar.":"No hay voces en español disponibles. Revisa la salida de texto a voz en Android.");
    $("#demo").disabled=!chosen;$("#speaker").disabled=!chosen;$("#sound").disabled=!chosen;$("#sound").checked=!!chosen&&sound;
  }
  function speak(text,demo=false){
    const v=voices.find(v=>v.voiceURI===voiceURI),epoch=turn;
    const next=()=>{
      if(epoch!==turn||!dialog.open)return;
      if(keep()){state("wait","Preparando escucha");timer=setTimeout(listen,480);}
      else{running=false;state("idle",engine.pending?"Esperando confirmación":"Toca para hablar");}
    };
    if(!v||(!sound&&!demo)){next();return;}
    const u=new SpeechSynthesisUtterance(text.replace(/\s*›\s*/g,", ").replace(/ × (\d+)/g,(_,n)=>n==="1"?"":", "+n+" unidades"));
    utterance=u;u.voice=v;u.lang=v.lang;u.rate=rate;u.pitch=pitch;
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
  let networkVoice=false,rate=.97,pitch=1,watchdog,probe=null,probeToken=0,probeTimer,probeFrame,probeAudio,checking=0;
  function releaseProbe(){
    ++probeToken;clearTimeout(probeTimer);cancelAnimationFrame(probeFrame);
    probe?.getTracks().forEach(t=>t.stop());probe=null;
    probeAudio?.close().catch(()=>{});probeAudio=null;
    if($("#meter"))$("#meter").hidden=true;
    set("#testMic","Probar micrófono · 4 s");
  }
  function trouble(text){
    state("error","Revisa el micrófono");set("#tip",text);
    $("#help").hidden=false;
    $("#allow").hidden=!R||online;
    $("#talk").scrollIntoView({block:"center",behavior:"instant"});
  }
  async function probeMic(){
    if(probe||probeTimer&&$("#testMic").textContent.startsWith("Detener")){releaseProbe();set("#tip","Prueba detenida.");return;}
    stop();
    if(!navigator.mediaDevices?.getUserMedia){trouble("Tu navegador no ofrece acceso al micrófono. Abre la página con HTTPS en Chrome.");return;}
    const token=probeToken;
    set("#testMic","Detener prueba");set("#tip","Acepta el permiso de micrófono si te lo pide el móvil.");
    probeTimer=setTimeout(()=>{releaseProbe();trouble("El permiso no ha llegado. Revisa el micrófono en los ajustes de Android y del sitio.");},16000);
    try{
      const ctx=new AudioContext();probeAudio=ctx;ctx.resume().catch(()=>{});
      const feed=await navigator.mediaDevices.getUserMedia({audio:true});
      if(token!==probeToken||document.hidden){feed.getTracks().forEach(t=>t.stop());return;}
      probe=feed;clearTimeout(probeTimer);
      const analyzer=ctx.createAnalyser();analyzer.fftSize=1024;
      ctx.createMediaStreamSource(feed).connect(analyzer);
      const data=new Uint8Array(analyzer.fftSize);
      const meter=$("#meter");meter.hidden=false;
      let peak=0;set("#tip","Habla ahora. Esta prueba solo mide el volumen en tu dispositivo.");
      function tick(){
        if(token!==probeToken)return;
        analyzer.getByteTimeDomainData(data);
        const rms=Math.sqrt(data.reduce((s,n)=>s+(n-128)**2,0)/data.length);
        peak=Math.max(peak,rms);meter.value=Math.min(1,rms/12);
        probeFrame=requestAnimationFrame(tick);
      }
      tick();probeTimer=setTimeout(()=>{
        releaseProbe();
        set("#tip",peak>1?"El micrófono recibe sonido. La transcripción depende del navegador.":"No llega suficiente sonido. Comprueba el acceso al micrófono de Android y vuelve a probar.");
      },4000);
    }catch(e){
      if(token!==probeToken)return;
      releaseProbe();trouble(e.name==="NotAllowedError"?"Permiso denegado. En Android revisa el permiso de micrófono del navegador y después el del sitio.":"No puedo usar el micrófono. Cierra otras aplicaciones que lo estén usando y vuelve a probar.");
    }
  }
  function startTalking(){
    if(running||utterance){stop();set("#tip","Toca la esfera cuando quieras continuar.");return;}
    stop();
    if(!local&&!online){
      trouble(!R?"Este navegador no ofrece reconocimiento de voz. Usa el micrófono de tu teclado y pulsa Enviar, o prueba Chrome.":
        "No he detectado dictado local en español. Puedes usar el teclado o autorizar la transcripción del navegador.");
      return;
    }
    $("#help").hidden=true;running=true;stay();listen();
  }
  function allowOnline(){
    stop();
    if(!R||!confirm("El navegador puede enviar tu audio, con nombres y lugares, a su proveedor. ¿Permitirlo mientras JALM esté abierto y empezar a escuchar?"))return;
    online=true;local=false;$("#net").checked=true;
    $("#installJ").hidden=true;
    startTalking();
  }
  function listen(){
    if(!dialog.open||!running||document.hidden||(!local&&!online)){stop();return;}
    const epoch=++turn;
    const fail=reason=>{if(epoch!==turn)return;stop();trouble(reason);};
    try{
      const r=rec=new R();r.lang="es-ES";r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
      if(local){r.processLocally=true;if(r.processLocally!==true)throw Error();}
      else if(!online)throw Error();
      const arm=(ms,msg)=>{clearTimeout(watchdog);watchdog=setTimeout(()=>fail(msg),ms);};
      r.onstart=()=>{
        if(epoch!==turn)return;
        state("listen","Te escucho");set("#tip",online?"Reconocimiento del navegador · online":"Reconocimiento local · español");
        arm(28000,"No recibí una frase completa. Prueba con una orden más corta.");
      };
      r.onerror=e=>fail(({"not-allowed":"El acceso está bloqueado. Comprueba el permiso de micrófono en Android y en la configuración del sitio.","service-not-allowed":"El servicio de dictado está bloqueado. Revisa los permisos o usa el teclado.","language-not-supported":"Este motor no reconoce español. Prueba otro navegador o el dictado del teclado.","no-speech":"No te he oído. Prueba el micrófono o toca la esfera para repetir.","network":"No se pudo conectar al servicio de voz. Comprueba la conexión o usa el teclado.","audio-capture":"El micrófono está ocupado o no disponible.","aborted":"Escucha interrumpida. Toca la esfera para reintentar."})[e.error]||"No se pudo reconocer la voz. Puedes probar el micrófono aquí.");
      r.onend=()=>fail("El navegador ha cerrado la escucha sin enviar una frase. Toca la esfera para reintentar.");
      r.onnomatch=()=>fail("No entendí la frase. ¿Puedes repetirla?");
      r.onresult=e=>{
        if(epoch!==turn)return;
        const result=e.results[e.resultIndex||0];
        const transcript=result?.[0]?.transcript?.trim();
        if(!transcript)return;
        set("#heard",transcript);
        if(result.isFinal)process(transcript,true);
      };
      state("wait","Abriendo micrófono…");set("#tip","Si aparece el permiso del navegador, pulsa Permitir.");
      arm(15000,"El navegador no ha iniciado la escucha. Prueba el micrófono y revisa sus permisos.");r.start();
    }catch{fail("No se pudo iniciar el reconocimiento. Prueba el micrófono o utiliza el teclado.");}
  }
  async function check(){
    const token=++checking;
    let status="unavailable";
    if(R&&"processLocally" in R.prototype&&R.available){
      try{status=await Promise.race([R.available({langs:["es-ES"],processLocally:true}),new Promise(resolve=>setTimeout(()=>resolve("unavailable"),3500))]);}catch{}
    }
    if(token!==checking||!dialog.open||online)return;
    local=status==="available";
    $("#installJ").hidden=!(R?.install&&status==="downloadable");
    $("#networkJ").hidden=!R;
    $("#allow").hidden=!R;
    if(!running&&!utterance&&!probe&&dialog.dataset.state!=="error"){
      set("#tip",local?"Dictado local en español":!R?"Sin dictado web. Puedes usar el micrófono del teclado.":"Toca la esfera para configurar la escucha.");
      state("idle","Toca para hablar");
      if(local)$("#help").hidden=true;
    }
  }

  function discard(){
    return !(engine.pending||engine.batch.length||engine.options.length)||confirm("¿Descartar la operación o lista pendiente? Los cambios confirmados se conservan en la sesión.");
  }
  function change(m,p=null){
    if(mode&&!discard())return;
    stop();sleep();engine.reset();mode=m;
    if(p)engine.start(p);
    for(const b of dialog.querySelectorAll("[data-mode]"))b.setAttribute("aria-pressed",String(b.dataset.mode===mode));
    set("#heard","");set("#response",m==="batch"?(p?"Dicta objetos y di «he terminado» para revisar.":"Di «Organiza el segundo cajón» o elige una ubicación."):m==="single"?"¿Qué quieres encontrar?":"Toca la esfera y cuéntame qué buscas. Para parar, di «deja de escuchar».");
    $("#destJ").value="";$("#cmd").value="";refresh();stay();
  }
  function close(force=false,save=false){
    if(!dialog.open&&!dialog.dataset.paused)return;
    if(!force&&!discard())return;
    ++session;++checking;stop();sleep();networkVoice=online=local=false;synth?.removeEventListener("voiceschanged",updateVoices);
    engine.reset();engine=null;history=[];delete dialog.dataset.paused;dialog.close();dialog.replaceChildren();
    if(!force)finish(save);
  }
  function hide(){
    if(!dialog.open)return;
    ++checking;stop();sleep();dialog.dataset.paused="yes";dialog.close();
    if(networkVoice){networkVoice=false;$("#cloudVoice").checked=false;updateVoices();}
    if(online){online=false;$("#net").checked=false;}
    state("idle","Toca para hablar");
  }
  function resume(){
    if(dialog.dataset.paused){delete dialog.dataset.paused;dialog.showModal();stay();check();}
  }
  function open(id){
    ++session;const db=getDB();engine=orders(db,record,memory);mode=null;
    dialog.innerHTML=`<header><div><small>INVENTARIO · VOZ</small><h2>JALM</h2></div><button id="leaveJ">Cerrar ×</button></header>
      <div class="jmodes"><button data-mode="single">Una orden</button><button data-mode="loop">Conversación</button><button data-mode="batch">Inventario</button></div>
      <div class="stage"><button type="button" class="orb" id="talk" aria-label="Hablar"><svg viewBox="0 0 32 32" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="11" y="3" width="10" height="17" rx="5"/><path d="M7 14a9 9 0 0 0 18 0M16 23v6m-5 0h10"/></svg><span aria-hidden="true">${Array.from({length:13},(_,i)=>`<i style="--d:-${i*117}ms"></i>`).join("")}</span></button>
      <strong id="phase" role="status"></strong><small id="awake"></small></div>
      <p id="tip" role="status">Comprobando voz local…</p>
      <div id="help" hidden>
      <button id="installJ" hidden>Instalar español local</button>
      <button id="allow" hidden>Permitir dictado online y escuchar</button>
      <button id="testMic">Probar micrófono · 4 s</button>
      <progress hidden max="1" value="0" id="meter" aria-label="Volumen de entrada"></progress>
      <button id="writeJ">Usar teclado</button>
      </div>
      <div id="heard"></div><div id="response" aria-live="polite"></div><div id="optionsJ"></div>
      <div id="tray"><strong id="whereJ"></strong><select id="destJ" aria-label="Lugar para inventariar"></select>
      <small id="sumJ"></small><div id="linesJ"></div><div class="jrow"><button id="changeJ">Cambiar</button><button id="undoJ">Deshacer</button><button id="endJ">Revisar</button></div></div>
      <div id="yesno" class="jrow"><button id="noJ">Cancelar</button><button id="yesJ" class="primary">Confirmar</button></div>
      <div class="jcontrols">
      <form class="jrow" autocomplete="off"><input id="cmd" type="text" maxlength="500" spellcheck="false" placeholder="Escribe una orden…" aria-label="Orden" required><button>Enviar</button></form></div>

      <details><summary>Voz y micrófono</summary>
      <label class="inline"><input id="sound" type="checkbox">Responder en voz alta</label>
      <label>Voces en español<select id="speaker"></select></label>
      <div class="jrow"><button id="demo">Probar voz</button><button id="nextVoice">Probar siguiente</button></div>
      <label>Ritmo <output id="rateVal"></output><input id="rateJ" type="range" min="0.75" max="1.2" step="0.01"></label>
      <label>Tono <output id="pitchVal"></output><input id="pitchJ" type="range" min="0.8" max="1.2" step="0.01"></label>
      <label class="inline"><input type="checkbox" id="cloudVoice">Mostrar también voces online del navegador</label>
      <p id="voiceInfo"></p>
      <button id="diagnose">Comprobar el micrófono</button>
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
    const sample=()=>{stop();speak("La alfombra está en el trastero, dentro del baúl. ¿Quieres que busque algo más?",true);};
    $("#demo").onclick=sample;
    $("#nextVoice").onclick=()=>{
      const sel=$("#speaker");sel.selectedIndex=(sel.selectedIndex+1)%voices.length;
      voiceURI=voices[sel.selectedIndex].voiceURI;sample();
    };
    for(const [key,value] of [["rate",rate],["pitch",pitch]]){
      const el=$("#"+key+"J");el.value=value;
      set("#"+key+"Val",value.toFixed(2));
      el.oninput=()=>{stop();if(key==="rate")rate=+el.value;else pitch=+el.value;set("#"+key+"Val",Number(el.value).toFixed(2));};
    }
    $("#cloudVoice").onchange=e=>{
      stop();networkVoice=e.target.checked&&confirm("Al usar una voz online, el proveedor puede recibir el texto de cada respuesta, incluidos tus objetos y lugares. ¿Mostrar estas voces hasta que cierres JALM?");
      e.target.checked=networkVoice;updateVoices();
      if(networkVoice&&!voices.some(v=>!v.localService))set("#voiceInfo","Tu navegador no ofrece más voces online en español.");
    };
    $("#diagnose").onclick=()=>{stop();$("#help").hidden=false;$("#allow").hidden=online||!R;$("#talk").scrollIntoView({block:"start"});probeMic();};
    $("#testMic").onclick=probeMic;
    $("#writeJ").onclick=()=>{stop();$("#help").hidden=true;$("#cmd").focus();};
    $("#allow").onclick=allowOnline;
    $("#sound").onchange=e=>{stop();sound=e.target.checked;};
    $("#installJ").onclick=async()=>{
      stop();const token=session;$("#installJ").disabled=true;set("#tip","Descargando idioma…");
      try{await R.install({langs:["es-ES"],processLocally:true});}catch{}
      if(token===session&&dialog.open){$("#installJ").disabled=false;check();}
    };
    $("#net").onchange=e=>{
      if(e.target.checked){e.target.checked=false;allowOnline();}
      else{stop();online=false;check();}
    };
    $("#cmd").onfocus=()=>{if(running||utterance||probe)stop();};
    $("#talk").onclick=startTalking;
    dialog.showModal();dialog.scrollTop=0;updateVoices();synth?.addEventListener("voiceschanged",updateVoices);
    change(id?"batch":"single",db.places.find(p=>p.id===id));check();
  }
  return {open,hide,resume,destroy(){close(true);memory.id="";dialog.remove();},pending:()=>!!engine&&(engine.pending||engine.batch.length>0)};
}

