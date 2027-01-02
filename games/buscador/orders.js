import {norm,uid,path,today} from "./book.js";
const num={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,veinte:20};
const strip=s=>s.trim().replace(/^(?:el|las?|los|al|del|de|en)\s+/i,"").replace(/^(?:el|las?|los)\s+/i,"");
function key(s){
  const words=norm(s).replace(/\b(?:mesita de noche|mesa de noche|mesita)\b/g,"mesilla").replace(/\b(?:mando a distancia|control remoto)\b/g,"mando").replace(/\b(?:refrigerador|nevera)\b/g,"frigorifico").replace(/\b(?:estantes?|repisas?)\b/g,"balda").replace(/\b(?:telefono movil|telefono|celular)\b/g,"movil").replace(/\b(?:ordenador portatil|laptop)\b/g,"portatil").replace(/\b(?:cuarto de bano|aseo)\b/g,"bano").replace(/\bsala de estar\b/g,"salon").replace(/\bmesita de noche\b/g,"mesilla").replace(/\baseo\b/g,"bano").replace(/\bcuarto de\b/g,"habitacion").replace(/\bnevera\b/g,"frigorifico").split(" ");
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
function noun(raw){
  const name=String(raw||"").trim();
  if(!name)return "";
  const lower=name[0].toLocaleLowerCase("es")+name.slice(1);
  if(/^(el|la|las|los|mi|tu) /i.test(lower))return lower;
  const first=norm(lower).split(" ")[0];
  const plural=first.endsWith("s")&&!["paraguas","alicates","sacacorchos","quitagrapas","tijeras"].includes(first)||/^(alicates|tijeras)$/.test(first);
  const female=/^(habitacion|television|sal|luz|tablet|pared|flor|llave|habitaciones|luces|llaves|bicis?|mano|manos|neveras?|balda|pilas?)$/.test(first)||(/as?$/.test(first)&&! /^(sofas?|mapas?|problemas?|sistemas?|dias?)$/.test(first));
  return (plural?(female?"las ":"los "):(female?"la ":"el "))+lower;
}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const sayName=x=>x.name.replace(/^(alfombra|toalla|manta|mesa|llave) (cocina|baño|salón|dormitorio|trastero)$/i,"$1 de $2").replace(/ de cocina$/i," de la cocina").replace(/ de (salón|trastero|dormitorio|baño)$/i," del $1");
const label=x=>x.qty===1?noun(sayName(x)):x.qty+" "+sayName(x).replace(/^(las?|el|los) /i,"").toLowerCase();
function where(p,db){
  const base=noun(p.room.replace(/^habitación (?!de |principal|grande|pequeña)([A-ZÁÉÍÓÚÑ].*)$/i,(s,n)=>/^[A-ZÁÉÍÓÚÑ]/.test(n)?"Habitación de "+n:s));
  const parts=[base];
  if(p.unit)parts.push(noun(p.unit));
  if(p.level){
    const level=p.level.replace(/^(cajón|balda|estante) ([1-5])$/i,(_,type,n)=>{
      const adj=(type.toLowerCase()==="balda"?["primera","segunda","tercera","cuarta","quinta"]:["primer","segundo","tercer","cuarto","quinto"])[Number(n)-1];
      return adj+" "+type.toLowerCase();
    });
    parts.push(noun(level));
  }
  if(p.box)parts.push(noun([p.box,p.color].filter(Boolean).join(" ")));
  else if(p.color)parts.push("zona de color "+p.color);
  const home=db.places.some(other=>other.home!==p.home)||norm(p.home)!=="casa"?" ("+p.home+")":"";
  const unit=parts.slice(1).reverse().join(" de ").replace(/ de el /g," del ");
  return ("en "+base+home+(unit?", "+(p.box?"dentro de ":"en ")+unit:"")).replace(/ de el /g," del ");
}
function enumerate(rows){return new Intl.ListFormat("es",{type:"conjunction"}).format(rows);}


export function orders(db,record,memory){
  let pending=null,choices=[],target=null,batch=[],choose=null,review="";
  const place=id=>db.places.find(p=>p.id===id);
  const summary=()=>batch.map(describe).join(", ");
  function ask(message,fn){pending=fn;review=message;return message+" ¿Confirmas?";}
  function resolve(options,fn){
    if(options.length===1)return fn(options[0].value);
    choices=options;choose=fn;
    const names=options.map(o=>o.value?.name);
    if(names.every(Boolean)&&new Set(names).size===options.length&&options.length<=3){
      const labels=options.map(o=>noun(sayName(o.value)));
      const head=labels[0].split(" ").slice(0,2).join(" ");
      if(labels.length===2&&labels.every(t=>t.startsWith(head+" de")))return "¿Te refieres a "+labels[0]+" o a "+head.split(" ")[0]+labels[1].slice(head.length)+"?";
      return "¿Te refieres a "+new Intl.ListFormat("es",{type:"disjunction"}).format(labels)+"?";
    }
    return "He encontrado "+options.length+" opciones. "+options.slice(0,3).map((o,i)=>(i+1)+". "+o.label).join(". ")+". ¿Cuál eliges?";
  }
  function lookup(q){
    const literal=db.items.filter(x=>norm(x.name)===norm(q));
    if(literal.length)return literal;
    const exact=db.items.filter(x=>key(x.name)===key(q)||x.alias?.split(",").some(a=>key(a)===key(q)));
    return exact.length?exact:db.items.filter(x=>matches([x.name,x.alias,x.tags].join(" "),q));
  }
  function item(q,fn){
    const rows=q?lookup(strip(q)):db.items.filter(x=>x.id===memory.id);
    if(q)memory.id="";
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
      return ask("No tenía ese lugar registrado. Voy a crear "+path(p)+".",()=>{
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
    const proposal="Voy a guardar "+enumerate(rows.slice(0,6).map(label))+(rows.length>6?" y otros "+(rows.length-6)+" registros":"")+" "+where(p,db)+"."+(rows.length>1?" Son "+amount+" unidades en total.":"");
    return ask(proposal+(dup?" Hay nombres repetidos. Los guardaré por separado.":""),()=>{
      for(const row of rows){
        const x=fresh(row,p,db.cats.find(c=>c.name==="Otros")?.name||db.cats[0]?.name||"Otros");
        db.items.push(x);record("Alta",x,"",path(p));memory.id=x.id;
      }
      after?.();return "Ya lo he apuntado. Acuérdate de exportar el Excel cuando acabes.";
    });
  }
  function move(x,q){
    return destination(q,p=>{
      if(x.place===p.id)return "Ya lo tenías apuntado ahí, "+where(p,db)+".";
      const prev=path(place(x.place));
      return ask("Voy a dejar "+label(x)+" "+where(p,db)+"."+(x.state==="Guardado"?"":" Mantendré el estado «"+x.state+"»."),()=>{
        x.place=p.id;x.updated=today();record("Traslado",x,prev,path(p));return vary("moved","Listo, ya he actualizado el sitio.","Hecho. Ya tienes el cambio anotado.","De acuerdo. Lo encontrarás "+where(p,db)+".");
      });
    },true);
  }
  const counters=new Map();
  function vary(tag,...texts){
    const i=counters.get(tag)||0;counters.set(tag,i+1);return texts[i%texts.length];
  }
  let rotation=0;
  function locate(x){
    const p=place(x.place),loc=where(p,db);
    const plural=x.qty>1||/^(las|los) /.test(label(x));
    if(x.state==="Prestado")return "Según lo que apuntaste, "+x.who+" tiene "+label(x)+". Su sitio habitual está "+loc+".";
    if(x.state==="Perdido")return "Marcaste "+label(x)+" como perdido. El último lugar que tengo anotado es "+path(p)+".";
    if(x.state!=="Guardado")return cap(label(x))+" aparece como «"+x.state+"». Normalmente se guarda "+loc+".";
    if(memory.style==="brief")return cap(loc)+".";
    if(memory.style==="formal")return "Ubicación registrada para «"+x.name+"» — "+path(p)+". Cantidad registrada, "+x.qty+".";
    if(x.qty>1)return vary("multi","Tienes "+label(x)+" "+loc+".","He encontrado "+label(x)+" "+loc+".","Según el inventario, tienes "+label(x)+" "+loc+".");
    const subject=cap(label(x)),verb=plural?" están ":" está ";
    if(norm(subject).endsWith(" "+norm(p.room))&&norm(subject)!==norm(p.room))return (plural?"Están ":"Está ")+loc+".";
    const options=[subject+verb+loc+".","Tienes "+label(x)+" "+loc+".","Según lo que apuntaste, "+label(x)+verb+loc+"."];
    return options[rotation++%options.length];
  }

  // Solo se conserva el último cambio confirmado en el asistente abierto.
  let undo=null;
  function commit(fn){
    if(fn===restore)return restore();
    const before=db.items.map(x=>({...x})),places=db.places.length,log=db.log.length;
    const message=review,result=fn();
    if(log!==db.log.length){
      const changed=before.filter((x,i)=>Object.keys(db.items[i]).some(k=>db.items[i][k]!==x[k]));
      undo={changed,count:before.length,places,message,log:db.log.length};
    }
    return result;
  }
  function restore(){
    if(!undo||db.log.length!==undo.log)return "El inventario ha cambiado. Revisa la ficha.";
    const prev=undo;undo=null;
    for(const row of prev.changed){
      const i=db.items.findIndex(x=>x.id===row.id);
      db.items[i]=row; record("Deshacer",row,"",path(place(row.place)));
    }
    for(const x of db.items.splice(prev.count))record("Deshacer alta",x,path(place(x.place)),"");
    for(const p of db.places.splice(prev.places))record("Deshacer lugar",p,path(p),"");
    memory.id=prev.changed[0]?.id||"";
    return "He deshecho el último cambio. Exporta el Excel cuando acabes.";
  }
  function suggest(q){
    const a=norm(strip(q));
    if(a.length<4||a.length>80)return "";
    function near(b){
      if(Math.abs(b.length-a.length)>1)return false;
      let i=0;while(i<a.length&&a[i]===b[i])i++;
      if(a.length!==b.length)return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
      return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
    }
    const names=[...new Set(db.items.filter(x=>near(norm(x.name))).map(x=>x.name))].slice(0,3);
    return names.length?"¿Buscabas "+new Intl.ListFormat("es",{type:"disjunction"}).format(names)+"? Dime el nombre completo.":"";
  }
  function count(x){
    const amount=x.qty+(x.qty===1?" unidad":" unidades");
    return vary("count","Tienes "+amount+" en la ficha de «"+x.name+"».","En «"+x.name+"» "+(x.qty===1?"figura ":"figuran ")+amount+".","Según la ficha de «"+x.name+"», "+(x.qty===1?"queda ":"quedan ")+amount+".");
  }
  function send(text,mode){
    if(!pending&&!choices.length&&mode!=="batch"&&Date.now()>memory.until)memory.id="";
    const reply=interpret(text,mode);
    if(memory.id)memory.until=Date.now()+60000;
    return reply;
  }
  function interpret(text,mode){
    let raw=text.trim().replace(/^[¿¡]+|[.?!,]+$/g,"").replace(/^(?:hola[ ,]+|oye[ ,]+)?jalm[ ,]+/i,"").replace(/^(?:oye|por favor)[ ,]+/i,"").replace(/^[¿¡]+/,"").replace(/[, ]+por favor$/i,"").trim(),q=norm(raw);
    if(!q)return "No he entendido la orden.";
    if(mode!=="batch"&&!pending&&!choices.length){
      raw=raw.replace(/^(?:puedes |podrías |podrias |me puedes |me podrías )?(?:ayudarme a |me ayudas a )?(?:encontrar|buscar|localizar) /i,"busca ").replace(/^(?:cambia de sitio|cambia de lugar|lleva|coloca|reubica) /i,"mueve ").replace(/^(?:apunta|incorpora|agrega|anota) /i,"añade ").replace(/^(?:dime |sabes )?cu([áa])nt([ao]s?) (.+) (?:me quedan?|nos quedan?|tenemos)$/i,"cu$1nt$2 $3 tengo");
      q=norm(raw);
    }
    if(raw.length>500)return "Prueba con una frase más corta.";
    if(/^(cancelar|cancela|no|no confirmar)$/.test(q)){
      choices=[];pending=choose=null;return vary("cancel","De acuerdo, lo dejamos como estaba.","Entendido, he cancelado el cambio.","Vale, no voy a cambiar nada.");
    }
    if(pending){
      if(!/^(si|confirma|confirmar|confirmo|si confirmo|aceptar|adelante|hazlo)$/.test(q))return review+" Di confirmar o cancelar.";
      const fn=pending;pending=null;return commit(fn);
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
    if(mode!=="batch"){
      if(/^(deshacer|deshaz lo ultimo|deshacer ultimo cambio|deshaz el ultimo cambio|me he equivocado deshaz lo ultimo)$/.test(q))
        return undo?ask("Voy a deshacer el último cambio. Esta fue la propuesta original. "+undo.message,restore):"No hay cambios de esta sesión que pueda deshacer.";
      if(/^(que tal|como estas|que tal estas)$/.test(q))return vary("social","Todo en orden. ¿Qué necesitas?","Aquí estoy. ¿Qué buscamos hoy?");
      if(/^(quien eres|como te llamas)$/.test(q))return "Soy JALM. Te ayudo a encontrar y organizar tus cosas.";
      if(/^(hasta luego|adios)$/.test(q))return "¡Hasta luego! Si has hecho cambios, acuérdate de exportar el Excel.";
      if(q==="no encuentro nada")return "Vamos por partes. ¿Qué estás buscando?";
      if(q==="olvida el objeto"){memory.id="";return "De acuerdo. ¿Qué buscamos ahora?";}
      const follow=q.replace(/^y /,"");
      if(/^(cuantos|cuantas)( tengo| me quedan| quedan| hay| son)?$/.test(follow))return item("",count);
      if(/^(donde estan?|donde l[oa]s? tengo|donde estaban?|repitelo|otra vez)$/.test(follow))return item("",locate);
      if(/^(que mas hay (ahi|alli)|que mas tengo (ahi|alli))$/.test(follow))return item("",x=>{
        const all=db.items.filter(v=>v.place===x.place&&v.id!==x.id);
        return all.length?"En ese lugar también figuran "+enumerate(all.slice(0,8).map(describe))+(all.length>8?" y más fichas.":"."):"No hay más fichas en esa ubicación.";
      });
      const amount=follow.match(/^he (gastado|usado|utilizado|consumido|comprado|anadido) (\d+|[a-z]+)(?: mas)?$/);
      if(amount)return item("",x=>{
        const n=Number(amount[2])||num[amount[2]];
        if(!Number.isSafeInteger(n)||n<1)return "Dime la cantidad en cifras.";
        const next=x.qty+(/comprado|anadido/.test(amount[1])?n:-n);
        if(next<1||next>999999999||x.state!=="Guardado")return "No he cambiado nada. La ficha debe estar en estado Guardado y conservar al menos una unidad. Revísala manualmente.";
        return ask("En «"+x.name+"» ("+path(place(x.place))+") pasarías de "+x.qty+" a "+next+".",()=>{
          const old=x.qty;x.qty=next;x.updated=today();record("Cantidad",x,String(old),String(next));
          return "Listo. "+count(x);
        });
      });
      const who=q.match(/^que (?:le )?he (?:dejado|prestado) a (.+)$/);
      if(who){
        memory.id="";
        const rows=db.items.filter(x=>x.state==="Prestado"&&norm(x.who)===who[1]);
        return rows.length?"Le has prestado "+enumerate(rows.slice(0,10).map(describe))+(rows.length>10?" y más objetos.":"."):"No veo préstamos pendientes a ese nombre.";
      }
    }
    if(/^(hola|buenos dias|buenas tardes|buenas noches|hola jalm)$/.test(q))return vary("hi","¡Hola! ¿Qué quieres localizar?","¡Hola! ¿Buscamos algo o vamos a organizar la casa?","Aquí estoy. ¿Qué necesitas?");
    if(/^(gracias|muchas gracias|perfecto gracias)$/.test(q))return vary("thanks","¡De nada!","Un placer.","¡A ti!");
    if(/^(donde esta|donde estaban|donde lo tengo|donde la tengo|repitelo|otra vez)$/.test(q))return item("",locate);
    if(mode!=="batch"){
      if(/^(ayuda|que puedes hacer|como funcionas|que te puedo preguntar)$/.test(q))return "Puedo encontrar objetos, contar unidades y registrar lugares, movimientos y préstamos. Pulsa Guía para ver ejemplos.";
      if(/^(cuantos objetos tengo( en total)?|resumen del inventario|cuantas cosas tengo)$/.test(q))return "Tienes "+db.items.reduce((a,x)=>a+x.qty,0)+" unidades repartidas en "+db.items.length+" fichas. Has registrado "+db.places.length+" ubicaciones.";
      if(/^(que tengo prestado|que he prestado|prestamos pendientes|que cosas he prestado)$/.test(q)){
        const loans=db.items.filter(x=>x.state==="Prestado");
        return loans.length?"Tienes estos préstamos pendientes. "+loans.slice(0,8).map(x=>x.who+" tiene "+label(x)).join(". ")+(loans.length>8?". Hay más en el filtro Prestado.":"."):"No tienes préstamos pendientes.";
      }
      const loan=raw.match(/^a qui[eé]n (?:le )?(?:prest[eé]|he prestado) (.+)$/i);
      if(loan)return item(loan[1],x=>x.state==="Prestado"?"Se lo prestaste a "+x.who+".":"No lo tienes registrado como prestado.");
    }
    if(mode==="batch"&&target){
      if(/^(he terminado|terminar|terminado|finalizar|guardar lista|fin)$/.test(q))return batch.length?save(batch,target,()=>{batch=[];}):"La lista está vacía.";
      if(/^(deshacer|deshaz|deshacer ultimo)$/.test(q))return batch.length?"Retirado de la lista, "+describe(batch.pop()):"Lista vacía.";
      if(q==="resumen")return summary()||"Lista vacía.";
      if(/^(donde|busca|mueve|cuantos|cuantas|crea|organiza|que tengo|he prestado)\b/.test(q))return "Estás dictando una lista. Di «he terminado» para revisarla o cambia de modo.";
      const rows=raw.replace(/^(anota|añade|agrega|guarda) /i,"").split(/\s*,\s*|\s+y\s+(?=(?:\d+|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s)/i).map(parseLine);
      if(batch.length+rows.length>500||rows.some(r=>!r))return "Revisa las cantidades y nombres. Máximo 500 fichas por lote.";
      batch.push(...rows);return vary("batch","He añadido "+enumerate(rows.map(label))+" a la lista.","Apunto "+enumerate(rows.map(label))+".","Y también "+enumerate(rows.map(label))+".");
    }
    if(mode==="batch")return destination(raw.replace(/^(voy a organizar|organizar|organiza|inventariar|ubicaci[oó]n) /i,""),p=>{target=p;return "Vamos a guardar las cosas "+where(p,db)+". Cuando acabes, di «he terminado».";},true);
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
      memory.id="";const rows=db.items.filter(x=>matches(path(place(x.place)),m[1]));
      return rows.length?"Ahí tienes "+enumerate(rows.slice(0,12).map(x=>label(x)+(x.state==="Guardado"?"":" ("+x.state+")")))+(rows.length>12?" y "+(rows.length-12)+" registros más.":"."):"No veo nada guardado ahí. ¿Puede tener otro nombre?";
    }
    if((m=raw.match(/^cu[aá]nt[ao]s? (.+?)(?: tengo| hay)?$/i))){
      memory.id="";const rows=lookup(strip(m[1]));
      if(!rows.length)return "No veo ese objeto en tu inventario. ¿Con qué otro nombre lo guardaste?";
      if(rows.length===1){memory.id=rows[0].id;return rows[0].qty===1?"Solo hay una unidad. "+locate(rows[0]):locate(rows[0]);}
      return "En total tienes "+rows.reduce((s,x)=>s+x.qty,0)+" unidades. "+rows.slice(0,6).map(locate).join(" ");
    }
    if((m=raw.match(/^(?:le he prestado|he prestado|presta) (.+) a (.+)$/i)))return item(m[1],x=>{
      if(x.state==="Prestado"||m[2].length>250)return "Revisa el préstamo en la ficha.";
      return ask("Voy a anotar que le has prestado "+label(x)+" a "+m[2]+".",()=>{x.state="Prestado";x.who=m[2];x.updated=x.since=today();record("Préstamo",x,path(place(x.place)),x.who);return "Ya he apuntado el préstamo a "+x.who+".";});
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
    const name=raw.replace(/^(?:me puedes decir |puedes decirme |sabrías decirme |me dices |podr[ií]as decirme |te acuerdas de |recuerdas |me podr[ií]as decir )/i,"").replace(/^(?:(?:dime |sabes )?d[oó]nde (?:est[aá]n?|tengo|dej[eé]|he dejado|he guardado|guard[eé])|busca|localiza|buscame|búscame|encuentra|necesito encontrar|necesito|no encuentro|estoy buscando) /i,"").replace(/^(?:mi|mis|nuestro|nuestra|nuestros|nuestras) /i,"");
    if(name&&!lookup(strip(name)).length){memory.id="";return suggest(name)||"No lo encuentro. ¿Con qué otro nombre lo guardaste?";}
    return item(name,locate);
  }
  function followUp(text){
    return !!memory.id&&Date.now()<memory.until&&!pending&&!choices.length&&
      /^(?:y )?(?:cuant[ao]s(?: tengo| me quedan| quedan| hay| son)?|donde estan?|donde l[oa]s? tengo|repitelo|que mas (?:hay|tengo) (?:ahi|alli))$/.test(norm(text));
  }
  return {send,followUp,get contextual(){return followUp("cuantas tengo");},get pending(){return !!pending;},get options(){return choices.map(c=>c.label);},get batch(){return batch;},get target(){return target;},
    start(p){target=p;},reset(){choices=[];choose=pending=target=null;batch=[];}};
}
