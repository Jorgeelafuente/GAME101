import {norm,path} from "./book.js";

const canonical=s=>String(s||"").trim().toLocaleLowerCase("es").normalize("NFC").replace(/\s+/g," ");
const order=new Intl.Collator("es",{numeric:true,sensitivity:"base"});
const ranks=["primer","primero","segundo","tercer","tercero","cuarto","quinto","sexto","septimo","octavo","noveno","decimo"];
function compare(a,b){
  const rank=s=>ranks.indexOf(norm(s).split(" ")[0]);
  return rank(a.label)>=0&&rank(b.label)>=0?rank(a.label)-rank(b.label):order.compare(a.label,b.label);
}
const number=(n,s)=>n+" "+s+(n===1?"":"s");

export function explorer({db,button,esc,look,tone,photo}){
  let nodes=[],byPlace=new Map(),cursor=0,compact=false,onlyEmpty=false,limit=24,mode="",source="";
  function start(kind="",id=""){
    nodes=[];byPlace.clear();cursor=0;limit=24;mode=kind;source=id;onlyEmpty=false;
    const counts=new Map();
    for(const x of db.items)counts.set(x.place,(counts.get(x.place)||0)+1);
    function make(parent,field,label,data){
      const n={index:nodes.length,parent,field,label,data,children:new Map(),direct:[],count:0,locations:0};
      nodes.push(n);return n;
    }
    const root=make(null,"","Habitaciones",{});
    for(const p of db.places){
      const count=counts.get(p.id)||0;
      let node=root;
      for(const field of ["room","unit","level","box"]){
        if(!p[field])continue;
        const key=JSON.stringify([field,field==="room"?canonical(p.home):"",canonical(p[field])]);
        if(!node.children.has(key)){
          const data={...node.data,home:p.home,[field]:p[field]};
          node.children.set(key,make(node,field,p[field],data));
        }
        node=node.children.get(key);node.count+=count;node.locations++;
      }
      node.direct.push({p,count});byPlace.set(p.id,node);
    }
    if(id&&kind!=="move")parentOf(id);
  }
  function parentOf(id){
    const n=byPlace.get(id);
    cursor=n?(n.children.size||n.direct.length>1?n.index:n.parent.index):0;
  }
  function action(p){
    return (mode==="pick"?"choose:":mode==="move"?"destination:":"view:")+p.id;
  }
  function card(n,d,subtitle,search=false){
    const p=d?.p||n.direct[0]?.p||n.data;
    const key=d?action(p):"folder:"+n.index;
    const label=search?p.box||p.level||p.unit||p.room:n.label;
    const count=d?d.count:n.count;
    const marker=d&&p.id===source&&mode==="move";
    const icon=p.id&&db.photos[p.id]?photo(db.photos[p.id]):look(p.emoji||search||n.field==="room"?p:{...p,emoji:({unit:"🗄️",level:"📂",box:"📦"})[n.field]});
    return `<button type="button" class="space" style="--stripe:${tone(p)}" data-act="${key}" ${marker?"disabled":""}>
      ${icon}<span><strong>${esc(label)}</strong>${subtitle?`<span class="caption">${esc(subtitle)}</span>`:""}
      <small>${marker?"Origen":count?number(count,"ficha"):"Sin fichas"}${!d&&n.children.size?" · "+number(n.children.size,"zona"):""}</small></span><b>›</b></button>`;
  }
  function html(q=""){
    const node=nodes[cursor],tokens=norm(q).split(" ").filter(Boolean);
    const matches=tokens.length||onlyEmpty;
    let trail="",rows=[];
    if(matches){
      for(const n of nodes)for(const d of n.direct){
        const text=norm(path(d.p));
        const match=tokens.every(t=>/^\d+$/.test(t)?text.split(" ").includes(t):text.includes(t))||norm(d.p.id).includes(norm(q));
        if((!onlyEmpty||!d.count)&&match)rows.push({n,d,route:path(d.p)});
      }
      rows.sort((a,b)=>order.compare(a.route,b.route));
      trail=button("clearfind","← Volver","link")+`<strong>${number(rows.length,"resultado")}</strong>`;
    }else{
      const chain=[];
      for(let x=node;x.parent;x=x.parent)chain.unshift(x);
      trail=button("folder:0","Habitaciones","link")+chain.map(x=>" › "+button("folder:"+x.index,x.label,"link")).join("");
      if(cursor)trail=`<small>${esc(node.data.home)}</small>`+trail;
      if(node.direct.length===1){
        const {p,count}=node.direct[0];
        const label=mode==="pick"?"Seleccionar este lugar":mode==="move"?"Mover aquí":"Ver ficha";
        if(mode!=="move"||source!==p.id)trail+='<div class="own">'+button(action(p),label+" · "+number(count,"ficha"),"link")+'</div>';
      }else for(const d of node.direct)rows.push({n:node,d,route:node.direct.length>1?(d.p.color||d.p.id):mode==="pick"?"Seleccionar este lugar":"Ficha de esta ubicación"});
      for(const n of [...node.children.values()].sort(compare)){
        const d=!n.children.size&&n.direct.length===1?n.direct[0]:null;
        rows.push({n,d,route:[n.field==="room"?n.data.home:"",d?.p.color].filter(Boolean).join(" · ")});
      }
    }
    const tools=`<div class="space-tools">${button("emptyOnly",onlyEmpty?"✓ Sin fichas":"Sin fichas",onlyEmpty?"active":"")}${button("layout",compact?"▦ Tarjetas":"☰ Lista")}</div>`;
    return `${tools}<div class="crumbs">${trail}</div>
      <div class="space-grid ${compact||matches||mode?"dense":""}">${rows.slice(0,limit).map(r=>card(r.n,r.d,r.route,matches)).join("")}</div>
      ${rows.length?"":"<p>No hay lugares que coincidan.</p>"}${rows.length>limit?button("nextSpaces","Ver 24 más","full"):""}`;
  }
  function handle(a,id,input,target){
    if(!["folder","layout","emptyOnly","nextSpaces","clearfind"].includes(a))return false;
    if(a==="folder"||a==="clearfind"){if(a==="folder")cursor=Number(id);input.value="";onlyEmpty=false;}
    if(a==="layout")compact=!compact;
    if(a==="emptyOnly")onlyEmpty=!onlyEmpty;
    limit=a==="nextSpaces"?limit+24:24;
    target.innerHTML=html(input.value);
    if(a!=="nextSpaces"){
      target.scrollTop=0;
      if(a==="folder")target.scrollIntoView({block:"start",behavior:"instant"});
    }
    return true;
  }
  return {start,html,handle,context:()=>({...nodes[cursor]?.data}),source:()=>source,
    search(q){limit=24;return html(q);}};
}
