
/* GAME 101 V0.3
   LIVING ARCADE
   Salón vivo y controles universales
*/

'use strict';

(()=>{

const $=id=>document.getElementById(id);
const E=G101;

const {
  Geometry,add,sub,mul,norm,mix,
  clamp,transform,inverse,ray,hitBox
}=E;

const cross=(a,b)=>[
  a[1]*b[2]-a[2]*b[1],
  a[2]*b[0]-a[0]*b[2],
  a[0]*b[1]-a[1]*b[0]
];

const P=[
  '#50f5e5','#ff638f',
  '#ffcf69','#ac87ff'
];

const K=[
  ['a','d','w','s'],
  ['arrowleft','arrowright','arrowup','arrowdown'],
  ['j','l','i','k'],
  ['f','h','t','g']
];

let canvas=$('scene');
let R;

try{

  R=new E.Renderer(canvas);

}catch{

  let c=canvas.cloneNode();

  canvas.replaceWith(c);
  canvas=c;

  try{

    R=new E.SoftwareRenderer(canvas);

  }catch{

    $('error').hidden=false;
    return;
  }
}

$('quality').textContent=R.gl
  ?'WEBGL / V0.3'
  :'CANVAS / V0.3';

// ==========================================
// CONFIGURACIÓN DE LAS MÁQUINAS
// ==========================================

const machines=[

  {
    name:'SOLO',
    tag:'1P',
    c:'#38e8e3',
    x:-4.7,
    z:-6.3,
    rot:0,
    w:1.75,

    games:[
      'breaker',
      'memory',
      'meteor1',
      'reflex1'
    ]
  },

  {
    name:'DUO',
    tag:'2P',
    c:'#69ed9a',
    x:0,
    z:-6.3,
    rot:0,
    w:2.05,

    games:[
      'defense',
      'ttt',
      'reflex2',
      'turbo2',
      'meteor2',
      'quiz2'
    ]
  },

  {
    name:'TRIO',
    tag:'3P',
    c:'#ffce66',
    x:4.7,
    z:-6.3,
    rot:0,
    w:2.3,

    games:[
      'sprint',
      'reflex3',
      'turbo3',
      'meteor3',
      'quiz3',
      'bomb3',
      'spy3',
      'mime3',
      'taboo3'
    ]
  },

  {
    name:'PARTY',
    tag:'4P',
    c:'#b08aff',
    x:-7.9,
    z:-.2,
    rot:Math.PI/2,
    w:2.5,

    games:[
      'arena',
      'reflex4',
      'turbo4',
      'meteor4',
      'quiz4',
      'bomb4',
      'spy4',
      'mime4',
      'taboo4'
    ]
  },

  {
    name:'BATTLE',
    tag:'VS',
    c:'#ff639b',
    x:7.9,
    z:-.2,
    rot:-Math.PI/2,
    w:2,

    games:[
      'pong',
      'ttt',
      'reflex2',
      'turbo2',
      'meteor2'
    ]
  }
];

const geo=new Geometry();

const B=(...a)=>geo.box(...a);
const CY=(...a)=>geo.cylinder(...a);

const furniture=[];

let seed=71;

function rand(){

  seed=(seed*1664525+1013904223)>>>0;

  return seed/4294967296;
}

function range(a,b){
  return a+(b-a)*rand();
}

// ==========================================
// TEXTURAS ORIGINALES
// ==========================================

function text(c,s,x,y,n,col='#fff'){

  c.font=`900 ${n}px system-ui`;
  c.textAlign='center';
  c.textBaseline='middle';
  c.fillStyle=col;
  c.fillText(s,x,y);
}

function texture(
  m,x,y,z,w,h,paint,layer=3
){

  let c=document.createElement('canvas');

  c.width=640;
  c.height=360;

  paint(c.getContext('2d'));

  let g=new Geometry();

  g.place=m;
  g.layer=layer;

  g.plane(x,y,z,w,h);

  return R.mesh(g,c);
}

function sign(c,title,sub,col){

  let g=c.createLinearGradient(0,0,640,360);

  g.addColorStop(0,'#2d3856');
  g.addColorStop(.5,'#101828');
  g.addColorStop(1,'#080c18');

  c.fillStyle=g;
  c.fillRect(0,0,640,360);

  c.strokeStyle=col;
  c.lineWidth=7;
  c.strokeRect(12,12,616,336);

  for(let i=0;i<8;i++){

    c.strokeStyle=col+'55';
    c.lineWidth=3;

    c.beginPath();
    c.moveTo(i*100-200,360);
    c.lineTo(i*100+80,0);
    c.stroke();
  }

  c.shadowColor=col;
  c.shadowBlur=14;

  text(c,title,320,145,
    title.length>13?47:70,col);

  c.shadowBlur=0;

  text(c,sub,320,248,27);
}

function art(c,m){

  let g=c.createLinearGradient(0,0,640,360);

  g.addColorStop(0,'#111a30');
  g.addColorStop(.48,m.c+'aa');
  g.addColorStop(1,'#0b1021');

  c.fillStyle=g;
  c.fillRect(0,0,640,360);

  for(let i=0;i<12;i++){

    c.fillStyle=i%2
      ?m.c+'44'
      :'#07131d77';

    c.beginPath();

    c.moveTo(i*72-240,360);
    c.lineTo(i*72-180,360);
    c.lineTo(i*72+150,0);
    c.lineTo(i*72+90,0);

    c.fill();
  }

  c.lineWidth=5;
  c.strokeStyle=m.c;

  c.strokeRect(12,12,616,336);

  c.save();
  c.translate(320,125);
  c.rotate(-.16);

  c.strokeStyle='#e2f1ff';
  c.lineWidth=7;

  c.beginPath();

  for(let i=0;i<=6;i++){

    let a=i*Math.PI/3;

    c.lineTo(
      91*Math.cos(a),
      77*Math.sin(a)
    );
  }

  c.stroke();
  c.restore();

  text(c,m.tag,320,126,78,'#f4fcff');
  text(c,m.name,320,258,64,m.c);
}

// ==========================================
// SUELO DEL SALÓN
// ==========================================

geo.layer=0;

B(0,-.16,0,19,.3,19,'#222734');

for(let x=-9;x<9;x++){

  for(let z=-9;z<9;z++){

    B(
      x+.5,-.012,z+.5,
      .98,.024,.98,

      (x+z)%2
        ?'#303748'
        :'#414858'
    );
  }
}

// ALFOMBRA Y PASILLO CENTRAL

geo.layer=.2;

B(0,.015,0,4,.02,16,'#29223d');

for(let s of [-1,1]){

  B(
    s*1.98,.038,0,
    .06,.02,16,
    '#5ad5ef',.85
  );

  for(let z=-7.6;z<8;z+=.75){

    B(
      s*1.64,.038,z,
      .13,.025,.32,
      '#9678b2',.4
    );
  }
}

for(let z=-7;z<8;z+=1){

  B(
    0,.035,z,
    .26,.02,.22,
    '#53516b',.2
  );
}

// ==========================================
// CUATRO PAREDES Y TECHO
// ==========================================

geo.layer=1;

B(0,2.4,-9,18.3,4.8,.22,'#323b50');
B(0,2.4,9,18.3,4.8,.22,'#34303f');

B(-9,2.4,0,.22,4.8,18,'#2a3448');
B(9,2.4,0,.22,4.8,18,'#393044');

B(0,4.85,0,18,.2,18,'#202632');

// PANELES Y MOLDURAS

for(let s of [-1,1]){

  for(let v=-7.7;v<8.5;v+=2){

    B(
      s*8.84,2.24,v,
      .12,3.8,1.8,'#3b4053'
    );

    B(
      v,2.24,s*8.84,
      1.8,3.8,.12,'#383d51'
    );

    B(
      s*8.74,2.35,v+.94,
      .16,4.5,.10,'#50576a'
    );

    B(
      v+.94,2.35,s*8.74,
      .10,4.5,.16,'#50576a'
    );
  }

  for(let y of [.22,3.78,4.35]){

    B(
      s*8.67,y,0,
      .055,.055,17.4,

      s<0?'#29c8ee':'#eb59b0',
      .95
    );

    B(
      0,y,s*8.67,
      17.4,.055,.055,
      '#a779fa',.95
    );
  }
}

// VIGAS Y LUMINARIAS

for(let z=-7.4;z<8;z+=3.7){

  B(
    0,4.66,z,
    17.7,.25,.25,'#4b5360'
  );

  for(let x of [-5,0,5]){

    B(
      x,4.53,z,
      3.1,.07,.29,'#151c2d'
    );

    B(
      x,4.47,z,
      2.8,.04,.16,'#d0e7ff',1
    );
  }
}

// ==========================================
// CARTELES Y ENTRADA
// ==========================================

geo.layer=2;

B(
  0,3.98,-8.58,
  8.5,.86,.15,'#0b1120'
);

texture(
  {x:0,z:-8.48},
  0,3.98,0,8.3,.73,

  c=>sign(
    c,'GAME 101',
    'LIVING ARCADE CLUB',
    '#73f7e6'
  ),2
);

// PUERTA DE ENTRADA

B(0,1.34,8.78,3.1,2.65,.17,'#171c27');

B(0,1.36,8.66,.08,2.5,.07,'#6e7885');

for(let s of [-1,1]){

  B(
    s*.8,1.78,8.66,
    1.18,1.24,.055,'#455971'
  );

  B(
    s*.19,1.15,8.57,
    .14,.08,.08,'#b7c1ce'
  );
}

texture(
  {x:0,z:8.6,rot:Math.PI},
  0,3.04,0,2.2,.35,

  c=>sign(c,'SALIDA','EXIT','#69ed9a'),
  2
);

for(let s of [-1,1]){

  texture(

    {
      x:s*8.57,
      z:4.8,
      rot:-s*Math.PI/2
    },

    0,2.65,0,2.7,1.5,

    c=>sign(
      c,
      s<0?'FREE PLAY':'HIGH SCORE',
      s<0?'ZONA SOCIAL':'GAME 101',
      s<0?'#6cf8e6':'#ff639b'
    ),2
  );
}

for(let x of [-4.7,4.7]){

  texture(
    {x,z:-8.48},
    0,3.98,0,2.1,.68,

    c=>sign(
      c,
      x<0?'PLAY':'LEVEL UP',
      'ARCADE / 101',
      x<0?'#62d7ff':'#ffb96a'
    ),2
  );
}

// CONDUCTOS SUPERIORES

for(let x of [-6.5,6.5]){

  B(
    x,4.61,0,
    .33,.23,17,'#6b7282'
  );

  for(let z=-7;z<8;z+=2.4){

    B(
      x,4.44,z,
      .42,.07,.15,'#8794a2'
    );
  }
}

// ==========================================
// MOBILIARIO Y BEBIDAS
// ==========================================

geo.layer=3;

function drink(x,y,z,col){

  CY(
    x,y+.13,z,
    .075,.25,col,.15,12
  );

  CY(
    x,y+.265,z,
    .071,.016,'#b9c3cf',.35,12
  );

  CY(
    x,y+.28,z,
    .024,.013,'#222a35',0,8
  );
}

function table(x,z){

  furniture.push({
    x,z,w:1.6,d:1.6
  });

  CY(
    x,.83,z,
    .78,.13,'#6a5046',0,24
  );

  CY(
    x,.43,z,
    .095,.8,'#78818d',0,12
  );

  CY(
    x,.07,z,
    .43,.09,'#252c37',0,16
  );

  drink(x-.25,.90,z+.2,'#d25d5a');
  drink(x+.27,.90,z-.2,'#478eb8');

  B(
    x,.91,z+.32,
    .26,.018,.16,'#ddd4bd'
  );

  B(
    x+.1,.94,z+.31,
    .11,.025,.06,'#d69d4c'
  );
}

// SOFÁS Y ZONAS DE DESCANSO

for(let s of [-1,1]){

  let x=s*7.1;
  let z=5.1;

  furniture.push({
    x,z,w:1.4,d:3.2
  });

  B(
    x,.34,z,
    1.28,.45,3.05,'#382f4a'
  );

  B(
    x-s*.05,.63,z,
    1.08,.22,2.82,'#79576e'
  );

  B(
    x+s*.55,1,z,
    .20,.89,3.1,'#574257'
  );

  for(let dz of [-1.4,1.4]){

    B(
      x,.81,z+dz,
      1.22,.28,.22,'#62485f'
    );
  }

  for(let dz of [-.9,0,.9]){

    B(
      x-s*.03,.76,z+dz,
      .98,.028,.84,'#936d83'
    );
  }

  table(s*5.25,4.8);

  // PAPELERAS

  CY(
    s*7.8,.41,7.35,
    .32,.80,'#3b4650',0,16
  );

  CY(
    s*7.8,.83,7.35,
    .34,.08,'#89939b',0,16
  );

  CY(
    s*7.8,.875,7.35,
    .22,.02,'#141a23',0,16
  );

  furniture.push({
    x:s*7.8,z:7.35,w:.7,d:.7
  });
}

// MÁQUINA EXPENDEDORA DE BEBIDAS

B(
  -6.9,1.3,7.9,
  1.35,2.6,.85,'#374f60'
);

furniture.push({
  x:-6.9,z:7.9,w:1.4,d:.9
});

B(
  -6.9,1.4,7.43,
  1.18,1.58,.08,'#101d2d'
);

for(let i=0;i<4;i++){

  for(let j=0;j<4;j++){

    B(
      -7.35+j*.30,
      .92+i*.31,
      7.36,

      .16,.22,.07,
      P[(i+j)%4],.35
    );
  }
}

texture(

  {
    x:-6.9,
    z:7.35,
    rot:Math.PI
  },

  0,2.36,0,1.1,.27,

  c=>sign(c,'DRINKS','ICE COLD','#6cf8e6')
);

// OBJETOS Y ENVOLTORIOS EN EL SUELO

for(let i=0;i<17;i++){

  let x=range(-7.4,7.4);
  let z=range(1.7,7.6);

  if(Math.abs(x)<2)continue;

  let col=[
    '#c9bfb1','#ce685f','#5b99b6'
  ][i%3];

  B(
    x,.045,z,
    .11,.045,.18,col,.12
  );
}

// ==========================================
// MÁQUINAS RECREATIVAS
// ==========================================

for(let m of machines){

  geo.place=m;

  let w=m.w;
  let col=m.c;

  B(
    0,.045,.05,
    w+.28,.08,1.72,'#151924'
  );

  B(
    0,.09,.05,
    w+.12,.035,1.55,col,.65
  );

  geo.cabinet(

    w,

    [
      [0,-.62],
      [0,.65],
      [1.10,.65],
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
    w-.20,.84,.075,'#181e2c'
  );

  B(
    0,.62,.75,
    .66,.42,.045,'#4e5866'
  );

  B(
    0,.73,.78,
    .27,.055,.02,col,.8
  );

  B(
    0,.52,.78,
    .30,.055,.02,'#101522'
  );

  // MOLDURAS LATERALES

  for(let s of [-1,1]){

    B(
      s*(w/2-.035),.65,.72,
      .06,1.1,.08,col,.95
    );

    B(
      s*(w/2-.035),2.02,.52,
      .065,1.10,.10,col,1
    );

    B(
      s*(w/2-.035),2.82,.70,
      .065,.43,.10,col,1
    );

    for(let i=0;i<5;i++){

      B(
        s*(w/2-.23),
        .86-i*.09,
        .75,
        .19,.038,.025,'#090f18'
      );
    }
  }

  // MARCO DEL MONITOR

  B(
    0,2.04,.49,
    w-.13,1.08,.17,'#657084'
  );

  B(
    0,2.04,.58,
    w-.24,.94,.06,'#060a12'
  );

  B(
    0,2.83,.70,
    w-.13,.44,.10,'#101625'
  );

  // PANEL DE MANDOS

  B(
    0,1.34,.73,
    w-.08,.11,.48,'#46536b'
  );

  B(
    0,1.30,.98,
    w-.08,.07,.05,col,.85
  );

  // JOYSTICK

  CY(
    -w*.32,1.43,.77,
    .13,.06,'#111a27',0,12
  );

  CY(
    -w*.32,1.54,.77,
    .036,.19,'#bdc9d4',0,12
  );

  CY(
    -w*.32,1.65,.77,
    .095,.11,col,.65,12
  );

  // BOTONES INTERACTIVOS

  m.buttons=[

    [-w*.10,'#58aafa','prev'],
    [w*.07,'#ffcb59','next'],
    [w*.24,'#ff557d','start'],
    [w*.39,'#69f5ad','back']
  ];

  for(let [x,c] of m.buttons){

    CY(
      x,1.42,.79,
      .095,.055,'#111623',0,12
    );

    CY(
      x,1.47,.79,
      .075,.055,c,.85,12
    );
  }

  geo.place=null;

  // MARQUESINAS PERSONALIZADAS

  texture(
    m,0,2.83,.765,w-.21,.38,

    c=>sign(
      c,m.tag+' '+m.name,
      'GAME 101 / FREE PLAY',col
    )
  );

  texture(
    m,0,.27,.75,w-.24,.18,

    c=>sign(
      c,m.name,'ARCADE CLUB',col
    )
  );

  // ARTE LATERAL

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

      0,1.88,0,.9,1.42,

      c=>art(c,m)
    );
  }

  m.screen=texture(
    m,0,2.04,.617,
    w-.30,.88,()=>{}
  );

  m.index=0;
}

R.mesh(geo);

// ==========================================
// VISITANTES AUTÓNOMOS
// ==========================================

// NODOS DE NAVEGACIÓN

const nodes=[

  [0,6],
  [0,2],
  [0,-3],

  [-4.7,-4.65],
  [0,-4.65],
  [4.7,-4.65],

  [-6.15,-.2],
  [6.15,-.2],

  [-3.4,4.5],
  [3.4,4.5],

  [-3.6,0],
  [3.6,0]
];

const links=[

  [1,8,9],
  [0,2,10,11],
  [1,3,4,5,10,11],

  [2,10],
  [2],
  [2,11],

  [10],
  [11],

  [0,10],
  [0,11],

  [1,2,3,6,8],
  [1,2,5,7,9]
];

const shirts=[

  '#b05463',
  '#3c8495',
  '#927044',
  '#5969a0',
  '#567e60',
  '#86719d',
  '#b0a191'
];

const people=shirts.map((col,i)=>({

  x:nodes[i][0]+.12,
  z:nodes[i][1]+.12,

  node:i,
  to:i,
  rot:0,

  t:1+i*.5,

  act:'idle',

  phase:i*1.2,

  col,

  skin:[
    '#d4a17c','#9e6d4d','#e0b69a'
  ][i%3],

  height:.92+(i%3)*.06
}));

let crowdMesh=null;
let crowdClock=0;

// ==========================================
// MODELOS ARTICULADOS
// ==========================================

function limb(g,a,b,width,col){

  let v=sub(b,a);

  let side=norm(

    E.dot(v,[0,0,1])**2/E.dot(v,v)>.9

      ?cross(v,[1,0,0])
      :cross(v,[0,0,1])
  );

  let up=norm(cross(v,side));

  let s=mul(side,width/2);
  let u=mul(up,width/2);

  let A=[

    add(add(a,s),u),
    add(sub(a,s),u),
    sub(sub(a,s),u),
    sub(add(a,s),u)
  ];

  let D=A.map(p=>add(p,v));

  for(let i=0;i<4;i++){

    g.quad(
      A[i],D[i],
      D[(i+1)%4],
      A[(i+1)%4],
      col
    );
  }

  g.quad(...A,col);
  g.quad(...D.slice().reverse(),col);
}

function actor(g,p){

  g.place={
    x:p.x,
    z:p.z,
    rot:p.rot
  };

  let h=p.height;
  let walking=p.act==='walk';

  let s=walking
    ?Math.sin(p.phase)*.24
    :0;

  let bob=walking
    ?Math.abs(Math.sin(p.phase))*.045
    :0;

  let skin=p.skin;
  let cl=p.col;

  // SOMBRA SIMULADA

  g.cylinder(
    0,.025,0,
    .34,.013,'#252631',0,12
  );

  // TORSO

  g.box(
    0,1.19*h+bob,0,
    .41,.52*h,.25,cl
  );

  g.box(
    0,.88*h+bob,0,
    .33,.18,.23,'#293348'
  );

  // CUELLO

  g.cylinder(
    0,1.49*h+bob,0,
    .07,.12,skin,0,8
  );

  // CABEZA Y PELO

  g.box(
    0,1.68*h+bob,0,
    .26,.29*h,.24,skin
  );

  g.box(
    0,1.82*h+bob,-.015,
    .275,.10,.25,'#302930'
  );

  // NARIZ

  g.box(
    0,1.67*h+bob,.128,
    .05,.06,.045,skin
  );

  // OJOS

  for(let d of [-1,1]){

    g.box(
      d*.07,1.71*h+bob,.13,
      .035,.025,.018,'#222734'
    );
  }

  // PIERNAS Y BRAZOS

  for(let d of [-1,1]){

    let hip=[
      d*.10,.87*h+bob,0
    ];

    let knee=[
      d*.10,.47*h,d*s*.4
    ];

    let foot=[
      d*.11,.11,d*s
    ];

    limb(g,hip,knee,.15,'#394657');
    limb(g,knee,foot,.13,'#303a4d');

    // ZAPATOS

    g.box(
      d*.11,.08,d*s+.06,
      .17,.13,.29,'#d0d5d9'
    );

    let a=[
      d*.25,1.39*h+bob,0
    ];

    let el=[
      d*.29,1.15*h+bob,-d*s*.65
    ];

    let hand=[
      d*.29,.94*h+bob,-d*s
    ];

    // ANIMACIÓN DE JUGAR

    if(p.act==='play'){

      el=[
        d*.28,1.19*h,.22
      ];

      hand=[
        d*.22,
        1.28*h,
        .43+Math.sin(p.phase*2+d)*.06
      ];

    // GESTOS DE BEBER Y FUMAR

    }else if(
      (p.act==='drink'||p.act==='smoke')&&d===1
    ){

      el=[
        .30,1.16*h,.21
      ];

      let f=(Math.sin(p.phase)+1)/2;

      hand=[
        .17,
        1.20*h+f*.42,
        .27
      ];

    // GESTOS DE CONVERSACIÓN

    }else if(p.act==='talk'&&d===1){

      hand=[
        .45,
        1.32*h+Math.sin(p.phase)*.15,
        .22
      ];
    }

    limb(g,a,el,.15,cl);
    limb(g,el,hand,.11,skin);

    g.box(...hand,.12,.12,.12,skin);

    // LATA EN LA MANO

    if(d===1&&p.act==='drink'){

      g.cylinder(
        hand[0],
        hand[1]+.09,
        hand[2]+.025,
        .045,.17,'#c45566',.15,8
      );
    }

    // DETALLE AMBIENTAL DE HUMO

    if(d===1&&p.act==='smoke'){

      g.box(
        hand[0],
        hand[1]+.06,
        hand[2]+.06,
        .025,.025,.12,'#d6d3c7'
      );

      g.box(
        hand[0],
        hand[1]+.06,
        hand[2]+.12,
        .025,.025,.02,'#c56e55',.5
      );

      for(let j=0;j<3;j++){

        let q=(p.phase*.4+j*.24)%1;

        g.cylinder(
          hand[0]+q*.10,
          hand[1]+.13+q*.5,
          hand[2]+.14,
          .017+q*.027,
          .025,'#777d86',.1,6
        );
      }
    }
  }

  g.place=null;
}

// ==========================================
// COMPORTAMIENTOS DE LOS VISITANTES
// ==========================================

function updateCrowd(dt){

  for(let p of people){

    p.phase+=dt*(
      p.act==='walk'?8:2.3
    );

    if(p.act==='walk'){

      let q=nodes[p.to];

      let dx=q[0]-p.x;
      let dz=q[1]-p.z;

      let d=Math.hypot(dx,dz);

      if(d<.09){

        p.node=p.to;

        p.act=[3,4,5,6,7].includes(p.node)

          ?'play'

          :[8,9].includes(p.node)

            ?(rand()<.8?'drink':'smoke')

            :'talk';

        p.t=range(2.5,8);

        if(p.act==='play'){

          let m=machines[
            [3,4,5,6,7].indexOf(p.node)
          ];

          p.rot=Math.atan2(
            m.x-p.x,
            m.z-p.z
          );
        }

      }else{

        p.rot=Math.atan2(dx,dz);

        let speed=Math.min(d,dt*.77);

        p.x+=dx/d*speed;
        p.z+=dz/d*speed;
      }

    }else{

      p.t-=dt;

      if(p.t<=0){

        p.to=links[p.node][
          Math.floor(rand()*links[p.node].length)
        ];

        p.act='walk';
      }
    }
  }

  // REDUCIR CARGA GRÁFICA

  crowdClock+=dt;

  if(
    crowdMesh&&
    crowdClock<(R.gl?.065:.18)
  )return;

  crowdClock=0;

  let g=new Geometry();

  g.layer=3;

  people.forEach(p=>actor(g,p));

  if(!crowdMesh){

    crowdMesh=R.mesh(g);

  }else if(R.gl){

    let gl=R.gl;

    gl.bindBuffer(
      gl.ARRAY_BUFFER,crowdMesh.buffer
    );

    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array(g.data),
      gl.DYNAMIC_DRAW
    );

    crowdMesh.count=g.data.length/12;

  }else{

    let m=R.mesh(g);

    R.meshes.pop();

    crowdMesh.triangles=m.triangles;
  }
}

