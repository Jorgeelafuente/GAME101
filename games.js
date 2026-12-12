
/* GAME 101 - Catálogo de videojuegos */
'use strict';

window.GAMES=(()=>{

  const W=640;
  const H=360;

  const colors=[
    '#50f5e5',
    '#ff638f',
    '#ffcf69',
    '#ac87ff'
  ];

  const C=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rand=(a,b)=>a+Math.random()*(b-a);

  const keysets=[
    ['a','d','w','s'],
    ['arrowleft','arrowright','arrowup','arrowdown'],
    ['j','l','i','k'],
    ['f','h','t','g']
  ];

  const axis=(keys,a,b)=>
    Number(keys.has(b))-Number(keys.has(a));

  function label(
    c,s,x,y,size=18,color='#e7f6ff',align='center'
  ){

    c.fillStyle=color;
    c.font=`bold ${size}px monospace`;
    c.textAlign=align;
    c.textBaseline='middle';
    c.fillText(s,x,y);
  }

  function rect(c,x,y,w,h,color){

    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }

  function ball(c,x,y,r,color){

    c.fillStyle=color;
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    c.fill();
  }

  function bg(c,title){

    rect(c,0,0,W,H,'#071323');

    for(let x=0;x<W;x+=32)
      rect(c,x,40,1,H-40,'#14283d');

    for(let y=40;y<H;y+=32)
      rect(c,0,y,W,1,'#14283d');

    rect(c,0,0,W,38,'#0e2035');

    label(c,title,14,19,17,'#8debe5','left');
  }

  function result(c,g){

    if(!g.end)
      return;

    rect(c,70,113,500,134,'#071321f5');

    c.strokeStyle='#6cf8e6';
    c.strokeRect(70,113,500,134);

    label(c,g.end,320,155,25,'#6cf8e6');
    label(c,'ENTER / START · REVANCHA',320,210,17);
  }

  function winners(scores){

    let max=Math.max(...scores);

    let w=scores.map(
      (n,i)=>n===max?`P${i+1}`:null
    ).filter(Boolean);

    return w.length===1
      ?'¡GANA '+w[0]+'!'
      :'EMPATE '+w.join(' / ');
  }

  // ==========================================
  // JUEGO 01: NEON BREAKER
  // MÁQUINA: SOLO
  // ==========================================

  const breaker={

    title:'NEON BREAKER',

    help:'A/D o flechas ← → · 3 vidas · rompe todos los bloques',

    players:1,

    create(){

      return {
        p:320,
        x:320,
        y:260,
        vx:150,
        vy:-210,
        lives:3,
        score:0,

        blocks:Array.from({length:42},(_,i)=>({
          x:25+i%7*85,
          y:55+Math.floor(i/7)*23,
          on:true,
          c:colors[Math.floor(i/7)%4]
        }))
      };
    },

    update(g,dt,k,s){

      if(g.end)
        return;

      g.p=C(
        g.p+(
          axis(k,'a','d')||
          axis(k,'arrowleft','arrowright')
        )*310*dt,
        46,594
      );

      g.x+=g.vx*dt;
      g.y+=g.vy*dt;

      if(g.x<7||g.x>633){

        g.x=C(g.x,7,633);
        g.vx*=-1;
      }

      if(g.y<45){

        g.y=45;
        g.vy=Math.abs(g.vy);
      }

      if(
        g.vy>0&&
        g.y>=315&&
        g.y<332&&
        Math.abs(g.x-g.p)<52
      ){

        g.y=315;
        g.vy=-Math.abs(g.vy);
        g.vx=(g.x-g.p)*5;

        s(440);
      }

      for(const b of g.blocks){

        if(
          b.on&&
          g.x>b.x-6&&
          g.x<b.x+82&&
          g.y>b.y-6&&
          g.y<b.y+24
        ){

          b.on=false;
          g.vy*=-1;
          g.score+=10;

          s(620);

          break;
        }
      }

      if(!g.blocks.some(b=>b.on))
        g.end='¡NIVEL COMPLETADO!';

      if(g.y>367){

        g.lives--;

        if(!g.lives){

          g.end='FIN DE PARTIDA';

        }else{

          g.x=g.p;
          g.y=275;
          g.vx=150;
          g.vy=-210;
        }
      }
    },

    draw(c,g){

      bg(c,this.title);

      label(
        c,
        `VIDAS ${g.lives}   PTS ${g.score}`,
        625,19,16,'#fff','right'
      );

      for(let b of g.blocks){

        if(b.on){

          rect(c,b.x,b.y,78,18,b.c);
          rect(c,b.x,b.y,78,3,'#ffffff90');
        }
      }

      rect(c,g.p-46,322,92,10,colors[0]);
      ball(c,g.x,g.y,6,'#fff');

      result(c,g);
    }
  };

  // ==========================================
  // JUEGO 02: DUO DEFENSE
  // MÁQUINA: DUO
  // ==========================================

  const defense={

    title:'DUO DEFENSE',

    help:'P1 A/D · P2 ←/→ · disparo automático · elimina 25 enemigos',

    players:2,

    create(){

      return {
        p:[190,450],
        enemies:[],
        shots:[],
        spawn:0,
        fire:0,
        kills:0,
        lives:5
      };
    },

    update(g,dt,k,s){

      if(g.end)
        return;

      g.p=g.p.map(
        (p,i)=>C(
          p+axis(k,...keysets[i].slice(0,2))*250*dt,
          18,622
        )
      );

      g.spawn-=dt;
      g.fire-=dt;

      if(g.spawn<=0){

        g.enemies.push({
          x:rand(20,620),
          y:45,
          v:rand(42,82)+g.kills*1.1
        });

        g.spawn=.65;
      }

      if(g.fire<=0){

        g.p.forEach(x=>
          g.shots.push({x,y:310})
        );

        g.fire=.28;
      }

      for(let b of g.shots)
        b.y-=330*dt;

      for(let e of g.enemies){

        e.y+=e.v*dt;

        for(let b of g.shots){

          if(
            !e.dead&&
            !b.dead&&
            Math.abs(e.x-b.x)<17&&
            Math.abs(e.y-b.y)<17
          ){

            e.dead=b.dead=true;
            g.kills++;

            s(580);
          }
        }

        if(!e.dead&&e.y>331){

          e.dead=true;
          g.lives--;

          s(140);
        }
      }

      g.shots=g.shots.filter(
        b=>!b.dead&&b.y>40
      );

      g.enemies=g.enemies.filter(e=>!e.dead);

      if(g.kills>=25)
        g.end='¡MISIÓN COMPLETADA!';
      else if(g.lives<=0)
        g.end='BASE DESTRUIDA';
    },

    draw(c,g){

      bg(c,this.title);

      label(
        c,
        `BAJAS ${g.kills}/25   BASE ${Math.max(0,g.lives)}`,
        625,19,15,'#fff','right'
      );

      for(let b of g.shots)
        rect(c,b.x-2,b.y,4,12,'#b8ffff');

      for(let e of g.enemies){

        rect(c,e.x-14,e.y-10,28,20,'#fb648a');
        rect(c,e.x-8,e.y-5,5,5,'#12182c');
        rect(c,e.x+3,e.y-5,5,5,'#12182c');
      }

      g.p.forEach((x,i)=>{

        c.fillStyle=colors[i];

        c.beginPath();
        c.moveTo(x,308);
        c.lineTo(x-17,337);
        c.lineTo(x+17,337);
        c.fill();

        label(c,`P${i+1}`,x,348,12,colors[i]);
      });

      result(c,g);
    }
  };

  // ==========================================
  // JUEGO 03: TRIO SPRINT
  // MÁQUINA: TRIO
  // ==========================================

  const sprint={

    title:'TRIO SPRINT',

    help:'P1 W · P2 ↑ · P3 I · mantén para subir, suelta para bajar',

    players:3,

    create(){

      return {
        time:30,
        score:[0,0,0],
        spawn:0,
        obstacles:[],
        lane:[1,1,1],
        hit:[0,0,0]
      };
    },

    update(g,dt,k,s){

      if(g.end)
        return;

      g.time-=dt;
      g.spawn-=dt;

      g.lane=['w','arrowup','i'].map(
        a=>k.has(a)?0:1
      );

      g.hit=g.hit.map(v=>Math.max(0,v-dt));

      if(g.spawn<=0){

        for(let i=0;i<3;i++){

          g.obstacles.push({
            p:i,
            x:650,
            lane:Math.random()<.5?0:1
          });
        }

        g.spawn=.95;
      }

      for(let o of g.obstacles){

        o.x-=(205+(30-g.time)*3)*dt;

        if(o.x<88&&!o.done){

          o.done=true;

          if(o.lane!==g.lane[o.p]){

            g.score[o.p]++;

          }else{

            g.hit[o.p]=.3;

            s(180);
          }
        }
      }

      g.obstacles=g.obstacles.filter(
        o=>o.x>-25
      );

      if(g.time<=0)
        g.end=winners(g.score);
    },

    draw(c,g){

      bg(c,this.title);

      label(
        c,
        `${Math.max(0,Math.ceil(g.time))} s`,
        625,19,17,'#fff','right'
      );

      for(let i=0;i<3;i++){

        let y=43+i*104;

        rect(c,10,y,620,96,'#12253a');
        rect(c,10,y+48,620,2,'#34516a');

        label(
          c,
          `P${i+1}: ${g.score[i]}`,
          18,y+12,14,colors[i],'left'
        );

        rect(
          c,62,y+19+g.lane[i]*40,30,17,
          g.hit[i]?'#ffffff':colors[i]
        );
      }

      for(let o of g.obstacles){

        rect(
          c,o.x,
          62+o.p*104+o.lane*40,
          24,21,'#fd655e'
        );
      }

      result(c,g);
    }
  };

  // ==========================================
  // JUEGO 04: PARTY ARENA
  // MÁQUINA: PARTY
  // ==========================================

  const arena={

    title:'PARTY ARENA',

    help:'P1 WASD · P2 flechas · P3 IJKL · P4 TFGH · recoge estrellas',

    players:4,

    create(){

      return {
        time:35,
        score:[0,0,0,0],

        p:[
          [80,85],
          [560,85],
          [80,310],
          [560,310]
        ],

        stars:Array.from(
          {length:5},
          ()=>[rand(40,600),rand(65,330)]
        )
      };
    },

    update(g,dt,k,s){

      if(g.end)
        return;

      g.time-=dt;

      g.p.forEach((p,i)=>{

        let [l,r,u,d]=keysets[i];

        let x=axis(k,l,r);
        let y=axis(k,u,d);

        let n=Math.hypot(x,y)||1;

        p[0]=C(p[0]+x/n*180*dt,16,624);
        p[1]=C(p[1]+y/n*180*dt,53,344);
      });

      for(let a of g.stars){

        let i=g.p.findIndex(
          p=>Math.hypot(p[0]-a[0],p[1]-a[1])<22
        );

        if(i>=0){

          g.score[i]++;

          a[0]=rand(40,600);
          a[1]=rand(65,330);

          s(730);
        }
      }

      if(g.time<=0)
        g.end=winners(g.score);
    },

    draw(c,g){

      bg(c,this.title);

      label(
        c,
        `${Math.max(0,Math.ceil(g.time))} s`,
        625,19,17,'#fff','right'
      );

      g.score.forEach((n,i)=>

        label(c,`P${i+1}:${n}`,280+i*72,19,15,colors[i])
      );

      for(let a of g.stars){

        c.fillStyle='#ffdf73';
        c.beginPath();

        for(let j=0;j<10;j++){

          let t=j*Math.PI/5-Math.PI/2;
          let r=j%2?5:12;

          c.lineTo(
            a[0]+Math.cos(t)*r,
            a[1]+Math.sin(t)*r
          );
        }

        c.closePath();
        c.fill();
      }

      g.p.forEach((p,i)=>{

        ball(c,...p,15,colors[i]);
        label(c,`P${i+1}`,...p,13,'#091222');
      });

      result(c,g);
    }
  };

  // ==========================================
  // JUEGO 05: PONG BATTLE
  // MÁQUINA: BATTLE
  // ==========================================

  const pong={

    title:'PONG BATTLE',

    help:'P1 W/S · P2 ↑/↓ · gana el primero en llegar a 5 puntos',

    players:2,

    create(){

      return {
        p:[198,198],
        score:[0,0],
        x:320,
        y:198,
        vx:230,
        vy:130
      };
    },

    update(g,dt,k,s){

      if(g.end)
        return;

      g.p[0]=C(
        g.p[0]+axis(k,'w','s')*260*dt,
        72,328
      );

      g.p[1]=C(
        g.p[1]+axis(k,'arrowup','arrowdown')*260*dt,
        72,328
      );

      g.x+=g.vx*dt;
      g.y+=g.vy*dt;

      if(g.y<45||g.y>353){

        g.y=C(g.y,45,353);
        g.vy*=-1;
      }

      if(
        g.vx<0&&
        g.x<35&&
        g.x>13&&
        Math.abs(g.y-g.p[0])<35
      ){

        g.x=35;
        g.vx=Math.min(440,Math.abs(g.vx)*1.06);
        g.vy=(g.y-g.p[0])*7;

        s(440);
      }

      if(
        g.vx>0&&
        g.x>605&&
        g.x<627&&
        Math.abs(g.y-g.p[1])<35
      ){

        g.x=605;
        g.vx=-Math.min(440,Math.abs(g.vx)*1.06);
        g.vy=(g.y-g.p[1])*7;

        s(530);
      }

      if(g.x<0||g.x>W){

        g.score[g.x<0?1:0]++;

        if(g.score.some(v=>v>=5))
          g.end=winners(g.score);

        g.x=320;
        g.y=198;
        g.vx=g.vx<0?230:-230;
        g.vy=rand(-140,140);

        s(700);
      }
    },

    draw(c,g){

      bg(c,this.title);

      for(let y=50;y<H;y+=20)
        rect(c,319,y,2,10,'#48627b');

      label(
        c,
        `${g.score[0]}       ${g.score[1]}`,
        320,70,30
      );

      rect(c,20,g.p[0]-30,9,60,colors[0]);
      rect(c,611,g.p[1]-30,9,60,colors[1]);

      ball(c,g.x,g.y,7,'#fff');

      result(c,g);
    }
  };

  // ==========================================
  // REGISTRO GENERAL DE JUEGOS
  // ==========================================

  return {
    breaker,
    defense,
    sprint,
    arena,
    pong
  };

})();
