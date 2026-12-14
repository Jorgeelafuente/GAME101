/* GAME 101 V0.7
   Decoración, luz y secreto */

'use strict';

window.ROOM07 = (() => {

  const {
    Geometry,add,sub,mul,norm,dot,
    clamp,transform,inverse,hitBox
  } = G101;

  const bins = [-1,1].map(s => ({
    id:'bin'+s,
    x:s*7.9,
    z:7.3
  }));

  const sw = {
    id:'switch',
    x:2.05,
    z:8.48
  };

  const radius = .072;
  const opening = .225;

  function box(g,x,y,z,w,h,d,c,e=0) {
    g.box(x,y,z,w,h,d,c,e);
  }

  // ==========================================
  // TEXTURAS SIN DEFORMACIÓN
  // ==========================================

  function texture(
    R,m,x,y,z,w,h,title,sub,col,layer=3
  ) {

    const c=document.createElement('canvas');

    const monitor=!title&&!sub;

    if(monitor){

      // Pantalla de videojuegos en 16:9.

      w=Math.min(w,h*16/9);

      h=w*9/16;

      c.width=640;
      c.height=360;

    }else{

      // Adaptar la textura a su superficie.

      const scale=900/Math.max(w,h);

      c.width=Math.max(
        24,Math.round(w*scale)
      );

      c.height=Math.max(
        24,Math.round(h*scale)
      );

      const ctx=c.getContext('2d');

      const W=c.width;
      const H=c.height;

      const bg=ctx.createLinearGradient(
        0,0,W,H
      );

      bg.addColorStop(0,'#1c2936');
      bg.addColorStop(.55,'#0e1621');
      bg.addColorStop(1,'#080c12');

      ctx.fillStyle=bg;
      ctx.fillRect(0,0,W,H);

      const pad=Math.max(
        3,Math.min(W,H)*.045
      );

      ctx.lineWidth=Math.max(1,pad*.40);

      ctx.strokeStyle=col;

      ctx.strokeRect(
        pad,pad,W-pad*2,H-pad*2
      );

      ctx.fillStyle=col+'22';

      for(let i=0;i<6;i++){

        ctx.beginPath();

        ctx.moveTo(i*W/5-W/3,H);

        ctx.lineTo(
          i*W/5-W/3+H*.7,0
        );

        ctx.lineTo(
          i*W/5-W/3+H*.85,0
        );

        ctx.lineTo(
          i*W/5-W/3+H*.15,H
        );

        ctx.fill();
      }

      // Ajuste automático de tipografía.

      function fit(s,y,size,color,weight){

        let n=size;

        ctx.font=
          `${weight} ${n}px system-ui, sans-serif`;

        while(
          ctx.measureText(s).width>W-pad*5&&n>5
        ){

          n--;

          ctx.font=
            `${weight} ${n}px system-ui, sans-serif`;
        }

        ctx.textAlign='center';

        ctx.textBaseline='middle';

        ctx.fillStyle=color;

        ctx.fillText(s,W/2,y);
      }

      fit(
        title,
        H*(sub ? .39 : .50),
        H*(sub ? .45 : .60),
        col,
        900
      );

      if(sub){

        fit(
          sub,H*.76,H*.19,
          '#d0dbe4',600
        );
      }
    }

    const g=new Geometry();

    g.place=m;
    g.layer=layer;

    g.plane(x,y,z,w,h);

    return R.mesh(g,c);
  }

  // ==========================================
  // MEJORAS DEL ESCENARIO
  // ==========================================

  function decorate(
    g,machines,furniture,sign
  ) {

    // Retirar puerta y papeleras antiguas.

    const keep=m=>{

      const [x,y,z]=m.center;

      const oldDoor=

        m.layer===2&&
        Math.abs(x)<1.6&&
        z>8.50&&
        y<2.8;

      const oldBin=

        m.layer===3&&
        y<.93&&

        bins.some(b=>
          Math.hypot(x-b.x,z-b.z)<.38
        );

      return !oldDoor&&!oldBin;
    };

    const data=[];
    const meta=[];

    g.meta.forEach((m,i)=>{

      if(keep(m)){

        meta.push(m);

        data.push(
          ...g.data.slice(i*36,i*36+36)
        );
      }
    });

    g.data=data;
    g.meta=meta;
    g.place=null;
    g.layer=2;

    // FONDO DE LA SALIDA

    box(
      g,0,1.35,8.85,
      3.05,2.7,.05,
      '#060910'
    );

    for(let s of [-1,1]){

      box(
        g,s*1.57,1.35,8.68,
        .12,2.7,.15,
        '#737b83'
      );
    }

    box(
      g,0,2.72,8.68,
      3.25,.12,.15,
      '#737b83'
    );

    // INTERRUPTOR JUNTO A LA PUERTA

    box(
      g,sw.x,1.34,sw.z,
      .23,.34,.075,
      '#4e5864'
    );

    box(
      g,sw.x,1.34,sw.z-.045,
      .18,.27,.028,
      '#dfdcd2'
    );

    for(let y of [1.22,1.46]){

      box(
        g,sw.x,y,sw.z-.065,
        .025,.025,.012,
        '#8e9295'
      );
    }

    // LUMINARIAS Y CARTELES

    for(let side of [-1,1]){

      for(let z of [-5,-1,3,7]){

        box(
          g,side*8.52,3.35,z,
          .05,.36,.78,
          '#141a27'
        );

        box(
          g,side*8.48,3.35,z,
          .04,.055,.65,
          '#d7c6a5',.8
        );
      }

      sign(

        {
          x:side*8.48,
          z:3.2,
          rot:-side*Math.PI/2
        },

        0,3,0,
        2.1,.56,

        side<0?'LOUNGE':'SPORTS',

        'GAME 101',
        '#e1b4a0',2
      );

      sign(

        {
          x:side*8.46,
          z:-3.6,
          rot:-side*Math.PI/2
        },

        0,3.55,0,
        2.3,.55,

        'RACING CLUB',

        side<0?'CAR':'MOTO',

        '#ffb56d',2
      );
    }

    // ALFOMBRAS

    g.layer=.25;

    for(let s of [-1,1]){

      box(
        g,s*4.8,.019,4,
        5.8,.018,4.7,
        '#332e42'
      );

      for(let j=0;j<7;j++){

        box(
          g,s*4.8,.031,2.1+j*.63,
          5.4,.009,.035,
          '#5b5063'
        );
      }

      for(let x of [s*2.08,s*7.52]){

        box(
          g,x,.033,4,
          .035,.01,4.4,
          '#a09184',.2
        );
      }
    }

    g.layer=3;

    // ========================================
    // PAPELERAS TRIDIMENSIONALES HUECAS
    // ========================================

    for(const b of bins){

      const p=(a,r,y)=>[

        b.x+Math.cos(a)*r,

        y,

        b.z+Math.sin(a)*r
      ];

      for(let j=0;j<20;j++){

        const a=j*Math.PI/10;
        const q=(j+1)*Math.PI/10;

        // Superficie exterior.

        g.quad(

          p(q,.32,.04),
          p(a,.32,.04),
          p(a,.32,.84),
          p(q,.32,.84),

          j%2?'#475461':'#4d5965'
        );

        // Superficie interior.

        g.quad(

          p(a,opening,.06),
          p(q,opening,.06),
          p(q,opening,.87),
          p(a,opening,.87),

          '#20262e'
        );

        // Aro superior.

        g.quad(

          p(a,.34,.87),
          p(a,opening,.87),
          p(q,opening,.87),
          p(q,.34,.87),

          '#929da5'
        );

        g.quad(

          p(q,.34,.81),
          p(a,.34,.81),
          p(a,.34,.87),
          p(q,.34,.87),

          '#6b7884'
        );
      }

      g.cylinder(

        b.x,.055,b.z,

        opening,.035,

        '#11161d',0,20
      );
    }

    // ========================================
    // MEJORAS DE LAS ZONAS DE DESCANSO
    // ========================================

    for(let s of [-1,1]){

      const x=s*7;

      // Respaldos y costuras.

      for(let z of [4.1,5,5.9]){

        box(
          g,x+s*.40,1.03,z,
          .19,.57,.84,
          '#966476'
        );

        box(
          g,x+s*.285,1.01,z,
          .026,.48,.015,
          '#c08c97'
        );

        box(
          g,x-s*.52,.70,z,
          .024,.034,.78,
          '#d9a8ad'
        );
      }

      // Cojines.

      for(let z of [3.77,6.23]){

        box(
          g,x-s*.24,.94,z,
          .40,.28,.36,
          '#d1a878'
        );

        box(
          g,x-s*.24,.94,z-.185,
          .36,.23,.014,
          '#ae805e'
        );
      }

      for(let z of [3.8,6.2]){

        box(
          g,x,.10,z,
          .85,.18,.13,
          '#27313b'
        );
      }

      const tx=s*5.25;

      // Acabado de madera.

      g.cylinder(
        tx,.865,5,
        .695,.045,
        '#b68c64',0,32
      );

      // Bandeja, vaso y posavasos.

      box(
        g,tx,.906,4.70,
        .30,.025,.20,
        '#514338'
      );

      g.cylinder(
        tx+.32,.94,5.25,
        .10,.018,
        '#d7b68a',0,16
      );

      g.cylinder(
        tx+.32,1.015,5.25,
        .071,.14,
        '#5e8b99',.12,16
      );

      // Planta de interior.

      const px=s*8.08;
      const pz=3.0;

      g.cylinder(
        px,.22,pz,
        .26,.43,
        '#735e4b',0,16
      );

      g.cylinder(
        px,.45,pz,
        .27,.04,
        '#302c24',0,16
      );

      for(let j=0;j<7;j++){

        const a=j*Math.PI*2/7;

        const dx=Math.cos(a)*.23;

        const dz=Math.sin(a)*.23;

        const A=[px,.44,pz];

        const B=[
          px+dx-.09,
          .96+j%2*.17,
          pz+dz
        ];

        const C=[
          px+dx+.09,
          .88+j%2*.17,
          pz+dz
        ];

        g.tri(A,B,C,'#478c62');

        g.tri(A,C,B,'#376a50');
      }

      furniture.push({

        x:px,
        z:pz,
        w:.6,
        d:.6,
        h:1.2

      });
    }

    // ========================================
    // DETALLES DE LAS RECREATIVAS
    // ========================================

    for(const m of machines){

      g.place=m;

      if(m.kind){

        // Simuladores.

        for(const s of [-1,1]){

          box(
            g,s*(m.w/2+.015),.39,.15,
            .035,.19,2.15,
            m.c,.28
          );

          box(
            g,s*(m.w/2-.16),.64,.84,
            .16,.12,.28,
            '#242b32'
          );
        }

      }else{

        // Rejillas, tornillos y molduras.

        for(const s of [-1,1]){

          box(
            g,s*(m.w/2-.12),.19,.73,
            .11,.14,.065,
            '#101722'
          );

          for(let j=0;j<5;j++){

            box(

              g,
              s*(m.w/2-.27),
              .56+j*.052,
              .752,

              .19,.022,.03,

              '#080e16'
            );
          }

          for(const y of [1.04,2.49,3.01]){

            box(

              g,
              s*(m.w/2-.12),
              y,
              y>2.6?.757:.60,

              .038,.038,.023,

              '#b3bac1'
            );
          }
        }

        box(
          g,0,1.285,1.002,
          m.w-.18,.04,.022,
          '#a0a9b5'
        );
      }
    }

    g.place=null;
  }

  // ==========================================
  // MECANISMO SECRETO
  // ==========================================

  function create(
    R,machines,furniture,onExit
  ) {

    let light=true;

    let progress=0;

    let unlocked=false;

    let origin=null;

    let ball=null;

    let held=false;

    let cinematic=false;

    let door=0;

    let lastDraw=0;

    let dynamic=null;

    const solids=[];

    const addSolid=(m,lo,hi)=>

      solids.push({m,lo,hi});

    // ========================================
    // COLISIONES DE OBJETOS
    // ========================================

    for(const m of machines){

      addSolid(

        m,

        [-m.w/2,0,m.kind?-1.35:-.65],

        [m.w/2,m.kind?2.65:3.14,m.kind?1.5:1]
      );
    }

    for(const f of furniture){

      if(bins.some(b=>

        Math.hypot(b.x-f.x,b.z-f.z)<.1

      ))continue;

      const h=f.h||(

        (f.z>7.5&&f.x<0)

          ?2.5

          :f.d>2?1.45:.90
      );

      addSolid(

        {x:f.x,z:f.z},

        [-f.w/2,0,-f.d/2],

        [f.w/2,h,f.d/2]
      );
    }

    // Paredes, suelo y techo.

    for(const s of [-1,1]){

      addSolid(
        {x:s*8.84,z:0},
        [-.12,0,-9],
        [.12,4.8,9]
      );

      addSolid(
        {x:0,z:s*8.84},
        [-9,0,-.12],
        [9,4.8,.12]
      );
    }

    addSolid(
      {x:0,z:0},
      [-9,-.35,-9],
      [9,0,9]
    );

    addSolid(
      {x:0,z:0},
      [-9,4.65,-9],
      [9,4.9,9]
    );

    // Anillos de colisión de las papeleras.

    for(const b of bins){

      for(let j=0;j<16;j++){

        const a=j*Math.PI/8;

        addSolid(

          {
            x:b.x+Math.cos(a)*.29,
            z:b.z+Math.sin(a)*.29
          },

          [-.055,0,-.055],

          [.055,.87,.055]
        );
      }
    }

    // ========================================
    // INTERFAZ CONTEXTUAL DEL PAPEL
    // ========================================

    const hud=document.createElement('div');

    hud.id='paperHand';

    hud.hidden=true;

    hud.innerHTML='<i></i><b></b>';

    document.body.append(hud);

    const launch=document.createElement('button');

    launch.id='throwPaper';

    launch.className='hudIcon';

    launch.type='button';

    launch.textContent='➤';

    launch.title='Lanzar papel (Espacio)';

    launch.setAttribute(
      'aria-label','Lanzar papel'
    );

    launch.hidden=true;

    document.body.append(launch);

    const fade=document.createElement('div');

    fade.id='exitFade';

    document.body.append(fade);

    // ========================================
    // SECUENCIA DE LUCES
    // ========================================

    function updateLight(){

      document.body.classList.toggle(
        'room-dark',!light
      );
    }

    function toggle(){

      light=!light;

      updateLight();

      if(!unlocked){

        if(!light&&progress===0){

          progress=1;

        }else if(light&&progress===1){

          progress=2;

        }else if(!light&&progress===2){

          progress=3;

          unlocked=true;

        }else{

          progress=light?0:1;
        }
      }
    }

    // ========================================
    // INTERACCIONES
    // ========================================

    function interact(o){

      if(cinematic||!o)return false;

      if(o.id==='switch'){

        toggle();

        return true;
      }

      if(o.id==='paper'&&ball&&!held){

        held=true;

        ball=null;

        return true;
      }

      const b=bins.find(
        b=>b.id===o.id
      );

      // Primera recogida.

      if(b&&unlocked&&!origin){

        origin=b;

        held=true;

        return true;
      }

      // Recuperar de la papelera equivocada.

      if(b&&ball?.inBin===b.id){

        ball=null;

        held=true;

        return true;
      }

      // Recuperación de seguridad.

      if(
        b&&origin?.id===b.id&&ball&&!held
      ){

        ball=null;

        held=true;

        return true;
      }

      return false;
    }

    // ========================================
    // LANZAR LA BOLA
    // ========================================

    function throwBall(eye,dir){

      if(!held||cinematic)return false;

      held=false;

      dir=norm(dir);

      ball={

        p:add(eye,mul(dir,.26)),

        v:add(
          mul(dir,5.0),
          [0,.38,0]
        ),

        spin:0
      };

      return true;
    }

    // ========================================
    // DETECCIÓN DE INTERACCIONES
    // ========================================

    function blocked(eye,d,limit){

      return solids.some(s=>{

        const o=inverse(eye,s.m);

        const v=sub(
          inverse(add(eye,d),s.m),o
        );

        const t=hitBox(
          o,v,s.lo,s.hi
        );

        return t>.02&&t<limit-.045;
      });
    }

    function pick(eye,d,limit=4.2){

      if(cinematic)return null;

      const targets=[{

        o:sw,

        lo:[
          sw.x-.15,
          1.14,
          sw.z-.13
        ],

        hi:[
          sw.x+.15,
          1.53,
          sw.z+.04
        ],

        reach:2.6
      }];

      if(unlocked&&!held){

        for(const b of bins){

          if(
            !origin||
            origin.id===b.id||
            ball?.inBin===b.id
          ){

            targets.push({

              o:b,

              lo:[b.x-.36,0,b.z-.36],

              hi:[b.x+.36,.96,b.z+.36],

              reach:2.5
            });
          }
        }

        if(ball&&!ball.inBin){

          const p=ball.p;

          targets.push({

            o:{id:'paper'},

            lo:p.map(v=>v-.17),

            hi:p.map(v=>v+.17),

            reach:2.2
          });
        }
      }

      let best=null;

      for(const q of targets){

        const t=hitBox(
          eye,d,q.lo,q.hi
        );

        if(

          t<Math.min(limit,q.reach)&&

          (!best||t<best.t)&&

          !blocked(eye,d,t)
        ){

          best={o:q.o,t};
        }
      }

      return best;
    }

    // ========================================
    // COLISIÓN CONTINUA DE LA BOLA
    // ========================================

    function sweep(p,v,dt){

      const speed=Math.hypot(...v);

      if(speed<1e-6)return null;

      const d=mul(v,1/speed);

      let best=null;

      for(const s of solids){

        const o=inverse(p,s.m);

        const q=sub(
          inverse(add(p,d),s.m),o
        );

        const lo=s.lo.map(n=>n-radius);

        const hi=s.hi.map(n=>n+radius);

        let t0=0;

        let t1=speed*dt;

        let n=null;

        let ok=true;

        for(let i=0;i<3;i++){

          if(Math.abs(q[i])<1e-9){

            if(o[i]<lo[i]||o[i]>hi[i])
              ok=false;

            continue;
          }

          const a=(lo[i]-o[i])/q[i];

          const b=(hi[i]-o[i])/q[i];

          const enter=Math.min(a,b);

          const out=Math.max(a,b);

          if(enter>=t0){

            t0=enter;

            n=[0,0,0];

            n[i]=q[i]>0?-1:1;
          }

          t1=Math.min(t1,out);

          if(t0>t1)ok=false;
        }

        if(

          ok&&n&&

          t0<=speed*dt&&

          (!best||t0<best.t)
        ){

          const wn=sub(

            transform(n,s.m),

            transform([0,0,0],s.m)
          );

          best={t:t0,n:wn};
        }
      }

      return best;
    }

    // ========================================
    // SIMULACIÓN FÍSICA
    // ========================================

    function step(dt){

      if(!ball||ball.inBin||cinematic)
        return;

      for(let remaining=dt;remaining>1e-6;){

        const h=Math.min(
          remaining,1/120
        );

        remaining-=h;

        // Gravedad.

        ball.v[1]-=9.81*h;

        const next=add(
          ball.p,mul(ball.v,h)
        );

        const impact=sweep(
          ball.p,ball.v,h
        );

        // Entrada descendente por la abertura.

        if(

          ball.v[1]<0&&

          ball.p[1]>=.88&&

          next[1]<.88
        ){

          const f=

            (ball.p[1]-.88)/

            (ball.p[1]-next[1]);

          const p=add(

            ball.p,

            mul(sub(next,ball.p),f)
          );

          const b=bins.find(b=>

            Math.hypot(
              p[0]-b.x,
              p[2]-b.z
            )<opening-radius
          );

          if(

            b&&

            (

              !impact||

              Math.hypot(
                ...sub(p,ball.p)
              )<=impact.t+.0001

            )
          ){

            // ÚNICA CONDICIÓN DE ÉXITO

            if(b.id===origin.id){

              ball=null;

              cinematic=true;

              onExit();

              return;
            }

            // Papelera incorrecta.

            ball={

              p:[b.x,.72,b.z],

              v:[0,0,0],

              inBin:b.id,

              spin:0
            };

            return;
          }
        }

        // Rebotes contra los objetos.

        if(impact){

          const d=norm(ball.v);

          ball.p=add(

            add(

              ball.p,

              mul(
                d,
                Math.max(0,impact.t-.001)
              )
            ),

            mul(impact.n,.003)
          );

          const vn=dot(
            ball.v,impact.n
          );

          if(vn<0){

            ball.v=mul(

              sub(

                ball.v,

                mul(impact.n,1.40*vn)
              ),

              .72
            );
          }

          if(
            impact.n[1]>.5&&
            Math.abs(ball.v[1])<.18
          ){

            ball.v[1]=0;
          }

        }else{

          ball.p=next;
        }

        // Evitar perder la bola fuera del mapa.

        if(

          !ball.p.every(Number.isFinite)||

          Math.abs(ball.p[0])>9||

          Math.abs(ball.p[2])>9||

          ball.p[1]<-.1
        ){

          ball.p=[

            origin.x*.87,

            .10,

            origin.z-.55
          ];

          ball.v=[0,0,0];
        }

        ball.spin+=

          Math.hypot(...ball.v)*h*4;
      }
    }

    // ========================================
    // GEOMETRÍAS DINÁMICAS
    // ========================================

    function replace(g){

      if(!dynamic){

        dynamic=R.mesh(g);

        return;
      }

      if(R.gl){

        const gl=R.gl;

        gl.bindBuffer(
          gl.ARRAY_BUFFER,dynamic.buffer
        );

        gl.bufferData(

          gl.ARRAY_BUFFER,

          new Float32Array(g.data),

          gl.DYNAMIC_DRAW
        );

        dynamic.count=g.data.length/12;

      }else{

        const m=R.mesh(g);

        R.meshes.pop();

        dynamic.triangles=m.triangles;
      }
    }

    function draw(dt,free,openingDoor=0){

      door=openingDoor;

      hud.hidden=!held||!free;

      launch.hidden=!held||!free;

      lastDraw+=dt;

      if(
        dynamic&&
        lastDraw<(R.gl?.035:.09)
      )return;

      lastDraw=0;

      const g=new Geometry();

      g.layer=3;

      // Posición de la palanca del interruptor.

      box(

        g,

        sw.x,

        1.34+(light?.045:-.045),

        sw.z-.082,

        .095,.095,.055,

        light?'#f6f2e7':'#9da19f'
      );

      // Puertas correderas animadas.

      for(const s of [-1,1]){

        const x=s*(.76+door*1.46);

        box(
          g,x,1.34,8.70,
          1.50,2.60,.14,
          '#263746'
        );

        box(
          g,x,1.75,8.61,
          1.23,1.16,.045,
          '#53687b'
        );

        box(
          g,x-s*.56,1.10,8.57,
          .14,.085,.085,
          '#b9c3cb'
        );
      }

      // Bola tridimensional irregular.

      if(ball&&!ball.inBin){

        const p=ball.p;

        const a=ball.spin;

        const pts=Array.from(

          {length:8},

          (_,i)=>{

            const t=i*Math.PI/4+a;

            const r=radius*(

              .86+.13*Math.sin(i*7)
            );

            return [

              p[0]+Math.cos(t)*r,

              p[1]+Math.sin(i*4)*.018,

              p[2]+Math.sin(t)*r
            ];
          }
        );

        for(let i=0;i<8;i++){

          const c=[

            '#e9e2d2',
            '#b6ad9e',
            '#f7f1df',
            '#d4cbbb'

          ][i%4];

          g.tri(

            [p[0],p[1]+radius,p[2]],

            pts[(i+1)%8],

            pts[i],

            c
          );

          g.tri(

            [p[0],p[1]-radius,p[2]],

            pts[i],

            pts[(i+1)%8],

            c
          );
        }
      }

      replace(g);
    }

    // FUNCIONES PÚBLICAS DEL MECANISMO

    return {

      pick,

      interact,

      throwBall,

      step,

      draw,

      fade,

      launch,

      isHeld:()=>held,

      isCinematic:()=>cinematic
    };
  }

  return {

    texture,

    decorate,

    create
  };

})();
