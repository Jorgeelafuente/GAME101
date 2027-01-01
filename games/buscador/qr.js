import {scanQR,qr} from "./vendor.js";
import {decode,code} from "./tools.js";
import {norm,path} from "./book.js";

const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const title=x=>x.name||x.box||x.unit||x.room;
const full=x=>x.name||path(x);
const sizes=[[5,7,38,39],[4,6,47,45],[3,4,63,68]];
const icon='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15M2 12H22"/></svg>';
export const actions=`<div class="qbar"><button type="button" class="primary" data-act="camera">${icon} Escanear QR</button><button type="button" data-act="labels">Etiquetas</button></div>`;

export function studio(root,getDB,openRecord){
  const dialog=document.createElement("dialog");
  dialog.className="studio";root.append(dialog);
  const $=s=>dialog.querySelector(s);
  let stop=()=>{},generation=0;
  function close(){
    generation++;stop();stop=()=>{};
    if(dialog.open)dialog.close();
    dialog.replaceChildren();
  }
  dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
  function show(name,body){
    close();
    dialog.innerHTML=`<header><h2>${name}</h2><button type="button" id="dismiss" aria-label="Cerrar">×</button></header>${body}`;
    $("#dismiss").onclick=close;dialog.showModal();
    dialog.scrollTop=0;
    return generation;
  }
  function camera(callback=openRecord,onlyPlace=false){
    const token=show(onlyPlace?"Escanear lugar":"Escanear QR",`<div class="lens"><video muted playsinline autoplay></video><span></span></div>
      <p role="status">Solicitando acceso a la cámara…</p>
      <button id="retry" hidden class="full">Reintentar</button>
      <label class="pickfile">Leer una imagen del dispositivo<input type="file" id="scan" accept="image/*"></label>
      <form><label>Código manual<input name="key" autocomplete="off" maxlength="48" placeholder="Ej. U-001" required></label><button class="full">Abrir ficha</button></form>`);
    const video=$("video"),status=$("p"),retry=$("#retry");
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});
    let stream=null,timer;
    const valid=()=>token===generation;
    stop=()=>{clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());video.srcObject=null;};
    function accept(value){
      if(!valid())return;
      const db=getDB(),key=String(value||"").trim().toUpperCase();
      const p=db.places.find(x=>x.id.toUpperCase()===key);
      const x=p||(!onlyPlace&&db.items.find(x=>x.id.toUpperCase()===key));
      if(!x){status.textContent=onlyPlace?"Selecciona una etiqueta de lugar de este inventario.":"Código desconocido. Prueba otra etiqueta del inventario.";return false;}
      close();callback(x.id,Boolean(p));return true;
    }
    function frame(){
      if(!valid())return;
      if(video.readyState>=2 && video.videoWidth){
        const w=video.videoWidth,h=video.videoHeight,s=Math.min(w,h,850);
        canvas.width=canvas.height=s;
        ctx.drawImage(video,(w-Math.min(w,h))/2,(h-Math.min(w,h))/2,Math.min(w,h),Math.min(w,h),0,0,s,s);
        const result=scanQR(ctx.getImageData(0,0,s,s).data,s,s,{inversionAttempts:"dontInvert"});
        if(result&&accept(result.data))return;
      }
      timer=setTimeout(frame,180);
    }
    async function start(){
      retry.hidden=true;
      try{
        const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280}},audio:false});
        if(!valid()){feed.getTracks().forEach(t=>t.stop());return;}
        stream=feed;video.srcObject=stream;await video.play();
        if(!valid())return;
        status.textContent="Centra la etiqueta dentro del recuadro.";
        frame();
      }catch(e){
        if(!valid())return;
        stop();retry.hidden=false;
        status.textContent=e.name==="NotAllowedError"?"Permite usar la cámara en tu navegador o selecciona una imagen.":"Cámara no disponible. Usa una imagen o escribe el código.";
      }
    }
    retry.onclick=start;
    $("form").onsubmit=e=>{e.preventDefault();e.stopPropagation();accept(e.target.elements.key.value);};
    $("#scan").onchange=async e=>{
      const file=e.target.files[0];e.target.value="";
      if(!file)return;
      try{accept(await decode(file));}catch{if(valid())status.textContent="No se pudo leer la imagen.";}
    };
    start();
  }

  function labels(id){
    const db=getDB();
    const rows=[...db.places,...db.items],byID=new Map(rows.map(x=>[x.id,x]));
    const paths=new Map(db.places.map(p=>[p.id,path(p)]));
    const selected=new Set(id?[id]:[]);
    const token=show("Etiquetas QR",`<p>Una pegatina por ficha o lugar. Guarda el Excel antes de imprimir para conservar los códigos.</p>
      ${id?`<div class="sample"><img src="${code(id)}" alt="QR"><div><strong>${esc(full(byID.get(id)))}</strong><small>${id}</small><a href="${code(id)}" download="${id}.gif">Descargar QR</a></div></div>`:""}
      <div class="grid"><label>Tipo<select id="type"><option>Todos</option><option>Lugares</option><option>Objetos</option></select></label>
      <label>Tamaño A4<select id="size"><option>35 · 38 × 39 mm</option><option selected>24 · 47 × 45 mm</option><option>12 · 63 × 68 mm</option></select></label></div>
      <label class="inline"><input type="checkbox" id="names">Imprimir nombres junto al código</label>
      <input type="search" autocomplete="off" id="term" placeholder="Filtrar por nombre, lugar o código…" aria-label="Filtrar etiquetas">
      <div class="row"><button id="all" class="link">Marcar resultados</button><button id="none" class="link">Vaciar selección</button></div>
      <div id="options"></div><p role="status" id="total"></p><button id="print" class="primary full">Imprimir / Guardar PDF</button>`);
    let filtered=[],frame;
    const total=()=>{
      const [c,r]=sizes[$("#size").selectedIndex];
      $("#total").textContent=selected.size+" etiquetas · "+Math.ceil(selected.size/(c*r))+" hojas A4";
      $("#print").disabled=!selected.size;
    };
    function render(){
      const t=$("#type").selectedIndex,q=norm($("#term").value);
      filtered=rows.filter(x=>(!t||(t===1?!x.name:!!x.name))&&norm([full(x),x.id,paths.get(x.place)].join(" ")).includes(q));
      $("#options").innerHTML=filtered.map(x=>`<label class="inline"><input type="checkbox" value="${x.id}" ${selected.has(x.id)?"checked":""}><span>${esc(full(x))}<small>${x.name?"Objeto":"Lugar"} · ${x.id}</small>${esc(paths.get(x.place))}</span></label>`).join("")||"Sin resultados";total();
    }
    $("#term").oninput=$("#type").onchange=render;
    $("#size").onchange=total;
    $("#all").onclick=()=>{filtered.forEach(x=>selected.add(x.id));render();};
    $("#none").onclick=()=>{selected.clear();render();};
    $("#options").onchange=({target:t})=>{if(t.checked)selected.add(t.value);else selected.delete(t.value);total();};
    stop=()=>frame?.remove();
    $("#print").onclick=()=>{
      if(token!==generation||!selected.size)return;
      const [c,r,w,h]=sizes[$("#size").selectedIndex],names=$("#names").checked;
      frame?.remove();frame=document.createElement("iframe");
      frame.style.cssText="position:fixed;left:-200vw;top:0;width:210mm;height:297mm;border:0";
      dialog.append(frame);
      const doc=frame.contentDocument;
      doc.head.innerHTML=`<title>Etiquetas</title><style>
      @page{size:A4 portrait;margin:0}*{box-sizing:border-box}body{margin:0;color:black;font:9pt Arial}
      section{display:grid;grid-template-columns:repeat(${c},${w}mm);grid-template-rows:repeat(${r},${h}mm);justify-content:center;align-content:center;height:296mm;break-after:page}
      section:last-child{break-after:auto}article{display:flex;flex-direction:column;align-items:center;justify-content:center;outline:.2mm dashed #aaa;overflow:hidden;padding:1mm}
      svg{width:${Math.min(w-3,h-12)}mm;height:${Math.min(w-3,h-12)}mm;flex:none}
      b,span{display:block;max-width:98%;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      span{font:8pt monospace}</style>`;
      let page;
      [...selected].forEach((key,i)=>{
        if(i%(c*r)===0){page=doc.createElement("section");doc.body.append(page);}
        const sym=qr(0,"M");sym.addData(key);sym.make();
        const article=doc.createElement("article");
        article.innerHTML=sym.createSvgTag(4,16)+(names?"<b>"+esc(title(byID.get(key)))+"</b>":"")+"<span>"+key+"</span>";
        page.append(article);
      });
      frame.contentWindow.focus();frame.contentWindow.print();
    };
    render();
  }
  return {camera,labels,close,dialog};
}