// ==========================================
// ESTADO GENERAL
// ==========================================

let mode='orbit';
let returnMode='orbit';

let active=null;
let playing=null;

let sound=false;
let audio=null;
let cabinet=false;

let orbit={

  yaw:0,
  pitch:.25,
  radius:9.1,

  center:[0,1.75,-.7]
};

let walk={

  pos:[0,1.72,6.6],
  yaw:0,
  pitch:0
};

let eye=[0,4,8.1];
let target=[0,1.75,-.7];
let fov=1.35;

let keyboard=new Set();
let held=new Map();
let pulse=new Set();
let pointers=new Map();

let gesture=null;
let last=0;
let frame=0;

let dirOpen=
  !matchMedia('(pointer:coarse)').matches;

const spec=()=>active

  ?GAMES[active.games[active.index]]

  :null;

function keys(){

  return new Set([

    ...keyboard,

    ...Array.from(
      held.values(),v=>v.key
    ),

    ...pulse
  ]);
}

function clearKeys(){

  keyboard.clear();
  held.clear();
  pulse.clear();

  document.querySelectorAll('.pressed')
    .forEach(b=>b.classList.remove('pressed'));
}

// ==========================================
// SONIDOS
// ==========================================

function beep(freq=450){

  if(!sound)return;

  try{

    audio??=new AudioContext();

    audio.resume();

    let o=audio.createOscillator();
    let g=audio.createGain();

    o.type='triangle';
    o.frequency.value=freq;

    g.gain.setValueAtTime(
      .035,audio.currentTime
    );

    g.gain.exponentialRampToValueAtTime(
      .001,audio.currentTime+.09
    );

    o.connect(g);
    g.connect(audio.destination);

    o.start();
    o.stop(audio.currentTime+.1);

  }catch{}
}

