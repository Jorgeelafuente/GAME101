import { words } from "./words.js";
export const modes={
 classic:["Clásico","Todos comparten una palabra salvo los impostores, que improvisan."],
 hidden:["Infiltrado","Una minoría recibe otra palabra. Nadie sabe de qué lado está."],
 dual:["Doble amenaza","Civiles, infiltrado e impostor compiten por separado. Mínimo 5."],
 place:["Interrogatorio","El lugar es secreto. Pregunta al siguiente sin nombrarlo."],
 hint:["Con pista","El impostor recibe una pista privada o la categoría."],
 chaos:["Caos","Puede haber varios roles, ninguno o todos sin palabra. Votad Nadie o Todos si lo sospecháis."]
};
export const roles={civil:"Civil",spy:"Impostor",other:"Infiltrado"};
export const categories=[...new Set(words.map(r=>r[0]))];
export const random=a=>a[Math.floor(Math.random()*a.length)];
export function shuffle(items){
  const copy=[...items];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
export function automatic(n){return n<7?1:n<11?2:n<15?3:n<18?4:5;}
export function choose(c, custom, recent){
  let pool=c.mode==="place" ? words.filter(w=>w[0]==="Lugares") :
    c.custom ? custom : words.filter(w=>!c.cats.length || c.cats.includes(w[0]));
  const last=recent.slice(-Math.min(35,Math.max(1,pool.length-1)));
  const fresh=pool.filter(r=>!last.includes(r[1]));
  const [category,a,b,hint]=random(fresh.length?fresh:pool);
  const [word,alternate]=shuffle([a,b]);
  return {category,word,alternate,hint,key:a};
}
export function deal(players,c,prior){
  const n=players.length;
  let spies=c.count || automatic(n),others=0;
  if(c.mode==="hidden"){others=spies;spies=0;}
  if(c.mode==="dual"){others=1;spies=1;}
  if(c.mode==="chaos"){
    const variants=[[0,0],[n,0],[0,1],[1,0],[1,0]];
    if(n>=5)variants.push([1,1],[2,0]);
    [spies,others]=random(variants);
  }
  const pool=players.map(p=>({...p,role:"civil",alive:true,votes:0,correct:0,received:0,survived:0,guessed:0}));
  for(let i=0;i<spies+others;i++){
    const choices=pool.filter(p=>p.role==="civil");
    const boosted=choices.filter(p=>!prior.includes(p.id));
    random([...choices,...boosted]).role=i<spies?"spy":"other";
  }
  return pool;
}
export function verdict(players){
  const alive=players.filter(p=>p.alive);
  const group=new Set(alive.map(p=>p.role));
  if(group.size===1)return alive[0].role;
  if(group.size===2){
    if(!group.has("civil"))return "draw";
    if(alive.filter(p=>p.role==="civil").length<=alive.length/2)
      return group.has("spy")?"spy":"other";
  }
  return null;
}
export function tally(ballots){
  const totals=new Map();
  for(const id of ballots) totals.set(id,(totals.get(id)||0)+1);
  const high=Math.max(...totals.values());
  return [...totals.keys()].filter(id=>totals.get(id)===high);
}
