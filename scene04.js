/* GAME 101 V0.4 - Modelos y zonas interactivas */

'use strict';

window.LIFE=(()=>{

  const E=G101;

  const {
    Geometry,
    transform,
    add,
    sub,
    mul,
    norm
  }=E;

  const cross=(a,b)=>[
    a[1]*b[2]-a[2]*b[1],
    a[2]*b[0]-a[0]*b[2],
    a[0]*b[1]-a[1]*b[0]
  ];

  const clamp=E.clamp;

  // ==========================================
  // ZONAS INTERACTIVAS
  // ==========================================

  const zones=[

    {
      id:'seatL',
      title:'Sofá izquierdo',
      x:-7,
      z:5,
      rot:Math.PI/2,
      kind:'seat'
    },

    {
      id:'seatR',
      title:'Sofá derecho',
      x:7,
      z:5,
      rot:-Math.PI/2,
      kind:'seat'
    },

    {
      id:'football',
      title:'Futbolín libre',
      x:-3.4,
      z:3.3,
      rot:0,
      kind:'football'
    },

    {
      id:'pool',
      title:'Billar libre',
      x:3.4,
      z:3.3,
      rot:0,
      kind:'pool'
    }
  ];

  // ==========================================
  // GEOMETRÍAS REDONDEADAS
  // ==========================================

  function oval(g,x,y,z,rx,ry,rz,col,n=10,m=6){

    const p=(a,b)=>[

      x+rx*Math.sin(a)*Math.cos(b),

      y+ry*Math.cos(a),

      z+rz*Math.sin(a)*Math.sin(b)
    ];

    for(let i=0;i<m;i++){

      for(let j=0;j<n;j++){

        let a=i*Math.PI/m;
        let b=(i+1)*Math.PI/m;

        let u=j*2*Math.PI/n;
        let v=(j+1)*2*Math.PI/n;

        g.quad(
          p(a,u),
          p(a,v),
          p(b,v),
          p(b,u),
          col
        );
      }
    }
  }

  function tube(g,a,b,r,col,n=8){

    let v=norm(sub(b,a));

    let u=norm(
      cross(v,Math.abs(v[1])>.9
        ?[1,0,0]
        :[0,1,0])
    );

    let w=cross(v,u);

    let p=(q,t)=>add(
      q,
      add(
        mul(u,r*Math.cos(t)),
        mul(w,r*Math.sin(t))
      )
    );

    for(let i=0;i<n;i++){

      let t=i*2*Math.PI/n;

      let s=(i+1)*2*Math.PI/n;

      g.quad(
        p(a,t),
        p(a,s),
        p(b,s),
        p(b,t),
        col
      );
    }
  }

  function ring(g,x,y,z,r,thick,col){

    for(let i=0;i<20;i++){

      let a=i*Math.PI/10;

      let b=(i+1)*Math.PI/10;

      tube(
        g,

        [
          x+r*Math.cos(a),
          y+r*Math.sin(a),
          z
        ],

        [
          x+r*Math.cos(b),
          y+r*Math.sin(b),
          z
        ],

        thick,col,6
      );
    }
  }

  // MODELO DE UNA LATA

  function drink(g,x,y,z,col){

    g.cylinder(
      x,y+.12,z,
      .065,.24,col,.1,12
    );

    g.cylinder(
      x,y+.247,z,
      .063,.014,'#c4cbd0',.2,12
    );

    g.box(
      x,y+.255,z,
      .045,.009,.023,'#48515a'
    );
  }

  // ==========================================
  // CONSTRUCCIÓN DEL SALÓN
  // ==========================================

  function build(g,texture,machines,furniture){

    const B=(...a)=>g.box(...a);

    const C=(...a)=>g.cylinder(...a);

    const block=(x,z,w,d)=>
      furniture.push({x,z,w,d});

    // SUELO

    g.layer=0;

    B(
      0,-.17,0,
      18,.3,18,
      '#252938'
    );

    for(let x=-9;x<9;x++){

      for(let z=-9;z<9;z++){

        B(
          x+.5,-.012,z+.5,
          .98,.024,.98,

          (x+z)%2
            ?'#41434b'
            :'#555560'
        );
      }
    }

    // PASILLO CENTRAL

    g.layer=.2;

    B(
      0,.018,0,
      2.4,.02,16.7,
      '#252940'
    );

    for(let s of [-1,1]){

      B(
        s*1.17,.039,0,
        .045,.02,16.7,
        '#53d4e5',.8
      );

      for(let z=-7;z<8;z+=.7){

        B(
          s*.9,.035,z,
          .08,.015,.25,
          '#7764a2',.4
        );
      }
    }

    // PAREDES Y TECHO

    g.layer=1;

    B(
      0,2.4,-9,
      18.3,4.8,.22,
      '#363b4b'
    );

    B(
      0,2.4,9,
      18.3,4.8,.22,
      '#393442'
    );

    B(
      -9,2.4,0,
      .22,4.8,18,
      '#353c4e'
    );

    B(
      9,2.4,0,
      .22,4.8,18,
      '#423749'
    );

    B(
      0,4.85,0,
      18,.2,18,
      '#272b35'
    );

    // PANELES DECORATIVOS

    for(let s of [-1,1]){

      for(let v=-7.6;v<8.5;v+=2){

        B(
          s*8.83,2.2,v,
          .13,3.8,1.8,
          '#292e40'
        );

        B(
          v,2.2,s*8.83,
          1.8,3.8,.13,
          '#303346'
        );

        B(
          s*8.72,2.2,v+.94,
          .17,4.4,.12,
          '#5d6070'
        );

        B(
          v+.94,2.2,s*8.72,
          .12,4.4,.17,
          '#5d6070'
        );
      }

      // TIRAS DE NEÓN

      for(let y of [.22,3.8,4.38]){

        B(
          s*8.61,y,0,
          .05,.05,17.2,

          s<0
            ?'#29d6ec'
            :'#f069b9',

          1
        );

        B(
          0,y,s*8.61,
          17.2,.05,.05,
          '#ad83fa',1
        );
      }
    }

    // VIGAS Y LUMINARIAS

    for(let z of [-7,-3.5,0,3.5,7]){

      B(
        0,4.66,z,
        17.7,.22,.24,
        '#414854'
      );

      for(let x of [-5,0,5]){

        B(
          x,4.49,z,
          2.7,.12,.34,
          '#161d29'
        );

        B(
          x,4.41,z,
          2.5,.04,.22,
          '#ffe6c4',1
        );
      }
    }

    // ==========================================
    // CARTELES Y ENTRADA
    // ==========================================

    g.layer=2;

    texture(

      {x:0,z:-8.48},

      0,3.98,0,

      8.2,.72,

      'GAME 101',
      'ARCADE LIFE',

      '#73f7e6',2
    );

    texture(

      {
        x:0,
        z:8.55,
        rot:Math.PI
      },

      0,3.02,0,

      2.2,.38,

      'SALIDA','EXIT',

      '#69ed9a',2
    );

    B(
      0,1.35,8.75,
      3,2.65,.18,
      '#172331'
    );

    for(let s of [-1,1]){

      B(
        s*.76,1.75,8.63,
        1.23,1.2,.05,
        '#53687b'
      );

      B(
        s*.18,1.1,8.57,
        .14,.08,.09,
        '#abb8c0'
      );
    }

    // ==========================================
    // SOFÁS Y ZONAS DE DESCANSO
    // ==========================================

    g.layer=3;

    for(let s of [-1,1]){

      let x=s*7;
      let z=5;

      block(x,z,1.5,3.2);

      // BASE DEL SOFÁ

      B(
        x,.33,z,
        1.3,.42,3.05,
        '#483041'
      );

      // ASIENTO

      B(
        x-s*.05,.62,z,
        1.12,.25,2.82,
        '#a06472'
      );

      // RESPALDO

      B(
        x+s*.55,1,z,
        .23,.9,3.1,
        '#75475b'
      );

      // REPOSABRAZOS

      for(let dz of [-1.4,1.4]){

        B(
          x,.8,z+dz,
          1.28,.32,.25,
          '#82546a'
        );
      }

      // COJINES

      for(let dz of [-.9,0,.9]){

        B(
          x-s*.04,.76,z+dz,
          1.03,.026,.84,
          '#bd8390'
        );
      }

      // MESAS DE BEBIDAS

      let tx=s*5.25;

      block(tx,z,1.45,1.45);

      C(
        tx,.83,z,
        .68,.12,
        '#8e654b',0,24
      );

      C(
        tx,.43,z,
        .09,.8,
        '#87919f'
      );

      C(
        tx,.05,z,
        .39,.09,
        '#282e3a'
      );

      drink(
        g,tx-.2,.9,z+.2,
        '#b74558'
      );

      drink(
        g,tx+.23,.9,z-.15,
        '#458ac9'
      );

      B(
        tx,.91,z+.32,
        .23,.02,.15,
        '#d7cdb5'
      );

      // PAPELERAS

      C(
        s*7.9,.4,7.3,
        .32,.8,
        '#434b54'
      );

      C(
        s*7.9,.82,7.3,
        .34,.06,
        '#9b9da3'
      );

      C(
        s*7.9,.856,7.3,
        .23,.02,
        '#141a21'
      );

      block(s*7.9,7.3,.7,.7);
    }

    // ==========================================
    // MÁQUINA EXPENDEDORA
    // ==========================================

    B(
      -7.3,1.25,7.9,
      1.25,2.5,.85,
      '#466475'
    );

    B(
      -7.3,1.35,7.43,
      1.09,1.6,.07,
      '#14283d'
    );

    for(let i=0;i<4;i++){

      for(let j=0;j<4;j++){

        B(

          -7.73+j*.28,
          .83+i*.31,
          7.36,

          .15,.22,.08,

          [
            '#d56355',
            '#6bb7c8',
            '#e5bd63',
            '#8a78c7'
          ][(i+j)%4],

          .25
        );
      }
    }

    texture(

      {
        x:-7.3,
        z:7.34,
        rot:Math.PI
      },

      0,2.31,0,

      1.08,.27,

      'DRINKS',
      'ICE COLD',

      '#6cf8e6'
    );

    block(-7.3,7.9,1.3,.9);

    // OBJETOS EN EL SUELO

    for(let i=0;i<16;i++){

      let x=Math.sin(i*7.2)*7.5;

      let z=5.8+Math.cos(i*2.7)*1.5;

      if(Math.abs(x)>1.4){

        B(
          x,.04,z,
          .12,.04,.17,

          [
            '#c8bca9',
            '#c45858',
            '#5b8fa8'
          ][i%3]
        );
      }
    }

    // ==========================================
    // FUTBOLÍN Y BILLAR
    // ==========================================

    for(let q of zones.filter(
      q=>q.kind!=='seat'
    )){

      let x=q.x;
      let z=q.z;

      block(x,z,1.65,2.6);

      g.place=q;

      // PATAS

      for(let a of [-.61,.61]){

        for(let b of [-1.03,1.03]){

          B(
            a,.46,b,
            .15,.9,.15,
            '#3b2927'
          );
        }
      }

      // CUERPO DE LA MESA

      B(
        0,.96,0,
        1.55,.18,2.45,

        q.kind==='pool'
          ?'#835239'
          :'#334153'
      );

      // SUPERFICIE DE JUEGO

      B(
        0,1.065,0,
        1.36,.04,2.21,

        q.kind==='pool'
          ?'#276849'
          :'#347554'
      );

      // BORDES

      for(let s of [-1,1]){

        B(
          s*.73,1.15,0,
          .12,.22,2.45,
          '#856344'
        );

        B(
          0,1.15,s*1.17,
          1.5,.22,.12,
          '#856344'
        );
      }

      if(q.kind==='football'){

        B(
          0,1.09,0,
          1.34,.012,.025,
          '#e7e5cd'
        );

        C(
          0,1.09,0,
          .25,.012,
          '#8bb78d',0,20
        );

      }else{

        for(let a of [-.65,.65]){

          for(let b of [-1.08,0,1.08]){

            C(
              a,1.1,b,
              .085,.025,
              '#11171d',0,12
            );
          }
        }
      }

      g.place=null;
    }

    // ==========================================
    // CONSTRUCCIÓN DE LAS MÁQUINAS
    // ==========================================

    for(let m of machines){

      g.place=m;

      let w=m.w;
      let col=m.c;

      // BASE

      B(
        0,.045,0,
        w+.2,.08,
        m.kind?2.9:1.75,
        '#111821'
      );

      // ========================================
      // SIMULADORES DE CONDUCCIÓN
      // ========================================

      if(m.kind){

        B(
          0,.36,.15,
          w,.52,2.65,

          m.kind==='bike'
            ?'#354e64'
            :'#4e283b'
        );

        // MONITOR

        B(
          0,1.75,-.87,
          w-.16,1.12,.23,
          '#465368'
        );

        B(
          0,1.75,-.735,
          w-.28,.94,.06,
          '#080d16'
        );

        B(
          0,2.44,-.87,
          w,.33,.28,
          '#242f42'
        );

        // SIMULADOR DE COCHES

        if(m.kind==='car'){

          for(let x of [-.78,.78]){

            for(let z of [-.65,.83]){

              oval(
                g,x,.32,z,
                .15,.25,.25,
                '#171c24',8,5
              );

              oval(
                g,x*1.10,.32,z,
                .042,.13,.13,
                '#9aa4ac',8,5
              );
            }
          }

          // ASIENTO DEL CONDUCTOR

          B(
            0,.8,.82,
            1,.28,.7,
            '#323943'
          );

          B(
            0,1.2,1.15,
            1,.8,.22,
            '#4e6073'
          );

          // SALPICADERO

          B(
            0,1.13,-.13,
            1.42,.25,.4,
            '#303b4f'
          );

          // VOLANTE

          ring(
            g,0,1.34,.13,
            .23,.045,
            '#161c27'
          );

          B(
            0,1.34,.12,
            .38,.07,.07,
            '#515864'
          );

        // SIMULADOR DE MOTOS

        }else{

          for(let z of [-.48,1.0]){

            oval(
              g,0,.34,z,
              .15,.31,.31,
              '#151921',10,6
            );

            oval(
              g,.15,.34,z,
              .04,.16,.16,
              '#9fa9b2',8,5
            );
          }

          // CARROCERÍA

          oval(
            g,0,.77,.35,
            .38,.33,.79,
            col,12,7
          );

          // ASIENTO

          B(
            0,1.02,.58,
            .38,.16,.65,
            '#212937'
          );

          // MANILLAR

          tube(
            g,
            [-.42,1.24,-.3],
            [.42,1.24,-.3],
            .042,
            '#9aa5b1'
          );

          for(let x of [-.43,.43]){

            B(
              x,1.24,-.3,
              .16,.09,.09,
              '#171c26'
            );
          }
        }

        g.place=null;

        texture(
          m,
          0,2.44,-.71,
          w-.12,.28,

          m.name,
          'RACING CLUB',

          col
        );

        m.screen=texture(
          m,
          0,1.75,-.697,
          w-.34,.87,
          '','',col
        );

        continue;
      }

      // ========================================
      // RECREATIVAS CLÁSICAS
      // ========================================

      g.cabinet(

        w,

        [
          [0,-.62],
          [0,.65],
          [1.1,.65],
          [1.19,.96],
          [1.36,.96],
          [1.48,.46],
          [2.43,.46],
          [2.58,.65],
          [2.98,.65],
          [3.12,.43],
          [3.12,-.62]
        ],

        '#28334a',
        '#41495d'
      );

      // PANEL INFERIOR

      B(
        0,.59,.69,
        w-.20,.84,.075,
        '#181e2c'
      );

      B(
        0,.63,.75,
        .66,.42,.045,
        '#59616d'
      );

      B(
        0,.74,.78,
        .27,.055,.02,
        col,.9
      );

      // MOLDURAS

      for(let s of [-1,1]){

        B(
          s*(w/2-.035),.65,.72,
          .06,1.1,.08,
          col,.95
        );

        B(
          s*(w/2-.035),2.02,.52,
          .065,1.1,.10,
          col,1
        );

        B(
          s*(w/2-.035),2.83,.70,
          .065,.43,.10,
          col,1
        );
      }

      // MONITOR

      B(
        0,2.04,.49,
        w-.13,1.08,.17,
        '#657084'
      );

      B(
        0,2.04,.58,
        w-.24,.94,.06,
        '#060a12'
      );

      // MARQUESINA SUPERIOR

      B(
        0,2.83,.70,
        w-.13,.44,.10,
        '#101625'
      );

      // PANEL DE MANDOS

      B(
        0,1.34,.73,
        w-.08,.11,.48,
        '#46536b'
      );

      B(
        0,1.30,.98,
        w-.08,.07,.05,
        col,.85
      );

      // JOYSTICK

      C(
        -w*.32,1.51,.77,
        .035,.20,
        '#b8c5cd'
      );

      oval(
        g,
        -w*.32,1.65,.77,
        .095,.095,.095,
        col
      );

      // BOTONES

      m.buttons=[

        [-w*.1,'#58aafa','prev'],

        [w*.07,'#ffcb59','next'],

        [w*.24,'#ff557d','start'],

        [w*.39,'#69f5ad','back']
      ];

      for(let [x,c] of m.buttons){

        C(
          x,1.42,.79,
          .095,.055,
          '#111623'
        );

        C(
          x,1.47,.79,
          .075,.055,
          c,.85
        );
      }

      g.place=null;

      // CARTELES PERSONALIZADOS

      texture(

        m,

        0,2.83,.765,

        w-.21,.38,

        m.tag+' '+m.name,

        'GAME 101 / FREE PLAY',

        col
      );

      texture(

        m,

        0,.27,.75,

        w-.24,.18,

        m.name,

        'ARCADE CLUB',

        col
      );

      // DISEÑO DE LOS LATERALES

      for(let s of [-1,1]){

        let q=transform(
          [s*(w/2+.011),0,0],m
        );

        texture(

          {
            x:q[0],
            z:q[2],
            rot:m.rot+s*Math.PI/2
          },

          0,1.88,0,

          .88,1.42,

          m.tag,

          m.name,

          col
        );
      }

      // PANTALLA INTERACTIVA

      m.screen=texture(

        m,

        0,2.04,.617,

        w-.30,.88,

        '','',

        col
      );
    }
  }

  // ==========================================
  // VISITANTES: RUTAS Y DESTINOS
  // ==========================================

  const nodes=[

    [0,6.8],
    [0,2],
    [0,-3.2],

    [-4.7,-4.65],
    [0,-4.65],
    [4.7,-4.65],

    [-6.3,-.2],
    [6.3,-.2],

    [-4.3,6.5],
    [4.3,6.5],

    [-3.4,-3],
    [3.4,-3]
  ];

  const links=[

    [1,8,9],
    [0,2],
    [1,3,4,5,10,11],

    [2,10],
    [2],
    [2,11],

    [10],
    [11],

    [0],
    [0],

    [2,3,6],
    [2,5,7]
  ];

  const people=[

    '#b05463',
    '#3c8495',
    '#927044',
    '#5969a0',
    '#567e60',
    '#86719d',
    '#b0a191'

  ].map((col,i)=>({

    x:nodes[i][0],

    z:nodes[i][1],

    node:i,

    to:i,

    rot:0,

    t:1+i*.7,

    act:'idle',

    phase:i,

    col,

    skin:[
      '#d4a17c',
      '#9e6d4d',
      '#e0b69a'
    ][i%3],

    hair:[
      '#382b29',
      '#242632',
      '#806043'
    ][i%3],

    h:.94+i%3*.045
  }));

  // ==========================================
  // MODELO HUMANO ARTICULADO
  // ==========================================

  function actor(g,p){

    g.place={
      x:p.x,
      z:p.z,
      rot:p.rot
    };

    let h=p.h;

    let s=p.act==='walk'
      ?Math.sin(p.phase)*.24
      :0;

    let bob=Math.abs(s)*.13;

    let skin=p.skin;

    // SOMBRA

    g.cylinder(
      0,.025,0,
      .30,.013,
      '#34343b',0,12
    );

    // TORSO

    oval(
      g,0,1.18*h+bob,0,
      .23,.3*h,.14,
      p.col
    );

    oval(
      g,0,.9*h+bob,0,
      .18,.13,.12,
      '#303b4b'
    );

    // CUELLO

    tube(
      g,
      [0,1.39*h+bob,0],
      [0,1.52*h+bob,0],
      .07,
      skin
    );

    // CABEZA

    oval(
      g,0,1.65*h+bob,0,
      .134,.18*h,.128,
      skin
    );

    // PELO

    oval(
      g,0,1.76*h+bob,-.025,
      .142,.105,.13,
      p.hair
    );

    // NARIZ

    oval(
      g,0,1.65*h+bob,.126,
      .032,.04,.035,
      skin,6,4
    );

    for(let d of [-1,1]){

      // OJOS

      oval(
        g,d*.057,1.69*h+bob,.119,
        .022,.013,.012,
        '#282530',6,4
      );

      // OREJAS

      oval(
        g,d*.134,1.64*h+bob,0,
        .025,.048,.025,
        skin,6,4
      );

      // PIERNAS

      let hip=[
        d*.10,.87*h+bob,0
      ];

      let knee=[
        d*.1,.46*h,d*s*.45
      ];

      let foot=[
        d*.11,.12,d*s
      ];

      tube(
        g,hip,knee,
        .085,'#394657'
      );

      tube(
        g,knee,foot,
        .068,'#303a4d'
      );

      // ZAPATOS

      oval(
        g,d*.11,.085,d*s+.07,
        .087,.07,.15,
        '#d0d5d9',8,4
      );

      // BRAZOS

      let a=[
        d*.23,1.39*h+bob,0
      ];

      let el=[
        d*.29,
        1.14*h+bob,
        -d*s*.65
      ];

      let hand=[
        d*.29,.94*h+bob,-d*s
      ];

      // ANIMACIÓN DE JUGAR

      if(p.act==='play'){

        el=[
          d*.26,1.17*h,.23
        ];

        hand=[
          d*.20,
          1.3*h,
          .41+Math.sin(p.phase*2+d)*.07
        ];

      // BEBER O FUMAR

      }else if(

        (p.act==='drink'||p.act==='smoke')&&d===1

      ){

        el=[
          .30,1.16*h,.21
        ];

        hand=[
          .13,
          1.30*h+Math.sin(p.phase)*.22,
          .25
        ];

      // CONVERSAR

      }else if(p.act==='talk'&&d===1){

        hand=[
          .45,
          1.25*h+Math.sin(p.phase)*.16,
          .22
        ];
      }

      tube(
        g,a,el,
        .076,p.col
      );

      tube(
        g,el,hand,
        .056,skin
      );

      oval(
        g,...hand,
        .065,.07,.06,
        skin,8,4
      );

      // BEBIDA EN LA MANO

      if(p.act==='drink'&&d===1){

        drink(
          g,
          hand[0],
          hand[1]-.02,
          hand[2]+.06,

          '#bc4a63'
        );
      }

      // ANIMACIÓN AMBIENTAL DE HUMO

      if(p.act==='smoke'&&d===1){

        g.box(
          hand[0],
          hand[1]+.05,
          hand[2]+.065,

          .024,.024,.12,

          '#d7d4ca'
        );

        for(let j=0;j<3;j++){

          let q=(p.phase*.22+j*.28)%1;

          oval(
            g,
            hand[0]+q*.08,
            hand[1]+.12+q*.5,
            hand[2]+.13,

            .018+q*.025,
            .026,
            .018+q*.025,

            '#777d86',
            6,3
          );
        }
      }
    }

    g.place=null;
  }

  // ==========================================
  // COMPORTAMIENTO AUTÓNOMO
  // ==========================================

  function crowd(g,dt){

    for(let p of people){

      p.phase+=dt*(
        p.act==='walk'?8:2.4
      );

      if(p.act==='walk'){

        let q=nodes[p.to];

        let dx=q[0]-p.x;
        let dz=q[1]-p.z;

        let d=Math.hypot(dx,dz);

        if(d<.08){

          p.node=p.to;

          p.act=

            p.node>=3&&p.node<=7

              ?'play'

              :p.node===8||p.node===9

                ?(Math.random()<.85
                  ?'drink'
                  :'smoke')

                :'talk';

          p.t=2+Math.random()*6;

          if(p.act==='play'){

            let m=[

              [-4.7,-6.3],
              [0,-6.3],
              [4.7,-6.3],
              [-7.9,-.2],
              [7.9,-.2]

            ][p.node-3];

            p.rot=Math.atan2(
              m[0]-p.x,
              m[1]-p.z
            );
          }

        }else{

          p.rot=Math.atan2(dx,dz);

          let v=Math.min(d,dt*.7);

          p.x+=dx/d*v;

          p.z+=dz/d*v;
        }

      }else if((p.t-=dt)<=0){

        p.to=links[p.node][
          Math.floor(
            Math.random()*links[p.node].length
          )
        ];

        p.act='walk';
      }

      actor(g,p);
    }
  }

  // ==========================================
  // ESTADO DEL FUTBOLÍN Y DEL BILLAR
  // ==========================================

  const rods=Array.from(

    {length:6},

    ()=>({
      slide:0,
      angle:0
    })
  );

  const balls=Array.from(

    {length:6},

    (_,i)=>({

      x:i?((i%3)-1)*.15:0,

      z:i?-.4-Math.floor(i/3)*.17:.5,

      vx:0,

      vz:0
    })
  );

  let fb={
    x:0,
    z:0,
    vx:0,
    vz:0
  };

  // ==========================================
  // FÍSICA DE LAS BOLAS
  // ==========================================

  function physics(dt){

    for(let b of [...balls,fb]){

      b.x+=b.vx*dt;

      b.z+=b.vz*dt;

      // REBOTES

      if(Math.abs(b.x)>.58){

        b.x=clamp(
          b.x,-.58,.58
        );

        b.vx*=-.8;
      }

      if(Math.abs(b.z)>1){

        b.z=clamp(
          b.z,-1,1
        );

        b.vz*=-.8;
      }

      // FRICCIÓN

      b.vx*=Math.exp(-dt*1.4);

      b.vz*=Math.exp(-dt*1.4);
    }

    // COLISIONES ENTRE BOLAS DE BILLAR

    for(let i=0;i<balls.length;i++){

      for(let j=i+1;j<balls.length;j++){

        let a=balls[i];
        let b=balls[j];

        let dx=b.x-a.x;
        let dz=b.z-a.z;

        let d=Math.hypot(dx,dz);

        if(d>0&&d<.105){

          let nx=dx/d;
          let nz=dz/d;

          let v=
            (a.vx-b.vx)*nx+
            (a.vz-b.vz)*nz;

          a.x-=nx*(.105-d)/2;
          a.z-=nz*(.105-d)/2;

          b.x+=nx*(.105-d)/2;
          b.z+=nz*(.105-d)/2;

          if(v>0){

            a.vx-=v*nx;
            a.vz-=v*nz;

            b.vx+=v*nx;
            b.vz+=v*nz;
          }
        }
      }
    }
  }

  // ==========================================
  // ELEMENTOS MÓVILES DE LAS MESAS
  // ==========================================

  function tables(g){

    // FUTBOLÍN

    g.place=zones[2];

    rods.forEach((r,i)=>{

      let z=-.87+i*.35;

      // BARRA METÁLICA

      tube(

        g,

        [-.94+r.slide,1.34,z],

        [.94+r.slide,1.34,z],

        .024,

        '#b9c3cf'
      );

      // MANGO

      g.box(

        (i%2?.92:-.92)+r.slide,

        1.34,z,

        .15,.065,.065,

        '#222734'
      );

      // FIGURAS DEL FUTBOLÍN

      for(let x of [-.42,0,.42]){

        x+=r.slide;

        let p=[

          x,

          1.34-.18*Math.cos(r.angle),

          z+.18*Math.sin(r.angle)
        ];

        tube(

          g,

          [x,1.34,z],

          p,

          .055,

          i%2
            ?'#cc5b65'
            :'#65a8d1'
        );

        oval(

          g,

          x,1.40,z,

          .06,.06,.06,

          i%2
            ?'#e98a79'
            :'#9bd8f1',

          6,4
        );
      }
    });

    oval(
      g,
      fb.x,1.12,fb.z,
      .045,.045,.045,
      '#f3e8cc',8,4
    );

    // BILLAR

    g.place=zones[3];

    balls.forEach((b,i)=>{

      oval(

        g,

        b.x,1.14,b.z,

        .052,.052,.052,

        [
          '#ffffff',
          '#e4bc4d',
          '#c45c58',
          '#568dc9',
          '#755caf',
          '#dd8846'
        ][i],

        8,5
      );
    });

    g.place=null;
  }

  // ==========================================
  // MANEJO DE LAS BARRAS
  // ==========================================

  function setRod(i,slide,angle){

    let r=rods[i];

    r.slide=clamp(
      slide,-.18,.18
    );

    if(

      Math.abs(angle-r.angle)>.2&&

      Math.abs(fb.z-(-.87+i*.35))<.25&&

      [-.42,0,.42].some(x=>

        Math.abs(fb.x-x-r.slide)<.15
      )

    ){

      fb.vz=(angle>r.angle?1:-1)*1.7;

      fb.vx=r.slide*2;
    }

    r.angle=angle;
  }

  // GOLPEAR LA BOLA BLANCA

  function strike(angle){

    balls[0].vx=Math.sin(angle)*2;

    balls[0].vz=Math.cos(angle)*2;
  }

  // EXPORTACIÓN DE FUNCIONES

  return {

    zones,

    build,

    crowd,

    tables,

    physics,

    setRod,

    strike,

    getRod:i=>({...rods[i]})
  };

})();
