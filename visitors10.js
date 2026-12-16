/* GAME 101 V1.0
   Visitantes y recorridos dinámicos */

'use strict';

window.VISITORS10 = (() => {

  const {
    add,sub,mul,norm,clamp,transform
  }=G101;

  const random=(a,b)=>
    a+Math.random()*(b-a);

  const choose=a=>
    a[Math.floor(Math.random()*a.length)];

  const ease=t=>{

    t=clamp(t,0,1);

    return t*t*(3-2*t);
  };

  const dist=(a,b)=>
    Math.hypot(a[0]-b[0],a[2]-b[2]);

  function create(canWalk,machines,zones){

    const N=33;
    const step=.5;

    const points=[];
    const valid=new Uint8Array(N*N);

    const pos=i=>[
      (i%N-16)*step,
      1.72,
      (Math.floor(i/N)-16)*step
    ];

    for(let i=0;i<N*N;i++){

      if(canWalk(pos(i))){

        valid[i]=1;
        points.push(i);
      }
    }

    // PUNTO TRANSITABLE MÁS CERCANO

    function nearest(p){

      let best=-1;
      let d=Infinity;

      for(const i of points){

        const x=dist(pos(i),p);

        if(x<d){

          best=i;
          d=x;
        }
      }

      return best;
    }

    // PLANIFICADOR DE RUTAS

    function route(
      from,to,people=[],self=null,player=null
    ){

      const a=nearest(from);
      const b=nearest(to);

      if(a<0||b<0)return null;

      const parent=new Int32Array(N*N).fill(-2);

      const queue=[a];

      parent[a]=-1;

      const blocked=p=>

        people.some(o=>
          o!==self&&
          o.act!=='outside'&&
          dist(o.p,p)<.48
        )||

        (player&&dist(player,p)<.48);

      for(
        let k=0;
        k<queue.length&&parent[b]===-2;
        k++
      ){

        const i=queue[k];

        const x=i%N;
        const z=Math.floor(i/N);

        for(const [dx,dz] of [
          [1,0],[-1,0],[0,1],[0,-1]
        ]){

          const X=x+dx;
          const Z=z+dz;
          const j=Z*N+X;

          if(
            X<0||X>=N||
            Z<0||Z>=N||
            !valid[j]||
            parent[j]!==-2
          )continue;

          const p=pos(j);

          const mid=mul(add(pos(i),p),.5);

          if(
            !canWalk(mid)||
            (j!==b&&blocked(p))
          )continue;

          parent[j]=i;

          queue.push(j);
        }
      }

      if(parent[b]===-2)return null;

      const out=[];

      for(let i=b;i!==a;i=parent[i])
        out.push(pos(i));

      out.reverse();

      if(dist(from,pos(a))>.06)
        out.unshift(pos(a));

      if(
        canWalk(to)&&
        dist(out.at(-1)||from,to)>.05
      ){

        out.push(to.slice());
      }

      return out;
    }

    // ENTRADA Y SALIDA

    const entry=[0,1.72,7.65];

    const outside=[0,1.72,9.20];

    // DESTINOS DEL SALÓN

    const stations=machines
      .filter(m=>!m.kind)
      .map(m=>({

        key:'cab-'+m.name,

        p:transform([0,1.72,1.29],m),

        rot:m.rot+Math.PI

      }));

    const seats=zones
      .filter(z=>z.kind==='seat')
      .flatMap(z=>
        [-.80,.80].map((x,i)=>({

          key:z.id+'-'+i,

          p:transform([x,1.72,1.02],z),

          seat:transform([x,1.72,.05],z),

          rot:z.rot

        }))
      );

    for(const s of seats){

      s.p=pos(nearest(s.p));
    }

    const bins=[-1,1].map(s=>({

      key:'bin'+s,

      p:pos(
        nearest([s*7.0,1.72,7.4])
      ),

      rot:Math.atan2(s*.9,-.1),

      bin:[s*7.9,.91,7.3]

    }));

    const vending={

      key:'vendor',

      p:[-3.2,1.72,6.85],

      rot:0
    };

    const spots=[

      [0,1.72,1.0],
      [-2,1.72,-2],
      [2,1.72,-2],
      [0,1.72,5.5],
      [5,1.72,-2],
      [-5,1.72,-2]

    ];

    // ========================================
    // RUTAS COMPLETAS DE LOS VISITANTES
    // ========================================

    const plans=[

      [
        'play','cheer','inspect',
        'buy','seat','trash',
        'smoke','roam','exit'
      ],

      [
        'talk','play','inspect','play',
        'buy','seat','trash','exit'
      ],

      [
        'buy','seat','trash','roam',
        'play','cheer','exit'
      ],

      [
        'roam','talk','play','inspect',
        'smoke','roam','exit'
      ],

      [
        'play','inspect','talk','buy',
        'seat','trash','play','exit'
      ],

      [
        'talk','buy','seat','trash',
        'roam','smoke','roam','exit'
      ]

    ];

    // APARIENCIA ALEATORIA

    const colors=[

      '#8c5055',
      '#417786',
      '#8a7355',
      '#58688c',
      '#57755c',
      '#79678c',
      '#a19483'

    ];

    const styles=i=>({

      skin:[
        '#d4a17c','#9e6d4d','#e0b69a'
      ][i%3],

      hair:[
        '#382b29','#242632','#806043'
      ][i%3],

      jacket:colors[i%colors.length],

      pants:[
        '#303e50','#53483f','#3d4844'
      ][i%3],

      shoes:[
        '#d9d6cb','#c1745b','#9eb3bd'
      ][i%3],

      glove:null
    });

    let serial=0;
    let arrivals=0;
    let departures=0;
    let door=0;
    let spawnTimer=1;
    let doorOwner=null;

    const people=[];
    const occupied=new Map();

    // RESERVAR INSTALACIONES

    function release(p){

      if(p.res&&occupied.get(p.res)===p)
        occupied.delete(p.res);

      p.res=null;
    }

    function reserve(p,options){

      const list=options.filter(o=>

        !occupied.has(o.key)||
        occupied.get(o.key)===p
      );

      if(!list.length)return null;

      const o=choose(list);

      occupied.set(o.key,p);

      p.res=o.key;

      return o;
    }

    // NUEVO VISITANTE

    function spawn(){

      const i=serial++;

      const p={

        id:i,

        p:outside.slice(),

        act:'enter',

        plan:choose(plans).slice(),

        index:0,

        style:styles(i),

        phase:random(0,6),

        rot:Math.PI,

        speed:0,

        pace:random(.85,1.25),

        height:random(.94,1.04),

        age:0,

        wait:0,

        path:[],

        stuck:0,

        seat:0,

        blend:0,

        drink:false,

        smoking:false,

        smokeLeft:0,

        target:null,

        res:null
      };

      people.push(p);

      doorOwner=p;

      arrivals++;
    }

    function moveTo(p,target,act,player){

      p.target=target;

      p.next=act;

      p.path=route(
        p.p,target.p,people,p,player
      );

      p.act='walk';

      p.age=0;
      p.stuck=0;
      p.retry=0;
    }

    // DURACIONES DE CADA ACTIVIDAD

    function startAction(p,act){

      p.act=act;

      p.age=0;
      p.blend=0;
      p.speed=0;

      if(p.target?.rot!==undefined)
        p.face=p.target.rot;

      const time={

        play:[45,125],

        cheer:[1.6,3.8],

        inspect:[4,9],

        buy:[4,8],

        seat:[30,70],

        trash:[2,4],

        smoke:[18,35],

        roam:[14,30],

        talk:[14,40],

        wait:[2,5]

      }[act]||[1,2];

      p.wait=random(...time);

      if(act==='buy')
        p.drink=true;

      if(act==='smoke'){

        p.smoking=true;

        p.smokeLeft=random(95,180);
      }

      if(act==='seat'){

        p.seatFrom=p.p.slice();

        p.seat=0;
      }
    }

    // SIGUIENTE PASO DE LA VISITA

    function nextAction(p,player){

      const act=p.plan[p.index]||'exit';

      // Celebrar sin abandonar la máquina.

      if(
        (act==='cheer'||act==='inspect')&&
        p.res?.startsWith('cab-')
      ){

        p.index++;

        startAction(p,act);

        return;
      }

      release(p);

      let t;

      // Continuar paseando antes de salir.

      if(act==='exit'&&p.smoking){

        t={

          p:pos(nearest(choose(spots))),

          rot:random(-Math.PI,Math.PI)
        };

        moveTo(p,t,'roam',player);

        return;
      }

      // Evitar atascar la puerta.

      if(
        act==='exit'&&
        doorOwner&&
        doorOwner!==p
      ){

        p.act='wait';

        p.age=0;
        p.wait=3;

        return;
      }

      if(act==='play'){

        t=reserve(p,stations);

      }else if(act==='seat'){

        t=reserve(p,seats);

      }else if(act==='trash'){

        t=reserve(p,bins);

      }else if(act==='buy'){

        t=reserve(p,[vending]);

      }else if(act==='talk'){

        t=reserve(p,[

          {
            key:'chat1',
            p:[-.5,1.72,1],
            rot:Math.PI/2
          },

          {
            key:'chat2',
            p:[.5,1.72,1],
            rot:-Math.PI/2
          }
        ]);

      }else if(act==='exit'){

        doorOwner=p;

        t={p:entry.slice(),rot:0};

      }else{

        t={

          p:pos(nearest(choose(spots))),

          rot:random(-Math.PI,Math.PI)
        };
      }

      if(!t){

        p.act='wait';

        p.age=0;
        p.wait=random(2,5);

        return;
      }

      p.index++;

      moveTo(p,t,act,player);
    }

    // GIRO SUAVE DEL CUERPO

    function turn(p,yaw,dt){

      const d=Math.atan2(
        Math.sin(yaw-p.rot),
        Math.cos(yaw-p.rot)
      );

      p.rot+=d*(1-Math.exp(-dt*5));
    }

    // DESPLAZAMIENTO Y COLISIONES

    function walking(
      p,target,dt,player,doorway=false
    ){

      const d=dist(p.p,target);

      if(d<.055){

        p.p=target.slice();

        return true;
      }

      const v=norm(sub(target,p.p));

      const next=add(
        p.p,
        mul(v,Math.min(d,p.pace*dt))
      );

      const blocked=

        (
          dist(next,player)<.50&&
          dist(next,player)<=dist(p.p,player)
        )||

        people.some(q=>

          q!==p&&

          dist(next,q.p)<.46&&

          dist(next,q.p)<=dist(p.p,q.p)
        );

      if(!blocked&&(doorway||canWalk(next))){

        p.p=next;

        p.stuck=0;

        turn(p,Math.atan2(v[0],v[2]),dt);

        p.speed+=(1-p.speed)*
          (1-Math.exp(-dt*5));

      }else{

        p.stuck+=dt;

        p.speed*=Math.exp(-dt*7);
      }

      return false;
    }

    // ========================================
    // ACTUALIZACIÓN DE TODOS LOS VISITANTES
    // ========================================

    function update(g,dt,player,playerSeat){

      dt=clamp(dt,0,.25);

      spawnTimer-=dt;

      if(
        spawnTimer<=0&&
        !doorOwner&&
        people.length<7&&
        people.every(p=>

          dist(p.p,outside)>.65&&

          !['enter','leave','departed'].includes(p.act)
        )
      ){

        spawn();

        spawnTimer=arrivals<7
          ?random(7,14)
          :random(22,55);
      }

      let open=false;

      for(const p of people){

        p.age+=dt;

        p.phase+=dt*(2+5*p.speed);

        if(
          p.smoking&&
          (p.smokeLeft-=dt)<=0
        ){

          p.smoking=false;
        }

        // ENTRAR Y SALIR

        if(p.act==='enter'||p.act==='leave'){

          open=true;

          const goal=p.act==='enter'
            ?entry:outside;

          if(walking(p,goal,dt,player,true)){

            if(p.act==='enter'){

              doorOwner=null;

              nextAction(p,player);

            }else{

              p.act='departed';

              p.age=0;
              p.speed=0;

              release(p);
            }
          }

        }else if(p.act==='departed'){

          if(door<.03&&p.age>.5){

            p.done=true;

            departures++;

            if(doorOwner===p)
              doorOwner=null;
          }

        // CAMINAR HACIA EL DESTINO

        }else if(p.act==='walk'){

          p.retry-=dt;

          if(
            (!p.path||p.stuck>1.8)&&
            p.retry<=0
          ){

            p.path=route(
              p.p,p.target.p,people,p,player
            );

            p.stuck=0;
            p.retry=.75;

            if(!p.path)
              p.speed*=.65;
          }

          if(p.path){

            if(
              p.path.length&&
              walking(p,p.path[0],dt,player)
            ){

              p.path.shift();
            }

            if(!p.path.length){

              if(p.next==='exit'){

                p.act='leave';
                p.age=0;

              }else if(

                p.next==='seat'&&

                playerSeat&&

                p.target.key.startsWith(playerSeat)
              ){

                release(p);

                p.act='wait';

                p.index--;
                p.age=0;
                p.wait=4;

              }else{

                startAction(p,p.next);
              }
            }
          }

          if(p.age>100&&p.act==='walk'){

            if(p.next==='exit'){

              p.age=0;
              p.path=null;

            }else{

              release(p);

              p.act='wait';

              p.age=0;
              p.wait=2;
            }
          }

        // ACTIVIDADES EN UNA INSTALACIÓN

        }else{

          p.speed*=Math.exp(-dt*6);

          if(p.act==='talk'){

            const friend=people.find(q=>
              q!==p&&
              q.act==='talk'&&
              dist(q.p,p.p)<2
            );

            if(friend)
              p.face=Math.atan2(
                friend.p[0]-p.p[0],
                friend.p[2]-p.p[2]
              );
          }

          if(p.face!==undefined)
            turn(p,p.face,dt);

          p.blend=ease(
            Math.min(p.age,p.wait-p.age)/.65
          );

          // SENTARSE Y LEVANTARSE

          if(p.act==='seat'){

            p.seat=ease(p.age/1.1);

            if(p.age>p.wait-1.1)
              p.seat=ease((p.wait-p.age)/1.1);

            p.p=add(
              p.seatFrom,
              mul(
                sub(p.target.seat,p.seatFrom),
                p.seat
              )
            );
          }

          // TIRAR LA BEBIDA A LA PAPELERA

          if(
            p.act==='trash'&&
            p.drink&&
            p.age>p.wait*.58
          ){

            p.drink=false;

            p.toss={

              from:[p.p[0],1.05,p.p[2]],

              to:p.target.bin,

              t:0
            };
          }

          if(p.age>=p.wait){

            if(p.act==='seat'){

              p.p=p.seatFrom.slice();

              p.seat=0;
            }

            nextAction(p,player);
          }
        }

        // REPRESENTACIÓN DEL VISITANTE

        if(!p.done){

          const act=p.act==='seat'

            ?(p.drink?'drink':'idle')

            :p.act==='smoke'&&p.age<2

              ?'light'

              :p.act;

          const smoke=
            p.smoking&&
            !p.drink&&
            ['walk','smoke','roam','talk','idle']
              .includes(act);

          AVATAR09.person(
            g,p.p,p.style,
            {

              rot:p.rot,

              phase:p.phase,

              movement:p.speed,

              height:p.height,

              act,

              blend:
                ['walk','enter','leave'].includes(p.act)
                  ?1:Math.max(p.blend,.05),

              seat:p.seat,

              sipStrength:(()=>{

                const t=(
                  p.act==='seat'
                    ?p.age
                    :180-p.smokeLeft
                )%(9+p.id%4);

                return t>=0&&t<2.4

                  ?Math.sin(Math.PI*t/2.4)

                  :0;

              })(),

              item:p.drink?'drink':null,

              smoking:smoke,

              drinkColor:'#a94b4a'
            }
          );

          // TRAYECTORIA DE LA LATA

          if(p.toss){

            const q=p.toss;

            q.t+=dt;

            const f=clamp(q.t/.55,0,1);

            const v=add(
              q.from,
              mul(sub(q.to,q.from),f)
            );

            v[1]+=.22*Math.sin(Math.PI*f);

            if(f<1){

              g.cylinder(
                v[0],v[1],v[2],
                .053,.14,'#a94b4a',0,10
              );

              g.cylinder(
                v[0],v[1]+.073,v[2],
                .053,.012,'#b8c2c7',0,10
              );

            }else{

              p.toss=null;
            }
          }
        }
      }

      // RETIRAR VISITANTES QUE YA HAN SALIDO

      for(let i=people.length-1;i>=0;i--){

        if(people[i].done)
          people.splice(i,1);
      }

      door=clamp(
        door+(open?1.8:-1.1)*dt,
        0,1
      );
    }

    function allowsMove(from,to){

      return people.every(p=>

        dist(to,p.p)>=.48||

        dist(to,p.p)>dist(from,p.p)
      );
    }

    return {

      update,

      allowsMove,

      door:()=>door,

      stats:()=>({

        arrivals,

        departures,

        active:people.length,

        actions:people.map(p=>p.act)
      })
    };
  }

  return {create};

})();
