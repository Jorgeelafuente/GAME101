import {byGame,totals,sum} from "./statistics.js";
export const ranks=[[1,"Novato"],[6,"Aspirante"],[11,"Competidor"],[21,"Experto"],[36,"Maestro"],[51,"Leyenda"]];
export const milestones=[6,11,21,36,51];

export function progress(rows=[]) {
  const {played,wins,draws,best}=totals(rows);
  const xp=played*10+wins*10+draws*5;
  const level=1+Math.floor(xp/100);
  const tier=ranks.reduce((t,[min],i)=>level>=min?i:t,0);
  const spies=byGame(rows,"impostor");
  let clean=0,record=0;
  for(const {r} of byGame(rows,"bomb")){
    // Con los resultados anteriores solo se pueden garantizar rondas de partidas sin explosiones.
    clean=r.explosions===0 && Number.isFinite(r.points)?clean+r.points:0;
    record=Math.max(record,clean);
  }
  const badges=[
    ["★","Primeros pasos","Completa una partida",played,1],
    ["⚡","Invencible","Encadena cinco victorias",best,5],
    ["Aa","Diccionario humano","Acierta 100 palabras en TABOO",sum(byGame(rows,"taboo"),"hits"),100],
    ["✹","A prueba de bombas","Acumula 10 rondas seguidas en partidas sin explosiones propias",record,10],
    ["◈","Maestro del engaño","Gana 10 veces como impostor",totals(spies.filter(x=>x.r.role==="spy")).wins,10],
    ["◎","Detective","Acierta 10 votos en IMPOSTOR",sum(spies,"correct"),10],
    ["◆","Veterano","Termina 100 partidas",played,100],
    ["♛","Leyenda 101","Consigue 101 victorias",wins,101]
  ];
  return {xp,level,tier,rank:ranks[tier][1],badges,earned:badges.filter(x=>x[3]>=x[4]).length};
}

export function rewardsPanel(rows) {
  const {xp,level,tier,rank,badges,earned}=progress(rows);
  const next=milestones[tier];
  return `<section class="club-xp">
    <div class="club-line"><strong>Nivel ${level} · ${rank}</strong><b>${xp} XP</b></div>
    <progress max="100" value="${xp%100}" aria-label="Progreso de nivel"></progress>
    <small>${100-xp%100} XP para el nivel ${level+1}${next?" · Recompensa en nivel "+next:" · Colección completa"}</small>
    <details><summary>Medallas · ${earned} de ${badges.length}</summary>
      <p>10 XP por terminar, más 10 por ganar o 5 por empatar. Cada 100 XP subes de nivel.</p>
      <p>En los niveles 6, 11, 21, 36 y 51 se desbloquean un avatar, un color y un marco. Personalízalos en Jugadores.</p>
      ${badges.map(([icon,title,desc,n,goal])=>`<div class="club-badge ${n>=goal?"earned":""}">
        <b aria-hidden="true">${icon}</b><span><strong>${title}</strong><small>${desc}</small></span>
        <span>${n>=goal?"✓":n+"/"+goal}</span></div>`).join("")}</details>
  </section>`;
}