// ==========================================
// PANTALLAS DE LAS MÁQUINAS
// ==========================================

function screen(m){

  let c=m.screen.canvas;
  let ctx=c.getContext('2d');

  ctx.fillStyle='#081321';
  ctx.fillRect(0,0,640,360);

  ctx.fillStyle=m.c;
  ctx.fillRect(0,0,640,8);

  text(
    ctx,m.name+' / SELECT GAME',
    320,34,25,m.c
  );

  let start=clamp(

    m.index-2,

    0,

    Math.max(0,m.games.length-5)
  );

  m.games.slice(start,start+5)
    .forEach((id,j)=>{

      let selected=start+j===m.index;

      ctx.fillStyle=selected

        ?'#34556b'
        :'#15283d';

      ctx.fillRect(
        25,60+j*51,590,46
      );

      text(
        ctx,

        (selected?'▶ ':'')+GAMES[id].title,

        320,
        83+j*51,
        23,

        selected?m.c:'#d4e4ee'
      );
    });

  text(
    ctx,
    `${m.index+1} / ${m.games.length}    ◀ SELECT ▶    START`,
    320,334,18,m.c
  );

  R.update(m.screen);
}

function refresh(){

  let focus=!!active;

  $('directory').hidden=focus||!dirOpen;

  $('cabUI').hidden=!focus||!!playing;

  $('cross').hidden=mode!=='walk';

  $('walkControls').hidden=mode!=='walk';

  $('hint').hidden=true;

  $('view').textContent=mode==='walk'

    ?'Vista libre'
    :'Primera persona';

  $('status').textContent=focus

    ?active.name+' / '+(
      playing?'EN PARTIDA':'SELECT GAME'
    )

    :'SALÓN ABIERTO / '+(

      mode==='walk'

        ?'WASD · ARRASTRA · E'
        :'GIRA · ZOOM · SELECCIONA'
    );

  $('prev').disabled=$('next').disabled=

    !focus||active.games.length<2;

  if(focus){

    $('tag').textContent=
      active.tag+' / '+active.name;

    $('name').textContent=spec().title;

    $('name').style.color=active.c;

    $('instructions').textContent=spec().help;
  }
}

