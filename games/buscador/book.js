import {ExcelJS} from "./vendor.js";

export const states=["Guardado","En uso","Prestado","Pendiente","Perdido"];
export const empty=()=>({version:1,rev:0,stamp:"",items:[],places:[],cats:["Hogar","Herramientas","Electrónica","Decoración","Navidad","Fiesta","Ropa","Documentos","Otros"].map(name=>({name})),log:[],photos:{}});
export const norm=v=>String(v??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
export const uid=prefix=>prefix+"-"+Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>n.toString(16).padStart(2,"0")).join("").toUpperCase();
export const path=p=>[p.home,p.room,p.unit,p.level,p.box,p.color].filter(Boolean).join(" › ");
export const today=()=>new Date().toISOString().slice(0,10);
export const maxBytes=20*1024*1024;
const schema=[
 ["OBJETOS","items","Una fila por objeto y ubicación. Deja el ID vacío en filas nuevas. Usa el ID de UBICACIONES en la columna D.",
 "id:ID:19|name:Objeto:28|qty:Cantidad:13|place:Ubicación ID:19|cat:Categoría:20|state:Estado:17|tags:Etiquetas:30|alias:Otros nombres:28|notes:Notas:38|fav:Favorito:12|who:Prestado a:21|since:Desde:16|brand:Referencia:20|created:Alta:16|updated:Modificado:16|checked:Comprobado:16"],
 ["UBICACIONES","places","Empieza aquí. Asigna un código único como U-001 a cada caja o espacio. No cambies códigos que ya estén en uso.",
 "id:ID:19|home:Inmueble:23|room:Estancia:22|unit:Mueble:26|level:Nivel:19|box:Contenedor:26|color:Color:17|notes:Notas:36|emoji:Emoji:12|accent:Tono:15"],
 ["CATEGORIAS","cats","Cada fila define una categoría. Si la escribes directamente en OBJETOS, la aplicación también la incorporará.",
 "name:Categoría:32"],
 ["MOVIMIENTOS","log","Registro de cambios realizados desde la web. Las ediciones manuales en Excel no generan entradas automáticas.",
 "date:Fecha:25|action:Acción:25|id:ID:19|name:Nombre:28|from:Origen:44|to:Destino:44|qty:Cantidad:13"],
 ["FOTOS","images","Datos de las imágenes comprimidas. No edites estas filas ni insertes fotos manualmente.",
 "id:ID:19|part:Parte:13|data:Imagen JPEG (datos):55"]
].map(([name,key,info,columns])=>({name,key,info,cols:columns.split("|").map(c=>c.split(":"))}));
const text=(cell)=>{
  const v=cell.value;
  if(v==null)return "";
  if(v instanceof Date)return v.toISOString().slice(0,10);
  if(v.richText)return v.richText.map(t=>t.text).join("").trim();
  if(typeof v==="object")throw Error("Usa texto o números sin fórmulas en "+cell.worksheet.name+" "+cell.address);
  return String(v).trim();
};
function requireValue(test,msg){if(!test)throw Error(msg);}
export function validate(db){
  const ids=new Set(),places=new Set(),categories=new Map();
  for(const [key,prefix] of [["places","U"],["items","O"]]){
    db[key].forEach((r,i)=>{
      const at=(key==="places"?"Ubicación ":"Objeto ")+(r.name||r.id||i+1);
      if(!r.id){r.id=uid(prefix);db.generated=true;}
      requireValue(/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(r.id),at+" · ID incorrecto. Usa letras sin acento, números o guiones.");
      requireValue(!ids.has(r.id.toUpperCase()),"ID duplicado · "+r.id);
      ids.add(r.id.toUpperCase());
      if(key==="places"){
        requireValue(r.home && r.room,at+" · Faltan inmueble o estancia.");
        requireValue(!r.accent||/^#[0-9a-f]{6}$/i.test(r.accent),at+" · Tono inválido. Usa un código como #46CFE0 o deja la celda vacía.");
        requireValue(!r.emoji||r.emoji.length<=24,at+" · Usa un emoji corto.");
        places.add(r.id);
      }else{
        requireValue(r.name && places.has(r.place),at+" · Falta el nombre o la ubicación "+r.place+" no existe.");
        r.qty=Number(r.qty===""?1:r.qty);
        requireValue(Number.isSafeInteger(r.qty)&&r.qty>0&&r.qty<=999999999,at+" · Cantidad inválida.");
        r.state=states.find(s=>norm(s)===norm(r.state||"Guardado"));
        requireValue(r.state,at+" · Estado desconocido.");
        requireValue(r.state!=="Prestado"||r.who,at+" · Indica a quién se ha prestado.");
        const f=norm(r.fav);
        requireValue(["si","1","true","x","no","0","false","","verdadero","falso"].includes(f),at+" · Usa Sí o No en Favorito.");
        r.fav=["si","1","true","x","verdadero"].includes(f)?"Sí":"No";
        r.created ||= today();r.updated ||= r.created;
      }
    });
  }
  for(const c of db.cats){
    requireValue(norm(c.name)&&!categories.has(norm(c.name)),"Categoría vacía o repetida · "+c.name);
    categories.set(norm(c.name),c.name);
  }
  if(!db.cats.length){db.cats.push({name:"Otros"});categories.set("otros","Otros");}
  for(const item of db.items){
    const key=norm(item.cat||"Otros");requireValue(key,"Categoría sin letras ni números.");
    if(!categories.has(key)){const name=item.cat||"Otros";db.cats.push({name});categories.set(key,name);}
    item.cat=categories.get(key);
  }
  for(const [id,value] of Object.entries(db.photos)){
    requireValue(ids.has(id.toUpperCase()) && [...db.items,...db.places].some(r=>r.id===id),"Foto sin ficha · "+id);
    requireValue(value.startsWith("/9j/") && !/[^A-Za-z0-9+/=]/.test(value) && value.length<=1500000,"Foto inválida · "+id);
  }
  return db;
}

export async function readBook(bytes){
  requireValue(bytes.byteLength<=maxBytes,"El archivo supera 20 MB.");
  const wb=new ExcelJS.Workbook();
  try{await wb.xlsx.load(bytes);}catch{throw Error("No se pudo leer el Excel. Selecciona la plantilla .xlsx sin contraseña.");}
  const guide=wb.getWorksheet("GUIA");
  requireValue(guide && text(guide.getCell("A1"))==="INVENTARIO101" && text(guide.getCell("B3"))==="1","Este archivo no es una plantilla INVENTARIO101 compatible.");
  requireValue(wb.worksheets.every(w=>w===guide||schema.some(s=>s.name===w.name)),"El libro contiene hojas adicionales. Usa una copia con las hojas originales.");
  const db=empty();
  db.rev=Number(text(guide.getCell("B4")));
  requireValue(Number.isSafeInteger(db.rev)&&db.rev>=0,"Revisión incorrecta.");
  db.stamp=text(guide.getCell("B5"));
  for(const {name,key,cols} of schema){
    const sheet=wb.getWorksheet(name);
    requireValue(sheet,"Falta la hoja "+name);
    requireValue(sheet.rowCount<50000 && sheet.columnCount<100,"Demasiadas filas o columnas en "+name);
    const header=sheet.getRow(4);
    const fields=cols.filter(([k,label])=>!(k==="emoji"||k==="accent")||header.values.some(v=>norm(v)===norm(label)));
    const pos=fields.map(([,label])=>header.values.findIndex(v=>typeof v==="string" && norm(v)===norm(label)));
    requireValue(pos.every(i=>i>0)&&new Set(pos).size===fields.length,"Revisa los encabezados de "+name+" en la fila 4.");
    const rows=[];
    sheet.eachRow((row,i)=>{
      if(i<4)return;
      row.eachCell((cell,j)=>requireValue(pos.includes(j)||!text(cell),"Columna adicional en "+name+" "+cell.address));
      if(i===4)return;
      const r=Object.fromEntries(fields.map(([k],j)=>[k,text(row.getCell(pos[j]))]));
      if(Object.values(r).some(Boolean))rows.push(r);
    });
    db[key]=rows;
  }
  db.photos=Object.create(null);
  for(const {id,part,data} of db.images.sort((a,b)=>a.part-b.part)){
    requireValue(+part===Math.ceil((db.photos[id]||"").length/24000)+1 && data,"Foto incompleta · "+id);
    db.photos[id]=(db.photos[id]||"")+data;
  }
  delete db.images;
  return validate(db);
}

function style(cell,bg,fg,size=11,bold=false){
  cell.font={name:"Calibri",size,bold,color:{argb:"FF"+fg}};
  cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF"+bg}};
  cell.alignment={vertical:"middle",indent:1,wrapText:true};
}
export async function writeBook(db){
  const wb=new ExcelJS.Workbook();
  wb.creator="Inventario 101";
  const guide=wb.addWorksheet("GUIA",{views:[{showGridLines:false}],properties:{tabColor:{argb:"FF0DA896"}}});
  guide.columns=[{width:26},{width:28},{width:28},{width:28}];
  function stripe(n,txt,bg,fg,size=12){
    guide.mergeCells("A"+n+":D"+n);const cell=guide.getCell("A"+n);cell.value=txt;
    style(cell,bg,fg,size,true);guide.getRow(n).height=36;
  }
  stripe(1,"INVENTARIO101","101C32","72F2D9",21);
  stripe(2,"01   /   GUÍA DE USO      •      Un libro compartido para todos tus espacios","16465B","FFFFFF");
  const line=(n,a,b)=>{
    guide.mergeCells("B"+n+":D"+n);
    const row=guide.getRow(n);row.height=n>6?43:25;
    row.getCell(1).value=a;row.getCell(2).value=b;
    style(row.getCell(1),"DDF6F0","0D5753",11,true);style(row.getCell(2),n%2?"F1F6FA":"FAFCFE","162A45");
  };
  line(3,"Formato",1);line(4,"Revisión web",db.rev);line(5,"Exportación UTC",db.stamp||"Plantilla inicial");
  stripe(6,"02   /   CARGA MANUAL EN EXCEL O DRIVE","101C32","72F2D9");
  [
    ["1   Ubicaciones","En UBICACIONES, desde la fila 5, escribe un código único, el inmueble y la estancia. Ejemplo → U-001, Casa, Trastero, Estantería, 2, Caja, Morada."],
    ["2   Objetos","En OBJETOS rellena desde la fila 5. Ejemplo → deja A vacía, B Alfombra cocina, C 1, D U-001. Repite el nombre en otra fila si está en otra ubicación."],
    ["3   Búsquedas","Añade etiquetas y otros nombres separados por comas. Usa Sí o No en Favorito. Para préstamos, completa Estado, Prestado a y Desde."],
    ["4   Códigos","La web completa ID vacíos al exportar. No cambies los identificadores existentes. Cada fila nueva necesita su propio ID o una celda vacía."],
    ["5   Conservación","Mantén las hojas y la fila 4. Usa solo valores, sin fórmulas. La web vuelve a generar las hojas y el formato. No añadas imágenes ni columnas por tu cuenta."],
    ["6   Compartir","Usa la última versión de Drive, por turnos. Guarda el archivo en formato Excel y espera a que se sincronice. La revisión web no detecta por sí sola cambios manuales."],
    ["7   Privacidad","El Excel y las copias descargadas contienen datos sin cifrar. No los publiques en GitHub. Las fotos se consultan desde la aplicación."],
    ["8   Al terminar","Exporta antes de salir. Comprueba el archivo descargado y conserva la versión anterior hasta confirmar que los datos son correctos."]
  ].forEach(([a,b],i)=>line(7+i,a,b));
  const images=[];
  for(const [id,b64] of Object.entries(db.photos)){
    for(let i=0;i<b64.length;i+=24000)images.push({id,part:i/24000+1,data:b64.slice(i,i+24000)});
  }
  for(const [idx,{name,key,info,cols}] of schema.entries()){
    const color=["006D72","42459C","954918","365375","325752"][idx];
    const sheet=wb.addWorksheet(name,{views:[{state:"frozen",ySplit:4,xSplit:0,showGridLines:false}],properties:{tabColor:{argb:"FF"+color}}});
    const rows=key==="images"?images:db[key];
    cols.forEach(([k,label,width],j)=>{sheet.getColumn(j+1).width=Number(width);});
    if(cols.length===1)sheet.getColumn(1).width=90;
    for(const n of [1,2]){
      if(cols.length>1)sheet.mergeCells(n,1,n,Math.min(cols.length,6));
      const cell=sheet.getCell(n,1);
      cell.value=n===1?"0"+(idx+1)+"    /    "+name:info;
      style(cell,n===1?"101C32":"E4EEF4",n===1?"FFFFFF":"254159",n===1?17:11,n===1);
      sheet.getRow(n).height=n===1?34:38;
    }
    sheet.getRow(3).height=6;sheet.getRow(4).height=30;
    cols.forEach(([,title],j)=>{const c=sheet.getCell(4,j+1);c.value=title;style(c,color,"FFFFFF",11,true);});
    for(let i=0;i<Math.max(rows.length,25);i++){
      const row=sheet.getRow(i+5);row.height=key==="images"?18:30;
      cols.forEach(([k],j)=>{
        const c=row.getCell(j+1),v=rows[i]?.[k];
        if(v!=null && v!=="")c.value=k==="qty"?Number(v):v;
        style(c,i%2?"ECF3F8":"F9FBFD",j===0?"10645E":"1B304C",11,k==="name");
        if(k==="data")c.alignment={wrapText:false};
        if(["id","place","brand"].includes(k))c.numFmt="@";
      });
    }
    sheet.autoFilter={from:{row:4,column:1},to:{row:Math.max(rows.length+4,1004),column:cols.length}};
    if(key==="items"){
      for(const [range,formula] of [["F5:F5000",states.join(",")],["J5:J5000","Sí,No"]])
        sheet.dataValidations.add(range,{type:"list",allowBlank:true,formulae:['"'+formula+'"'],showErrorMessage:true,error:"Elige un valor de la lista."});
      sheet.dataValidations.add("C5:C5000",{type:"whole",operator:"greaterThan",formulae:[0],allowBlank:true,showErrorMessage:true,error:"Escribe una cantidad positiva."});
    }
    if(key==="images")sheet.state="hidden";
  }
  const bytes=await wb.xlsx.writeBuffer();
  requireValue(bytes.byteLength<=maxBytes,"Más de 20 MB. Reduce las fotos antes de exportar.");
  return bytes;
}




