// El dibujo es independiente del reloj y no modifica la duración de la ronda.
export function burn(canvas, progress, motion) {
  const c=canvas.getContext("2d");
  if (!c) return;
  const tau=Math.PI*2;
  const circle=(x,y,r,color)=>{
    c.fillStyle=color;
    c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
  };
  const gradient=(x,y,r,colors)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  };
  const point=t=>[151+108*t-44*Math.sin(2*tau*t),87-60*t-32*Math.sin(tau*t)];
  const rope=(end,width,color,dash=[])=>{
    c.beginPath();
    for(let i=0;i<=120;i++)c.lineTo(...point(end*i/120));
    c.lineWidth=width; c.strokeStyle=color; c.setLineDash(dash);c.stroke();
  };
  if (!canvas.base) {
    canvas.base=document.createElement("canvas");
    canvas.base.width=640;canvas.base.height=520;
    c.scale(2,2);
    circle(151,163,96,gradient(151,163,96,["#fd6000","#a33907","#ff8c1100"]));
    c.fillStyle="#10121f"; c.fillRect(127,69,48,29);
    for(let j=0;j<12;j++){
      c.fillStyle=j%2 ? "#ad7852" : "#513e37"; c.fillRect(128+j*4,69,3,22);
    }
    c.fillStyle="#ffd49c";c.fillRect(126,68,50,3);
    circle(151,163,84,"#ffaf56");
    circle(151,163,82,gradient(125,124,134,["#9ca8c6","#414961","#262838","#0c0c19","#292033","#ff7922"]));
    for(let j=0;j<70;j++){
      const a=j*tau/70;
      circle(151+75*Math.cos(a),163+75*Math.sin(a),j%5===0?2:0.7,"#ffbe7759");
    }
    for (let i=0;i<8;i++){
      const a=i*tau/8+0.38, x=151+66*Math.cos(a),y=163+66*Math.sin(a);
      circle(x,y,4.2,"#101021");circle(x,y-1,3,"#9c8b7b");circle(x,y,1.8,"#302b32");
    }
    circle(151,163,57,"#111525");
    circle(151,163,54,"#825232");
    circle(151,163,52,"#121321");
    for(let i=0;i<24;i++){
      c.beginPath();c.arc(151,163,47,i*tau/24,i*tau/24+.19);
      c.strokeStyle=i%3?"#ff8b38":"#ffd185";c.lineWidth=3;c.stroke();
    }
    c.fillStyle="#ffba72";c.font="900 38px monospace";c.textAlign="center";
    c.shadowColor="#ff6500";c.shadowBlur=18;c.fillText("101",151,175);c.shadowBlur=0;
    canvas.base.getContext("2d").drawImage(canvas,0,0);
  }
  const moving=motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sparks=[];
  let last=0,id;
  function paint(now) {
    if(moving)id=requestAnimationFrame(paint);
    if(now-last<30 && last)return;
    const dt=Math.min(.06,(now-last)/1000);last=now;
    const [remaining,burst]=progress();
    c.clearRect(0,0,320,260);
    c.drawImage(canvas.base,0,0,320,260);
    rope(remaining,10,"#371f19");
    rope(remaining,7,"#ffa449");
    rope(remaining,7,"#9a4f26",[3,5]);
    rope(remaining,2,"#ffdd9c");
    c.setLineDash([]);
    const [x,y]=point(remaining);
    circle(x,y,burst?39:25,gradient(x,y,burst?39:25,["#fffbd9","#ffad26bc","#ff440000"]));
    circle(x,y,5,"#fffde4");
    if(!moving)return;
    for(let j=0;j<(burst?6:1);j++){
      const a=Math.random()*tau, v=(burst?195:90)*Math.random();
      sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,life:.18+Math.random()*.32});
    }
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];
      s.life-=dt;
      if(s.life<=0){sparks.splice(i,1);continue;}
      c.beginPath();c.moveTo(s.x,s.y);
      s.x+=dt*s.vx;s.y+=dt*s.vy;s.vy+=250*dt;
      c.lineTo(s.x,s.y);c.strokeStyle=s.life>.23?"#ffed97":"#ff7728";
      c.lineWidth=Math.min(2,s.life*9);c.stroke();
    }
  }
  paint(performance.now());
  return ()=>cancelAnimationFrame(id);
}

// Tramos de avance lento alternados con aceleraciones, normalizados al plazo real.
export function makeFuse(ms) {
  const n=Math.ceil(ms/1350);
  const parts=Array.from({length:n},()=>0.4+Math.random());
  const total=parts.reduce((a,b)=>a+b,0);
  return ratio=>{
    const f=Math.min(.999999,Math.max(0,ratio))*n;
    const i=Math.floor(f), t=f-i;
    const distance=parts.slice(0,i).reduce((a,b)=>a+b,0)+parts[i]*(t*.25+.75*t**6);
    return [Math.max(0,1-distance/total),t>.81];
  };
}