// ==========================================
// ENTRAR Y SALIR DE LAS MÁQUINAS
// ==========================================

function focus(m){

  if(!m||active)return;

  clearKeys();

  returnMode=mode;
  mode='focus';

  active=m;

  screen(m);
  refresh();
  beep();
}

function navigate(n){

  if(!active||playing)return;

  active.index=(

    active.index+n+active.games.length

  )%active.games.length;

  screen(active);
  refresh();
  beep(330);
}

function leave(){

  if(!active)return;

  if(playing){

    stopGame();
    return;
  }

  let m=active;

  active=null;
  mode=returnMode;

  clearKeys();

  screen(m);
  refresh();
}

// ==========================================
// SISTEMA MULTITÁCTIL
// ==========================================

function bindKey(b,key){

  b.type='button';

  b.addEventListener('pointerdown',e=>{

    e.preventDefault();

    b.setPointerCapture(e.pointerId);

    held.set(
      e.pointerId,
      {key,b}
    );

    pulse.add(key);

    b.classList.add('pressed');
  });

  let up=e=>{

    let v=held.get(e.pointerId);

    if(v?.b===b){

      held.delete(e.pointerId);

      if(!Array.from(
        held.values()
      ).some(a=>a.b===b)){

        b.classList.remove('pressed');
      }
    }
  };

  [
    'pointerup',
    'pointercancel',
    'lostpointercapture'
  ].forEach(ev=>

    b.addEventListener(ev,up)
  );
}

