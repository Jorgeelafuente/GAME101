
/* GAME 101 - Nuevos videojuegos */
'use strict';

(()=>{

const W=640, H=360;

const P=[
  '#50f5e5',
  '#ff638f',
  '#ffcf69',
  '#ac87ff'
];

const K=[
  ['a','d','w','s'],
  ['arrowleft','arrowright','arrowup','arrowdown'],
  ['j','l','i','k'],
  ['f','h','t','g']
];

const rnd=(a,b)=>a+Math.random()*(b-a);

const pick=a=>
  a[Math.floor(Math.random()*a.length)];

const C=(x,a,b)=>
  Math.max(a,Math.min(b,x));

function rect(c,x,y,w,h,col){
  c.fillStyle=col;
  c.fillRect(x,y,w,h);
}

function text(c,s,x,y,n=20,col='#eaf4ff'){
  c.font=`bold ${n}px system-ui`;
  c.textAlign='center';
  c.textBaseline='middle';
  c.fillStyle=col;
  c.fillText(s,x,y);
}

function circle(c,x,y,r,col){
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fillStyle=col;
  c.fill();
}

function bg(c,title,sub=''){
  rect(c,0,0,W,H,'#0b172a');

  for(let x=0;x<W;x+=32)
    rect(c,x,40,1,H-40,'#182941');

  for(let y=40;y<H;y+=32)
    rect(c,0,y,W,1,'#182941');

  rect(c,0,0,W,40,'#1c2a43');

  text(c,title,320,20,19,'#73f7e6');

  if(sub)
    text(c,sub,320,57,15);
}

function button(c,s,x,y,w,h,col='#28405b'){
  rect(c,x,y,w,h,col);
  text(c,s,x+w/2,y+h/2,18);
}

function win(a){
  let best=Math.max(...a);

  let p=a.map(
    (v,i)=>v===best?'P'+(i+1):null
  ).filter(Boolean);

  return p.length===1
    ?'¡GANA '+p[0]+'!'
    :'EMPATE '+p.join(' / ');
}

function end(c,g){
  if(g.end){
    rect(c,40,116,560,130,'#101929');
    text(c,g.end,320,158,24,'#73f7e6');
    text(c,'REINICIAR para otra partida',320,210,17);
  }
}

function edges(g,k,n){
  let v=K.slice(0,n).map(a=>k.has(a[2]));

  let e=v.map((b,i)=>b&&!g.prev?.[i]);

  g.prev=v;

  return e;
}

function move(p,k,i,dt,speed=170){
  let [l,r,u,d]=K[i];

  let x=+k.has(r)-+k.has(l);
  let y=+k.has(d)-+k.has(u);

  let m=Math.hypot(x,y)||1;

  p[0]=C(p[0]+x/m*speed*dt,16,624);
  p[1]=C(p[1]+y/m*speed*dt,76,344);
}

const controls=['W','↑','I','T'];

function keysHelp(n){
  return controls.slice(0,n)
    .map((s,i)=>`P${i+1}: ${s}`)
    .join(' · ');
}

function dirsHelp(n){
  return ['WASD','Flechas','IJKL','TFGH']
    .slice(0,n)
    .map((s,i)=>`P${i+1}: ${s}`)
    .join(' · ');
}

// ==========================================
// NEON REFLEX
// REFLEJOS: 1, 2, 3 O 4 JUGADORES
// ==========================================

function reaction(n){

  return {
    title:'NEON REFLEX',
    players:n,
    touch:'one',

    help:keysHelp(n)+
      ' · Pulsa cuando aparezca VERDE. Antes resta un punto.',

    create(){
      return {
        score:Array(n).fill(0),
        phase:'wait',
        t:rnd(1.3,3.8),
        round:0,
        prev:[]
      };
    },

    update(g,dt,k,s){
      if(g.end)return;

      g.t-=dt;

      let e=edges(g,k,n);

      if(g.phase==='wait'){

        e.forEach((v,i)=>{
          if(v)g.score[i]--;
        });

        if(g.t<=0){
          g.phase='go';
          g.t=2;
        }

      }else if(g.phase==='go'){

        let a=e.findIndex(Boolean);

        if(a>=0||g.t<=0){

          if(a>=0){
            g.score[a]++;
            s(740);
          }

          g.phase='pause';
          g.t=.8;
        }

      }else if(g.t<=0){

        g.round++;

        if(g.round>=7){

          g.end=n===1
            ?'PUNTOS: '+g.score[0]+'/7'
            :win(g.score);

        }else{

          g.phase='wait';
          g.t=rnd(1.3,3.8);
        }
      }
    },

    draw(c,g){

      bg(c,this.title,
        `Ronda ${Math.min(7,g.round+1)}/7`);

      g.score.forEach((v,i)=>
        text(c,`P${i+1}: ${v}`,
          W*(i+.5)/n,96,23,P[i])
      );

      circle(c,320,225,78,
        g.phase==='go'?'#19a968':'#813548');

      text(c,
        g.phase==='go'
          ?'¡YA!'
          :g.phase==='pause'
            ?'RONDA'
            :'ESPERA',
        320,225,26
      );

      end(c,g);
    }
  };
}

// ==========================================
// TURBO TAP
// PULSA LO MÁS RÁPIDO POSIBLE
// ==========================================

function taps(n){

  return {
    title:'TURBO TAP',
    players:n,
    touch:'one',

    help:keysHelp(n)+
      ' · Pulsa y suelta tantas veces como puedas en 12 segundos.',

    create(){
      return {
        t:12,
        score:Array(n).fill(0),
        prev:[]
      };
    },

    update(g,dt,k,s){
      if(g.end)return;

      g.t-=dt;

      edges(g,k,n).forEach((v,i)=>{
        if(v){
          g.score[i]++;
          s(240+i*100);
        }
      });

      if(g.t<=0)
        g.end=win(g.score);
    },

    draw(c,g){

      bg(c,this.title,
        `${Math.max(0,Math.ceil(g.t))} segundos`);

      let w=560/n;
      let m=Math.max(40,...g.score);

      g.score.forEach((v,i)=>{

        rect(c,40+i*w,104,w-12,185,'#182a3f');

        rect(c,40+i*w,
          289-v/m*170,
          w-12,v/m*170,P[i]);

        text(c,`P${i+1} · ${v}`,
          40+i*w+(w-12)/2,317,18);
      });

      end(c,g);
    }
  };
}

// ==========================================
// METEOR STORM
// SUPERVIVENCIA MULTIJUGADOR
// ==========================================

function dodge(n){

  return {
    title:'METEOR STORM',
    players:n,
    touch:'dirs',

    help:dirsHelp(n)+
      ' · Esquiva los meteoritos durante 30 segundos.',

    create(){
      return {
        t:30,
        score:Array(n).fill(3),

        p:Array.from({length:n},(_,i)=>
          [80+i*480/Math.max(1,n-1),290]
        ),

        rocks:[],
        spawn:0,
        shield:Array(n).fill(0)
      };
    },

    update(g,dt,k,s){
      if(g.end)return;

      g.t-=dt;
      g.spawn-=dt;

      if(g.spawn<=0){

        g.rocks.push({
          x:rnd(15,625),
          y:64,
          v:rnd(100,230),
          r:rnd(10,22)
        });

        g.spawn=.19;
      }

      g.p.forEach((p,i)=>{
        if(!g.score[i])return;

        move(p,k,i,dt);

        g.shield[i]=Math.max(
          0,g.shield[i]-dt
        );
      });

      for(let r of g.rocks){

        r.y+=r.v*dt;

        g.p.forEach((p,i)=>{

          if(
            g.score[i]&&
            !g.shield[i]&&
            Math.hypot(
              p[0]-r.x,p[1]-r.y
            )<r.r+12
          ){

            g.score[i]--;
            g.shield[i]=1;
            s(160);
          }
        });
      }

      g.rocks=g.rocks.filter(r=>r.y<390);

      if(g.t<=0||g.score.every(v=>!v)){

        g.end=n===1
          ?(g.score[0]
            ?'¡SOBREVIVES!'
            :'FIN DE PARTIDA')
          :win(g.score);
      }
    },

    draw(c,g){

      bg(c,this.title,
        `${Math.ceil(Math.max(0,g.t))} s`);

      g.score.forEach((v,i)=>
        text(c,`P${i+1}: ${v} ♥`,
          W*(i+.5)/n,90,17,P[i])
      );

      for(let r of g.rocks){
        circle(c,r.x,r.y,r.r,'#b45454');

        circle(c,r.x-3,r.y-4,
          r.r*.5,'#e8a269');
      }

      g.p.forEach((p,i)=>{
        if(g.score[i]){
          circle(c,...p,13,
            g.shield[i]?'#ffffff':P[i]);

          text(c,'P'+(i+1),...p,10,'#101522');
        }
      });

      end(c,g);
    }
  };
}

// ==========================================
// MEMORY GRID
// ENCUENTRA LAS PAREJAS
// ==========================================

const memory={

  title:'MEMORY GRID',
  players:1,
  touch:'direct',

  help:'Toca o pulsa dos tarjetas para encontrar las parejas.',

  create(){

    let a=Array.from(
      {length:16},(_,i)=>i%8
    );

    for(let i=15;i>0;i--){
      let j=Math.floor(Math.random()*(i+1));

      [a[i],a[j]]=[a[j],a[i]];
    }

    return {
      a,
      open:[],
      done:[],
      t:0,
      tries:0
    };
  },

  update(g,dt){

    if(g.t>0){
      g.t-=dt;

      if(g.t<=0)
        g.open=[];
    }
  },

  tap(g,x,y){

    let i=Math.floor((x-140)/90)+
      4*Math.floor((y-68)/70);

    if(
      x<140||x>=500||
      y<68||y>=348||
      g.t>0||
      g.open.includes(i)||
      g.done.includes(i)||
      g.end
    )return;

    g.open.push(i);

    if(g.open.length===2){

      g.tries++;

      if(g.a[g.open[0]]===g.a[g.open[1]]){

        g.done.push(...g.open);
        g.open=[];

        if(g.done.length===16)
          g.end='¡COMPLETADO EN '+g.tries+' INTENTOS!';

      }else{

        g.t=.75;
      }
    }
  },

  draw(c,g){

    bg(c,this.title,`Intentos: ${g.tries}`);

    g.a.forEach((v,i)=>{

      let show=g.done.includes(i)||
        g.open.includes(i);

      button(c,
        show?'ABCDEFGH'[v]:'?',
        142+i%4*90,
        70+Math.floor(i/4)*70,
        84,64,
        show?P[v%4]+'88':'#273b56'
      );
    });

    end(c,g);
  }
};

// ==========================================
// TRES EN RAYA
// ==========================================

const ttt={

  title:'TRES EN RAYA',
  players:2,
  touch:'direct',

  help:'Por turnos: toca una casilla libre. Alinea tres símbolos.',

  create(){
    return {
      a:Array(9).fill(0),
      p:1
    };
  },

  update(){},

  tap(g,x,y){

    let a=Math.floor((x-185)/90);
    let b=Math.floor((y-76)/90);
    let i=b*3+a;

    if(
      g.end||
      a<0||a>2||
      b<0||b>2||
      g.a[i]
    )return;

    g.a[i]=g.p;

    let lines=[
      [0,1,2],[3,4,5],[6,7,8],
      [0,3,6],[1,4,7],[2,5,8],
      [0,4,8],[2,4,6]
    ];

    if(lines.some(l=>
      l.every(j=>g.a[j]===g.p)
    )){

      g.end='¡GANA P'+g.p+'!';

    }else if(g.a.every(Boolean)){

      g.end='EMPATE';

    }else{

      g.p=3-g.p;
    }
  },

  draw(c,g){

    bg(c,this.title,'Turno P'+g.p);

    g.a.forEach((v,i)=>

      button(c,
        v===1?'X':v===2?'O':'',
        187+i%3*90,
        78+Math.floor(i/3)*90,
        86,86,
        v?P[v-1]+'66':'#233750'
      )
    );

    end(c,g);
  }
};

// ==========================================
// VERDAD O FALSO
// ==========================================

const facts=[

  ['Los pulpos tienen tres corazones.',true],

  ['Venus es el planeta más cercano al Sol.',false],

  ['La luz viaja más rápido que el sonido.',true],

  ['Australia es más grande que la Luna.',false],

  ['El agua pura congela a 0 °C a presión normal.',true],

  ['Un triángulo tiene cuatro lados.',false],

  ['El símbolo químico del oro es Au.',true],

  ['Los delfines son peces.',false],

  ['La Tierra tiene un satélite natural.',true],

  ['El ajedrez empieza con 40 piezas.',false]
];

function quiz(n){

  return {

    title:'VERDAD O FALSO',
    players:n,
    touch:'direct',

    help:'Por turnos, toca VERDAD o FALSO. Cada jugador responde 3 preguntas.',

    create(){

      return {
        score:Array(n).fill(0),
        round:0,
        q:pick(facts),
        used:[],
        msg:''
      };
    },

    update(){},

    tap(g,x,y){

      if(g.end||y<205||y>290)return;

      let p=g.round%n;
      let ans=x<320;

      if(ans===g.q[1]){

        g.score[p]++;
        g.msg='P'+(p+1)+': correcto';

      }else{

        g.msg='P'+(p+1)+': incorrecto';
      }

      g.used.push(g.q);
      g.round++;

      if(g.round>=n*3){

        g.end=win(g.score);

      }else{

        let pool=facts.filter(
          f=>!g.used.includes(f)
        );

        if(!pool.length){
          g.used=[];
          pool=facts.filter(f=>f!==g.q);
        }

        g.q=pick(pool);
      }
    },

    draw(c,g){

      bg(c,this.title,
        `Turno P${g.round%n+1} · ${g.round}/${n*3}`);

      text(c,g.q[0],320,145,18);

      button(c,'VERDAD',35,205,270,85,'#17644b');
      button(c,'FALSO',335,205,270,85,'#79374a');

      text(c,g.msg||g.score.map(
        (v,i)=>`P${i+1}: ${v}`
      ).join('   '),320,325,17);

      end(c,g);
    }
  };
}

// ==========================================
// BANCO DE PALABRAS
// ==========================================

const words=[
  'Bicicleta','Pingüino','Cine','Helado',
  'Montaña','Biblioteca','Avión','Guitarra',
  'Piscina','Robot','Sombrero','Tortuga',
  'Cámara','Tren','Pizza','Baloncesto',
  'Volcán','Reloj','Oso','Paraguas'
];

// ==========================================
// BOMBA DE PALABRAS
// ==========================================

function bomb(n){

  return {

    title:'BOMBA DE PALABRAS',
    players:n,
    touch:'direct',

    help:'Di una palabra de la categoría sin repetir y toca PASAR. La bomba explota al azar.',

    create(){

      return {
        alive:Array(n).fill(true),
        p:0,
        t:rnd(7,15),

        cat:pick([
          'Animales','Países','Comida',
          'Deportes','Objetos de casa',
          'Profesiones','Ciudades','Películas'
        ]),

        msg:''
      };
    },

    update(g,dt,k,s){

      if(g.end)return;

      g.t-=dt;

      if(g.t<=0){

        g.alive[g.p]=false;
        g.msg='P'+(g.p+1)+' eliminado';

        s(100);

        if(g.alive.filter(Boolean).length===1){

          g.end='¡GANA P'+
            (g.alive.indexOf(true)+1)+'!';

        }else{

          do{
            g.p=(g.p+1)%n;
          }while(!g.alive[g.p]);

          g.t=rnd(7,15);
        }
      }
    },

    tap(g,x,y){

      if(g.end||y<240||y>322)return;

      do{
        g.p=(g.p+1)%n;
      }while(!g.alive[g.p]);
    },

    draw(c,g){

      bg(c,this.title,
        g.msg||'Sin repetir palabras');

      text(c,g.cat,320,110,28);

      circle(c,320,187,45,'#ad4159');

      text(c,'P'+(g.p+1),320,187,22);

      button(c,'PASAR AL SIGUIENTE',
        100,242,440,80,P[g.p]+'88');

      end(c,g);
    }
  };
}

// ==========================================
// EL INFILTRADO
// DEDUCCIÓN SOCIAL
// ==========================================

function impostor(n){

  return {

    title:'EL INFILTRADO',
    players:n,
    touch:'direct',

    help:'Pasa el móvil. Cada persona mira su carta en privado, da una pista y vota al infiltrado.',

    create(){

      return {
        p:0,
        spy:Math.floor(Math.random()*n),
        word:pick(words),
        phase:'hide',
        votes:Array(n).fill(0),
        voter:0
      };
    },

    update(){},

    tap(g,x,y){

      if(g.end||y<220)return;

      if(g.phase==='hide'){

        g.phase='reveal';

      }else if(g.phase==='reveal'){

        g.p++;

        g.phase=g.p===n?'talk':'hide';

      }else if(g.phase==='talk'){

        g.phase='vote';

      }else if(g.phase==='vote'){

        let i=Math.floor(x/(640/n));

        if(i<0||i>=n||i===g.voter)return;

        g.votes[i]++;
        g.voter++;

        if(g.voter===n){

          let m=Math.max(...g.votes);

          let w=g.votes.map(
            (v,i)=>v===m?i:-1
          ).filter(i=>i>=0);

          g.end=w.length===1&&w[0]===g.spy
            ?'¡GANA EL GRUPO!'
            :'¡GANA EL INFILTRADO!';

          g.phase='result';
        }
      }
    },

    draw(c,g){

      bg(c,this.title);

      if(g.phase==='result'){

        text(c,'Infiltrado: P'+
          (g.spy+1)+' · '+g.word,
          320,85,19);

        end(c,g);
        return;
      }

      if(g.phase==='hide'){

        text(c,'P'+(g.p+1)+
          ': solo tú mira la pantalla',
          320,130,22);

        button(c,'VER CARTA',
          100,235,440,80);

      }else if(g.phase==='reveal'){

        text(c,
          g.p===g.spy
            ?'ERES EL INFILTRADO'
            :g.word,
          320,145,30,P[g.p]
        );

        button(c,'OCULTAR Y PASAR',
          100,235,440,80);

      }else if(g.phase==='talk'){

        text(c,'Cada persona da una pista sin decir la palabra.',
          320,122,20);

        text(c,'Debatid y buscad al infiltrado.',
          320,165,21);

        button(c,'EMPEZAR VOTACIÓN',
          100,235,440,80);

      }else{

        text(c,'Vota P'+(g.voter+1)+
          ' (no te puedes votar)',
          320,140,21);

        for(let i=0;i<n;i++){

          button(c,'P'+(i+1),
            i*640/n+4,235,640/n-8,80,
            i===g.voter
              ?'#26303b'
              :P[i]+'88');
        }
      }
    }
  };
}

// ==========================================
// PALABRAS PROHIBIDAS Y MÍMICA
// ==========================================

const tabooWords=[

  ['Pizza','queso · masa · horno'],
  ['Playa','arena · mar · sol'],
  ['Perro','ladrar · mascota · cola'],
  ['Fútbol','balón · gol · equipo'],
  ['Coche','ruedas · motor · conducir'],
  ['Café','taza · bebida · mañana'],
  ['Teléfono','llamar · pantalla · móvil'],
  ['Avión','volar · piloto · aeropuerto']
];

function acting(n,taboo=false){

  return {

    title:taboo
      ?'PALABRAS PROHIBIDAS'
      :'MÍMICA EXPRESS',

    players:n,
    touch:'direct',

    help:'Por turnos: el jugador ve la palabra, los demás adivinan. Marca acierto o pasa. 30 s por turno.',

    create(){

      return {
        p:0,
        t:30,
        score:Array(n).fill(0),

        q:taboo
          ?pick(tabooWords)
          :[pick(words),'Sin hablar'],

        phase:'ready'
      };
    },

    update(g,dt){

      if(g.end||g.phase!=='play')return;

      g.t-=dt;

      if(g.t<=0){

        g.p++;

        if(g.p>=n){

          g.end=win(g.score);

        }else{

          g.phase='ready';
          g.t=30;
        }
      }
    },

    tap(g,x,y){

      if(g.end||y<230)return;

      if(g.phase==='ready'){

        g.phase='play';

        g.q=taboo
          ?pick(tabooWords)
          :[pick(words),'Sin hablar'];

        return;
      }

      if(x<320)
        g.score[g.p]++;

      let pool=taboo
        ?tabooWords
        :words.map(v=>[v,'Sin hablar']);

      g.q=pick(pool.filter(
        q=>q[0]!==g.q[0]
      ));
    },

    draw(c,g){

      bg(c,this.title,
        `P${Math.min(n,g.p+1)} · ${Math.max(0,Math.ceil(g.t))} s`);

      if(g.phase==='ready'){

        text(c,'Solo el jugador del turno mira la pantalla.',
          320,145,21);

        button(c,'EMPEZAR TURNO',
          100,235,440,80);

      }else{

        text(c,g.q[0],320,142,36,'#73f7e6');
        text(c,g.q[1],320,191,19,'#ffb1b8');

        button(c,'ACIERTO',
          28,235,282,80,'#17644b');

        button(c,'PASAR',
          330,235,282,80,'#713c52');
      }

      end(c,g);
    }
  };
}

// ==========================================
// REGISTRO DE LOS NUEVOS JUEGOS
// ==========================================

Object.assign(GAMES,{

  memory,
  ttt,

  reflex1:reaction(1),
  reflex2:reaction(2),
  reflex3:reaction(3),
  reflex4:reaction(4),

  turbo2:taps(2),
  turbo3:taps(3),
  turbo4:taps(4),

  meteor1:dodge(1),
  meteor2:dodge(2),
  meteor3:dodge(3),
  meteor4:dodge(4),

  quiz2:quiz(2),
  quiz3:quiz(3),
  quiz4:quiz(4),

  bomb3:bomb(3),
  bomb4:bomb(4),

  spy3:impostor(3),
  spy4:impostor(4),

  mime3:acting(3),
  mime4:acting(4),

  taboo3:acting(3,true),
  taboo4:acting(4,true)

});

// ADAPTACIÓN TÁCTIL DE LOS JUEGOS ORIGINALES

Object.assign(GAMES.breaker,{
  touch:'horizontal'
});

Object.assign(GAMES.defense,{
  touch:'horizontal'
});

Object.assign(GAMES.sprint,{
  touch:'one'
});

Object.assign(GAMES.arena,{
  touch:'dirs'
});

Object.assign(GAMES.pong,{
  touch:'vertical'
});

// MISMA SECUENCIA DE OBSTÁCULOS
// PARA LOS TRES JUGADORES DE TRIO SPRINT

const sprintCreate=GAMES.sprint.create;
const sprintUpdate=GAMES.sprint.update;

GAMES.sprint.create=function(){

  let g=sprintCreate();
  g.fair=true;

  return g;
};

GAMES.sprint.update=function(g,dt,k,s){

  sprintUpdate(g,dt,k,s);

  let fresh=g.obstacles.filter(o=>o.x>630);

  if(fresh.length===3)
    fresh.forEach(o=>o.lane=fresh[0].lane);
};

})();
