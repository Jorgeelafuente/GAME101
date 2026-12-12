/* GAME 101 V0.4 - Motor gráfico 3D */
'use strict';

window.G101 = (() => {

  // ==========================================
  // OPERACIONES MATEMÁTICAS
  // ==========================================

  const add = (a,b) => a.map((v,i) => v+b[i]);
  const sub = (a,b) => a.map((v,i) => v-b[i]);
  const mul = (a,s) => a.map(v => v*s);

  const dot = (a,b) =>
    a.reduce((s,v,i) => s+v*b[i],0);

  const cross = (a,b) => [
    a[1]*b[2]-a[2]*b[1],
    a[2]*b[0]-a[0]*b[2],
    a[0]*b[1]-a[1]*b[0]
  ];

  const norm = a =>
    mul(a,1/(Math.hypot(...a)||1));

  const mix = (a,b,t) =>
    a.map((v,i) => v+(b[i]-v)*t);

  const clamp = (n,a,b) =>
    Math.max(a,Math.min(b,n));

  const color = h =>
    [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);

  function transform(p,m) {

    let c = Math.cos(m.rot||0);
    let s = Math.sin(m.rot||0);

    return [
      p[0]*c+p[2]*s+m.x,
      p[1]+(m.y||0),
      -p[0]*s+p[2]*c+m.z
    ];
  }

  function inverse(p,m) {

    let c = Math.cos(m.rot||0);
    let s = Math.sin(m.rot||0);

    let x = p[0]-m.x;
    let z = p[2]-m.z;

    return [
      x*c-z*s,
      p[1]-(m.y||0),
      x*s+z*c
    ];
  }

  function matrix(eye,target,fov,aspect) {

    let z = norm(sub(eye,target));
    let x = norm(cross([0,1,0],z));
    let y = cross(z,x);

    let v = [
      x[0],y[0],z[0],0,
      x[1],y[1],z[1],0,
      x[2],y[2],z[2],0,
      -dot(x,eye),-dot(y,eye),-dot(z,eye),1
    ];

    let f = 1/Math.tan(fov/2);
    let n = .06;
    let far = 65;

    let p = [
      f/aspect,0,0,0,
      0,f,0,0,
      0,0,(far+n)/(n-far),-1,
      0,0,2*far*n/(n-far),0
    ];

    let out = new Float32Array(16);

    for(let c=0;c<4;c++)
      for(let r=0;r<4;r++)
        for(let k=0;k<4;k++)
          out[c*4+r] += p[k*4+r]*v[c*4+k];

    return out;
  }

  // ==========================================
  // GEOMETRÍAS
  // ==========================================

  class Geometry {

    constructor() {
      this.data = [];
      this.place = null;
      this.meta = [];
      this.layer = 3;
    }

    tri(a,b,c,col,emit=0,uv=[[0,0],[1,0],[1,1]]) {

      let p = [a,b,c].map(v =>
        this.place ? transform(v,this.place) : v
      );

      let n = norm(cross(
        sub(p[1],p[0]),
        sub(p[2],p[0])
      ));

      let rgb =
        typeof col==='string' ? color(col) : col;

      for(let i=0;i<3;i++) {

        this.data.push(
          ...p[i],...n,...rgb,emit,...uv[i]
        );
      }

      this.meta.push({
        center:mul(add(add(p[0],p[1]),p[2]),1/3),
        layer:this.layer
      });
    }

    quad(a,b,c,d,col,emit=0) {

      this.tri(
        a,b,c,col,emit,
        [[0,0],[1,0],[1,1]]
      );

      this.tri(
        a,c,d,col,emit,
        [[0,0],[1,1],[0,1]]
      );

      let p = [a,b,c,d].map(v =>
        this.place ? transform(v,this.place) : v
      );

      let mid = mul(p.reduce(add),.25);

      this.meta[this.meta.length-1].center = mid;
      this.meta[this.meta.length-2].center = mid;
    }

    box(x,y,z,w,h,d,col,e=0) {

      let l=x-w/2, r=x+w/2;
      let b=y-h/2, t=y+h/2;
      let k=z-d/2, f=z+d/2;

      this.quad([l,b,f],[r,b,f],[r,t,f],[l,t,f],col,e);
      this.quad([r,b,k],[l,b,k],[l,t,k],[r,t,k],col,e);
      this.quad([r,b,f],[r,b,k],[r,t,k],[r,t,f],col,e);
      this.quad([l,b,k],[l,b,f],[l,t,f],[l,t,k],col,e);
      this.quad([l,t,f],[r,t,f],[r,t,k],[l,t,k],col,e);
      this.quad([l,b,k],[r,b,k],[r,b,f],[l,b,f],col,e);
    }

    cylinder(x,y,z,r,h,col,e=0,n=16) {

      for(let i=0;i<n;i++) {

        let a=i*2*Math.PI/n;
        let b=(i+1)*2*Math.PI/n;

        let u=[
          x+r*Math.cos(a),
          y-h/2,
          z+r*Math.sin(a)
        ];

        let v=[
          x+r*Math.cos(b),
          y-h/2,
          z+r*Math.sin(b)
        ];

        let U=add(u,[0,h,0]);
        let V=add(v,[0,h,0]);

        this.quad(v,u,U,V,col,e);

        this.tri(
          [x,y+h/2,z],V,U,col,e
        );

        this.tri(
          [x,y-h/2,z],u,v,col,e
        );
      }
    }

    plane(x,y,z,w,h,col='#ffffff',e=1) {

      this.quad(
        [x-w/2,y-h/2,z],
        [x+w/2,y-h/2,z],
        [x+w/2,y+h/2,z],
        [x-w/2,y+h/2,z],
        col,e
      );
    }

    cabinet(w,profile,col,side) {

      let l=-w/2;
      let r=w/2;

      for(let i=0;i<profile.length;i++) {

        let [y,z]=profile[i];

        let [Y,Z]=profile[
          (i+1)%profile.length
        ];

        this.quad(
          [l,y,z],[r,y,z],
          [r,Y,Z],[l,Y,Z],col
        );
      }

      for(let i=0;i<profile.length;i++) {

        let [y,z]=profile[i];

        let [Y,Z]=profile[
          (i+1)%profile.length
        ];

        this.tri(
          [l,1.5,0],[l,y,z],[l,Y,Z],side
        );

        this.tri(
          [r,1.5,0],[r,Y,Z],[r,y,z],side
        );
      }
    }
  }

  // ==========================================
  // MOTOR WEBGL
  // ==========================================

  class Renderer {

    constructor(canvas) {

      this.canvas=canvas;

      let gl=this.gl=canvas.getContext('webgl',{
        alpha:false,
        antialias:true
      });

      if(!gl)
        throw Error('WebGL no disponible');

      // VERTEX SHADER

      let vs=`
        attribute vec3 aPos,aNormal,aColor;
        attribute float aEmit;
        attribute vec2 aUV;

        uniform mat4 uVP;

        varying vec3 vPos,vNormal,vColor;
        varying float vEmit;
        varying vec2 vUV;

        void main(){

          vPos=aPos;
          vNormal=aNormal;
          vColor=aColor;
          vEmit=aEmit;
          vUV=aUV;

          gl_Position=uVP*vec4(aPos,1.);
        }
      `;

      // FRAGMENT SHADER
      // ILUMINACIÓN V0.4 INTEGRADA

      let fs=`
        precision mediump float;

        varying vec3 vPos,vNormal,vColor;
        varying float vEmit;
        varying vec2 vUV;

        uniform vec3 uEye;
        uniform sampler2D uTex;
        uniform float uTextured;

        void main(){

          vec3 n=normalize(vNormal);

          float lit=.36+.64*max(
            dot(n,normalize(vec3(.25,.9,.45))),0.
          );

          vec3 c=vColor*lit;

          float a=1./(
            1.+.13*dot(
              vPos-vec3(-5.,2.,-4.),
              vPos-vec3(-5.,2.,-4.)
            )
          );

          float b=1./(
            1.+.13*dot(
              vPos-vec3(5.,2.,-3.),
              vPos-vec3(5.,2.,-3.)
            )
          );

          c+=vColor*(
            vec3(.12,.45,.65)*a+
            vec3(.60,.14,.42)*b
          );

          // FOCOS ADICIONALES

          vec3 viewDir=normalize(uEye-vPos);

          for(int j=0;j<3;j++){

            vec3 lp=vec3(
              float(j-1)*5.,4.35,-3.5
            );

            vec3 L=lp-vPos;

            float power=1.0/(
              1.0+.12*dot(L,L)
            );

            L=normalize(L);

            float diff=max(dot(n,L),0.);

            float gloss=pow(
              max(dot(n,normalize(L+viewDir)),0.),
              24.
            );

            c+=vColor*
              vec3(.65,.48,.32)*diff*power;

            c+=vec3(.22,.19,.15)*gloss*power;
          }

          // SOMBRAS Y REFLEJOS SIMULADOS

          if(vPos.y<.075 && n.y>.55){

            float back=exp(
              -2.2*((vPos.z+5.9)*(vPos.z+5.9))
            );

            float cab=0.;

            for(int j=0;j<3;j++){

              float dx=vPos.x-float(j-1)*4.7;

              cab+=exp(-1.6*dx*dx)*back;
            }

            float side=exp(
              -1.8*
              ((abs(vPos.x)-7.4)*(abs(vPos.x)-7.4))
            )*(

              exp(
                -.65*((vPos.z+.2)*(vPos.z+.2))
              )+

              exp(
                -.65*((vPos.z+3.6)*(vPos.z+3.6))
              )
            );

            c*=1.-.44*clamp(cab+side,0.,1.);

            float neon=exp(
              -4.*
              ((abs(vPos.x)-1.17)*(abs(vPos.x)-1.17))
            );

            c+=vec3(.018,.10,.14)*neon;
          }

          // MATERIALES LUMINOSOS

          c=mix(c,vColor,clamp(vEmit,0.,1.));

          if(uTextured>.5)
            c=texture2D(uTex,vUV).rgb;

          float fog=smoothstep(
            18.,36.,distance(vPos,uEye)
          );

          gl_FragColor=vec4(
            mix(c,vec3(.035,.045,.075),fog),1.
          );
        }
      `;

      const shader=(type,src)=>{

        let s=gl.createShader(type);

        gl.shaderSource(s,src);
        gl.compileShader(s);

        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))
          throw Error(gl.getShaderInfoLog(s));

        return s;
      };

      let p=this.program=gl.createProgram();

      gl.attachShader(
        p,shader(gl.VERTEX_SHADER,vs)
      );

      gl.attachShader(
        p,shader(gl.FRAGMENT_SHADER,fs)
      );

      gl.linkProgram(p);

      if(!gl.getProgramParameter(p,gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(p));

      gl.useProgram(p);

      this.attrs=[
        'aPos',
        'aNormal',
        'aColor',
        'aEmit',
        'aUV'
      ].map(n=>gl.getAttribLocation(p,n));

      this.uniform=Object.fromEntries(

        ['uVP','uEye','uTex','uTextured']

          .map(n=>[
            n,gl.getUniformLocation(p,n)
          ])
      );

      gl.enable(gl.DEPTH_TEST);

      gl.clearColor(.027,.035,.065,1);

      gl.uniform1i(this.uniform.uTex,0);

      this.meshes=[];
    }

    mesh(geo,canvas=null) {

      let gl=this.gl;

      let b=gl.createBuffer();

      gl.bindBuffer(gl.ARRAY_BUFFER,b);

      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(geo.data),
        gl.STATIC_DRAW
      );

      let obj={
        buffer:b,
        count:geo.data.length/12,
        canvas
      };

      if(canvas){

        obj.tex=gl.createTexture();

        gl.bindTexture(
          gl.TEXTURE_2D,obj.tex
        );

        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR
        );

        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MAG_FILTER,
          gl.LINEAR
        );

        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_WRAP_S,
          gl.CLAMP_TO_EDGE
        );

        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_WRAP_T,
          gl.CLAMP_TO_EDGE
        );

        this.update(obj);
      }

      this.meshes.push(obj);

      return obj;
    }

    update(m) {

      let gl=this.gl;

      gl.bindTexture(gl.TEXTURE_2D,m.tex);

      gl.pixelStorei(
        gl.UNPACK_FLIP_Y_WEBGL,true
      );

      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        m.canvas
      );
    }

    draw(eye,target,fov) {

      let gl=this.gl;
      let c=this.canvas;

      let dpr=Math.min(
        devicePixelRatio||1,1.6
      );

      let w=Math.max(
        1,Math.round(c.clientWidth*dpr)
      );

      let h=Math.max(
        1,Math.round(c.clientHeight*dpr)
      );

      if(c.width!==w||c.height!==h){

        c.width=w;
        c.height=h;
      }

      gl.viewport(0,0,w,h);

      gl.clear(
        gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT
      );

      gl.uniformMatrix4fv(
        this.uniform.uVP,
        false,
        matrix(eye,target,fov,w/h)
      );

      gl.uniform3fv(
        this.uniform.uEye,eye
      );

      for(let m of this.meshes){

        gl.bindBuffer(
          gl.ARRAY_BUFFER,m.buffer
        );

        let sizes=[3,3,3,1,2];
        let offset=0;

        this.attrs.forEach((a,i)=>{

          gl.enableVertexAttribArray(a);

          gl.vertexAttribPointer(
            a,sizes[i],
            gl.FLOAT,false,
            48,offset*4
          );

          offset+=sizes[i];
        });

        gl.uniform1f(
          this.uniform.uTextured,
          m.tex?1:0
        );

        if(m.tex)
          gl.bindTexture(
            gl.TEXTURE_2D,m.tex
          );

        gl.drawArrays(
          gl.TRIANGLES,0,m.count
        );
      }
    }
  }

  // ==========================================
  // MOTOR CANVAS ALTERNATIVO
  // ==========================================

  class SoftwareRenderer {

    constructor(canvas){

      this.canvas=canvas;

      this.ctx=canvas.getContext('2d');

      if(!this.ctx)
        throw Error('Canvas no disponible');

      this.meshes=[];
    }

    mesh(geo,canvas=null){

      let triangles=[];

      let d=geo.data;

      for(let i=0;i<d.length;i+=36){

        let a=d.slice(i,i+3);
        let b=d.slice(i+12,i+15);
        let c=d.slice(i+24,i+27);

        let n=d.slice(i+3,i+6);
        let col=d.slice(i+6,i+9);

        let em=d[i+9];

        let uv=[
          d.slice(i+10,i+12),
          d.slice(i+22,i+24),
          d.slice(i+34,i+36)
        ];

        let center=mul(
          add(add(a,b),c),1/3
        );

        let lit=.36+.64*Math.max(
          dot(n,norm([.25,.9,.45])),0
        );

        let la=1/(
          1+.13*dot(
            sub(center,[-5,2,-4]),
            sub(center,[-5,2,-4])
          )
        );

        let lb=1/(
          1+.13*dot(
            sub(center,[5,2,-3]),
            sub(center,[5,2,-3])
          )
        );

        let rgb=col.map((v,j)=>Math.round(

          255*clamp(

            v*(lit+[.12,.45,.65][j]*la+
            [.60,.14,.42][j]*lb)*(1-em)+v*em,

            0,1
          )
        ));

        triangles.push({

          v:[a,b,c],

          n,
          center,

          sortCenter:geo.meta[i/36].center,

          layer:geo.meta[i/36].layer,

          uv,

          fill:`rgb(${rgb.join(',')})`
        });
      }

      let m={triangles,canvas};

      this.meshes.push(m);

      return m;
    }

    update(){}

    draw(eye,target,fov){

      let c=this.canvas;
      let ctx=this.ctx;

      let w=Math.max(1,c.clientWidth);
      let h=Math.max(1,c.clientHeight);

      if(c.width!==w||c.height!==h){

        c.width=w;
        c.height=h;
      }

      ctx.fillStyle='#080b15';
      ctx.fillRect(0,0,w,h);

      let forward=norm(sub(target,eye));

      let right=norm(
        cross(forward,[0,1,0])
      );

      let up=cross(right,forward);

      let f=h/(2*Math.tan(fov/2));

      let items=[];

      const cam=p=>{

        let q=sub(p,eye);

        return [
          dot(q,right),
          dot(q,up),
          dot(q,forward)
        ];
      };

      const project=q=>[
        w/2+q[0]*f/q[2],
        h/2-q[1]*f/q[2]
      ];

      for(let m of this.meshes){

        for(let t of m.triangles){

          if(dot(t.n,sub(eye,t.center))<-.00001)
            continue;

          let v=t.v.map(cam);

          if(v.every(q=>q[2]<.08))
            continue;

          let pts=[];

          for(let i=0;i<3;i++){

            let a=v[i];
            let b=v[(i+1)%3];

            if(a[2]>=.08)
              pts.push(a);

            if((a[2]>=.08)!==(b[2]>=.08)){

              pts.push(
                mix(a,b,(.08-a[2])/(b[2]-a[2]))
              );
            }
          }

          if(pts.length<3)
            continue;

          let p=pts.map(project);

          if(
            p.every(q=>q[0]<0)||
            p.every(q=>q[0]>w)||
            p.every(q=>q[1]<0)||
            p.every(q=>q[1]>h)
          ) continue;

          items.push({

            p,

            z:cam(t.sortCenter)[2]-
              (m.canvas ? .11 : 0),

            layer:t.layer,

            fill:t.fill,

            canvas:m.canvas&&v.every(q=>q[2]>=.08)
              ?m.canvas:null,

            uv:t.uv
          });
        }
      }

      items.sort(
        (a,b)=>a.layer-b.layer||b.z-a.z
      );

      for(let t of items){

        let p=t.p;

        ctx.beginPath();

        ctx.moveTo(...p[0]);

        for(let i=1;i<p.length;i++)
          ctx.lineTo(...p[i]);

        ctx.closePath();

        if(!t.canvas){

          ctx.fillStyle=t.fill;
          ctx.fill();

          ctx.strokeStyle=t.fill;
          ctx.lineWidth=.55;
          ctx.stroke();

          continue;
        }

        let u=t.uv.map(q=>[
          q[0]*t.canvas.width,
          (1-q[1])*t.canvas.height
        ]);

        let [a,b,d]=u;
        let [A,B,D]=p;

        let det=
          (b[0]-a[0])*(d[1]-a[1])-
          (d[0]-a[0])*(b[1]-a[1]);

        if(!det)
          continue;

        let M=(i,j)=>(

          (B[i]-A[i])*(d[j]-a[j])-

          (D[i]-A[i])*(b[j]-a[j])

        )/det;

        let ax=M(0,1);
        let ay=M(1,1);
        let bx=-M(0,0);
        let by=-M(1,0);

        ctx.save();
        ctx.clip();

        ctx.transform(
          ax,ay,bx,by,
          A[0]-ax*a[0]-bx*a[1],
          A[1]-ay*a[0]-by*a[1]
        );

        ctx.drawImage(t.canvas,0,0);

        ctx.restore();
      }
    }
  }

  // ==========================================
  // DETECCIÓN DE OBJETOS
  // ==========================================

  function ray(eye,target,fov,canvas,x,y){

    let r=canvas.getBoundingClientRect();

    let nx=2*(x-r.left)/r.width-1;

    let ny=1-2*(y-r.top)/r.height;

    let forward=norm(sub(target,eye));

    let right=norm(
      cross(forward,[0,1,0])
    );

    let up=cross(right,forward);

    let s=Math.tan(fov/2);

    return norm(add(
      forward,
      add(
        mul(right,nx*s*r.width/r.height),
        mul(up,ny*s)
      )
    ));
  }

  function hitBox(o,d,min,max){

    let lo=0;
    let hi=Infinity;

    for(let i=0;i<3;i++){

      if(Math.abs(d[i])<1e-8){

        if(o[i]<min[i]||o[i]>max[i])
          return Infinity;

        continue;
      }

      let a=(min[i]-o[i])/d[i];

      let b=(max[i]-o[i])/d[i];

      lo=Math.max(lo,Math.min(a,b));

      hi=Math.min(hi,Math.max(a,b));

      if(hi<lo)
        return Infinity;
    }

    return lo;
  }

  return {

    Geometry,
    Renderer,
    SoftwareRenderer,

    add,
    sub,
    mul,
    dot,
    norm,
    mix,
    clamp,
    color,
    transform,
    inverse,
    ray,
    hitBox
  };

})();