function pad(parent,i,type){

  let a=K[i];

  let opts=[

    ['◀','left',a[0]],
    ['▶','right',a[1]],
    ['▲','up',a[2]],
    ['▼','down',a[3]]
  ];

  // JUEGOS DE UN SOLO BOTÓN

  if(type==='one'){

    let b=document.createElement('button');

    b.textContent='PULSAR';
    b.className='tapKey';

    bindKey(b,a[2]);

    parent.append(b);

    return;
  }

  let p=document.createElement('div');

  p.className='pad';

  // SELECCIONAR TIPO DE MANDO

  if(type==='horizontal')
    opts=opts.slice(0,2);

  if(type==='vertical')
    opts=opts.slice(2);

  for(let [label,cl,key] of opts){

    let b=document.createElement('button');

    b.textContent=label;
    b.className=cl;

    b.setAttribute('aria-label',cl);

    bindKey(b,key);

    p.append(b);
  }

  parent.append(p);
}

// MANDO PARA CAMINAR

$('walkPad').className='';

pad($('walkPad'),0,'dirs');

// MANDOS PARA CADA JUGADOR

function makePads(){

  let s=spec();

  let p=$('pads');

  p.replaceChildren();

  p.hidden=s.touch==='direct';

  p.style.setProperty(
    '--players',s.players
  );

  if(!p.hidden){

    for(let i=0;i<s.players;i++){

      let box=document.createElement('div');

      box.className='playerPad';

      box.style.setProperty('--pc',P[i]);

      let label=document.createElement('small');

      label.textContent='PLAYER '+(i+1);

      box.append(label);

      pad(box,i,s.touch||'dirs');

      p.append(box);
    }
  }
}

