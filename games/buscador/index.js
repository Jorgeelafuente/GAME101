import {empty,readBook,writeBook,validate,states,path,norm,today,uid,maxBytes} from "./book.js";
import {rank,download,code,picture,decode,dictate} from "./tools.js";
import {Access} from "../../assets/js/registry.js";
import {Router} from "../../assets/js/router.js";

const mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const base="INVENTARIO101.xlsx";
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const button=(key,title,cls="")=>`<button type="button" class="${cls}" data-act="${key}">${esc(title)}</button>`;
const input=(k,title,val="",attrs="")=>`<label>${title}<input name="${k}" value="${esc(val)}" autocomplete="off" maxlength="250" ${attrs}></label>`;
const select=(k,title,choices,val,attrs="")=>`<label>${title}<select name="${k}" ${attrs}>${choices.map(v=>{
 const [key,name]=Array.isArray(v)?v:[v,v];
 return `<option value="${esc(key)}" ${key===val?"selected":""}>${esc(name)}</option>`;
}).join("")}</select></label>`;
const check=(k,title,on)=>`<label class="inline"><input name="${k}" type="checkbox" ${on?"checked":""}>${esc(title)}</label>`;
const photo=(data,cls="thumb")=>data?`<img class="${cls}" alt="Fotografía" src="data:image/jpeg;base64,${data}">`:"";
const stamp=()=>new Date().toISOString();
const when=d=>Number.isFinite(Date.parse(d))?new Date(d).toLocaleString("es-ES"):"—";
const sort=(a,b)=>a.localeCompare(b,"es",{numeric:true});
const join=xs=>xs.filter(Boolean).join(" · ");
const tabs=[["search","Buscar"],["add","Añadir"],["list","Objetos"],["places","Lugares"],["manage","Gestión"]];

