// El historial se lee en orden de guardado. No se altera ni se duplica.
export const labels=new Map(Object.entries({
  taboo:"TABOO", bomb:"LA BOMBA", impostor:"IMPOSTOR",
  single:"Por turnos", speed:"Contrarreloj", teams:"Equipos",
  rounds:"Rondas", lives:"Supervivencia", topics:"Categorías", initials:"Iniciales", letters:"Letras",
  mix:"Mixto", fast:"Exprés", normal:"Normal", long:"Larga", fixed:"Fijo", change:"Por pase", multiple:"2 o 3 por pase",
  classic:"Clásico", hidden:"Infiltrado", dual:"Doble amenaza", place:"Interrogatorio",
  hint:"Con pista", chaos:"Caos", spy:"Impostor", other:"Infiltrado", civil:"Civil",
  win:"Victoria", draw:"Empate", loss:"Derrota"
}));
export const label=key=>labels.get(key)||"—";
export const pct=(n,total)=>total?(100*n/total).toLocaleString("es-ES",{maximumFractionDigits:1})+" %":"—";
export const avg=(n,total)=>total?(n/total).toLocaleString("es-ES",{maximumFractionDigits:2}):"—";
export const sum=(rows,key)=>rows.reduce((n,{r})=>n+(Number.isFinite(r[key])?r[key]:0),0);
export const byGame=(rows,g)=>g?rows.filter(x=>x.match.gameId===g):rows;

export function indexResults(records){
  const index=new Map();
  for(const match of records){
    if(!Array.isArray(match?.results))continue;
    const ids=new Set();
    for(const r of match.results){
      if(typeof r?.id!=="string" || ids.has(r.id) || !["win","draw","loss"].includes(r.outcome))continue;
      ids.add(r.id);
      if(!index.has(r.id))index.set(r.id,[]);
      index.get(r.id).push({match,r});
    }
  }
  return index;
}

export function totals(rows){
  let wins=0,draws=0,run=0,best=0;
  for(const {r} of rows){
    if(r.outcome==="draw")draws++;
    if(r.outcome==="win"){
      wins++;
      best=Math.max(best,++run);
    }else run=0;
  }
  return {played:rows.length,wins,draws,losses:rows.length-wins-draws,run,best,
    rate:pct(wins,rows.length),points:sum(rows,"points")};
}
export function settings(m){
  if(m.gameId==="taboo")return [label(m.mode),m.duration+" s",m.mode==="speed"?null:m.rounds+" R"].filter(Boolean).join(" · ");
  if(m.gameId==="bomb")return [label(m.mode),m.mode==="lives"?m.lives+" ♥":m.rounds+" R",label(m.deck),label(m.pace),label(m.flow||"fixed"),m.results?.length+" J"].join(" · ");
  return label(m.mode);
}
export function personalBests(rows){
  const best=new Map();
  for(const {match,r} of rows){
    if(!Number.isFinite(r.points))continue;
    const key=settings(match);
    const prev=best.get(key);
    if(!prev || r.points>prev.points)best.set(key,{key,points:r.points,date:match.createdAt});
  }
  return [...best.values()].reverse();
}
export function breakdown(game,rows){
  const n=rows.length;
  const total=k=>sum(rows,k);
  if(game==="taboo"){
    const cards=total("hits")+total("skips")+total("faults");
    return [["Aciertos",total("hits")],["Prohibidas",total("faults")],["Pases",total("skips")],
      ["Tarjetas marcadas",cards],["Acierto sobre marcadas",pct(total("hits"),cards)],["Aciertos / partida",avg(total("hits"),n)]];
  }
  if(game==="bomb"){
    const survived=total("points"),exploded=total("explosions");
    return [["Pases",total("passes")],["Explosiones",exploded],["Rondas superadas",survived],
      ["Supervivencia",pct(survived,survived+exploded)],["Pases / partida",avg(total("passes"),n)],["Sin explosión",rows.filter(x=>x.r.explosions===0).length]];
  }
  if(game==="impostor")return [
    ["Votos acertados",total("correct")+" / "+total("votes")],["Precisión de voto",pct(total("correct"),total("votes"))],
    ["Votos recibidos",total("received")],["Expulsiones",rows.filter(x=>x.r.alive===false).length],
    ["Palabras adivinadas",total("guessed")],["Rondas superadas",total("survived")]];
  return [];
}