// ==========================================
// GESTIÓN DE PARTIDAS
// ==========================================

function setCabinet(v){

  cabinet=v;

  $('gameUI').classList.toggle(
    'cabinet',v
  );

  $('gameView').textContent=v

    ?'Ampliar'
    :'Vista máquina';

  clearKeys();
}

function start(){

  if(!active)return;

  clearKeys();

  playing=spec().create();

  $('gameUI').hidden=false;

  setCabinet(false);

  $('gameTitle').textContent=spec().title;

  $('gameView').hidden=

    spec().touch==='direct'||

    matchMedia('(pointer:coarse)').matches||

    innerWidth<850;

  $('gameHelp').textContent=

    (
      spec().touch==='direct'
        ?''
        :'Usa los botones táctiles o el teclado. '
    )+spec().help;

  makePads();

  spec().draw(
    $('playScreen').getContext('2d'),
    playing
  );

  refresh();
  beep(680);
}

function stopGame(){

  playing=null;

  setCabinet(false);
  clearKeys();

  $('gameUI').hidden=true;

  screen(active);
  refresh();
}

// JUEGOS DE INTERACCIÓN DIRECTA CON PANTALLA

$('playScreen').addEventListener(
  'pointerdown',e=>{

    if(!playing||!spec().tap)return;

    e.preventDefault();

    let r=e.currentTarget
      .getBoundingClientRect();

    spec().tap(

      playing,

      (e.clientX-r.left)*640/r.width,

      (e.clientY-r.top)*360/r.height
    );

    spec().draw(
      e.currentTarget.getContext('2d'),
      playing
    );

    beep(440);
  }
);

// ==========================================
// INTERACCIONES EN EL MUNDO 3D
// ==========================================

function pick(x,y,limit=Infinity){

  let d=ray(
    eye,target,fov,canvas,x,y
  );

  let best=null;

  for(let m of machines){

    let o=inverse(eye,m);

    let v=sub(
      inverse(add(eye,d),m),o
    );

    let t=hitBox(

      o,v,

      [-m.w/2,0,-.65],

      [m.w/2,3.14,1]
    );

    if(t<limit){

      limit=t;
      best=m;
    }
  }

  return best;
}

function interact(){

  if(active)return;

  let m=pick(

    canvas.clientWidth/2,

    canvas.clientHeight/2,

    mode==='walk'?4.2:Infinity
  );

  if(!m&&mode==='walk'){

    m=machines.filter(m=>

      Math.hypot(
        walk.pos[0]-m.x,
        walk.pos[2]-m.z
      )<2.6

    ).sort((a,b)=>

      Math.hypot(
        walk.pos[0]-a.x,
        walk.pos[2]-a.z
      )-

      Math.hypot(
        walk.pos[0]-b.x,
        walk.pos[2]-b.z
      )

    )[0];
  }

  focus(m);
}

// BOTONES FÍSICOS DE LA RECREATIVA