function mount(slot){
  const root=slot.attachShadow({mode:"open"});
  root.innerHTML=`<link rel="stylesheet" href="${new URL("./inventory.css",import.meta.url).href}"><div id="app" lang="es" spellcheck="false"></div>
  <div id="cover" hidden><button type="button" class="primary" data-act="unlock">Volver a la sesión</button></div>`;
  const $=s=>root.querySelector(s), box=$("#app");
  const controller=new AbortController();
  const on=(t,k,f,opts={})=>t.addEventListener(k,f,{...opts,signal:controller.signal});
  let db=null,handle=null,original=null,dirty=false,editing=false,closed=false,busy=false;
  let section="",query="",mode="smart",topic="",where="",filter="",limit=50,lastPlace="",mic=null;
  const place=id=>db.places.find(p=>p.id===id);
  const object=id=>db.items.find(p=>p.id===id);
  const placeOptions=()=>db.places.map(p=>[p.id,path(p)+" · "+p.id]).sort((a,b)=>sort(a[1],b[1]));
  const categories=()=>db.cats.map(c=>c.name).sort(sort);
  const count=()=>db.items.reduce((a,b)=>a+b.qty,0);
  function msg(text){
    if(closed)return;
    const alert=$("#notice");
    if(alert){alert.textContent=text;alert.hidden=!text;if(text)alert.scrollIntoView({block:"nearest"});}
  }
  function stopMic(){if(mic){mic.onresult=mic.onerror=mic.onend=null;mic.abort();mic=null;}}
  function leave(){
    if(closed)return;
    closed=true;dispose=null;controller.abort();stopMic();
    db=handle=original=null;root.replaceChildren();Access.close();
  }
  function permit(){
    if(busy){msg("Espera a que termine la operación.");return false;}
    return !(dirty||editing)||confirm("Hay cambios pendientes. ¿Salir y descartarlos sin exportar?");
  }
  on(document,"click",e=>{
    if(!e.target.closest?.(".topbar button,.bottom-nav button"))return;
    if(!permit()){e.preventDefault();e.stopImmediatePropagation();return;}
    leave();
  },{capture:true});
  on(window,"beforeunload",e=>{if(dirty||editing||busy){e.preventDefault();e.returnValue="";}});
  on(window,"pagehide",()=>{leave();Router.navigate("games");});
  on(document,"visibilitychange",()=>{
    if(document.hidden&&db){stopMic();$("#cover").hidden=false;box.hidden=true;}
  });
  async function run(task){
    if(busy||closed)return;
    busy=true;box.inert=true;
    try{await task();}
    catch(e){if(!closed && e.name!=="AbortError")msg(e.message||"Operación fallida.");}
    finally{busy=false;box.inert=false;}
  }
  function page(tab,body){
    if(closed)return;
    stopMic();section=tab;editing=false;
    box.innerHTML=`<header><div><small>GAME 101 / PRIVADO</small><h1>El buscador</h1></div>
      ${button("exit","Salir ×")}</header>
      ${db?`<div class="status"><span>${db.items.length} fichas · ${count()} uds.</span>${button("save",dirty?"● Exportar cambios":"Exportar",dirty?"warn":"link")}</div>
        <nav>${tabs.map(([k,t])=>button(k,t,k===tab?"active":"")).join("")}</nav>`:""}
      <div id="notice" role="status" hidden></div>${body}`;
    window.scrollTo({top:0,behavior:"instant"});
  }
  function home(){
    page("",`<section class="welcome">
      <svg viewBox="0 0 220 220" aria-hidden="true">
        <g fill="none" stroke="#347580">${[48,77,94,105].map(r=>`<circle cx="110" cy="110" r="${r}"/>`).join("")}
        <path d="M0 110H220M110 0V220"/>
        ${Array.from({length:48},(_,i)=>`<path transform="rotate(${7.5*i} 110 110)" stroke="#82ddcc" d="M110 8v${i%4?4:9}"/>`).join("")}</g>
        <g transform="rotate(32 110 110)"><path fill="#68f6dc" d="M110 30L91 110L110 103L129 110Z"/><path fill="#a18cfb" d="M110 190L91 110L110 117L129 110Z"/></g>
        <circle cx="110" cy="110" r="8" fill="#12172d" stroke="white" stroke-width="2"/>
      </svg>
      <h2>¿Dónde lo guardaste?</h2>
      <p>Selecciona tu Excel para empezar. Al salir se cerrará el inventario.</p>
      ${button("open","Abrir INVENTARIO101.xlsx","primary full")}
      <input hidden type="file" id="file" accept=".xlsx">
      ${window.showOpenFilePicker?button("linked","Abrir con opción de guardar directamente","full"):""}
      ${button("blank","Descargar plantilla vacía","link")}
      <details><summary>Recuperar copia JSON</summary><p>Convierte una copia de esta aplicación a Excel y ábrela desde el botón superior.</p><input type="file" accept=".json" id="backup"></details>
    </section>`);
  }
  async function load(file,h=null){
    if(!file || !/\.xlsx$/i.test(file.name)||file.size>maxBytes)throw Error("Elige un .xlsx de hasta 20 MB.");
    msg("Comprobando inventario…");
    const bytes=await file.arrayBuffer();
    const data=await readBook(bytes);
    if(closed)return;
    const summary=`${file.name}\n${data.items.length} fichas · ${data.places.length} ubicaciones\nRevisión web ${data.rev} · ${when(data.stamp)}\n\nComprueba que sea la última copia de Drive. ¿Abrir?`;
    if(!confirm(summary)){msg("");return;}
    dirty=Boolean(data.generated);delete data.generated;db=data;handle=h;original=h?bytes:null;
    if(db.places.length)list("search");else locations();
  }
  function record(action,row,from="",to=""){
    db.log.push({date:stamp(),action,id:row.id,name:row.name||path(row),from,to,qty:row.qty||""});
    dirty=true;editing=false;
  }
  async function save(kind){
    if(editing){msg("Guarda o cancela el formulario antes de exportar.");return;}
    if(kind==="direct"&&!confirm("Se sustituirá el archivo elegido. Guarda una copia de seguridad antes de continuar. ¿Guardar?"))return;
    if(kind==="direct" && await handle.requestPermission({mode:"readwrite"})!=="granted")throw Error("Sin permiso. Usa Exportar.");
    msg("Preparando Excel…");
    const next={...db,rev:db.rev+1,stamp:stamp()};
    const out=await writeBook(next);
    if(closed)return;
    if(kind==="direct"){
      const file=await handle.getFile();
      const check=new Uint8Array(await file.arrayBuffer()),before=new Uint8Array(original);
      if(check.length!==before.length||check.some((b,i)=>b!==before[i]))throw Error("El archivo ha cambiado fuera de la aplicación. Exporta una copia aparte para comparar. No se ha sobrescrito.");
      if(closed)return;
      const writer=await handle.createWritable();
      try{await writer.write(out);await writer.close();}
      catch(err){await writer.abort().catch(()=>{});throw err;}
      original=new Uint8Array(out).slice().buffer;
    }else{
      download(out,kind==="copy"?"INVENTARIO101_"+next.stamp.replace(/[:.]/g,"-")+".xlsx":base,mime);
      if(kind==="copy"){msg("Copia solicitada. Comprueba Descargas.");return;}
      if(!confirm("Comprueba la descarga. ¿Marcar esta revisión como exportada? Si cancelas, los cambios seguirán pendientes.")){msg("Cambios pendientes. Puedes volver a exportar.");return;}
    }
    if(closed)return;
    db=next;dirty=false;manage();
    msg(kind==="direct"?"Archivo guardado. Comprueba la sincronización de Drive.":"Exportación marcada. Actualiza el archivo compartido en Drive.");
  }
  function list(tab="list",reset=true){
    if(reset){query="";topic=where=filter="";limit=50;}
    page(tab,`<div class="search"><input type="search" autocomplete="off" placeholder="Busca un objeto o lugar…" id="query" aria-label="Buscar" value="${esc(query)}">
      ${button("voice","Voz")}</div>
      <div class="modes">${[["smart","Inteligente"],["exact","Exacta"],["related","Relacionada"]].map(([k,t])=>button("mode:"+k,t,mode===k?"active":"")).join("")}</div>
      <details><summary>Filtros y lector QR</summary><div class="grid">
      ${select("cat","Categoría",[["","Todas"],...categories()],topic)}
      ${select("loc","Ubicación",[["","Todas"],...placeOptions()],where)}
      ${select("filter","Mostrar",[["","Todo"],"Favoritos",...states],filter)}
      <label>Leer etiqueta QR<input type="file" id="scan" accept="image/*" capture="environment"></label></div>
      ${button("reset","Quitar filtros","link")}</details>
      <div id="results"></div>`);
    results();
  }
  function results(){
    const paths=new Map(db.places.map(p=>[p.id,path(p)]));
    const items=db.items.filter(x=>(!topic||x.cat===topic)&&(!where||x.place===where)&&
      (!filter||(filter==="Favoritos"?x.fav==="Sí":x.state===filter)))
      .map(x=>[x,rank(x,query,mode,paths.get(x.place))]).filter(([,n])=>n)
      .sort(([x,n],[y,m])=>m-n||Number(y.fav==="Sí")-Number(x.fav==="Sí")||sort(x.name,y.name));
    const locations=query&&mode!=="exact"?db.places.filter(p=>norm(path(p)+" "+p.id).includes(norm(query))):[];
    $("#results").innerHTML=`${locations.slice(0,6).map(p=>button("view:"+p.id,"▤ "+path(p),"link")).join("")}
      <h3>${items.length} coincidencias · ${items.reduce((n,[x])=>n+x.qty,0)} uds.</h3>
      ${items.slice(0,limit).map(([x])=>`<article>
        <button data-act="detail:${x.id}" class="result">${photo(db.photos[x.id])}
        <span><strong>${esc(x.name)}</strong><small>${esc(x.cat)} · ${x.qty} uds.</small></span><b>›</b></button>
        <p class="path">${x.state!=="Guardado"?"<b>"+esc(x.state==="Prestado"?"Prestado a "+x.who:x.state)+"</b><br>Habitual · ":""}${esc(paths.get(x.place))}</p>
        <div class="row">${button("fav:"+x.id,x.fav==="Sí"?"★ Favorito":"☆ Favorito","link") }${button("edit:"+x.id,"Editar / mover","link")}</div></article>`).join("")||'<p>Sin resultados. Prueba otro término o añade un objeto.</p>'}
      ${items.length>limit?button("more","Ver más","full"):""}`;
  }
  function detail(id){
    const x=object(id);
    page("list",`${button("back","← Resultados","link")}<section>
      ${photo(db.photos[id],"big")}<small>${esc(x.cat)} · ${x.id}</small><h2>${esc(x.name)}</h2>
      <p>${x.qty} uds. · ${esc(x.state)} ${esc(join([x.who,x.since]))}</p>
      <small>${x.state==="Guardado"?"Ubicación":"Ubicación habitual"}</small>
      ${button("view:"+x.place,path(place(x.place)),"path full")}
      <p>${esc(join([x.brand,x.alias,x.tags,x.notes]))}</p>
      <p>Alta ${esc(x.created)} · Actualizado ${esc(x.updated)}<br>Última comprobación · ${esc(x.checked||"—")}</p>
      ${button("edit:"+id,"Editar / mover","primary full")}
      ${button("verify:"+id,"Comprobado hoy","full")}
      ${button("delete:"+id,"Eliminar ficha","danger")}</section>`);
  }
  function photoField(id){
    return `<label>Foto opcional<input type="file" name="photo" accept="image/*"></label>${db.photos[id]?photo(db.photos[id])+check("remove","Quitar foto",false):""}`;
  }
  async function attach(f,id){
    const file=f.get("photo");
    if(file?.size){
      const encoded=await picture(file);
      if(closed)throw Error("Sesión cerrada");
      db.photos[id]=encoded;
    }else if(f.has("remove"))delete db.photos[id];
  }
  function editItem(id="",batch=false){
    if(!db.places.length)return locationForm();
    const x=object(id)||{};
    const opts=placeOptions();
    page("add",`<div class="modes">${id?"":button("add","Individual",!batch?"active":"")+button("batch","Pegar lista",batch?"active":"")}</div>
      <form autocomplete="off" data-type="${batch?"batch":"item"}" data-id="${id}">
        <h2>${id?"Editar objeto":batch?"Añadir varios":"Nuevo objeto"}</h2>
        ${batch?'<label>Una línea por objeto · cantidad opcional tras |<textarea required name="lines" rows="7" placeholder="Globos blancos | 50&#10;Mantel rojo | 2&#10;Alfombra cocina"></textarea></label>':
          input("name","Nombre",x.name,'required')+input("qty","Cantidad",x.qty??1,'type="number" min="1" max="999999999" step="1" required')}
        ${select("place","Ubicación",opts,x.place||lastPlace,"required")}
        ${select("cat","Categoría",categories(),x.cat||"Otros")}
        ${input("tags","Etiquetas separadas por comas",x.tags)}
        ${batch?"":`${input("alias","Otros nombres",x.alias)}
          <label>Notas<textarea name="notes" rows="2" maxlength="3000">${esc(x.notes)}</textarea></label>
          ${check("fav","Favorito",x.fav==="Sí")}
          <details ${x.state && x.state!=="Guardado"?"open":""}><summary>Estado, préstamo y referencia</summary>
          ${select("state","Estado",states,x.state||"Guardado")}
          <div id="loan" ${x.state==="Prestado"?"":"hidden"}>${input("who","Prestado a",x.who)}${input("since","Desde",x.since||today(),'type="date"')}</div>
          ${input("brand","Referencia",x.brand)}
          ${id?check("split","Separar esta cantidad en una ficha nueva y descontarla del origen",false):""}</details>
          ${photoField(id)}`}
        <button class="primary full">${batch?"Revisar lista":"Guardar en esta sesión"}</button>
        ${button("list","Cancelar","link")}</form>`);
  }
  async function saveItem(form,f,data){
    const id=form.dataset.id,old=object(id),batch=form.dataset.type==="batch";
    const lines=batch?data.lines.split(/\r?\n/).filter(t=>t.trim()).map(t=>t.split("|").map(v=>v.trim())):[[data.name,data.qty]];
    if(!lines.length||lines.length>500)throw Error("Pega entre 1 y 500 líneas.");
    const seen=new Set(db.items.filter(x=>x.id!==id&&x.place===data.place).map(x=>norm(x.name)));
    const duplicates=[];
    const rows=lines.map((l,i)=>{
      const [name,n="1"]=l,qty=Number(n);
      if(l.length>2||!name||name.length>250||!Number.isSafeInteger(qty)||qty<1||qty>999999999)throw Error("Revisa el nombre y la cantidad en la línea "+(i+1));
      if(seen.has(norm(name)))duplicates.push(name);
      seen.add(norm(name));
      const loan=data.state==="Prestado";
      if(loan&&!data.who)throw Error("Indica a quién se lo has prestado.");
      return {id:id&&!data.split?id:uid("O"),name,qty,place:data.place,cat:data.cat,tags:data.tags,alias:data.alias||"",notes:data.notes||"",
        fav:data.fav?"Sí":"No",state:data.state||"Guardado",who:loan?data.who:"",since:loan?data.since:"",brand:data.brand||"",
        created:data.split?today():old?.created||today(),updated:today(),checked:old?.checked||""};
    });
    if(data.split && (!old||rows[0].qty>=old.qty))throw Error("La cantidad separada debe ser menor que la original.");
    if(duplicates.length&&!confirm("Posibles duplicados en esta ubicación · "+duplicates.slice(0,5).join(", ")+". ¿Guardar como fichas separadas?"))return;
    if(batch&&!confirm("Se añadirán "+rows.length+" fichas en "+path(place(data.place))+"\n"+rows.slice(0,12).map(x=>x.name+" × "+x.qty).join("\n")+(rows.length>12?"\n…":"")+"\n¿Confirmar?"))return;
    if(data.split&&db.photos[id]&&!f.get("photo")?.size)db.photos[rows[0].id]=db.photos[id];
    if(!batch)await attach(f,rows[0].id);
    if(closed)return;
    if(data.split){old.qty-=rows[0].qty;old.updated=today();record("División",old,"",rows[0].id);}
    for(const x of rows){
      const prev=old?path(place(old.place)):"";
      if(old&&!data.split)Object.assign(old,x);else db.items.push(x);
      record(x.state==="Prestado"?"Préstamo":old?"Cambio":"Alta",x,prev,path(place(x.place)));
    }
    lastPlace=data.place;list();msg("Guardado en memoria. Exporta para conservarlo.");
  }

  function locations(){
    page("places",`<div class="row"><h2>Ubicaciones</h2>${button("new","＋ Crear","primary")}</div>
    ${db.places.length?'<input id="findPlace" type="search" placeholder="Filtrar por casa, estancia o caja…" aria-label="Filtrar lugares" autocomplete="off">':'<p>Crea primero el lugar donde guardas tus objetos.</p>'}
    <div id="places"></div>`);
    showPlaces("");
  }
  function showPlaces(q){
    const counts=new Map();
    for(const x of db.items)counts.set(x.place,(counts.get(x.place)||0)+1);
    $("#places").innerHTML=placeOptions().filter(([,n])=>norm(n).includes(norm(q))).map(([id,n])=>
      `<article><button class="result" data-act="view:${id}">${photo(db.photos[id])}<span>${esc(n)}<small>${counts.get(id)||0} fichas</small></span><b>›</b></button></article>`).join("");
  }
  function view(id){
    const p=place(id),items=db.items.filter(x=>x.place===id);
    page("places",`${button("places","← Ubicaciones","link")}<section>
      ${photo(db.photos[id],"big")}<small>${id}</small><h2>${esc(path(p))}</h2><p>${esc(p.notes)}</p>
      ${button("here:"+id,"Añadir aquí","primary full")}${button("move:"+id,"Editar / mover todo","full")}
      <details><summary>Etiqueta QR</summary><p>Exporta antes de imprimir. La etiqueta contiene solo el código de ubicación.</p>
      <a href="${code(id)}" download="${id}.gif"><img class="qr" src="${code(id)}" alt="Descargar etiqueta">Descargar QR · ${id}</a></details>
      ${items.length?"":button("drop:"+id,"Eliminar ubicación vacía","danger")}</section>
      <h3>${items.length} fichas vinculadas</h3>${items.map(x=>button("detail:"+x.id,x.name+" × "+x.qty+" · "+x.state,"full")).join("")}`);
  }
  function locationForm(id=""){
    const p=place(id)||{};
    page("places",`<form autocomplete="off" data-type="place" data-id="${id}"><h2>${id?"Editar ubicación":"Nueva ubicación"}</h2>
      <div class="grid">${input("home","Inmueble",p.home,'required placeholder="Casa" list="homes"')}
      ${input("room","Estancia",p.room,'required placeholder="Trastero" list="rooms"')}
      ${input("unit","Mueble",p.unit,'placeholder="Estantería"')}${input("level","Nivel",p.level,'placeholder="Balda 3"')}
      ${input("box","Contenedor",p.box,'placeholder="Caja 1"')}${input("color","Color",p.color,'placeholder="Morado"')}</div>
      ${["home","room"].map(k=>`<datalist id="${k}s">${[...new Set(db.places.map(x=>x[k]))].map(v=>`<option value="${esc(v)}"></option>`).join("")}</datalist>`).join("")}
      ${input("notes","Notas",p.notes)}${photoField(id)}
      <button class="primary full">Guardar ubicación</button>${button("places","Cancelar","link")}</form>`);
  }
  async function savePlace(form,f,data){
    const old=place(form.dataset.id),p={...data,id:old?.id||uid("U")};
    delete p.remove;
    if(!p.home||!p.room)throw Error("Faltan inmueble o estancia.");
    if(db.places.some(r=>r!==old&&norm(path(r))===norm(path(p))))throw Error("El lugar ya existe. Usa otro nombre o número de caja.");
    const before=old?path(old):"", linked=db.items.filter(x=>x.place===p.id);
    if(old&&before!==path(p)&&linked.length&&!confirm("Se actualizará la ubicación habitual de "+linked.length+" fichas. ¿Continuar?"))return;
    await attach(f,p.id);
    if(closed)return;
    if(old)Object.assign(old,p);else db.places.push(p);
    record(old?"Cambio de ubicación":"Nueva ubicación",p,before,path(p));
    lastPlace=p.id;view(p.id);
  }
  function manage(){
    page("manage",`<section><small>Revisión web ${db.rev} · ${when(db.stamp)}</small><h2>INVENTARIO101.xlsx</h2>
      <p>${db.places.length} lugares · ${Object.keys(db.photos).length} fotos · ${db.items.filter(x=>x.state==="Prestado").length} préstamos</p>
      ${handle?button("direct","Guardar en el archivo abierto","primary full"):""}
      ${button("save","Descargar Excel","full")}${button("copy","Copia con fecha","full")}${button("json","Copia de recuperación JSON","link")}
      <p>Las copias contienen datos privados sin cifrar. La exportación regenera la plantilla. Actualiza Drive antes de que edite otra persona.</p></section>
      <section><h2>Categorías</h2><form autocomplete="off" data-type="cat">
      ${select("old","Acción",[["","Nueva categoría"],...categories()],"")}
      ${input("name","Nombre nuevo","","required")}<button class="full">Guardar categoría</button></form>
      ${categories().map((n,i)=>db.items.some(x=>x.cat===n)?"":button("delcat:"+i,"Eliminar "+n,"link")).join("")}</section>
      <section><h2>Movimientos</h2><p>Últimos 100 cambios de la web. El historial completo se incluye en el archivo.</p>
      ${db.log.slice(-100).reverse().map(l=>`<article><small>${when(l.date)}</small><strong>${esc(l.action)} · ${esc(l.name)} ${l.qty?"× "+esc(l.qty):""}</strong><p>${esc([l.from,l.to].filter(Boolean).join(" → "))}</p></article>`).join("")}
      ${button("purge","Vaciar historial","danger")}</section>`);
  }
  function category(d){
    if(!norm(d.name)||db.cats.some(x=>x.name!==d.old&&norm(x.name)===norm(d.name)))throw Error("Escribe un nombre único.");
    if(d.old){
      db.cats.find(c=>c.name===d.old).name=d.name;
      for(const x of db.items)if(x.cat===d.old)x.cat=d.name;
    }else db.cats.push({name:d.name});
    dirty=true;manage();
  }
  on(root,"submit",e=>{
    e.preventDefault();
    const form=e.target,f=new FormData(form),d=Object.fromEntries([...f].filter(([,v])=>typeof v==="string").map(([k,v])=>[k,v.trim()]));
    run(()=>form.dataset.type==="place"?savePlace(form,f,d):form.dataset.type==="cat"?category(d):saveItem(form,f,d));
  });
  on(root,"input",({target:t})=>{
    if(t.form)editing=true;
    if(t.id==="query"){query=t.value;limit=50;results();}
    if(t.id==="findPlace")showPlaces(t.value);
  });
  on(root,"change",({target:t})=>{
    if(t.form)editing=true;
    if(t.name==="state")$("#loan").hidden=t.value!=="Prestado";
    if(!t.form&&t.tagName==="SELECT"){
      topic=$("[name=cat]").value;where=$("[name=loc]").value;filter=$("[name=filter]").value;limit=50;results();
    }
    const file=t.files?.[0];
    if(!file||t.form)return;
    t.value="";
    run(async()=>{
      if(t.id==="file")return load(file);
      if(t.id==="backup"){
        if(file.size>35*1024*1024)throw Error("Copia demasiado grande.");
        const data=JSON.parse(await file.text());
        if(data.version!==1||!Number.isSafeInteger(data.rev)||typeof data.stamp!=="string"||
          !["places","items","cats","log"].every(k=>Array.isArray(data[k])&&data[k].every(row=>row&&typeof row==="object"&&Object.values(row).every(v=>["string","number"].includes(typeof v)))))throw Error("Copia incompatible.");
        const out=await writeBook(validate(data));await readBook(out);
        if(!closed)download(out,base,mime);return;
      }
      const id=await decode(file);
      if(closed)return;
      if(!id||!place(id))throw Error("Etiqueta no reconocida en este inventario.");
      view(id);
    });
  });
  on(root,"click",e=>{
    const b=e.target.closest("[data-act]");if(!b)return;
    const [a,id]=b.dataset.act.split(":");
    if(a==="unlock"){$("#cover").hidden=true;box.hidden=false;return;}
    if(busy)return;
    if(a==="open"){$("#file").click();return;}
    if(a==="exit"){if(permit()){leave();Router.navigate("games");}return;}
    if(editing&&!["save","direct","copy","json"].includes(a)&&!confirm("¿Descartar el formulario sin guardar?"))return;
    run(async()=>{
      switch(a){
        case "linked":{
          const [h]=await window.showOpenFilePicker({types:[{description:"Excel",accept:{[mime]:[".xlsx"]}}]});
          return load(await h.getFile(),h);
        }
        case "blank":download(await writeBook(empty()),base,mime);break;
        case "save":case "copy":case "direct":return save(a);
        case "json":download(JSON.stringify(db),"INVENTARIO101.json","application/json");break;
        case "search":case "list":list(a);break;
        case "reset":list(section);break;
        case "more":limit+=50;results();break;
        case "mode":mode=id;list(section,false);break;
        case "back":list("search",false);break;
        case "voice":
          stopMic();
          mic=await dictate(v=>{if($("#query")){$("#query").value=query=v;results();msg("");}},msg);
          if(closed||document.hidden){stopMic();return;}
          mic.onend=()=>{if($("#notice")?.textContent==="Escuchando…")msg("");};
          mic.start();msg("Escuchando…");break;
        case "fav":{const x=object(id);x.fav=x.fav==="Sí"?"No":"Sí";dirty=true;results();break;}
        case "detail":detail(id);break;
        case "verify":object(id).checked=today();dirty=true;detail(id);break;
        case "delete":if(confirm("¿Eliminar esta ficha y su foto? Se conservará el movimiento en el historial.")){
          record("Baja",object(id),path(place(object(id).place)));
          db.items=db.items.filter(x=>x.id!==id);delete db.photos[id];list();
        }break;
        case "edit":editItem(id);break;
        case "add":case "batch":editItem("",a==="batch");break;
        case "places":locations();break;
        case "new":locationForm();break;
        case "view":view(id);break;
        case "move":locationForm(id);break;
        case "here":lastPlace=id;editItem();break;
        case "drop":if(!db.items.some(x=>x.place===id)&&confirm("¿Eliminar ubicación?")){
          record("Baja de ubicación",place(id));delete db.photos[id];db.places=db.places.filter(p=>p.id!==id);locations();
        }break;
        case "manage":manage();break;
        case "delcat":{
          const name=categories()[+id];
          if(db.cats.length<2)throw Error("Conserva una categoría como mínimo.");
          if(confirm("¿Eliminar "+name+"?")){db.cats=db.cats.filter(x=>x.name!==name);dirty=true;manage();}break;
        }
        case "purge":if(confirm("¿Borrar todo el historial de esta sesión y del siguiente Excel exportado?")){db.log=[];dirty=true;manage();}break;
      }
    });
  });
  home();return leave;
}
let dispose=null;
export default {
  id:"buscador",name:"El buscador",getConfig(){return {};},start(){},
  render(slot){dispose?.();dispose=mount(slot);},
  destroy(){dispose?.();dispose=null;}
};
