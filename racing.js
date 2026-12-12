/* GAME 101 V0.4 - Simuladores de conducción */

'use strict';

(()=>{

  const clamp=(v,a,b)=>
    Math.max(a,Math.min(b,v));

  function race(title,moto,collect){

    return {

      title,

      players:1,

      touch:'horizontal',

      help:

        'A/D o toca las dos mitades. '+

        (collect

          ?'Recoge 12 balizas amarillas.'

          :'Esquiva el tráfico durante 40 segundos.'
        ),

      create(){

        return {

          x:320,
          t:40,
          spawn:0,
          items:[],
          score:0,
          hp:3,
          flash:0,
          road:0
        };
      },

      update(g,dt,k,s){

        if(g.end)
          return;

        g.t-=dt;

        g.road+=dt*230;

        g.flash=Math.max(
          0,g.flash-dt
        );

        g.x=clamp(

          g.x+(

            (k.has('d')||k.has('arrowright'))-

            (k.has('a')||k.has('arrowleft'))

          )*(moto?290:235)*dt,

          115,525
        );

        g.spawn-=dt;

        if(g.spawn<=0){

          g.items.push({

            x:145+Math.floor(Math.random()*4)*116,

            y:-30,

            good:collect&&Math.random()<.65
          });

          g.spawn=collect ? .38 : .63;
        }

        for(const a of g.items){

          a.y+=(moto?230:195)*dt;

          if(

            !a.dead&&

            Math.abs(a.x-g.x)<(moto?27:40)&&

            Math.abs(a.y-298)<28
          ){

            a.dead=true;

            if(a.good){

              g.score++;

              s(740);

            }else if(!g.flash){

              g.hp--;

              g.flash=.8;

              s(130);
            }
          }
        }

        g.items=g.items.filter(
          a=>a.y<400&&!a.dead
        );

        if(g.hp<=0){

          g.end='FIN DE PARTIDA';

        }else if(collect&&g.score>=12){

          g.end='¡RETO COMPLETADO!';

        }else if(g.t<=0){

          g.end=collect

            ?'BALIZAS: '+g.score+'/12'

            :'¡CARRERA COMPLETADA!';
        }
      },

      draw(c,g){

        const rect=(x,y,w,h,col)=>{

          c.fillStyle=col;

          c.fillRect(x,y,w,h);
        };

        const text=(v,x,y,n=18)=>{

          c.fillStyle='#fff';

          c.font=`bold ${n}px system-ui`;

          c.textAlign='center';

          c.fillText(v,x,y);
        };

        // TERRENO

        rect(0,0,640,360,'#1b453f');

        // CARRETERA

        rect(92,0,456,360,'#303847');

        for(let x of [92,540]){

          rect(x,0,8,360,'#e1e2dd');
        }

        for(let x of [204,320,436]){

          for(let y=-60;y<360;y+=60){

            rect(
              x,y+g.road%60,
              4,31,'#c7c5aa'
            );
          }
        }

        // VEHÍCULOS

        function vehicle(x,y,col,bike=false){

          rect(

            x-(bike?8:20),

            y-23,

            bike?16:40,

            46,col
          );

          rect(

            x-(bike?5:15),

            y-13,

            bike?10:30,

            13,'#152c40'
          );

          if(!bike){

            rect(x-25,y-17,6,13,'#10151c');
            rect(x+19,y-17,6,13,'#10151c');

            rect(x-25,y+10,6,13,'#10151c');
            rect(x+19,y+10,6,13,'#10151c');

          }else{

            rect(x-3,y-28,6,12,'#080c12');
            rect(x-3,y+17,6,12,'#080c12');
          }
        }

        for(const a of g.items){

          if(a.good){

            rect(
              a.x-10,a.y-10,
              20,20,'#ffcb59'
            );

            rect(
              a.x-5,a.y-5,
              10,10,'#fff6b8'
            );

          }else{

            vehicle(
              a.x,a.y,'#e15a6d',moto
            );
          }
        }

        // JUGADOR

        vehicle(

          g.x,

          298,

          g.flash?'#fff':'#55e4f0',

          moto
        );

        // MARCADOR

        rect(0,0,640,40,'#0e1929');

        text(title,160,26,17);

        text(

          'VIDAS '+g.hp+

          ' · '+Math.ceil(Math.max(0,g.t))+' s'+

          (collect?' · '+g.score+'/12':''),

          465,26,16
        );

        // RESULTADOS

        if(g.end){

          rect(
            55,120,530,115,'#101c30'
          );

          text(g.end,320,168,26);

          text(
            'REINICIAR para volver a jugar',
            320,205,16
          );
        }
      }
    };
  }

  // REGISTRO DE LOS CUATRO JUEGOS

  Object.assign(GAMES,{

    carTraffic:
      race('CITY RACER',false,false),

    carSlalom:
      race('CHECKPOINT RUN',false,true),

    bikeTraffic:
      race('MOTO RUSH',true,false),

    bikeSlalom:
      race('MOTO CHECKPOINT',true,true)
  });

})();