function physical(x,y){

  let d=ray(
    eye,target,fov,canvas,x,y
  );

  let o=inverse(eye,active);

  let v=sub(
    inverse(add(eye,d),active),o
  );

  let best=Infinity;
  let act;

  for(let [a,c,k] of active.buttons){

    let t=hitBox(

      o,v,

      [a-.12,1.37,.64],

      [a+.12,1.57,.94]
    );

    if(t<best){

      best=t;
      act=k;
    }
  }

  if(act==='prev')navigate(-1);

  if(act==='next')navigate(1);

  if(act==='start')start();

  if(act==='back')leave();
}

// ==========================================
// SISTEMA DE COLISIONES
// ==========================================

function canWalk(p){

  if(
    Math.abs(p[0])>8.35||
    Math.abs(p[2])>8.35
  )return false;

  if(furniture.some(f=>

    Math.abs(p[0]-f.x)<f.w/2+.25&&

    Math.abs(p[2]-f.z)<f.d/2+.25

  ))return false;

  return !machines.some(m=>{

    let q=inverse(p,m);

    return (

      Math.abs(q[0])<m.w/2+.25&&

      q[2]>-.86&&q[2]<1.18
    );
  });
}

function changeView(){

  if(active)return;

  clearKeys();

  if(mode==='orbit'){

    walk.pos=[0,1.72,6.6];

    walk.yaw=0;
    walk.pitch=0;

    mode='walk';

    dirOpen=false;

  }else{

    mode='orbit';
  }

  refresh();
}

// ==========================================
// RATÓN Y GESTOS TÁCTILES
// ==========================================

canvas.addEventListener('pointerdown',e=>{

  canvas.setPointerCapture(e.pointerId);

  pointers.set(e.pointerId,{
    x:e.clientX,
    y:e.clientY
  });

  if(pointers.size===1){

    gesture={
      total:0,
      pinch:false
    };

  }else if(gesture){

    gesture.pinch=true;
  }
});

canvas.addEventListener('pointermove',e=>{

  let p=pointers.get(e.pointerId);

  if(!p||!gesture)return;

  let dx=e.clientX-p.x;
  let dy=e.clientY-p.y;

  gesture.total+=Math.abs(dx)+Math.abs(dy);

  // ZOOM CON DOS DEDOS

  if(pointers.size===2&&mode==='orbit'){

    let other=[...pointers.entries()]
      .find(([id])=>id!==e.pointerId)[1];

    let before=Math.hypot(
      p.x-other.x,
      p.y-other.y
    );

    let after=Math.hypot(
      e.clientX-other.x,
      e.clientY-other.y
    );

    orbit.radius=clamp(

      orbit.radius-(after-before)*.025,

      5.8,9.3
    );

  }else if(
    pointers.size===1&&!gesture.pinch
  ){

    // ROTACIÓN 360 GRADOS

    if(mode==='orbit'){

      orbit.yaw=(
        orbit.yaw-dx*.004
      )%(2*Math.PI);

      orbit.pitch=clamp(

        orbit.pitch+dy*.003,

        .13,.37
      );

    }else if(mode==='walk'){

      walk.yaw+=dx*.004;

      walk.pitch=clamp(

        walk.pitch-dy*.004,

        -.63,.63
      );
    }
  }

  p.x=e.clientX;
  p.y=e.clientY;
});

function release(e,click){

  if(!pointers.has(e.pointerId))return;

  let valid=

    click&&

    pointers.size===1&&

    gesture&&

    !gesture.pinch&&

    gesture.total<9;

  pointers.delete(e.pointerId);

  if(!pointers.size)
    gesture=null;

  if(valid){

    if(active){

      if(!playing)
        physical(e.clientX,e.clientY);

    }else{

      focus(pick(

        e.clientX,
        e.clientY,

        mode==='walk'?4.8:Infinity
      ));
    }
  }
}

canvas.addEventListener(
  'pointerup',e=>release(e,true)
);

canvas.addEventListener(
  'pointercancel',e=>release(e,false)
);

canvas.addEventListener('wheel',e=>{

  e.preventDefault();

  if(mode==='orbit'){

    orbit.radius=clamp(

      orbit.radius+e.deltaY*.008,

      5.8,9.3
    );
  }

},{passive:false});

// ==========================================
// CONTROLES DEL TECLADO
// ==========================================

window.addEventListener('keydown',e=>{

  if(
    e.ctrlKey||
    e.altKey||
    e.metaKey||
    e.key==='Tab'
  )return;

  let k=e.key.toLowerCase();

  if([

    ...K.flat(),

    'enter','escape','v','e',' '

  ].includes(k)){

    e.preventDefault();
  }

  keyboard.add(k);

  if(e.repeat)return;

  if(k==='escape'){

    if(playing)
      stopGame();

    else if(active)
      leave();

  }else if(k==='enter'&&active){

    if(!playing||playing.end)
      start();

  }else if(!active&&k==='v'){

    changeView();

  }else if(!active&&k==='e'){

    interact();

  }else if(
    active&&!playing&&k==='arrowleft'
  ){

    navigate(-1);

  }else if(
    active&&!playing&&k==='arrowright'
  ){

    navigate(1);
  }
});

window.addEventListener(
  'keyup',
  e=>keyboard.delete(e.key.toLowerCase())
);

window.addEventListener(
  'blur',clearKeys
);

document.addEventListener(
  'visibilitychange',()=>{

    if(document.hidden)
      clearKeys();
  }
);

// ==========================================
// DIRECTORIO Y BOTONES DE INTERFAZ
// ==========================================

for(let m of machines){

  screen(m);

  let b=document.createElement('button');

  b.className='machine';

  b.style.setProperty('--mc',m.c);

  b.innerHTML=`

    <b>${m.tag}</b>

    <span>
      ${m.name}
      <small>${m.games.length} juegos</small>
    </span>
  `;

  b.onclick=()=>focus(m);

  $('machines').append(b);
}

$('view').onclick=changeView;

$('directoryToggle').onclick=()=>{

  if(!active){

    dirOpen=!dirOpen;
    refresh();
  }
};

