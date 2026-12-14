/* GAME 101 V0.8
   Economía, máquina de bebidas y dirección artística */

'use strict';

window.ROOM08 = (() => {

  const {
    Geometry, add, sub, mul, dot,
    norm, clamp, transform, hitBox
  } = G101;

  const vending = {
    id: 'vending',
    kind: 'vending',
    title: 'Refresh',
    x: -3.2,
    z: 8.05,
    rot: Math.PI
  };

  const drinks = [

    {
      id: 'cola',
      name: 'Cola 101',
      color: '#e04c52',
      label: 'COLA'
    },

    {
      id: 'lime',
      name: 'Lima',
      color: '#70a740',
      label: 'LIMA'
    },

    {
      id: 'orange',
      name: 'Naranja',
      color: '#e99a36',
      label: 'NARANJA'
    },

    {
      id: 'water',
      name: 'Agua',
      color: '#53a4d5',
      label: 'AGUA'
    }

  ];

  // ==========================================
  // ECONOMÍA DEL JUGADOR
  // ==========================================

  const key = 'game101.wallet.v1';

  const fresh = () => ({
    balance: 14,
    carried: null,
    pending: null
  });

  const known = id =>
    drinks.some(d => d.id === id);

  function read() {

    try {

      const a = JSON.parse(
        localStorage.getItem(key)
      );

      if (
        a &&
        Number.isInteger(a.balance) &&
        a.balance >= 0 &&
        a.balance <= 14
      ) {

        return {
          balance: a.balance,
          carried: known(a.carried) ? a.carried : null,
          pending: known(a.pending) ? a.pending : null
        };
      }

    } catch {}

    return fresh();
  }

  let state = read();

  const money = document.createElement('div');

  money.id = 'wallet08';

  money.setAttribute(
    'aria-label', 'Saldo virtual'
  );

  document.body.append(money);

  const notice = document.createElement('div');

  notice.id = 'notice08';

  notice.setAttribute('role', 'status');

  notice.hidden = true;

  document.body.append(notice);

  let timer;

  function toast(msg) {

    notice.textContent = msg;
    notice.hidden = false;

    clearTimeout(timer);

    timer = setTimeout(
      () => notice.hidden = true,
      2200
    );
  }

  function save() {

    try {

      localStorage.setItem(
        key,
        JSON.stringify(state)
      );

    } catch {}

    money.textContent = state.balance + ' €';
  }

  save();

  function pay() {

    if (state.balance < 1) {

      toast('Saldo insuficiente');

      return false;
    }

    state.balance--;

    save();

    return true;
  }

  function refund() {

    state.balance = Math.min(
      14, state.balance + 1
    );

    save();
  }

  // ==========================================
  // COMPRA, RECOGIDA Y CONSUMO
  // ==========================================

  function buy(id) {

    if (
      !known(id) ||
      state.pending ||
      state.carried
    ) return false;

    if (!pay()) return false;

    state.pending = id;

    save();

    return true;
  }

  function collect() {

    if (!state.pending || state.carried) {

      return false;
    }

    state.carried = state.pending;

    state.pending = null;

    save();

    return true;
  }

  function consume() {

    const d = drinks.find(
      d => d.id === state.carried
    );

    if (!d) return null;

    state.carried = null;

    save();

    return d;
  }

  const getDrink = () =>
    drinks.find(d => d.id === state.carried) || null;

  const pending = () =>
    drinks.find(d => d.id === state.pending) || null;

  // BEBIDA VISIBLE EN LA MANO

  const carry = document.createElement('div');

  carry.id = 'carryDrink08';
  carry.hidden = true;

  carry.innerHTML = '<i></i><b></b>';

  document.body.append(carry);

  const drinkButton = document.createElement('button');

  drinkButton.id = 'drink08';
  drinkButton.className = 'hudIcon';
  drinkButton.type = 'button';
  drinkButton.textContent = '🥤';
  drinkButton.title = 'Beber';

  drinkButton.setAttribute(
    'aria-label', 'Beber bebida'
  );

  drinkButton.hidden = true;

  document.body.append(drinkButton);

  // ==========================================
  // GEOMETRÍAS CON BISELES
  // ==========================================

  function bevel(g, x, y, z, w, h, d, r, c) {

    r = Math.min(r, w / 3, h / 3, d / 3);

    const ring = (Y, inset) => {

      const a = w / 2 - inset;
      const b = d / 2 - inset;

      const k = Math.max(
        .001,
        r - inset * .7
      );

      return [

        [-a + k, b],
        [a - k, b],
        [a, b - k],
        [a, -b + k],
        [a - k, -b],
        [-a + k, -b],
        [-a, -b + k],
        [-a, b - k]

      ].map(([X, Z]) => [
        x + X,
        Y,
        z + Z
      ]);
    };

    const rings = [

      ring(y - h / 2, r * .48),

      ring(y - h / 2 + r, 0),

      ring(y + h / 2 - r, 0),

      ring(y + h / 2, r * .48)

    ];

    for (let j = 0; j < 3; j++) {

      for (let i = 0; i < 8; i++) {

        const n = (i + 1) % 8;

        g.quad(
          rings[j][i],
          rings[j][n],
          rings[j + 1][n],
          rings[j + 1][i],
          c
        );
      }
    }

    for (let i = 0; i < 8; i++) {

      const n = (i + 1) % 8;

      g.tri(
        [x, y + h / 2, z],
        rings[3][i],
        rings[3][n],
        c
      );

      g.tri(
        [x, y - h / 2, z],
        rings[0][n],
        rings[0][i],
        c
      );
    }
  }

  // MODELO TRIDIMENSIONAL DE UNA LATA

  function can(g, x, y, z, d) {

    g.cylinder(
      x, y, z,
      .075, .22,
      d.color, .05, 12
    );

    g.cylinder(
      x, y + .116, z,
      .072, .013,
      '#d7e1e4', .1, 12
    );

    g.cylinder(
      x, y - .111, z,
      .074, .012,
      '#a8b5bd', .05, 12
    );

    g.box(
      x, y + .124, z,
      .045, .009, .025,
      '#63717d'
    );
  }

  // ==========================================
  // TEXTURA PROCEDURAL DE ALFOMBRAS
  // ==========================================

  function carpet(R, x, z) {

    const c = document.createElement('canvas');

    c.width = 640;
    c.height = 520;

    const p = c.getContext('2d');

    p.fillStyle = '#393754';

    p.fillRect(0, 0, 640, 520);

    let seed = 31;

    const rand = () => (
      (seed = (seed * 1664525 + 1013904223) >>> 0) /
      4294967296
    );

    for (let i = 0; i < 14000; i++) {

      p.fillStyle = i % 2
        ? '#ffffff0d'
        : '#00000012';

      p.fillRect(
        rand() * 640,
        rand() * 520,
        1 + rand() * 3,
        1 + rand() * 2
      );
    }

    p.strokeStyle = '#83728d';
    p.lineWidth = 3;

    p.strokeRect(13, 13, 614, 494);

    p.strokeStyle = '#b49b89';
    p.lineWidth = 2;

    p.strokeRect(24, 24, 592, 472);

    for (let X = 55; X < 600; X += 85) {

      for (let Y = 55; Y < 490; Y += 75) {

        p.strokeStyle = '#74617d';

        p.beginPath();

        p.moveTo(X, Y - 14);
        p.lineTo(X + 20, Y);
        p.lineTo(X, Y + 14);
        p.lineTo(X - 20, Y);

        p.closePath();
        p.stroke();
      }
    }

    const g = new Geometry();

    g.layer = .35;

    g.quad(
      [x - 2.85, .049, z + 2.3],
      [x + 2.85, .049, z + 2.3],
      [x + 2.85, .049, z - 2.3],
      [x - 2.85, .049, z - 2.3],
      '#ffffff',
      1
    );

    R.mesh(g, c);
  }

  // ==========================================
  // MOTOR DE ILUMINACIÓN WEBGL HD
  // ==========================================

  function upgradeRenderer(R) {

    const gl = R.gl;

    if (!gl) return false;

    const old = R.program;

    let fragment = null;
    let program = null;

    try {

      const vertex = gl.getAttachedShaders(old)

        .find(s =>
          gl.getShaderParameter(s, gl.SHADER_TYPE) ===
          gl.VERTEX_SHADER
        );

      if (!vertex) return false;

      fragment = gl.createShader(gl.FRAGMENT_SHADER);

      gl.shaderSource(fragment, `

        precision mediump float;

        varying vec3 vPos,vNormal,vColor;
        varying float vEmit;
        varying vec2 vUV;

        uniform vec3 uEye;
        uniform sampler2D uTex;
        uniform float uTextured;

        float ellipse(
          vec2 p,
          vec2 c,
          vec2 size
        ){

          vec2 q=(p-c)/size;

          return exp(-2.2*dot(q,q));
        }

        vec3 lamp(
          vec3 n,
          vec3 eyeDir,
          vec3 p,
          vec3 tint,
          float power
        ){

          vec3 delta=p-vPos;

          float attenuation=
            power/(1.0+.20*dot(delta,delta));

          vec3 L=normalize(delta);

          float diff=max(dot(n,L),0.0);

          float gloss=pow(
            max(dot(n,normalize(L+eyeDir)),0.0),
            24.0
          );

          return tint*attenuation*(
            vColor*diff+vec3(.16)*gloss
          );
        }

        void main(){

          vec3 n=normalize(vNormal);

          vec3 eyeDir=normalize(uEye-vPos);

          float sky=clamp(n.y*.5+.5,0.0,1.0);

          vec3 ambient=mix(
            vec3(.39,.42,.55),
            vec3(.73,.77,.85),
            sky
          );

          vec3 c=vColor*ambient;

          float fill=max(
            dot(n,normalize(vec3(.35,.8,.42))),
            0.0
          );

          c+=vColor*fill*.24;

          // FOCOS DE ILUMINACIÓN

          c+=lamp(
            n,eyeDir,
            vec3(-5.,4.25,-3.5),
            vec3(.72,.86,1.),
            2.2
          );

          c+=lamp(
            n,eyeDir,
            vec3(0.,4.25,0.),
            vec3(1.,.90,.76),
            2.0
          );

          c+=lamp(
            n,eyeDir,
            vec3(5.,4.25,-3.5),
            vec3(1.,.72,.86),
            2.2
          );

          c+=lamp(
            n,eyeDir,
            vec3(-6.8,2.1,5.3),
            vec3(1.,.73,.46),
            1.6
          );

          c+=lamp(
            n,eyeDir,
            vec3(6.8,2.1,5.3),
            vec3(1.,.73,.46),
            1.6
          );

          c+=lamp(
            n,eyeDir,
            vec3(-5.,2.2,-5.0),
            vec3(.23,.77,.92),
            1.5
          );

          c+=lamp(
            n,eyeDir,
            vec3(5.,2.2,-5.0),
            vec3(.85,.28,.66),
            1.5
          );

          // OCLUSIÓN DE CONTACTO SIMULADA

          if(vPos.y<.10 && n.y>.55){

            vec2 p=vPos.xz;

            float ao=ellipse(
              p,vec2(-4.7,-6.3),vec2(1.5,1.4)
            );

            ao+=ellipse(
              p,vec2(0.,-6.3),vec2(1.6,1.4)
            );

            ao+=ellipse(
              p,vec2(4.7,-6.3),vec2(1.6,1.4)
            );

            ao+=ellipse(
              p,vec2(-7.9,-.2),vec2(1.3,1.7)
            );

            ao+=ellipse(
              p,vec2(7.9,-.2),vec2(1.3,1.7)
            );

            ao+=ellipse(
              p,vec2(-7.3,-3.6),vec2(1.9,1.2)
            );

            ao+=ellipse(
              p,vec2(7.3,-3.6),vec2(1.9,1.2)
            );

            ao+=ellipse(
              p,vec2(-7.,5.),vec2(1.1,2.0)
            );

            ao+=ellipse(
              p,vec2(7.,5.),vec2(1.1,2.0)
            );

            ao+=ellipse(
              p,vec2(-5.25,5.),vec2(.9,.9)
            );

            ao+=ellipse(
              p,vec2(5.25,5.),vec2(.9,.9)
            );

            ao+=ellipse(
              p,vec2(-3.2,8.05),vec2(1.1,.8)
            );

            c*=1.0-.45*clamp(ao,0.0,1.0);
          }

          if(abs(n.y)<.2){

            c*=mix(
              .77,
              1.0,
              smoothstep(.03,1.0,vPos.y)
            );
          }

          c=mix(
            c,vColor,clamp(vEmit,0.0,1.0)
          );

          // TEXTURAS

          if(uTextured>.5){

            vec3 tex=texture2D(uTex,vUV).rgb;

            if(n.y>.8){

              float a=ellipse(
                vPos.xz,vec2(-7.,5.),vec2(1.1,2.0)
              )+ellipse(
                vPos.xz,vec2(7.,5.),vec2(1.1,2.0)
              );

              a+=ellipse(
                vPos.xz,vec2(-5.25,5.),vec2(.9,.9)
              )+ellipse(
                vPos.xz,vec2(5.25,5.),vec2(.9,.9)
              );

              c=tex*(.9-.38*clamp(a,0.0,1.0));

            }else{

              c=tex;
            }
          }

          // CORRECCIÓN DE COLOR

          c=clamp(c,0.,1.);

          float luma=dot(
            c,vec3(.2126,.7152,.0722)
          );

          c=mix(vec3(luma),c,1.09);

          c=clamp(c,0.,1.);

          float fog=smoothstep(
            14.,33.,distance(vPos,uEye)
          );

          gl_FragColor=vec4(

            mix(
              c,
              vec3(.07,.08,.13),
              fog
            ),

            1.0
          );
        }

      `);

      gl.compileShader(fragment);

      if (!gl.getShaderParameter(
        fragment,
        gl.COMPILE_STATUS
      )) {

        throw Error(
          gl.getShaderInfoLog(fragment)
        );
      }

      program = gl.createProgram();

      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);

      gl.linkProgram(program);

      if (!gl.getProgramParameter(
        program,
        gl.LINK_STATUS
      )) {

        throw Error(
          gl.getProgramInfoLog(program)
        );
      }

      const attrs = [

        'aPos',
        'aNormal',
        'aColor',
        'aEmit',
        'aUV'

      ].map(n =>
        gl.getAttribLocation(program, n)
      );

      const uniform = Object.fromEntries(

        ['uVP', 'uEye', 'uTex', 'uTextured']

          .map(n => [
            n,
            gl.getUniformLocation(program, n)
          ])
      );

      if (
        attrs.some(n => n < 0) ||
        Object.values(uniform).some(n => !n)
      ) {

        throw Error('Shader incompatible');
      }

      gl.useProgram(program);

      gl.uniform1i(uniform.uTex, 0);

      R.program = program;
      R.attrs = attrs;
      R.uniform = uniform;

      return true;

    } catch (e) {

      if (program) gl.deleteProgram(program);

      if (fragment) gl.deleteShader(fragment);

      gl.useProgram(old);

      console.warn(
        'Iluminación V0.8 no disponible:',
        e
      );

      return false;
    }
  }

  // ==========================================
  // DECORACIÓN Y NUEVA EXPENDEDORA
  // ==========================================

  function decorate(g, machines, furniture, sign, R) {

    // RETIRAR EXPENDEDORA ANTERIOR

    const data = [];
    const meta = [];

    g.meta.forEach((m, i) => {

      const [x, y, z] = m.center;

      if (
        m.layer === 3 &&
        x > -8.0 &&
        x < -6.60 &&
        z > 7.33 &&
        z < 8.36 &&
        y < 2.53 &&
        y > .0 &&
        Math.hypot(x + 7.9, z - 7.3) > .36
      ) return;

      meta.push(m);

      data.push(
        ...g.data.slice(i * 36, i * 36 + 36)
      );
    });

    g.data = data;
    g.meta = meta;

    const old = furniture.findIndex(f =>

      Math.abs(f.x + 7.3) < .03 &&

      Math.abs(f.z - 7.9) < .03
    );

    if (old >= 0) {

      furniture.splice(old, 1);
    }

    furniture.push({
      x: vending.x,
      z: vending.z,
      w: 1.55,
      d: .88,
      h: 2.55
    });

    g.place = vending;
    g.layer = 3;

    // CUERPO DE LA EXPENDEDORA

    bevel(
      g, 0, 1.27, 0,
      1.55, 2.54, .88, .075,
      '#29546a'
    );

    bevel(
      g, 0, 1.27, .45,
      1.42, 2.37, .10, .045,
      '#163244'
    );

    // ESCAPARATE

    g.box(
      -.20, 1.49, .52,
      1.0, 1.28, .06,
      '#122434'
    );

    for (let row = 0; row < 3; row++) {

      const y = 1.0 + row * .40;

      g.box(
        -.20, y - .135, .59,
        1.0, .045, .15,
        '#99b6c1', .15
      );

      for (let j = 0; j < 4; j++) {

        can(
          g,
          -.56 + j * .24,
          y,
          .60,
          drinks[(row + j) % 4]
        );
      }
    }

    for (let x of [-.72, .32]) {

      g.box(
        x, 1.50, .65,
        .045, 1.36, .06,
        '#91d9de', .65
      );
    }

    g.box(
      -.20, 2.18, .65,
      1.08, .035, .065,
      '#a6f8ed', .9
    );

    // PANEL DE PAGO

    bevel(
      g, .48, 1.47, .56,
      .27, .87, .11, .025,
      '#263b4c'
    );

    g.box(
      .48, 1.67, .63,
      .18, .15, .025,
      '#9be5a9', .85
    );

    for (let i = 0; i < 6; i++) {

      g.box(
        .43 + (i % 2) * .10,
        1.50 - Math.floor(i / 2) * .11,
        .65,
        .065, .065, .028,
        '#cbd7dc'
      );
    }

    g.box(
      .48, 1.07, .64,
      .18, .035, .025,
      '#0b1522'
    );

    // BANDEJA DE RECOGIDA

    bevel(
      g, -.05, .40, .48,
      1.10, .40, .08, .03,
      '#101d2b'
    );

    g.box(
      -.05, .40, .54,
      .87, .23, .035,
      '#060d16'
    );

    g.box(
      -.05, .26, .56,
      .95, .055, .05,
      '#acbac3'
    );

    g.box(
      0, .08, 0,
      1.32, .13, .77,
      '#142433'
    );

    g.place = null;

    sign(
      vending,
      0, 2.36, .57,
      1.28, .24,
      'REFRESH',
      '1 € / BEBIDA',
      '#73f7e6',
      3
    );

    sign(
      vending,
      .48, 1.67, .66,
      .17, .13,
      '1 €',
      '',
      '#a2efb9',
      3
    );

    // ETIQUETAS DE LAS BEBIDAS

    const labels = drinks.map(d => {

      const c = document.createElement('canvas');

      c.width = 128;
      c.height = 128;

      const ctx = c.getContext('2d');

      ctx.fillStyle = d.color;

      ctx.fillRect(0, 0, 128, 128);

      ctx.fillStyle = '#ffffff22';

      ctx.fillRect(9, 0, 17, 128);

      ctx.fillStyle = '#fff';

      ctx.textAlign = 'center';

      ctx.font = '900 30px system-ui';

      ctx.fillText('101', 64, 51);

      ctx.font = '800 16px system-ui';

      ctx.fillText(d.label, 64, 82);

      return c;
    });

    for (let row = 0; row < 3; row++) {

      for (let j = 0; j < 4; j++) {

        const a = new Geometry();

        a.place = vending;
        a.layer = 3;

        a.plane(
          -.56 + j * .24,
          1 + row * .40,
          .676,
          .113,
          .155,
          '#fffFFF',
          1
        );

        R.mesh(
          a,
          labels[(row + j) % 4]
        );
      }
    }

    // ========================================
    // MEJORAS GRÁFICAS DE MÁQUINAS
    // ========================================

    for (const m of machines) {

      g.place = m;

      if (!m.kind) {

        for (const s of [-1, 1]) {

          bevel(
            g,
            s * (m.w / 2 - .06),
            1.42,
            .91,
            .11, .20, .17, .025,
            m.c
          );

          g.box(
            s * (m.w / 2 + .015),
            2.52,
            0,
            .028, .08, 1.04,
            m.c, .6
          );
        }

        bevel(
          g,
          0, .105, .05,
          m.w + .12,
          .14, 1.58, .045,
          '#202e3a'
        );

      } else {

        for (const s of [-1, 1]) {

          g.box(
            s * (m.w / 2 - .06),
            .58,
            .15,
            .07, .07, 2.13,
            m.c, .45
          );
        }
      }
    }

    g.place = null;

    // ========================================
    // ZONAS DE DESCANSO
    // ========================================

    for (const s of [-1, 1]) {

      const x = s * 7;

      for (const z of [4.1, 5, 5.9]) {

        bevel(
          g,
          x - s * .04,
          .79,
          z,
          1.06, .16, .84, .065,
          '#b67b8b'
        );
      }

      for (const z of [3.77, 6.23]) {

        bevel(
          g,
          x - s * .24,
          .98,
          z,
          .45, .32, .40, .10,
          '#d4a875'
        );
      }

      const tx = s * 5.25;

      for (let j = 0; j < 5; j++) {

        g.box(
          tx,
          .891,
          4.52 + j * .21,
          .80, .005, .012,
          '#9e724e'
        );
      }

      // LÁMPARAS DE PIE

      const lx = s * 8.03;
      const lz = 6.1;

      g.cylinder(
        lx, .045, lz,
        .23, .09,
        '#27353e', 0, 16
      );

      g.cylinder(
        lx, .90, lz,
        .035, 1.7,
        '#ad9c84', 0, 12
      );

      bevel(
        g, lx, 1.84, lz,
        .50, .40, .50, .10,
        '#d6ae78'
      );

      g.cylinder(
        lx, 1.67, lz,
        .21, .03,
        '#ffe5b6', .9, 16
      );

      furniture.push({
        x: lx,
        z: lz,
        w: .48,
        d: .48,
        h: 2.05
      });

      carpet(R, s * 4.8, 4);
    }

    // LUMINARIAS DEL TECHO

    g.layer = 1;

    for (const z of [-7, -3.5, 0, 3.5, 7]) {

      for (const x of [-5, 0, 5]) {

        bevel(
          g, x, 4.36, z,
          2.60, .10, .31, .025,
          '#535e6e'
        );

        g.box(
          x, 4.30, z,
          2.36, .025, .18,
          '#fff0d6', .9
        );
      }
    }

    g.layer = 3;
    g.place = null;
  }

  // ==========================================
  // ACTUALIZAR LA BEBIDA
  // ==========================================

  let trayMesh = null;
  let lastTray = undefined;

  function updateVisuals(R, showCarry) {

    const d = getDrink();

    carry.hidden = !showCarry || !d;

    if (d && carry.dataset.product !== d.id) {

      carry.dataset.product = d.id;

      carry.style.setProperty(
        '--drink', d.color
      );

      carry.querySelector('b').textContent =
        '101 ' + d.label;
    }

    const product = pending();

    const id = product?.id || null;

    if (id === lastTray) return;

    lastTray = id;

    const g = new Geometry();

    g.place = vending;

    if (product) {

      can(g, -.05, .41, .69, product);
    }

    if (!trayMesh) {

      if (product) {

        trayMesh = R.mesh(g);
      }

      return;
    }

    if (R.gl) {

      const gl = R.gl;

      gl.bindBuffer(
        gl.ARRAY_BUFFER,
        trayMesh.buffer
      );

      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(g.data),
        gl.DYNAMIC_DRAW
      );

      trayMesh.count = g.data.length / 12;

    } else {

      const tmp = R.mesh(g);

      R.meshes.pop();

      trayMesh.triangles = tmp.triangles;
    }
  }

  // ==========================================
  // INTERFAZ DE COMPRA
  // ==========================================

  function vendorUI(parent, beep) {

    parent.replaceChildren();

    parent.classList.add('vendor08');

    const title = document.createElement('div');

    title.className = 'vendorTitle';

    title.textContent = 'REFRESH · 1 €';

    parent.append(title);

    const list = document.createElement('div');

    list.className = 'vendorList';

    parent.append(list);

    const status = document.createElement('p');

    status.className = 'vendorStatus';

    parent.append(status);

    const action = document.createElement('button');

    action.className = 'vendorPay';

    parent.append(action);

    let selected = drinks[0].id;

    function draw() {

      list.replaceChildren();

      for (const d of drinks) {

        const b = document.createElement('button');

        b.type = 'button';
        b.className = 'vendorProduct';

        b.setAttribute(
          'aria-pressed',
          String(selected === d.id)
        );

        b.disabled =
          !!state.pending ||
          !!state.carried;

        const icon = document.createElement('i');

        icon.style.setProperty(
          '--drink', d.color
        );

        icon.textContent = d.label;

        const name = document.createElement('span');

        name.textContent = d.name;

        b.append(icon, name);

        b.onclick = () => {

          selected = d.id;

          draw();
        };

        list.append(b);
      }

      status.textContent = pending()

        ? pending().name + ' en la bandeja'

        : getDrink()

          ? 'Ya llevas ' + getDrink().name

          : 'Saldo disponible: ' +
            state.balance + ' €';

      action.textContent = pending()

        ? 'Recoger bebida'

        : 'Pagar 1 €';

      action.disabled =

        !!state.carried ||

        (!state.pending && state.balance < 1);
    }

    action.onclick = () => {

      if (state.pending) {

        if (collect()) {

          beep(680);

          toast('Bebida recogida');
        }

      } else if (buy(selected)) {

        beep(520);
      }

      draw();
    };

    draw();
  }

  // ==========================================
  // REPRESENTACIÓN DE LA TRAYECTORIA
  // ==========================================

  const aimCanvas = document.createElement('canvas');

  aimCanvas.id = 'trajectory08';

  aimCanvas.hidden = true;

  document.body.append(aimCanvas);

  const cross = (a, b) => [

    a[1] * b[2] - a[2] * b[1],

    a[2] * b[0] - a[0] * b[2],

    a[0] * b[1] - a[1] * b[0]

  ];

  function trajectory(
    points, eye, target, fov, canvas
  ) {

    aimCanvas.hidden = !points?.length;

    if (aimCanvas.hidden) return;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    if (!w || !h) return;

    const dpr = Math.min(
      devicePixelRatio || 1, 2
    );

    if (
      aimCanvas.width !== Math.round(w * dpr) ||
      aimCanvas.height !== Math.round(h * dpr)
    ) {

      aimCanvas.width = Math.round(w * dpr);
      aimCanvas.height = Math.round(h * dpr);
    }

    const ctx = aimCanvas.getContext('2d');

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, w, h);

    const f = norm(sub(target, eye));

    const r = norm(cross(f, [0, 1, 0]));

    const u = cross(r, f);

    const s = h / (2 * Math.tan(fov / 2));

    for (let i = 0; i < points.length; i++) {

      const q = sub(points[i], eye);

      const z = dot(q, f);

      if (z < .13) continue;

      const x = w / 2 + dot(q, r) * s / z;

      const y = h / 2 - dot(q, u) * s / z;

      const end = i === points.length - 1;

      ctx.beginPath();

      ctx.arc(
        x,
        y,
        end ? 6 : clamp(4 / z, 2, 5),
        0,
        Math.PI * 2
      );

      ctx.fillStyle = end

        ? '#ffe0a0'

        : '#fff4d9';

      ctx.fill();

      ctx.strokeStyle = '#15202a';

      ctx.lineWidth = 1.5;

      ctx.stroke();
    }
  }

  // ==========================================
  // EXPORTACIÓN DE FUNCIONES
  // ==========================================

  return {
    vending,
    upgradeRenderer,
    decorate,
    updateVisuals,
    vendorUI,
    drinks,
    pay,
    refund,
    getDrink,
    pending,
    consume,
    toast,
    drinkButton,
    money,
    trajectory
  };

})();
