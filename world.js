
/* GAME 101 - Salón, máquinas e interacciones */
'use strict';

(()=>{

  const $=id=>document.getElementById(id);
  const E=G101;

  const {
    Geometry,add,sub,mul,norm,mix,
    clamp,transform,inverse,ray,hitBox
  }=E;

  let canvas=$('scene');
  let renderer;

  try{

    renderer=new E.Renderer(canvas);
    $('quality').textContent='V0.2 / WEBGL';

  }catch{

    try{

      let c=canvas.cloneNode();

      canvas.replaceWith(c);
      canvas=c;

      renderer=new E.SoftwareRenderer(canvas);

      $('quality').textContent='V0.2 / CANVAS';

    }catch{

      $('error').hidden=false;

      return;
    }
  }

  // ==========================================
  // CONFIGURACIÓN DE MÁQUINAS
  // ==========================================

  const machines=[

    {
      name:'SOLO',
      tag:'1P',
      desc:'Individual',
      c:'#38e8e3',
      x:-4.3,
      z:-5.5,
      rot:0,
      games:['breaker']
    },

    {
      name:'DUO',
      tag:'2P',
      desc:'Cooperativo',
      c:'#69ed9a',
      x:0,
      z:-5.5,
      rot:0,
      games:['defense']
    },

    {
      name:'TRIO',
      tag:'3P',
      desc:'Tres jugadores',
      c:'#ffce66',
      x:4.3,
      z:-5.5,
      rot:0,
      games:['sprint']
    },

    {
      name:'PARTY',
      tag:'4P',
      desc:'Cuatro jugadores',
      c:'#b08aff',
      x:-6.6,
      z:.4,
      rot:Math.PI/2,
      games:['arena']
    },

    {
      name:'BATTLE',
      tag:'VS',
      desc:'Duelo',
      c:'#ff639b',
      x:6.6,
      z:.4,
      rot:-Math.PI/2,
      games:['pong']
    }
  ];

  const geo=new Geometry();

  const B=(...a)=>geo.box(...a);
  const C=(...a)=>geo.cylinder(...a);

  // ==========================================
  // TEXTURAS GENERADAS MEDIANTE CÓDIGO
  // ==========================================

  function txt(
    ctx,s,x,y,size,col='#e9f8ff',align='center'
  ){

    ctx.fillStyle=col;
    ctx.font=`900 ${size}px system-ui`;
    ctx.textAlign=align;
    ctx.textBaseline='middle';
    ctx.fillText(s,x,y);
  }

  function texture(m,x,y,z,w,h,paint){

    let c=document.createElement('canvas');

    c.width=640;
    c.height=360;

    paint(c.getContext('2d'));

    let g=new Geometry();

    g.place=m;
    g.layer=m.layer??3;

    g.plane(x,y,z,w,h);

    return renderer.mesh(g,c);
  }

  function poster(ctx,title,sub,col){

    let g=ctx.createLinearGradient(0,0,640,360);

    g.addColorStop(0,'#1c2943');
    g.addColorStop(1,'#080e1a');

    ctx.fillStyle=g;
    ctx.fillRect(0,0,640,360);

    ctx.strokeStyle=col;
    ctx.lineWidth=7;

    ctx.strokeRect(12,12,616,336);

    for(let i=0;i<7;i++){

      ctx.strokeStyle=col+'44';
      ctx.beginPath();
      ctx.moveTo(i*90-100,360);
      ctx.lineTo(i*90+180,0);
      ctx.stroke();
    }

    txt(ctx,title,320,144,72,col);
    txt(ctx,sub,320,250,27);
  }

  // ==========================================
  // CONSTRUCCIÓN DEL SUELO
  // ==========================================

  geo.layer=0;

  B(
    0,-.17,0,
    16.8,.3,19.5,
    '#121828'
  );

  geo.layer=.1;

  for(let x=-8;x<8;x++){

    for(let z=-9;z<9;z++){

      let col=(x+z)%2===0
        ?'#30394b'
        :'#242e40';

      B(
        x+.5,-.012,z+.5,
        .98,.024,.98,col
      );
    }
  }

  // Pasillo central iluminado.

  geo.layer=.2;

  B(
    0,.018,2,
    3.35,.025,10.6,
    '#202039'
  );

  for(let s of [-1,1]){

    B(
      s*1.64,.04,2,
      .07,.025,10.6,
      '#4fc3e5',1
    );

    B(
      s*1.49,.039,2,
      .035,.02,10.6,
      '#a673ff',.85
    );
  }

  for(let z=-2;z<7;z+=1.2){

    B(
      0,.04,z,
      .36,.025,.13,
      '#5b718e',.6
    );
  }

  // ==========================================
  // PAREDES, COLUMNAS E ILUMINACIÓN
  // ==========================================

  geo.layer=1;

  B(0,2.4,-7.65,16.8,4.8,.25,'#27314a');

  B(-8.2,2.4,.4,.25,4.8,16.3,'#222b42');

  B(8.2,2.4,.4,.25,4.8,16.3,'#30263e');

  // Paneles decorativos de la pared del fondo.

  for(let x=-7.6;x<8;x+=1.9){

    B(
      x,2.15,-7.46,
      1.72,3.35,.12,
      '#19243a'
    );

    B(
      x+.88,2.4,-7.33,
      .12,4.8,.15,
      '#48516b'
    );

    B(
      x+.88,2.5,-7.23,
      .035,3.5,.025,
      '#9574e3',.9
    );
  }

  // Paneles de las paredes laterales.

  for(let s of [-1,1]){

    for(let z=-6;z<8;z+=2.2){

      B(
        s*8.01,2.3,z,
        .14,3.4,1.96,
        '#252c43'
      );

      B(
        s*7.9,2.4,z+1,
        .16,4.8,.14,
        '#4b5068'
      );
    }

    for(let y of [.24,3.8,4.45]){

      B(
        s*7.87,y,.3,
        .06,.065,16,
        s<0?'#2bcde8':'#f54bb8',
        1
      );
    }
  }

  for(let y of [.24,3.8,4.45]){

    B(
      0,y,-7.27,
      16,.07,.06,
      '#ad79ff',1
    );
  }

  // Vigas y luces superiores.

  for(let z of [-6.9,-2.5,2.5]){

    B(
      0,4.77,z,
      16.5,.18,.28,
      '#3b4056'
    );

    B(
      0,4.65,z,
      12,.045,.075,
      '#9cc8ff',.9
    );
  }

  // ==========================================
  // CARTELES Y LOGOTIPO PRINCIPAL
  // ==========================================

  geo.layer=2;

  B(
    0,4.13,-7.18,
    7.3,.77,.15,
    '#101827'
  );

  texture(
    {x:0,z:-7.09,layer:2},
    0,4.13,0,7.12,.69,
    c=>poster(
      c,'GAME 101','ARCADE CLUB','#6cf8e6'
    )
  );

  for(let s of [-1,1]){

    let m={
      x:s*7.78,
      z:4.6,
      rot:-s*Math.PI/2,
      layer:2
    };

    geo.place=m;

    B(
      0,2.35,-.06,
      2.5,1.45,.12,
      '#0c1424'
    );

    geo.place=null;

    texture(
      m,0,2.35,.016,2.38,1.33,
      c=>poster(
        c,
        s<0?'FREE PLAY':'HALL OF FAME',
        s<0?'INSERT FUN':'GAME 101',
        s<0?'#6cf8e6':'#ff639b'
      )
    );
  }

  // ==========================================
  // MOBILIARIO Y ZONAS DE DESCANSO
  // ==========================================

  const furniture=[];

  for(let s of [-1,1]){

    let x=s*6.9;
    let z=5.1;

    furniture.push({
      x,z,w:1.55,d:2.6
    });

    // Asiento.

    B(
      x,.39,z,
      .95,.18,2.35,
      '#5a3b69'
    );

    // Respaldo.

    B(
      x+s*.43,.77,z,
      .18,.76,2.35,
      '#40304d'
    );

    // Patas del banco.

    for(let dz of [-.8,.8]){

      B(
        x,.15,z+dz,
        .75,.3,.15,
        '#111a2a'
      );
    }

    // Mesa circular.

    C(
      s*5.45,.58,z,
      .42,.12,'#45516b'
    );

    C(
      s*5.45,.29,z,
      .08,.56,'#9ba4b5'
    );

    furniture.push({
      x:s*5.45,z,w:1,d:1
    });
  }

  // ==========================================
  // CONSTRUCCIÓN DE LAS MÁQUINAS RECREATIVAS
  // ==========================================

  geo.layer=3;

  for(let m of machines){

    geo.place=m;

    let col=m.c;

    // Base y plataforma iluminada.

    B(
      0,.035,.04,
      2.35,.07,1.75,
      '#0a111e'
    );

    B(
      0,.08,.04,
      2.20,.045,1.60,
      col,.55
    );

    // Cuerpo tridimensional.

    geo.cabinet(
      1.94,
      [
        [0,-.60],
        [0,.66],
        [1.13,.66],
        [1.20,.95],
        [1.36,.95],
        [1.47,.48],
        [2.43,.48],
        [2.59,.66],
        [3.02,.66],
        [3.12,.46],
        [3.12,-.60]
      ],
      '#222d43',
      '#374058'
    );

    // Panel inferior.

    B(0,.18,.69,1.87,.21,.08,'#101525');

    B(0,.69,.683,1.62,.83,.05,'#141c2c');

    B(0,.69,.72,.72,.46,.045,'#41495b');

    // Ranura de fichas y detalles.

    B(0,.76,.75,.28,.05,.02,col,.9);

    B(0,.55,.75,.32,.045,.02,'#070d18');

    // Molduras laterales.

    for(let s of [-1,1]){

      B(
        s*.93,.68,.72,
        .055,1.10,.08,col,.9
      );

      B(
        s*.94,2.02,.52,
        .06,1.1,.09,col,1
      );

      B(
        s*.93,2.83,.71,
        .07,.40,.09,col,1
      );

      B(
        s*.98,1.55,-.03,
        .026,1.34,.40,'#46516a'
      );

      B(
        s*.998,1.55,-.03,
        .025,.78,.10,col,.9
      );

      // Rejillas inferiores.

      for(let i=0;i<5;i++){

        B(
          s*.66,.86-i*.09,.72,
          .16,.035,.025,'#0b111c'
        );
      }
    }

    // Marco del monitor.

    B(
      0,2.03,.50,
      1.78,1.02,.12,
      '#5a6477'
    );

    B(
      0,2.03,.568,
      1.65,.91,.032,
      '#050813'
    );

    // Marquesina superior.

    B(
      0,2.83,.70,
      1.80,.44,.09,
      '#080e1b'
    );

    // Panel de mandos.

    B(
      0,1.33,.75,
      1.86,.10,.41,
      '#47516a'
    );

    B(
      0,1.32,.97,
      1.86,.06,.035,
      col,1
    );

    // Joystick.

    C(
      -.58,1.40,.77,
      .14,.045,'#111825'
    );

    C(
      -.58,1.49,.77,
      .04,.17,'#bac8dd'
    );

    C(
      -.58,1.59,.77,
      .095,.10,col,.85
    );

    // Botones físicos.

    for(let [x,c] of [
      [-.19,'#58aafa'],
      [.11,'#ffcb59'],
      [.43,'#ff557d'],
      [.71,'#69f5ad']
    ]){

      C(
        x,1.40,.79,
        .112,.045,'#080e19'
      );

      C(
        x,1.435,.79,
        .086,.055,c,.9
      );
    }

    geo.place=null;

    // Cartel superior personalizado.

    texture(
      m,0,2.83,.755,1.72,.38,
      c=>poster(
        c,
        m.tag+' '+m.name,
        'GAME 101 / FREE PLAY',
        col
      )
    );

    // Logotipo inferior.

    texture(
      m,0,.39,.721,1.54,.19,
      c=>poster(
        c,'GAME 101','ARCADE SYSTEM',col
      )
    );

    // Decoración de los laterales.

    for(let s of [-1,1]){

      let point=transform([s*1.002,0,0],m);

      texture(
        {
          x:point[0],
          z:point[2],
          rot:m.rot+s*Math.PI/2,
          layer:3
        },
        0,1.91,0,.78,1.22,

        c=>poster(c,m.tag,m.name,col)
      );
    }

    // Pantalla funcional de la máquina.

    m.screen=texture(
      m,0,2.03,.594,1.59,.86,()=>{}
    );

    m.index=0;
  }

  renderer.mesh(geo);

  // ==========================================
  // ESTADO GENERAL DEL SALÓN
  // ==========================================

  let mode='orbit';
  let returnMode='orbit';
  let active=null;
  let playing=null;

  let sound=false;
  let audio=null;

  let orbit={
    yaw:0,
    pitch:.23,
    radius:12.2,
    center:[0,1.8,-1.6]
  };

  let walk={
    pos:[0,1.75,6.1],
    yaw:0,
    pitch:0
  };

  let eye=[0,4.58,10.25];
  let target=[0,1.8,-1.6];
  let fov=Math.PI/3;

  let keys=new Set();
  let drag=null;
  let last=0;
  let frame=0;

  const spec=()=>active
    ?GAMES[active.games[active.index]]
    :null;

  // ==========================================
  // SONIDOS ELECTRÓNICOS
  // ==========================================

  function beep(freq=450){

    if(!sound)
      return;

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
        .001,audio.currentTime+.1
      );

      o.connect(g);
      g.connect(audio.destination);

      o.start();
      o.stop(audio.currentTime+.12);

    }catch{}
  }

  // ==========================================
  // PANTALLAS Y MENÚS DE VIDEOJUEGOS
  // ==========================================

  function screen(m,g=null){

    let c=m.screen.canvas;
    let ctx=c.getContext('2d');

    if(g){

      GAMES[m.games[m.index]].draw(ctx,g);

    }else{

      ctx.fillStyle='#071321';
      ctx.fillRect(0,0,640,360);

      ctx.fillStyle=m.c;
      ctx.fillRect(0,0,640,7);

      txt(
        ctx,'G A M E   1 0 1',
        320,43,30,m.c
      );

      txt(
        ctx,m.name+' / SELECT GAME',
        320,85,22
      );

      let list=m.games.slice(
        Math.max(0,m.index-1),
        Math.max(0,m.index-1)+4
      );

      list.forEach(id=>{

        let i=m.games.indexOf(id);
        let y=108+list.indexOf(id)*49;

        ctx.fillStyle=i===m.index
          ?'#234258'
          :'#14253a';

        ctx.fillRect(25,y,590,43);

        txt(
          ctx,
          (i===m.index?'› ':'  ')+GAMES[id].title,
          43,y+21,25,
          i===m.index?m.c:'#aec2d8',
          'left'
        );
      });

      txt(
        ctx,'◀  SELECT  ▶     START',
        320,323,22,m.c
      );
    }

    renderer.update(m.screen);

    if(active===m&&!$('large').hidden){

      $('largeScreen')
        .getContext('2d')
        .drawImage(c,0,0);
    }
  }

  function enter(){

    $('welcome').hidden=true;
  }

  function refresh(){

    let focus=!!active;

    $('directory').hidden=focus;
    $('cabUI').hidden=!focus;
    $('cross').hidden=mode!=='walk';
    $('hint').hidden=true;

    $('view').textContent=mode==='walk'
      ?'Primera persona'
      :'Vista libre';

    $('status').textContent=focus
      ?active.name+' / '+(
        playing?'EN PARTIDA':'SELECT GAME'
      )
      :'● SALÓN ABIERTO';

    $('controls').textContent=focus
      ?'ENTER · START / ESC · VOLVER'
      :mode==='walk'
      ?'WASD · CAMINAR / ARRASTRAR · MIRAR / E · ENTRAR'
      :'ARRASTRAR · GIRAR / RUEDA · ZOOM / CLIC · MÁQUINA';

    $('start').textContent=playing
      ?'REINICIAR'
      :'START';

    $('prev').disabled=$('next').disabled=
      !!playing||!focus||active.games.length<2;

    if(focus){

      $('instructions').textContent=spec().help;

      $('largeHelp').textContent=
        spec().help+
        ' · ENTER reinicia · ESC vuelve';
    }
  }

  // ==========================================
  // ACCESO A LAS MÁQUINAS
  // ==========================================

  function focus(m){

    if(!m||active)
      return;

    enter();

    returnMode=mode;
    mode='focus';

    active=m;
    playing=null;

    keys.clear();

    $('tag').textContent='MÁQUINA / '+m.tag;

    $('name').textContent=m.name;
    $('name').style.color=m.c;

    screen(m);
    refresh();
    beep();
  }

  function menu(){

    playing=null;

    keys.clear();

    screen(active);
    refresh();
  }

  function leave(){

    if(!active)
      return;

    $('large').hidden=true;

    let m=active;

    playing=null;
    active=null;
    mode=returnMode;

    keys.clear();

    screen(m);
    refresh();

    beep(260);
  }

  function changeView(){

    if(active){

      leave();
      return;
    }

    enter();

    mode=mode==='orbit'?'walk':'orbit';

    keys.clear();
    refresh();
  }

  function navigate(n){

    if(!active||playing)
      return;

    active.index=(
      active.index+n+active.games.length
    )%active.games.length;

    screen(active);
    refresh();

    beep(330);
  }

  function start(){

    if(!active)
      return;

    playing=spec().create();

    keys.clear();

    screen(active,playing);
    refresh();

    beep(680);
  }

  function expand(){

    if(!active)
      return;

    $('large').hidden=false;

    screen(active,playing);
  }

  // ==========================================
  // DETECCIÓN DE MÁQUINAS Y BOTONES 3D
  // ==========================================

  function pick(x,y,limit=Infinity){

    let d=ray(eye,target,fov,canvas,x,y);

    let best=null;
    let dist=limit;

    for(let m of machines){

      let o=inverse(eye,m);

      let v=sub(
        inverse(add(eye,d),m),o
      );

      let t=hitBox(
        o,v,
        [-1,0,-.64],
        [1,3.13,.99]
      );

      if(t<dist){

        dist=t;
        best=m;
      }
    }

    return best;
  }

  function physicalClick(x,y){

    let d=ray(eye,target,fov,canvas,x,y);

    let o=inverse(eye,active);

    let v=sub(
      inverse(add(eye,d),active),o
    );

    let best=Infinity;
    let action=null;

    for(let [x,fn] of [
      [-.58,()=>navigate(1)],
      [-.19,()=>navigate(-1)],
      [.11,()=>navigate(1)],
      [.43,start],
      [.71,leave]
    ]){

      let t=hitBox(
        o,v,
        [x-.15,1.35,.63],
        [x+.15,x===-.58?1.67:1.52,.94]
      );

      if(t<best){

        best=t;
        action=fn;
      }
    }

    if(action)
      action();
  }

  // ==========================================
  // SISTEMA DE COLISIONES
  // ==========================================

  function canWalk(p){

    if(
      Math.abs(p[0])>7.72||
      p[2]<-7.1||
      p[2]>8.6
    ) return false;

    if(furniture.some(f=>

      Math.abs(p[0]-f.x)<f.w/2+.24&&
      Math.abs(p[2]-f.z)<f.d/2+.24

    )) return false;

    return !machines.some(m=>{

      let q=inverse(p,m);

      return (
        Math.abs(q[0])<1.17&&
        q[2]>-.82&&
        q[2]<1.16
      );
    });
  }

  // ==========================================
  // BUCLE PRINCIPAL DE ANIMACIÓN
  // ==========================================

  function animate(t){

    let dt=Math.min(.05,(t-last)/1000||.016);

    last=t;
    frame++;

    let dest;
    let look;
    let desired=Math.PI/3;

    // Cámara orbital.

    if(mode==='orbit'){

      let {
        center:c,
        yaw:a,
        pitch:p,
        radius:r
      }=orbit;

      dest=add(c,[
        Math.sin(a)*Math.cos(p)*r,
        Math.sin(p)*r,
        Math.cos(a)*Math.cos(p)*r
      ]);

      look=c;

    // Cámara en primera persona.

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
        Number(keys.has('w')||keys.has('arrowup'))-
        Number(keys.has('s')||keys.has('arrowdown'));

      let b=
        Number(keys.has('d')||keys.has('arrowright'))-
        Number(keys.has('a')||keys.has('arrowleft'));

      if(a||b){

        let v=mul(
          norm(add(mul(f,a),mul(r,b))),
          dt*4
        );

        for(let i of [0,2]){

          let p=walk.pos.slice();

          p[i]+=v[i];

          if(canWalk(p))
            walk.pos=p;
        }
      }

      dest=walk.pos;

      look=add(dest,[
        Math.sin(walk.yaw)*Math.cos(walk.pitch),
        Math.sin(walk.pitch),
        -Math.cos(walk.yaw)*Math.cos(walk.pitch)
      ]);

      if(frame%8===0){

        let m=pick(
          canvas.clientWidth/2,
          canvas.clientHeight/2,
          4.3
        );

        $('hint').hidden=!m;

        $('hint').textContent=m
          ?'E · Entrar en '+m.name
          :'';
      }

    // Cámara enfocada en una máquina.

    }else{

      let portrait=
        canvas.clientWidth/canvas.clientHeight<.85;

      dest=transform(
        [0,2.12,portrait?4.25:3.0],
        active
      );

      look=transform(
        [0,1.94,.45],
        active
      );

      desired=portrait
        ?Math.PI/2.6
        :Math.PI/3.5;

      if(playing){

        spec().update(
          playing,dt,keys,beep
        );

        screen(active,playing);
      }
    }

    // Transiciones suaves de cámara.

    let k=1-Math.exp(
      -dt*(mode==='walk'?18:5.5)
    );

    eye=mix(eye,dest,k);
    target=mix(target,look,k);

    fov+=(desired-fov)*k;

    // La sala deja de renderizarse al ampliar
    // el juego para reducir el consumo gráfico.

    if($('large').hidden)
      renderer.draw(eye,target,fov);

    requestAnimationFrame(animate);
  }

  // ==========================================
  // DIRECTORIO DE MÁQUINAS
  // ==========================================

  for(let m of machines){

    screen(m);

    let b=document.createElement('button');

    b.className='machine';

    b.style.setProperty('--mc',m.c);

    b.innerHTML=`
      <b>${m.tag}</b>
      <span>
        <strong>${m.name}</strong>
        <small>${m.desc}</small>
      </span>
      <span>›</span>
    `;

    b.onclick=()=>focus(m);

    $('machines').append(b);
  }

  // ==========================================
  // CONTROLES DE LA INTERFAZ
  // ==========================================

  $('enter').onclick=enter;

  $('view').onclick=changeView;

  $('prev').onclick=()=>navigate(-1);

  $('next').onclick=()=>navigate(1);

  $('start').onclick=start;

  $('back').onclick=leave;

  $('expand').onclick=expand;

  $('shrink').onclick=()=>{

    $('large').hidden=true;
  };

  $('sound').onclick=()=>{

    sound=!sound;

    $('sound').textContent=
      'Sonido '+(sound?'ON':'OFF');

    beep();
  };

  $('full').onclick=()=>{

    try{

      (
        document.fullscreenElement
          ?document.exitFullscreen()
          :document.documentElement.requestFullscreen()
      )?.catch(()=>{});

    }catch{}
  };

  function interact(){

    if(!active){

      focus(pick(
        canvas.clientWidth/2,
        canvas.clientHeight/2,
        mode==='walk'?4.3:Infinity
      ));
    }
  }

  // ==========================================
  // CONTROLES DEL TECLADO
  // ==========================================

  window.addEventListener('keydown',e=>{

    let k=e.key.toLowerCase();

    if(
      k==='tab'||
      e.ctrlKey||
      e.metaKey||
      e.altKey
    ) return;

    if([
      'w','a','s','d',
      'arrowup','arrowdown',
      'arrowleft','arrowright',
      ' ','enter','escape','v','e',
      'i','j','k','l',
      't','f','g','h'
    ].includes(k)){

      e.preventDefault();
    }

    keys.add(k);

    if(e.repeat)
      return;

    if(k==='escape'&&active){

      if(!$('large').hidden){

        $('large').hidden=true;

      }else if(playing){

        menu();

      }else{

        leave();
      }

    }else if(k==='v'&&!active){

      changeView();

    }else if(active){

      if(k==='enter')
        start();

      else if(!playing&&k==='arrowleft')
        navigate(-1);

      else if(!playing&&k==='arrowright')
        navigate(1);

    }else if(k==='e'){

      interact();
    }
  });

  window.addEventListener(
    'keyup',
    e=>keys.delete(e.key.toLowerCase())
  );

  window.addEventListener(
    'blur',
    ()=>keys.clear()
  );

  // ==========================================
  // RATÓN, CÁMARA Y ZOOM
  // ==========================================

  canvas.addEventListener('pointerdown',e=>{

    drag={
      x:e.clientX,
      y:e.clientY,
      total:0
    };

    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove',e=>{

    if(!drag)
      return;

    let dx=e.clientX-drag.x;
    let dy=e.clientY-drag.y;

    drag.total+=Math.abs(dx)+Math.abs(dy);

    drag.x=e.clientX;
    drag.y=e.clientY;

    if(mode==='orbit'){

      orbit.yaw=clamp(
        orbit.yaw-dx*.006,-.78,.78
      );

      orbit.pitch=clamp(
        orbit.pitch+dy*.004,.10,.65
      );

    }else if(mode==='walk'){

      walk.yaw+=dx*.005;

      walk.pitch=clamp(
        walk.pitch-dy*.004,-.65,.65
      );
    }
  });

  canvas.addEventListener('pointerup',e=>{

    if(drag&&drag.total<8){

      if(active){

        physicalClick(
          e.clientX,e.clientY
        );

      }else{

        let m=pick(
          e.clientX,
          e.clientY,
          mode==='walk'?5:Infinity
        );

        if(m)
          focus(m);
        else
          enter();
      }
    }

    drag=null;
  });

  canvas.addEventListener(
    'pointercancel',
    ()=>drag=null
  );

  canvas.addEventListener('wheel',e=>{

    e.preventDefault();

    if(mode==='orbit'){

      orbit.radius=clamp(
        orbit.radius+e.deltaY*.008,
        6,13
      );
    }

  },{passive:false});

  // ==========================================
  // INICIO DE GAME 101
  // ==========================================

  refresh();

  requestAnimationFrame(animate);

})();