$('interact').onclick=interact;

$('prev').onclick=()=>navigate(-1);
$('next').onclick=()=>navigate(1);

$('start').onclick=start;
$('back').onclick=leave;

$('restart').onclick=start;

$('gameView').onclick=()=>
  setCabinet(!cabinet);

$('exitGame').onclick=stopGame;

$('sound').onclick=()=>{

  sound=!sound;

  $('sound').textContent=
    '♪ '+(sound?'ON':'OFF');

  beep();
};

$('full').onclick=()=>{

  try{

    let p=document.fullscreenElement

      ?document.exitFullscreen()

      :document.documentElement
        .requestFullscreen?.();

    p?.catch(()=>{});

  }catch{}
};

// ==========================================
// CÁMARA ORBITAL CON LÍMITES AUTOMÁTICOS
// ==========================================

function orbitEye(){

  let {
    center:c,
    yaw:a,
    pitch:p,
    radius:r
  }=orbit;

  let d=[

    Math.sin(a)*Math.cos(p),

    Math.sin(p),

    Math.cos(a)*Math.cos(p)
  ];

  // IMPEDIR SALIR DE LAS PAREDES

  for(let i of [0,2]){

    if(Math.abs(d[i])>1e-6){

      r=Math.min(

        r,

        ((d[i]>0?8.35:-8.35)-c[i])/d[i]
      );
    }
  }

  // IMPEDIR ATRAVESAR EL TECHO

  r=Math.min(
    r,(4.30-c[1])/d[1]
  );

  // EVITAR COLOCAR LA CÁMARA
  // DENTRO DE LAS RECREATIVAS

  for(let m of machines){

    let o=inverse(c,m);

    let v=sub(
      inverse(add(c,d),m),o
    );

    let t=hitBox(

      o,v,

      [-m.w/2-.16,-.1,-.8],

      [m.w/2+.16,3.32,1.12]
    );

    if(t<r)
      r=Math.max(2.2,t-.25);
  }

  return add(c,mul(d,r));
}

// ==========================================
// BUCLE PRINCIPAL
// ==========================================

function animate(t){

  let dt=Math.min(
    .05,(t-last)/1000||.016
  );

  last=t;
  frame++;

  let k=keys();

  pulse.clear();

  // ACTUALIZAR EL JUEGO ACTIVO

  if(playing){

    spec().update(
      playing,dt,k,beep
    );

    spec().draw(
      $('playScreen').getContext('2d'),
      playing
    );

    // PANTALLA AMPLIADA:
    // PAUSAR EL RENDERIZADO DEL SALÓN

    if(!cabinet){

      requestAnimationFrame(animate);
      return;
    }

    // MODO PANTALLA DE LA RECREATIVA

    active.screen.canvas
      .getContext('2d')
      .drawImage($('playScreen'),0,0);

    R.update(active.screen);
  }

  let dest;
  let look;
  let desired=1.35;

  // VISTA LIBRE

  if(mode==='orbit'){

    dest=orbitEye();

    look=orbit.center;

    desired=

      canvas.clientWidth/canvas.clientHeight<.85

        ?1.50
        :1.35;

  // PRIMERA PERSONA

  }else if(mode==='walk'){

    let f=[

      Math.sin(walk.yaw),
      0,
      -Math.cos(walk.yaw)
    ];

    let r=[

      Math.cos(walk.yaw),
      0,
      Math.sin(walk.yaw)
    ];

    let a=

      +(k.has('w')||k.has('arrowup'))-

      +(k.has('s')||k.has('arrowdown'));

    let b=

      +(k.has('d')||k.has('arrowright'))-

      +(k.has('a')||k.has('arrowleft'));

    if(a||b){

      let v=mul(

        norm(
          add(mul(f,a),mul(r,b))
        ),

        dt*3.3
      );

      for(let i of [0,2]){

        let q=walk.pos.slice();

        q[i]+=v[i];

        if(canWalk(q))
          walk.pos=q;
      }
    }

    dest=walk.pos;

    look=add(dest,[

      Math.sin(walk.yaw)*Math.cos(walk.pitch),

      Math.sin(walk.pitch),

      -Math.cos(walk.yaw)*Math.cos(walk.pitch)
    ]);

    desired=1.23;

    // DETECTAR MÁQUINA DELANTE DEL JUGADOR

    if(frame%6===0){

      let m=pick(

        canvas.clientWidth/2,

        canvas.clientHeight/2,

        4.2
      );

      $('hint').hidden=!m;

      $('hint').textContent=m

        ?'ENTRAR / '+m.name
        :'';
    }

  // CÁMARA DE LA RECREATIVA

  }else{

    let portrait=

      canvas.clientWidth/canvas.clientHeight<.85;

    dest=transform(

      [0,2.07,portrait?4.1:3.05],

      active
    );

    look=transform(

      [0,1.96,.5],

      active
    );

    desired=portrait?1.22:1.02;
  }

  // TRANSICIONES SUAVES

  let f=1-Math.exp(

    -dt*(mode==='walk'?20:6)
  );

  eye=mix(eye,dest,f);

  eye[0]=clamp(eye[0],-8.35,8.35);

  eye[1]=clamp(eye[1],1.2,4.30);

  eye[2]=clamp(eye[2],-8.35,8.35);

  target=mix(target,look,f);

  if(Math.hypot(...sub(target,eye))<.08){

    target=look.slice();
  }

  fov+=(desired-fov)*f;

  // ANIMAR VISITANTES Y DIBUJAR EL SALÓN

  updateCrowd(dt);

  R.draw(eye,target,fov);

  requestAnimationFrame(animate);
}

// ==========================================
// INICIO DEL PROYECTO
// ==========================================

refresh();

requestAnimationFrame(animate);

// ACTIVAR FUNCIONAMIENTO OFFLINE

if(
  'serviceWorker' in navigator&&
  location.protocol!=='file:'
){

  navigator.serviceWorker
    .register('./sw.js')
    .catch(()=>{});
}

})();
