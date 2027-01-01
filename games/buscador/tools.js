import {norm} from "./book.js";
import {qr,scanQR} from "./vendor.js";
const words=s=>norm(s).split(" ").filter(t=>t&&!["en","para","el","la","los","las","del","de","un","una","y"].includes(t));
const singular=w=>w.length>4?w.replace(/ces$/,"z").replace(/([lrnd])es$/,"$1").replace(/s$/,""):w;
function typo(a,b){
  if(Math.abs(a.length-b.length)>1 || Math.min(a.length,b.length)<4)return false;
  if(a.length>b.length)return typo(b,a);
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  return a.length===b.length?a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)):a.slice(i)===b.slice(i+1);
}
export function rank(item,query,mode,location){
  const q=norm(query),n=norm(item.name);
  if(!q)return 1;
  if(n===q)return 100;
  if(mode==="exact")return 0;
  if(n.includes(q))return 90;
  const tokens=words(q).map(singular);
  if(!tokens.length)return 0;
  const names=words(n).map(singular);
  const related=names.concat(words([item.alias,item.tags,item.cat,item.brand,item.id].join(" ")).map(singular));
  if(tokens.every(x=>names.includes(x)))return 85;
  if(tokens.every(x=>related.some(y=>y.startsWith(x))))return 70;
  if(mode==="related")return 0;
  if(tokens.every(x=>related.some(y=>typo(x,y)||x===y)))return 50;
  const all=related.concat(words([location,item.notes,item.who,item.state].join(" ")).map(singular));
  return tokens.every(x=>all.some(y=>y.startsWith(x)))?30:0;
}
export function download(data,name,type){
  const url=URL.createObjectURL(new Blob([data],{type}));
  const link=document.createElement("a");
  link.download=name;link.href=url;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
export function code(id){
  const q=qr(0,"M");q.addData(id);q.make();
  return q.createDataURL(8,32);
}
async function pixels(file,limit){
  if(!/^image\/(png|jpeg|webp|gif|bmp|heic|heif)$/i.test(file.type)||file.size>16000000)
    throw Error("Elige una imagen de menos de 16 MB compatible con tu dispositivo.");
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  return canvas;
}
export async function picture(file){
  const canvas=await pixels(file,720);
  return canvas.toDataURL("image/jpeg",.7).split(",")[1];
}
export async function decode(file){
  const c=await pixels(file,1600);
  return scanQR(c.getContext("2d").getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data;
}
export async function dictate(result,error){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R || !("processLocally" in R.prototype) || !R.available)
    throw Error("Este navegador no admite dictado local. Usa el teclado.");
  if(await R.available({langs:["es-ES"],processLocally:true})!=="available")
    throw Error("Falta el paquete local de español. Usa el teclado.");
  const rec=new R();rec.lang="es-ES";rec.processLocally=true;
  rec.onresult=e=>result(e.results[0][0].transcript);
  rec.onerror=()=>error("No se pudo reconocer la voz en el dispositivo.");
  return rec;
}
