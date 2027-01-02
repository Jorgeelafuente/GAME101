import {norm,uid,path,today} from "./book.js";
const num={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,veinte:20};
const strip=s=>s.trim().replace(/^(?:el|las?|los|al|del|de|en)\s+/i,"").replace(/^(?:el|las?|los)\s+/i,"");
function key(s){
  const words=norm(s).replace(/\bmesita de noche\b/g,"mesilla").replace(/\baseo\b/g,"bano").replace(/\bcuarto de\b/g,"habitacion").replace(/\bnevera\b/g,"frigorifico").split(" ");
  const ord={primer:1,primero:1,primera:1,segundo:2,segunda:2,tercer:3,tercero:3,tercera:3,cuarto:4,cuarta:4,quinto:5,quinta:5};
  return words.filter(w=>w&&!/^(de|del|en|al|el|la|las|los|un|una|para)$/.test(w)).map(w=>Object.hasOwn(ord,w)?String(ord[w]):Object.hasOwn(num,w)?String(num[w]):w.length>4?w.replace(/(on|or|al)es$/,"$1").replace(/s$/,""):w).sort().join(" ");
}
function matches(text,q){
  const list=key(text).split(" ");
  return key(q)&&key(q).split(" ").every(w=>list.includes(w));
}
function parseLine(text){
  const s=strip(text).replace(/^una docena de /i,"12 ").replace(/^un par de /i,"2 ");
  const [first,...rest]=s.split(/\s+/);
  const a=norm(first),n=Object.hasOwn(num,a)?num[a]:/^\d+$/.test(first)?Number(first):null;
  const name=n===null?s:rest.join(" ");
  if(!name||name.length>250||!key(name)||n!==null&&(n<1||n>999999999)||/^[+-]?\d+[.,]\d+/.test(s)||/^-\d/.test(s))return null;
  return {name,qty:n??1};
}
const describe=x=>x.name+" × "+x.qty;
const fresh=(x,p,cat)=>({...x,place:p.id,cat,id:uid("O"),state:"Guardado",fav:"No",tags:"",alias:"",brand:"",notes:"",who:"",since:"",created:today(),updated:today(),checked:""});
export function orders(db,record,memory){
  let pending=null,choices=[],target=null,batch=[],choose=null,review="";
  const place=id=>db.places.find(p=>p.id===id);
  const summary=()=>batch.map(describe).join(", ");
  function ask(message,fn){pending=fn;review=message;return message+" ¿Confirmas?";}
  function resolve(options,fn){
    if(options.length===1)return fn(options[0].value);
    choices=options;choose=fn;
    return "¿Cuál eliges? "+choices.slice(0,4).map((x,i)=>(i+1)+". "+x.label).join(". ")+(choices.length>4?". Hay más opciones en pantalla.":"");
  }
  function lookup(q){
    const exact=db.items.filter(x=>key(x.name)===key(q)||x.alias?.split(",").some(a=>key(a)===key(q)));
    return exact.length?exact:db.items.filter(x=>matches([x.name,x.alias,x.tags].join(" "),q));
  }
  function item(q,fn){
    const rows=q?lookup(strip(q)):db.items.filter(x=>x.id===memory.id);
    if(!rows.length)return q?"No encuentro ese objeto. Prueba otro nombre.":"Primero pregúntame por un objeto.";
    return resolve(rows.map(x=>({value:x,label:describe(x)+" · "+path(place(x.place))})),x=>{memory.id=x.id;return fn(x);});
  }
  function destination(q,fn,create=false){
    q=strip(q);
    if(!key(q))return "Indica el lugar completo.";
    const rows=db.places.filter(p=>matches(path(p),q));
    const exact=rows.filter(p=>key(path(p))===key(q)||key([p.room,p.unit,p.level,p.box,p.color].join(" "))===key(q));
    if(rows.length)return resolve((exact.length?exact:rows).map(p=>({value:p,label:path(p)})),fn);
    if(!create)return "No encuentro ese lugar. Prueba con la habitación y el mueble.";
    return newPlace(q,fn);
  }
  function newPlace(q,fn){
    const value=strip(q);
    const parts=(/\s+en\s+/i.test(value)?value.split(/\s+en\s+/i):/^(ba[uú]l|armario|caja|caj[oó]n|balda|mesilla|estanter[ií]a|cesta)\b/i.test(value)?value.split(/\s+(?:de|del)\s+/i):[value]).map(strip);
    if(!parts[0]||parts.length>3||parts.some(t=>!t||t.length>250))return "Prueba con «Crea el baúl en el trastero».";
    const room=parts.pop();
    const homes=[...new Set(db.places.map(p=>p.home))];
    function build(home){
      const p={id:uid("U"),home,room,unit:"",level:"",box:"",color:"",notes:""};
      if(parts.length===2)p.unit=parts.pop();
      if(parts.length)p[/cajon|balda|estante/.test(norm(parts[0]))?"level":/armario|mesilla|estanteria/.test(norm(parts[0]))?"unit":"box"]=parts[0];
      const old=db.places.find(x=>norm(path(x))===norm(path(p)));
      if(old)return fn?fn(old):"Ese lugar ya existe.";
      return ask("Crear el lugar "+path(p)+".",()=>{
        db.places.push(p);record("Nueva ubicación",p,"",path(p));
        return fn?"Lugar creado. "+fn(p):"Lugar creado. Exporta el Excel al terminar.";
      });
    }
    return homes.length>1?resolve(homes.map(h=>({label:h,value:h})),build):build(homes[0]||"Casa");
  }
  function save(rows,p,after){
    const names=new Set(db.items.filter(x=>x.place===p.id).map(x=>key(x.name)));
    const dup=rows.some(x=>{const k=key(x.name);if(names.has(k))return true;names.add(k);return false;});
    const amount=rows.reduce((s,x)=>s+x.qty,0);
    return ask("Añadir "+rows.length+(rows.length===1?" ficha, ":" fichas, ")+amount+(amount===1?" unidad en ":" unidades en ")+path(p)+". "+rows.slice(0,6).map(describe).join(", ")+(rows.length>6?"…":".")+(dup?" Hay nombres repetidos. Se crearán fichas separadas.":""),()=>{
      for(const row of rows){
        const x=fresh(row,p,db.cats.find(c=>c.name==="Otros")?.name||db.cats[0]?.name||"Otros");
        db.items.push(x);record("Alta",x,"",path(p));memory.id=x.id;
      }
      after?.();return "Guardado en la sesión. Exporta el Excel al terminar.";
    });
  }
  function move(x,q){
    return destination(q,p=>{
      if(x.place===p.id)return "Ya figura en ese lugar.";
      const prev=path(place(x.place));
      return ask("Mover la ficha completa de "+describe(x)+" desde "+prev+" hasta "+path(p)+". Estado actual, "+x.state+".",()=>{
        x.place=p.id;x.updated=today();record("Traslado",x,prev,path(p));return "Ubicación actualizada.";
      });
    },true);
  }
  function locate(x){
    return describe(x)+". "+(x.state==="Guardado"?"Está en ":x.state+(x.who?" a "+x.who:"")+". Ubicación habitual, ")+path(place(x.place))+".";
  }
  function send(text,mode){
    const raw=text.trim().replace(/^[¿¡]+|[.?!,]+$/g,"").replace(/^jalm[ ,]+/i,"").trim(),q=norm(raw);
    if(!q)return "No he entendido la orden.";
    if(raw.length>500)return "Prueba con una frase más corta.";
    if(/^(cancelar|cancela|no|no confirmar)$/.test(q)){
      choices=[];pending=choose=null;return "Operación cancelada. No he cambiado el inventario.";
    }
    if(pending){
      if(!/^(si|confirmar|confirmo|si confirmo|aceptar)$/.test(q))return review+" Di confirmar o cancelar.";
      const fn=pending;pending=null;return fn();
    }
    if(choices.length){
      const n=q.replace(/^(la |el )?(opcion |numero )?/,"");
      const i=Number(n)||({primera:1,segunda:2,tercera:3,primero:1,segundo:2,tercero:3}[n])||num[n];
      const found=i&&choices[i-1]?[choices[i-1]]:choices.filter(x=>matches(x.label,n));
      if(found.length!==1)return "Elige un número de la lista o di cancelar.";
      const fn=choose;choices=[];choose=null;return fn(found[0].value);
    }
    if(/^(si|confirmar|confirmo|aceptar)$/.test(q))return "No hay operaciones pendientes.";
    if(/^(borra|elimina|quita|suprime|borrar|eliminar)\b/.test(q))return "La eliminación por voz está desactivada.";
    if(mode==="batch"&&target){
      if(/^(he terminado|terminar|terminado|finalizar|guardar lista|fin)$/.test(q))return batch.length?save(batch,target,()=>{batch=[];}):"La lista está vacía.";
      if(/^(deshacer|deshaz|deshacer ultimo)$/.test(q))return batch.length?"Retirado de la lista, "+describe(batch.pop()):"Lista vacía.";
      if(q==="resumen")return summary()||"Lista vacía.";
      if(/^(donde|busca|mueve|cuantos|cuantas|crea|organiza|que tengo|he prestado)\b/.test(q))return "Estás dictando una lista. Di «he terminado» para revisarla o cambia de modo.";
      const rows=raw.replace(/^(anota|añade|agrega|guarda) /i,"").split(/\s*,\s*|\s+y\s+(?=(?:\d+|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s)/i).map(parseLine);
      if(batch.length+rows.length>500||rows.some(r=>!r))return "Revisa las cantidades y nombres. Máximo 500 fichas por lote.";
      batch.push(...rows);return "En la lista, "+rows.map(describe).join(", ")+".";
    }
    if(mode==="batch")return destination(raw.replace(/^(voy a organizar|organizar|organiza|inventariar|ubicaci[oó]n) /i,""),p=>{target=p;return "Lugar elegido, "+path(p)+". Dicta los objetos y di «he terminado» para revisar.";},true);
    let m;
    if((m=raw.match(/^crea(?:r)? (?:un lugar llamado |(?:la )?ubicaci[oó]n )?(.+)$/i))){
      const series=m[1].match(/^(\S+) (cajones|baldas|estantes) (?:en|del?) (.+)$/i);
      if(!series)return newPlace(m[1]);
      const n=Number(series[1])||num[norm(series[1])];
      if(!Number.isInteger(n)||n<1||n>50)return "Indica entre uno y cincuenta huecos.";
      const field=({cajones:"Cajón",baldas:"Balda",estantes:"Estante"})[norm(series[2])];
      const bases=new Map();
      for(const p of db.places)if(matches([p.home,p.room,p.unit].join(" "),series[3])){
        const base={home:p.home,room:p.room,unit:p.unit||""};
        bases.set(path(base),base);
      }
      if(!bases.size)return "Crea primero el mueble o la habitación.";
      return resolve([...bases].map(([label,value])=>({label,value})),base=>{
        const places=Array.from({length:n},(_,i)=>({...base,level:field+" "+(i+1),id:uid("U"),box:"",color:"",notes:""}));
        if(places.some(p=>db.places.some(r=>key(path(r))===key(path(p)))))return "Ya existe alguno de esos huecos. No he creado ninguno.";
        return ask("Crear "+n+" "+series[2]+" en "+path(base)+".",()=>{for(const p of places){db.places.push(p);record("Nueva ubicación",p,"",path(p));}return "Lugares creados.";});
      });
    }
    if((m=raw.match(/^(?:qu[eé] (?:hay|tengo|guardo)|contenido) (?:en|del?|dentro de) (.+)$/i))){
      const rows=db.items.filter(x=>matches(path(place(x.place)),m[1]));
      return rows.length?rows.length+" fichas vinculadas. "+rows.slice(0,15).map(x=>describe(x)+(x.state==="Guardado"?"":" ("+x.state+")")).join(", ")+(rows.length>15?" y más.":""):"No encuentro fichas en ese lugar.";
    }
    if((m=raw.match(/^cu[aá]nt[ao]s? (.+?)(?: tengo| hay)?$/i))){
      const rows=lookup(strip(m[1]));
      return rows.length?rows.reduce((s,x)=>s+x.qty,0)+" unidades. "+rows.slice(0,6).map(locate).join(" "):"No hay coincidencias.";
    }
    if((m=raw.match(/^(?:le he prestado|he prestado|presta) (.+) a (.+)$/i)))return item(m[1],x=>{
      if(x.state==="Prestado"||m[2].length>250)return "Revisa el préstamo en la ficha.";
      return ask("Prestar "+describe(x)+" a "+m[2]+".",()=>{x.state="Prestado";x.who=m[2];x.updated=x.since=today();record("Préstamo",x,path(place(x.place)),x.who);return "Préstamo registrado.";});
    });
    if((m=raw.match(/^he cambiado (.+?) (?:del|desde) (.+?) (?:al|a) (.+)$/i)))return item(m[1],x=>matches(path(place(x.place)),m[2])?move(x,m[3]):"La ubicación de origen no coincide. "+locate(x));
    if((m=raw.match(/^(?:mu[eé]velo|mu[eé]vela|trasl[aá]dalo|trasl[aá]dala|ponlo|ponla) (?:a|al|en) (.+)$/i)))return item("",x=>move(x,m[1]));
    if((m=raw.match(/^(mueve|traslada|guarda|a[nñ]ade|agrega|registra|pon|mete|he dejado) (.+?) (?:en|al|a) (.+)$/i))){
      const name=strip(m[2]);
      if(/^(mueve|traslada)$/i.test(m[1])||(/^(guarda|pon|mete|he dejado)$/i.test(m[1])&&lookup(name).length))return item(name,x=>move(x,m[3]));
      if(!db.cats.length)return "Crea antes una categoría desde Gestión.";
      const row=parseLine(name);
      return row?destination(m[3],p=>save([row],p),true):"Revisa el nombre y la cantidad.";
    }
    if(/^(mueve|guarda|anade|presta|traslada|pon|mete|muevelo|muevela)\b/.test(q))return "Indica el objeto y el destino. Por ejemplo, guarda una linterna en el trastero.";
    const name=raw.replace(/^(?:(?:dime |sabes )?d[oó]nde (?:est[aá]n?|tengo|guard[eé])|busca|encuentra|necesito encontrar) /i,"");
    return item(name,locate);
  }
  return {send,get pending(){return !!pending;},get options(){return choices.map(c=>c.label);},get batch(){return batch;},get target(){return target;},
    start(p){target=p;},reset(){choices=[];choose=pending=target=null;batch=[];}};
}
