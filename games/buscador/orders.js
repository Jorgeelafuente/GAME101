import {orders} from "./orders.js";
import {path,norm} from "./book.js";

export function assistant(root,getDB,record,finish){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  const synth=window.speechSynthesis;
  const dialog=document.createElement("dialog");
  dialog.className="jalm";dialog.setAttribute("aria-label","Asistente JALM");root.append(dialog);
  const $=s=>dialog.querySelector(s);
  const memory={id:"",until:0};
  let follow=false,afterReply=false;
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
    resetCall();++turn;clearTimeout(watchdog);releaseProbe();running=false;clearTimeout(timer);clearTimeout(speechTimer);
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
      if(keep()){afterReply=mode==="loop"&&$("#followJ").checked&&engine.contextual;state("wait","Preparando escucha");timer=setTimeout(listen,480);}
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
    if(mode==="loop"&&engine.pending)answer+=" Di «JALM, confirma» o «JALM, cancela».";
    history.unshift("Tú · "+raw+"\nJALM · "+answer);history=history.slice(0,20);
    set("#response",answer);$("#response").scrollTop=0;refresh();running=loop;
    if(mode==="loop"&&engine.options.length)answer+=" Para elegir, di JALM y el número de la opción.";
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
  let onlineLoop=false,readyUntil=0,expiry,restarts=0;
  function resetCall(){follow=afterReply=false;clearTimeout(expiry);readyUntil=0;}
  function standby(){
    resetCall();
    state("standby","Di «JALM» para empezar");
    set("#tip",(online?"Dictado online":"Dictado local")+" · Micrófono activo. Toca la esfera para parar.");
  }
  function listenAfterName(){
    resetCall();readyUntil=Date.now()+10000;
    state("listen","Te escucho · 10 s");
    set("#tip",engine.pending?"Para guardar di «JALM, confirma».":"Haz una pregunta o da una orden.");
    expiry=setTimeout(()=>{if(running&&mode==="loop"&&rec)standby();},10000);
  }
  function handleVoice(text){
    if(mode!=="loop"){process(text,true);return;}
    const clean=text.trim().replace(/^[¿¡\s.,!?]+|[¿¡\s.,!?]+$/gu,"");
    if(/^(?:deja de escuchar|detén el micrófono|apaga el micrófono)$/iu.test(clean)){
      stop();set("#tip","Micrófono detenido.");return;
    }
    const match=clean.match(/^(?:(?:oye|hola)[\s,.:;]+)?(?:jalm|j[\s.]+a[\s.]+l[\s.]+m|jota\s+a\s+ele\s+eme)(?=$|[\s.,:;¿¡?!])/iu);
    if(!match&&(Date.now()>=readyUntil||(follow&&!engine.followUp(clean))))return;
    const command=match?clean.slice(match[0].length).replace(/^[\s.,:;¿¡?!]+/u,""):clean;
    if(!command){if(match)listenAfterName();return;}
    if(engine.pending&&!match){set("#tip","Para aceptar, di «JALM, confirma» en una sola frase.");return;}
    resetCall();process(command,true);
  }
  function retryLoop(epoch,r){
    if(epoch!==turn)return;
    const deadline=readyUntil,limited=follow,next=afterReply;
    stop();
    if(++restarts>4){trouble("Tu navegador interrumpe la escucha. Toca la esfera para retomarla.");return;}
    running=true;readyUntil=deadline;follow=limited;afterReply=next;
    state("wait","Retomando la escucha");
    set("#tip","Espera a que se reactive el micrófono.");
    timer=setTimeout(listen,650);
  }

  function startTalking(){
    if(running||utterance){stop();set("#tip","Toca la esfera cuando quieras continuar.");return;}
    stop();
    if(!local&&!online){
      trouble(!R?"Este navegador no ofrece reconocimiento de voz. Usa el micrófono de tu teclado y pulsa Enviar, o prueba Chrome.":
        "No he detectado dictado local en español. Puedes usar el teclado o autorizar la transcripción del navegador.");
      return;
    }
    if(mode==="loop"&&online&&!onlineLoop){
      if(!confirm("Mientras esperas a decir JALM, el navegador también puede enviar las demás conversaciones a su proveedor de dictado. ¿Iniciar la espera online?"))return;
      onlineLoop=true;
    }
    $("#manualJ").open=false;restarts=0;$("#help").hidden=true;running=true;stay();listen();
  }
  function allowOnline(){
    stop();
    if(!R||!confirm("El navegador puede enviar el audio a su proveedor."+(mode==="loop"?" Esto incluye conversaciones mientras espera que digas JALM.":"")+" ¿Permitirlo en esta sesión de JALM y empezar a escuchar?"))return;
    onlineLoop=mode==="loop";
    online=true;local=false;$("#net").checked=true;
    $("#installJ").hidden=true;
    startTalking();
  }
  function listen(){
    if(!dialog.open||!running||document.hidden||(!local&&!online)){stop();return;}
    const epoch=++turn;
    const fail=reason=>{if(epoch!==turn)return;stop();trouble(reason);};
    try{
      const r=rec=new R();r.lang="es-ES";r.interimResults=mode!=="loop";r.continuous=mode==="loop";r.maxAlternatives=1;
      if(local){r.processLocally=true;if(r.processLocally!==true)throw Error();}
      else if(!online)throw Error();
      const arm=(ms,msg)=>{clearTimeout(watchdog);watchdog=setTimeout(()=>fail(msg),ms);};
      let began=0;
      const resume=()=>{
        if(epoch!==turn)return;
        if(began&&Date.now()-began>5000)restarts=0;
        retryLoop(epoch,r);
      };
      r.onstart=()=>{
        if(epoch!==turn)return;
        if(mode==="loop"){
          began=Date.now();clearTimeout(watchdog);
          if(afterReply){
            afterReply=false;follow=true;readyUntil=Date.now()+8000;
          }
          if(Date.now()<readyUntil){
            state("listen",follow?"Seguimiento · hasta 8 s":"Te escucho");
            set("#tip",follow?"Puedes decir «¿Cuántas quedan?». Para otras órdenes, empieza con JALM.":"Haz una pregunta o da una orden.");
            expiry=setTimeout(standby,readyUntil-Date.now());
          }else standby();
          return;
        }
        state("listen","Te escucho");set("#tip",online?"Reconocimiento del navegador · online":"Reconocimiento local · español");
        arm(28000,"No recibí una frase completa. Prueba con una orden más corta.");
      };
      r.onerror=e=>mode==="loop"&&e.error==="no-speech"?resume():fail(({"not-allowed":"El acceso está bloqueado. Comprueba el permiso de micrófono en Android y en la configuración del sitio.","service-not-allowed":"El servicio de dictado está bloqueado. Revisa los permisos o usa el teclado.","language-not-supported":"Este motor no reconoce español. Prueba otro navegador o el dictado del teclado.","no-speech":"No te he oído. Prueba el micrófono o toca la esfera para repetir.","network":"No se pudo conectar al servicio de voz. Comprueba la conexión o usa el teclado.","audio-capture":"El micrófono está ocupado o no disponible.","aborted":"Escucha interrumpida. Toca la esfera para reintentar."})[e.error]||"No se pudo reconocer la voz. Puedes probar el micrófono aquí.");
      r.onend=()=>mode==="loop"?resume():fail("El navegador ha cerrado la escucha sin enviar una frase. Toca la esfera para reintentar.");
      r.onnomatch=()=>mode==="loop"?resume():fail("No entendí la frase. ¿Puedes repetirla?");
      r.onresult=e=>{
        if(epoch!==turn)return;
        if(mode==="loop"){
          for(let i=e.resultIndex||0;i<e.results.length&&epoch===turn;i++){
            const item=e.results[i];if(item.isFinal&&item[0]?.transcript?.trim()){restarts=0;handleVoice(item[0].transcript);}
          }
          return;
        }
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
    stop();sleep();engine.reset();memory.id="";mode=m;$("#followRow").hidden=m!=="loop";$("#followJ").checked=false;
    if(p)engine.start(p);
    for(const b of dialog.querySelectorAll("[data-mode]"))b.setAttribute("aria-pressed",String(b.dataset.mode===mode));
    set("#heard","");set("#response",m==="batch"?(p?"Dicta objetos y di «he terminado» para revisar.":"Di «Organiza el segundo cajón» o elige una ubicación."):m==="single"?"¿Qué quieres encontrar?":"Toca la esfera y di «JALM, ¿dónde están mis llaves?». Para parar, di «deja de escuchar».");
    $("#destJ").value="";$("#cmd").value="";refresh();stay();
  }
  function close(force=false,save=false){
    if(!dialog.open&&!dialog.dataset.paused)return;
    if(!force&&!discard())return;
    ++session;++checking;stop();sleep();networkVoice=online=local=false;synth?.removeEventListener("voiceschanged",updateVoices);
    engine.reset();memory.id="";memory.until=0;engine=null;history=[];delete dialog.dataset.paused;dialog.close();dialog.replaceChildren();
    if(!force)finish(save);
  }
  function hide(){
    if(!dialog.open)return;
    ++checking;stop();memory.id="";$("#followJ").checked=false;sleep();dialog.dataset.paused="yes";dialog.close();
    if(networkVoice){networkVoice=false;$("#cloudVoice").checked=false;updateVoices();}
    if(online){online=false;onlineLoop=false;$("#net").checked=false;}
    state("idle","Toca para hablar");
  }
  function resume(){
    if(dialog.dataset.paused){delete dialog.dataset.paused;dialog.showModal();stay();check();}
  }
  function open(id){
    ++session;const db=getDB();engine=orders(db,record,memory);mode=null;
    dialog.innerHTML=`<header><div><small>INVENTARIO · VOZ</small><h2>JALM</h2></div><div class="headJ"><button id="guideJ">Guía</button><button id="leaveJ">Cerrar ×</button></div></header>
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

      <div id="followRow" hidden><label class="inline"><input id="followJ" type="checkbox">Preguntas seguidas · 8 s</label>
      <p>Durante esos segundos, otra persona también podría obtener una respuesta sobre el objeto.</p></div>
      <details><summary>Voz y micrófono</summary>
      <label>Respuestas de ubicación<select id="styleJ"><option value="warm">Cercanas</option><option value="brief">Breves</option><option value="formal">Profesionales</option></select></label>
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
      <details id="manualJ">
        <summary>Guía de JALM · Qué puedo decir</summary>
        <p>En Conversación, toca la esfera y empieza cada petición con «JALM». También puedes decir «JALM», esperar a ver «Te escucho» y hacer una pregunta en diez segundos. Para guardar, di «JALM, confirma» de una vez o pulsa Confirmar.</p>
        <p>Recuerdo la última ficha durante un minuto de inactividad. Si activas Preguntas seguidas, tras la respuesta tienes 8 segundos para consultas breves sobre esa ficha sin decir JALM. Cada respuesta contextual abre otro turno. Los cambios requieren llamar a JALM. Deshacer revierte solo la última operación confirmada en este asistente abierto. En Inventario, «deshacer» quita el último elemento de la lista en preparación.</p>
        <p>En Una orden, Inventario y por escrito puedes omitir el nombre. Si Chrome no entiende JALM, prueba «jota a ele eme».</p>
        <p>El dictado online puede enviar audio a su proveedor incluso antes de la activación. Para detenerlo, toca la esfera o di «deja de escuchar».</p>
        <label>Buscar en la guía<input id="filterJ" type="search" autocomplete="off" placeholder="Ej. préstamo, mover, caja"></label>
        <p>Toca un ejemplo para editarlo. Solo se ejecuta al pulsar Enviar. Usa los nombres de tu inventario.</p>
        <div id="examplesJ"></div>
        <p>Para conservar los cambios, exporta el Excel. JALM no borra objetos por voz ni contesta preguntas generales de internet.</p>
      </details>

      <details><summary>Conversación temporal</summary><p id="logJ"></p></details>
      <button class="full" id="exportJ">Cerrar y exportar Excel</button>
      <p>Al confirmar, los cambios quedan en memoria hasta que exportes.</p>`;
    for(const type of ["submit","click","change","input","keydown"])dialog["on"+type]=e=>e.stopPropagation();
    dialog.oncancel=e=>{e.preventDefault();close();};
    const topics=[
      ["Preguntas seguidas",["¿Cuántas me quedan?","¿Y dónde están?","¿Qué más hay ahí?","Repítelo"]],
      ["Cambios con confirmación",["He gastado dos","He comprado cinco más","Deshaz lo último"]],
      ["Más opciones",["¿Qué le he prestado a Jorge?","Olvida el objeto","¿Qué tal estás?"]],
      ["Buscar objetos",["¿Dónde dejé el cargador?","Localiza la alfombra","¿Me ayudas a encontrar las llaves?","¿Dónde guardé el mando a distancia?"]],
      ["Cantidades y contenido",["¿Cuántas pilas me quedan?","¿Qué tengo en el trastero?","¿Qué hay en el segundo cajón?","¿Cuántos objetos tengo en total?"]],
      ["Guardar y mover",["Añade dos pilas en la caja azul","Mueve el reloj al baño","Cambia de sitio el cargador al salón","Muévelo al trastero"]],
      ["Préstamos",["He prestado el taladro a Carlos","¿Qué tengo prestado?","¿A quién le presté el taladro?"]],
      ["Crear lugares",["Crea el baúl en el trastero","Crea tres cajones en la mesilla principal"]],
      ["Inventario por lotes",["Organiza el primer cajón","Una linterna y cuatro pilas","Resumen","Deshacer","He terminado"]],
      ["Elegir y confirmar",["La segunda","Confirmar","Cancelar","Deja de escuchar"]]
    ];
    const drawGuide=()=>{
      const q=norm($("#filterJ").value);
      const host=$("#examplesJ");host.replaceChildren();
      for(const [name,examples] of topics){
        const group=examples.filter(t=>norm(name+" "+t).includes(q));
        if(!group.length)continue;
        const h=document.createElement("h3");h.textContent=name;host.append(h);
        for(const t of group){
          const b=document.createElement("button");b.type="button";b.textContent=t;
          b.onclick=()=>{
            stop();$("#manualJ").open=false;$("#cmd").value=t;$("#cmd").focus();
            $("#cmd").scrollIntoView({block:"center"});
          };
          host.append(b);
        }
      }
      if(!host.children.length)host.textContent="Prueba con otra palabra.";
    };
    $("#manualJ").ontoggle=()=>{if($("#manualJ")?.open){stop();set("#tip","Micrófono detenido mientras consultas la guía.");}};
    $("#filterJ").oninput=drawGuide;drawGuide();
    $("#guideJ").onclick=()=>{stop();$("#manualJ").open=true;$("#manualJ").scrollIntoView({block:"start"});};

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
    memory.style="warm";
    $("#styleJ").onchange=e=>{memory.style=e.target.value;};
    $("#followJ").onchange=()=>{stop();set("#tip","Toca la esfera para iniciar la escucha con este ajuste.");};
    $("#sound").onchange=e=>{stop();sound=e.target.checked;};
    $("#installJ").onclick=async()=>{
      stop();const token=session;$("#installJ").disabled=true;set("#tip","Descargando idioma…");
      try{await R.install({langs:["es-ES"],processLocally:true});}catch{}
      if(token===session&&dialog.open){$("#installJ").disabled=false;check();}
    };
    $("#net").onchange=e=>{
      if(e.target.checked){e.target.checked=false;allowOnline();}
      else{stop();online=false;onlineLoop=false;check();}
    };
    $("#cmd").onfocus=()=>{if(running||utterance||probe)stop();};
    $("#talk").onclick=startTalking;
    dialog.showModal();dialog.scrollTop=0;updateVoices();synth?.addEventListener("voiceschanged",updateVoices);
    change(id?"batch":"single",db.places.find(p=>p.id===id));check();
  }
  return {open,hide,resume,destroy(){close(true);memory.id="";dialog.remove();},pending:()=>!!engine&&(engine.pending||engine.batch.length>0)};
}

