/* GAME 101 V1.0
   Personajes, animaciones y vestuario */

'use strict';

window.AVATAR09 = (() => {

  const {
    Geometry, add, sub, mul, norm,
    dot, clamp, transform, inverse, hitBox
  } = G101;

  const cross = (a,b) => [
    a[1]*b[2]-a[2]*b[1],
    a[2]*b[0]-a[0]*b[2],
    a[0]*b[1]-a[1]*b[0]
  ];

  const shop = {
    id:'outfit',
    kind:'shop',
    title:'101 OUTFIT',
    x:3.3,
    z:8.03,
    rot:Math.PI
  };

  const wardrobe = {
    id:'wardrobe',
    kind:'wardrobe',
    title:'Mi personaje'
  };

  // CATÁLOGO ORIGINAL

  const products = [
    {id:'bare',type:'hands',name:'Manos libres',price:0,color:'#d5a180'},
    {id:'street',type:'hands',name:'Guantes Street',price:2,color:'#263b55'},
    {id:'neon',type:'hands',name:'Guantes Neon',price:3,color:'#42c9bd'},
    {id:'classic',type:'shoes',name:'Classic White',price:0,color:'#e9e9e1'},
    {id:'runner',type:'shoes',name:'Runner Red',price:3,color:'#d85b53'},
    {id:'pulse',type:'shoes',name:'Pulse Violet',price:4,color:'#8d73cb'},
    {id:'blue',type:'jacket',name:'Chaqueta original',price:0,color:'#416886'},
    {id:'sunset',type:'jacket',name:'Chaqueta Sunset',price:3,color:'#bf7355'},
    {id:'forest',type:'jacket',name:'Chaqueta Forest',price:3,color:'#568574'}
  ];

  products.push(...FASHION10.catalog);

  const storageKey='game101.avatar.v1';

  const defaults={
    hands:'bare',
    shoes:'classic',
    jacket:'blue',
    head:'none-head',
    neck:'none-neck',
    pants:'plain-pants'
  };

  products.push(
    {
      id:'none-head',
      type:'head',
      name:'Sin gorro',
      price:0,
      color:'#392d2b',
      kind:'none'
    },
    {
      id:'none-neck',
      type:'neck',
      name:'Sin bufanda',
      price:0,
      color:'#416886',
      kind:'none'
    },
    {
      id:'plain-pants',
      type:'pants',
      name:'Pantalón original',
      price:0,
      color:'#293a4c',
      kind:'long'
    }
  );

  const baseOwned=Object.values(defaults);

  let owned=new Set(baseOwned);
  let equipped={...defaults};

  function syncRewards(){

    for(let n=10;n<=PROGRESS10.level();n+=10){

      const p=FASHION10.reward(n);

      if(!owned.has(p.id)){

        products.push(p);
        owned.add(p.id);
      }
    }
  }

  syncRewards();

  try {

    const s=JSON.parse(
      localStorage.getItem(storageKey)
    );

    for(const id of s?.owned||[]){

      if(products.some(p=>p.id===id))
        owned.add(id);
    }

    for(const type of Object.keys(defaults)){

      if(
        owned.has(s?.equipped?.[type])&&
        products.some(p=>
          p.id===s.equipped[type]&&
          p.type===type
        )
      ){

        equipped[type]=s.equipped[type];
      }
    }

  }catch{}

  function save(){

    try{

      localStorage.setItem(
        storageKey,
        JSON.stringify({
          owned:[...owned],
          equipped
        })
      );

    }catch{}
  }

  const balance=()=>
    Number.parseInt(
      ROOM08.money.textContent,10
    )||0;

  function equip(id){

    const p=products.find(p=>p.id===id);

    if(!p||!owned.has(id))return false;

    equipped[p.type]=id;

    save();

    return true;
  }

  function buy(id){

    const p=products.find(p=>p.id===id);

    if(!p)return false;

    if(owned.has(id))return equip(id);

    if(balance()<p.price){

      ROOM08.toast('Saldo insuficiente');

      return false;
    }

    let paid=0;

    while(paid<p.price){

      if(!ROOM08.pay()){

        while(paid>0){

          ROOM08.refund();
          paid--;
        }

        return false;
      }

      paid++;
    }

    owned.add(id);

    equip(id);

    PROGRESS10.add(15,'compra');

    return true;
  }

  const palette=()=>{

    const selected=type=>
      products.find(p=>p.id===equipped[type]);

    return {
      skin:'#d5a180',
      hair:'#392d2b',
      pants:selected('pants').color,
      jacket:selected('jacket').color,

      glove:equipped.hands==='bare'
        ?null
        :selected('hands').color,

      shoes:selected('shoes').color,

      top:selected('jacket'),
      bottom:selected('pants'),
      footwear:selected('shoes'),
      head:selected('head'),
      neck:selected('neck'),
      hands:selected('hands')
    };
  };

  // SUAVIZADO DE NORMALES

  let smoothNormals=false;

  function smooth(g,start,normal){

    if(!smoothNormals)return;

    for(let i=start;i<g.data.length;i+=12){

      const world=g.data.slice(i,i+3);

      const p=g.place
        ?inverse(world,g.place)
        :world;

      const n=norm(normal(p));

      const v=g.place
        ?sub(
          transform(n,g.place),
          transform([0,0,0],g.place)
        )
        :n;

      g.data[i+3]=v[0];
      g.data[i+4]=v[1];
      g.data[i+5]=v[2];
    }
  }

  // DECORACIÓN DE PRENDAS

  function detail(g,p,rx,ry,rz,product){

    if(
      !product?.pattern||
      product.pattern==='solid'
    )return;

    const c=product.accent||'#e4dfce';

    if(product.pattern==='leaf'){

      for(let i=0;i<7;i++){

        const x=p[0]+Math.sin(i*2.4)*rx*.72;
        const y=p[1]+Math.cos(i*2.4)*ry*.68;

        oval(
          g,[x,y,p[2]+rz*.88],
          rx*.32,ry*.25,.022,
          i%2?c:product.color,7,3
        );
      }

      return;
    }

    if(
      ['winter','halloween','summer']
        .includes(product.pattern)
    ){

      const z=p[2]+rz+.008;

      if(product.pattern==='winter'){

        g.box(p[0],p[1],z,rx*.13,ry*.80,.012,c);
        g.box(p[0],p[1],z,rx*.95,ry*.10,.012,c);

        for(const x of [-1,1])
          for(const y of [-1,1])
            g.box(
              p[0]+x*rx*.30,
              p[1]+y*ry*.28,
              z,rx*.16,ry*.12,.012,c
            );

      }else if(product.pattern==='halloween'){

        oval(
          g,[p[0],p[1],z],
          rx*.45,ry*.36,.012,
          '#e58b39',10,4
        );

        for(const x of [-1,1])
          g.box(
            p[0]+x*rx*.18,
            p[1]+ry*.08,
            z+.012,
            rx*.16,ry*.13,.012,
            '#302936'
          );

        g.box(
          p[0],p[1]-ry*.14,z+.012,
          rx*.45,ry*.08,.012,'#302936'
        );

      }else{

        oval(
          g,[p[0],p[1],z],
          rx*.40,ry*.30,.012,c,10,4
        );

        for(const x of [-1,1])
          g.box(
            p[0]+x*rx*.54,p[1],z,
            rx*.13,ry*.11,.012,'#f5d686'
          );
      }

      return;
    }

    const colors=product.pattern==='rainbow'
      ?[
        '#e75f62','#f3ac52','#e7d16b',
        '#5fa887','#639bd2','#a57ac8'
      ]
      :[c,product.color,c];

    for(let i=0;i<colors.length;i++){

      const y=p[1]+
        (i-(colors.length-1)/2)*ry*.25;

      const z=p[2]+rz*Math.sqrt(
        Math.max(.15,1-((y-p[1])/ry)**2)
      )+.006;

      const narrow=[
        'torn','dirty','hide','halloween','summer'
      ].includes(product.pattern);

      g.box(
        p[0]+(narrow?Math.sin(i*4)*rx*.4:0),
        y,z,
        narrow?rx*.44:rx*1.35,
        ry*.15,.012,colors[i],
        product.pattern==='neon'?.75:0
      );
    }
  }

  // GEOMETRÍAS CURVAS

  function oval(g,p,rx,ry,rz,c,n=12,m=6){

    const start=g.data.length;

    const point=(a,b)=>[
      p[0]+rx*Math.sin(a)*Math.cos(b),
      p[1]+ry*Math.cos(a),
      p[2]+rz*Math.sin(a)*Math.sin(b)
    ];

    for(let i=0;i<m;i++){

      for(let j=0;j<n;j++){

        const a=i*Math.PI/m;
        const b=(i+1)*Math.PI/m;
        const u=j*2*Math.PI/n;
        const v=(j+1)*2*Math.PI/n;

        if(i===0){

          g.tri(
            point(a,u),point(b,v),point(b,u),c
          );

        }else if(i===m-1){

          g.tri(
            point(a,u),point(a,v),point(b,u),c
          );

        }else{

          g.quad(
            point(a,u),point(a,v),
            point(b,v),point(b,u),c
          );
        }
      }
    }

    smooth(g,start,q=>[
      (q[0]-p[0])/(rx*rx),
      (q[1]-p[1])/(ry*ry),
      (q[2]-p[2])/(rz*rz)
    ]);
  }

  function limb(g,a,b,r1,r2,c,n=8){

    const start=g.data.length;

    const v=norm(sub(b,a));

    const u=norm(cross(
      v,
      Math.abs(v[1])>.9?[1,0,0]:[0,1,0]
    ));

    const w=cross(v,u);

    const p=(q,t,r)=>add(
      q,
      add(
        mul(u,r*Math.cos(t)),
        mul(w,r*Math.sin(t))
      )
    );

    for(let i=0;i<n;i++){

      const t=i*2*Math.PI/n;
      const s=(i+1)*2*Math.PI/n;

      g.quad(
        p(a,t,r1),p(a,s,r1),
        p(b,s,r2),p(b,t,r2),c
      );
    }

    smooth(g,start,q=>{

      const d=sub(q,a);

      return sub(d,mul(v,dot(d,v)));
    });
  }

  function sneaker(g,p,c,product){

    oval(
      g,add(p,[0,-.015,.035]),
      .088,.055,.16,'#e6e5dc',10,4
    );

    if(product?.kind==='sandal'){

      oval(
        g,add(p,[0,.035,.035]),
        .077,.040,.140,'#d5a180',10,4
      );

      for(let i=0;i<2;i++)
        g.box(
          p[0],p[1]+.067,p[2]+i*.07,
          .156,.036,.035,c,
          product.pattern==='neon'?.6:0
        );

      return;
    }

    oval(
      g,add(p,[0,.034,.035]),
      .084,.078,.147,c,12,6
    );

    detail(
      g,add(p,[0,.034,.035]),
      .084,.078,.147,product
    );

    for(let i=0;i<3;i++)
      g.box(
        p[0],p[1]+.101,p[2]+.025+i*.028,
        .085,.009,.012,'#e9edf0'
      );
  }

  function fist(g,p,c){

    oval(g,p,.058,.071,.052,c,10,5);

    for(let i=0;i<4;i++){

      oval(
        g,add(p,[-.035+i*.023,-.026,.036]),
        .015,.027,.022,c,6,3
      );
    }

    oval(
      g,add(p,[-.046,.009,.025]),
      .022,.035,.021,c,6,3
    );
  }

  function can(g,p,c){

    g.cylinder(p[0],p[1],p[2],.062,.18,c,.08,12);

    g.cylinder(
      p[0],p[1]+.096,p[2],
      .061,.012,'#d7e1e4',.1,12
    );

    g.cylinder(
      p[0],p[1]-.094,p[2],
      .061,.012,'#a8b5bd',0,12
    );

    g.box(
      p[0],p[1]+.104,p[2],
      .033,.009,.018,'#5d6e7c'
    );
  }

  function paper(g,p,r=.105){

    const pts=Array.from({length:9},(_,i)=>{

      const a=i*Math.PI*2/9;
      const k=r*(.84+.15*Math.sin(i*7));

      return add(p,[
        Math.cos(a)*k,
        Math.sin(i*5)*r*.23,
        Math.sin(a)*k
      ]);
    });

    const cols=[
      '#eee8d8','#c0b6a4','#fff9ec','#d8cfc0'
    ];

    for(let i=0;i<pts.length;i++){

      const j=(i+1)%pts.length;

      g.tri(
        add(p,[.01,r*.82,0]),
        pts[j],pts[i],cols[i%4]
      );

      g.tri(
        add(p,[-.015,-r*.77,0]),
        pts[i],pts[j],cols[(i+2)%4]
      );
    }
  }

  // PERSONAJE COMPLETO

  function person(g,p,style,options={}){

    const old=g.place;

    g.place={
      x:p[0],
      z:p[2],
      rot:options.rot||0
    };

    const phase=options.phase||0;
    const movement=options.movement||0;
    const seat=clamp(options.seat||0,0,1);
    const action=options.act;
    const blend=clamp(options.blend??1,0,1);

    const breath=Math.sin(phase*.37)*.009;

    const s=Math.sin(phase)*.25*movement;

    const bob=
      (1-Math.cos(phase*2))*.018*movement;

    const h=options.height||1;

    const lean=(
      action==='inspect'?.14:
      action==='trash'?.19:0
    )*blend;

    const P=(x,y,z)=>[
      x,
      y*h+bob+seat*.055+
        breath*Math.max(0,y-.9),
      z+lean*Math.max(0,y-.75)
    ];

    const skin=style.skin;
    const jacket=style.jacket;
    const glove=style.glove||skin;
    const first=!!options.first;

    // CABEZA Y ROSTRO

    if(!first){

      g.cylinder(
        0,.012,0,.26,.009,'#26333b',0,14
      );

      oval(g,P(0,1.64,0),.132,.173*h,.122,skin,14,7);

      oval(
        g,P(0,1.77,-.018),
        .139,.092*h,.133,style.hair,14,5
      );

      oval(
        g,P(0,1.65,-.083),
        .133,.096,.065,style.hair,12,5
      );

      for(const d of [-1,1]){

        oval(g,P(d*.129,1.64,0),.023,.043,.027,skin,8,4);

        oval(
          g,P(d*.051,1.67,.113),
          .027,.017,.012,'#ede7dd',8,4
        );

        oval(
          g,P(d*.050,1.67,.125),
          .012,.013,.008,'#3b3433',6,4
        );

        g.box(
          d*.052,1.704*h+bob,.113,
          .048,.009,.015,style.hair
        );
      }

      oval(
        g,P(0,1.63,.127),
        .024,.033,.032,skin,8,4
      );

      g.box(
        0,1.573*h+bob,.115,
        .049,.008,.013,'#995f56'
      );

      limb(
        g,P(0,1.40,0),P(0,1.52,0),
        .074,.070,skin
      );

      // GORROS

      if(style.head&&style.head.kind!=='none'){

        oval(
          g,P(0,1.79,-.014),
          .151,.12,.143,style.head.color,16,7
        );

        g.cylinder(
          0,
          P(0,1.73,0)[1],
          P(0,1.73,0)[2],
          .151,.055,
          style.head.accent||style.head.color,
          style.head.pattern==='neon'?.6:0,16
        );

        if(style.head.pattern==='winter')
          oval(
            g,P(0,1.92,0),
            .045,.045,.045,'#eee9df'
          );

        detail(
          g,P(0,1.79,-.014),
          .151,.12,.143,style.head
        );
      }

      // BUFANDAS

      if(style.neck&&style.neck.kind!=='none'){

        oval(
          g,P(0,1.44,.015),
          .114,.07,.111,style.neck.color,14,5
        );

        g.box(
          .075,
          P(0,1.27,0)[1],
          P(0,1.27,.13)[2],
          .09,.27,.04,style.neck.color
        );

        detail(
          g,P(.075,1.27,.14),
          .045,.13,.025,style.neck
        );
      }
    }

    // TORSO

    if(!first){

      oval(
        g,P(0,1.20,0),
        .205,.265*h,.122,jacket,16,8
      );

      detail(
        g,P(0,1.20,0),
        .205,.265*h,.122,style.top
      );
    }

    oval(
      g,P(0,.90,first?-.04:0),
      .165,.115*h,first?.085:.105,
      style.pants,10,5
    );

    if(!first){

      if(!style.top?.kind||style.top.kind==='hoodie'){

        oval(
          g,P(0,1.41,-.09),
          .148,.102,.094,jacket,12,6
        );

        g.box(
          0,P(0,1.20,0)[1],P(0,1.20,.119)[2],
          .016,.40*h,.012,'#c7c7c1'
        );
      }

      for(const d of [-1,1])
        g.box(
          d*.105,1.05*h+bob,.10,
          .079,.014,.025,'#263849'
        );

      g.box(
        -.11,1.32*h+bob,.103,
        .057,.044,.017,'#e9d7a7'
      );
    }

    // FALDAS

    if(style.bottom?.kind==='skirt'){

      const a=P(0,.84,0);

      limb(
        g,
        add(a,[0,.11,0]),
        add(a,[0,-.25,seat*.16]),
        .17,.23,style.pants,16
      );

      detail(
        g,add(a,[0,-.10,.02]),
        .18,.16,.17,style.bottom
      );
    }

    // PIERNAS Y BRAZOS

    for(const d of [-1,1]){

      const step=d*s;

      const lift=Math.max(
        0,Math.sin(phase+d*Math.PI/2)
      )*.075*movement;

      const hip=P(d*.093,.89,first?-.04:0);

      const knee=[
        d*.098,
        .47*h+lift*.35+seat*.28,
        step*.45+(first?.13:0)+seat*.36
      ];

      const foot=[
        d*.10,
        .105+lift,
        step+(first?.23:0)+seat*.43
      ];

      const bareLeg=[
        'short','skirt'
      ].includes(style.bottom?.kind);

      const upper=
        bareLeg&&style.bottom.kind==='skirt'
          ?skin:style.pants;

      limb(g,hip,knee,.085,.069,upper);

      oval(
        g,knee,.070,.080,.072,
        bareLeg?skin:style.pants,10,5
      );

      limb(
        g,knee,foot,.067,.052,
        bareLeg?skin:style.pants
      );

      if(style.bottom?.kind!=='skirt')
        detail(
          g,mul(add(hip,knee),.5),
          .067,.16,.067,style.bottom
        );

      sneaker(g,foot,style.shoes,style.footwear);

      if(first)continue;

      let shoulder=P(d*.205,1.38,0);
      let elbow=P(d*.26,1.13,-step*.65);
      let hand=P(d*.28,.95,-step);

      const idleElbow=elbow.slice();
      const idleHand=hand.slice();

      // ANIMACIONES CONTEXTUALES

      if(options.act==='light'){

        elbow=P(d*.20,1.30,.20);
        hand=P(d*.065,1.48,.24);

      }else if(options.act==='cheer'){

        elbow=P(d*.35,1.59,.10);
        hand=P(d*.32,1.92,.17);

      }else if(options.act==='inspect'){

        elbow=P(d*.23,1.20,.25);
        hand=P(d*.18,1.30,.42);

      }else if(options.act==='trash'&&d===1){

        elbow=P(.25,1.12,.18);
        hand=P(.18,.95,.43);

      }else if(options.act==='buy'&&d===1){

        elbow=P(.25,1.18,.14);
        hand=P(.18,1.44,.38);

      }else if(options.act==='play'){

        elbow=P(d*.25,1.16,.19);

        hand=P(
          d*.20,1.25,
          .36+Math.sin(phase*2+d)*.035
        );

      }else if(
        d===1&&(
          options.act==='drink'||
          options.act==='smoke'||
          options.smoking||
          options.drinking||
          options.item
        )
      ){

        elbow=P(.27,1.13,.14);

        const sip=options.drinking

          ?Math.sin(
            Math.PI*clamp(options.sip||0,0,1)
          )

          :options.act==='drink'||
           options.act==='smoke'||
           options.smoking

            ?(
              options.sipStrength??
              (.5+.5*Math.sin(phase))*.9
            )

            :0;

        hand=P(.19,1.13+.30*sip,.29);

      }else if(d===1&&options.act==='talk'){

        hand=P(
          .35,1.20+Math.sin(phase)*.14,.20
        );
      }

      elbow=add(
        idleElbow,
        mul(sub(elbow,idleElbow),blend)
      );

      hand=add(
        idleHand,
        mul(sub(hand,idleHand),blend)
      );

      const shortSleeve=style.top?.kind==='tee';

      limb(g,shoulder,elbow,.085,.060,jacket);

      limb(
        g,elbow,hand,.060,.041,
        shortSleeve?skin:jacket
      );

      fist(g,hand,glove);

      detail(g,hand,.058,.071,.052,style.hands);

      if(d===1&&options.item==='paper')
        paper(g,add(hand,[0,.045,.055]),.082);

      if(
        d===1&&(
          options.item==='drink'||
          options.act==='drink'||
          options.drinking
        )
      ){

        can(
          g,add(hand,[0,.07,.07]),
          options.drinkColor||'#d85b53'
        );
      }

      if(options.act==='light'&&d===-1)
        g.box(
          hand[0],hand[1]+.045,hand[2]+.035,
          .037,.07,.028,'#a6aeb2'
        );

      if(
        d===1&&(
          options.act==='smoke'||
          options.smoking||
          options.act==='light'
        )
      ){

        g.box(
          hand[0],hand[1]+.045,hand[2]+.065,
          .022,.022,.10,'#dad6ca'
        );

        for(let i=0;i<(options.act==='light'?0:2);i++){

          const t=(phase*.18+i*.5)%1;

          oval(
            g,add(hand,[t*.07,.10+t*.34,.09]),
            .02+t*.02,.025,.02+t*.02,
            '#7d838c',6,3
          );
        }
      }
    }

    g.place=old;
  }

  // BRAZOS EN PRIMERA PERSONA

  function arms(g,eye,target,fov,aspect,style,options){

    const local=new Geometry();

    local.layer=5;

    const f=norm(sub(target,eye));
    const r=norm(cross(f,[0,1,0]));
    const u=cross(r,f);
    const back=mul(f,-1);

    const span=clamp(
      Math.tan(fov/2)*aspect,.26,1.2
    );

    const x=Math.min(.30,span*.36);
    const glove=style.glove||style.skin;

    const bob=
      Math.sin(options.phase||0)*.023*
      (options.movement||0);

    for(const d of [-1,1]){

      const grip=
        d===1&&(options.item||options.drinking);

      const a=[d*(x+.10),-.49,-.13];
      const elbow=[d*(x+.085),-.43,-.33];
      const p=[d*x,-.29+bob,-.54];

      if(grip){

        p[1]=-.20;
        p[2]=-.59;
      }

      if(options.aim&&d===1){

        p[0]*=.65;
        p[1]=-.18;
      }

      if(options.drinking&&d===1){

        const sip=Math.sin(
          Math.PI*clamp(options.sip||0,0,1)
        );

        p[0]*=1-.60*sip;
        p[1]+=.10*sip;
        p[2]+=.24*sip;
      }

      limb(
        local,a,elbow,.087,.067,style.jacket,10
      );

      limb(
        local,elbow,p,.066,.044,
        style.top?.kind==='tee'
          ?style.skin:style.jacket,10
      );

      if(style.top?.pattern==='neon')
        local.box(
          elbow[0],elbow[1]+.055,elbow[2],
          .09,.015,.04,style.top.accent,.8
        );

      detail(local,p,.045,.060,.052,style.hands);

      oval(local,p,.045,.060,.052,glove,12,6);

      for(let i=0;i<4;i++)
        oval(
          local,add(p,[-.028+i*.018,.026,-.03]),
          .013,.028,.023,glove,7,4
        );

      oval(
        local,add(p,[-d*.042,.014,-.008]),
        .021,.031,.023,glove,8,4
      );

      if(d===1&&options.item==='paper')
        paper(local,add(p,[0,.065,-.047]));

      if(
        d===1&&(
          options.item==='drink'||options.drinking
        )
      ){

        can(
          local,add(p,[0,.076,-.035]),
          options.drinkColor||'#d85b53'
        );
      }
    }

    const rotate=p=>add(
      add(mul(r,p[0]),mul(u,p[1])),
      mul(back,p[2])
    );

    for(let i=0;i<local.data.length;i+=12){

      const p=add(
        eye,rotate(local.data.slice(i,i+3))
      );

      const n=rotate(
        local.data.slice(i+3,i+6)
      );

      g.data.push(
        ...p,...n,...local.data.slice(i+6,i+12)
      );
    }

    for(const m of local.meta){

      g.meta.push({
        center:add(eye,rotate(m.center)),
        layer:5
      });
    }
  }

  function drawPlayer(
    g,walk,eye,target,fov,aspect,options,view=g
  ){

    const style=palette();

    g.layer=options.third?3:4;

    if(options.third){

      person(
        g,walk.pos,style,
        {...options,rot:Math.PI-walk.yaw}
      );

    }else{

      if(!options.seated)
        person(
          g,walk.pos,style,
          {
            ...options,
            first:true,
            rot:Math.PI-walk.yaw
          }
        );

      arms(
        view,eye,target,fov,aspect,style,options
      );
    }
  }

  // SEGUNDA PASADA WEBGL

  function drawViewmodel(R,mesh){

    if(!R.gl||!mesh||!mesh.count)return;

    const gl=R.gl;

    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);

    const sizes=[3,3,3,1,2];

    let offset=0;

    R.attrs.forEach((a,i)=>{

      gl.enableVertexAttribArray(a);

      gl.vertexAttribPointer(
        a,sizes[i],gl.FLOAT,false,48,offset*4
      );

      offset+=sizes[i];
    });

    gl.uniform1f(R.uniform.uTextured,0);

    gl.drawArrays(gl.TRIANGLES,0,mesh.count);
  }

  // CÁMARA EN TERCERA PERSONA

  function camera(walk,machines,furniture){

    const f=[
      Math.sin(walk.yaw),0,-Math.cos(walk.yaw)
    ];

    const r=[
      Math.cos(walk.yaw),0,Math.sin(walk.yaw)
    ];

    const anchor=add(walk.pos,[0,.09,0]);

    const delta=add(
      add(mul(f,-3.15),mul(r,.50)),
      [0,.55,0]
    );

    const distance=Math.hypot(...delta);
    const d=norm(delta);

    let length=distance;

    const clip=t=>{

      if(Number.isFinite(t)&&t>.001)
        length=Math.min(
          length,Math.max(0,t-.15)
        );
    };

    for(const i of [0,2]){

      if(Math.abs(d[i])>1e-6)
        clip(
          ((d[i]>0?8.26:-8.26)-anchor[i])/d[i]
        );
    }

    for(const m of machines){

      const o=inverse(anchor,m);

      const v=sub(
        inverse(add(anchor,d),m),o
      );

      clip(hitBox(
        o,v,
        [-m.w/2-.12,0,m.kind?-1.47:-.77],
        [
          m.w/2+.12,
          m.kind?2.77:3.26,
          m.kind?1.62:1.12
        ]
      ));
    }

    for(const q of furniture){

      clip(hitBox(
        anchor,d,
        [q.x-q.w/2-.12,0,q.z-q.d/2-.12],
        [
          q.x+q.w/2+.12,
          (q.h||1.45)+.12,
          q.z+q.d/2+.12
        ]
      ));
    }

    const forward=[
      f[0]*Math.cos(walk.pitch),
      Math.sin(walk.pitch),
      f[2]*Math.cos(walk.pitch)
    ];

    if(length<.82){

      return {
        eye:walk.pos.slice(),
        target:add(walk.pos,forward),
        third:false
      };
    }

    const eye=add(anchor,mul(d,length));

    return {
      eye,
      target:add(
        add(walk.pos,mul(forward,4.6)),
        [0,-.55,0]
      ),
      third:true
    };
  }

  // EXPOSITOR DE LA TIENDA

  function decorate(g,furniture,sign){

    furniture.push({
      x:shop.x,z:shop.z,
      w:1.70,d:.86,h:2.48
    });

    g.place=shop;
    g.layer=3;

    g.box(
      0,1.24,0,1.70,2.48,.86,'#263d4a'
    );

    g.box(
      0,1.24,.45,1.51,2.25,.10,'#152635'
    );

    for(const side of [-1,1])
      g.box(
        side*.79,1.22,.53,
        .055,2.24,.06,'#72d5c7',.85
      );

    for(const y of [1.02,.45,1.75])
      g.box(0,y,.54,1.40,.065,.30,'#ae8b68');

    for(const i of [-1,0,1]){

      const x=i*.44;

      sneaker(
        g,[x,.57,.60],
        ['#e9e9e1','#d85b53','#8d73cb'][i+1]
      );

      const glove=[
        '#d5a180','#263b55','#42c9bd'
      ][i+1];

      oval(
        g,[x,1.17,.62],
        .085,.095,.044,glove,10,5
      );

      for(let j=0;j<4;j++)
        oval(
          g,
          [
            x-.052+j*.035,
            1.28-Math.abs(j-1.5)*.012,
            .62
          ],
          .019,.063,.029,glove,8,4
        );

      oval(
        g,[x+.087,1.19,.62],
        .027,.049,.033,glove,8,4
      );

      g.box(
        x,1.085,.62,.135,.041,.070,'#344553'
      );

      const jacket=[
        '#416886','#bf7355','#568574'
      ][i+1];

      oval(
        g,[x,1.96,.59],
        .120,.15,.07,jacket,10,5
      );

      for(const d of [-1,1]){

        limb(
          g,
          [x+d*.095,2.045,.59],
          [x+d*.157,1.86,.59],
          .047,.031,jacket
        );

        g.box(
          x+d*.157,1.85,.59,
          .056,.031,.061,'#263848'
        );
      }

      g.box(
        x,1.96,.659,.010,.25,.012,'#d7cdb5'
      );

      g.box(
        x,1.82,.59,.20,.030,.13,'#273b48'
      );

      g.box(
        x,2.115,.58,.21,.012,.02,'#a8b1b8'
      );

      g.box(
        x,2.15,.58,.015,.065,.016,'#a8b1b8'
      );
    }

    g.place=null;

    sign(
      shop,0,2.34,.57,1.40,.22,
      '101 OUTFIT','ACCESORIOS','#73f7e6',3
    );
  }

  // TIENDA E INVENTARIO

  function ui(parent,shopping,beep){

    syncRewards();

    parent.replaceChildren();
    parent.classList.add('outfit09');

    let category='hands';
    let page=0;
    let query='';

    const title=document.createElement('div');

    title.className='outfitTitle';

    title.textContent=shopping
      ?'101 OUTFIT':'MI INVENTARIO';

    parent.append(title);

    const tabs=document.createElement('div');

    tabs.className='outfitTabs';

    parent.append(tabs);

    const search=document.createElement('input');

    search.className='outfitFilter';
    search.placeholder='Buscar diseño o prenda';

    search.setAttribute('aria-label','Buscar ropa');

    parent.append(search);

    const items=document.createElement('div');

    items.className='outfitItems';

    parent.append(items);

    const pages=document.createElement('div');

    pages.className='outfitPages';

    parent.append(pages);

    const status=document.createElement('div');

    status.className='outfitStatus';

    parent.append(status);

    search.oninput=()=>{

      query=search.value.toLowerCase();
      page=0;

      render();
    };

    function render(){

      syncRewards();

      tabs.replaceChildren();
      items.replaceChildren();
      pages.replaceChildren();

      for(
        const [id,label]
        of Object.entries(FASHION10.label)
      ){

        const b=document.createElement('button');

        b.textContent=label;
        b.type='button';

        b.setAttribute(
          'aria-pressed',String(category===id)
        );

        b.onclick=()=>{

          category=id;
          page=0;

          render();
        };

        tabs.append(b);
      }

      const filtered=products.filter(p=>
        p.type===category&&
        (
          shopping
            ?!p.reward||owned.has(p.id)
            :owned.has(p.id)
        )&&
        p.name.toLowerCase().includes(query)
      );

      page=clamp(
        page,0,
        Math.max(0,Math.ceil(filtered.length/9)-1)
      );

      for(const p of filtered.slice(page*9,page*9+9)){

        const b=document.createElement('button');

        b.type='button';
        b.className='outfitItem';

        const swatch=document.createElement('i');

        swatch.style.setProperty('--garment',p.color);

        swatch.style.setProperty(
          '--accent',p.accent||p.color
        );

        swatch.innerHTML=FASHION10.preview(p);

        const label=document.createElement('strong');

        label.textContent=p.name;

        const price=document.createElement('small');

        price.textContent=

          equipped[p.type]===p.id

            ?'Equipado'

            :owned.has(p.id)

              ?'Equipar'

              :p.price+' € · Comprar';

        b.disabled=
          equipped[p.type]===p.id||
          (!owned.has(p.id)&&balance()<p.price);

        b.append(swatch,label,price);

        b.onclick=()=>{

          if(shopping?buy(p.id):equip(p.id))
            beep(540);

          render();
        };

        items.append(b);
      }

      const prev=document.createElement('button');
      const next=document.createElement('button');
      const count=document.createElement('span');

      prev.textContent='◀';
      next.textContent='▶';

      prev.disabled=page===0;

      next.disabled=(page+1)*9>=filtered.length;

      prev.onclick=()=>{page--;render();};

      next.onclick=()=>{page++;render();};

      count.textContent=filtered.length
        ?(page+1)+' / '+Math.ceil(filtered.length/9)
        :'Sin artículos';

      pages.append(prev,count,next);

      status.textContent=
        'Saldo: '+balance()+
        ' € · '+owned.size+
        ' artículos · NVL '+PROGRESS10.level();
    }

    render();
  }

  return {

    shop,
    wardrobe,
    decorate,
    ui,
    drawPlayer,
    drawViewmodel,
    camera,
    person,

    setSmooth:value=>{
      smoothNormals=!!value;
    },

    buy,
    equip,
    palette
  };

})();
