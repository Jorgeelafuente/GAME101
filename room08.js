/* ==========================================
   GAME 101 V1.0.1
   Monedero único y REFRESH
========================================== */

'use strict';

window.ROOM08 = (() => {

  const {
    Geometry, add, sub, mul,
    dot, norm, clamp
  } = G101;

  const vending = {
    id: 'vending',
    kind: 'vending',
    title: 'REFRESH',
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
  // ECONOMÍA PERSISTENTE
  // ==========================================

  const key = 'game101.wallet.v1';

  const known = id =>
    drinks.some(d => d.id === id);

  let state = {
    balance: 14,
    carried: null,
    pending: null
  };

  try {

    const a = JSON.parse(
      localStorage.getItem(key)
    );

    if (
      a &&
      Number.isSafeInteger(a.balance) &&
      a.balance >= 0
    ) {

      state = {

        balance: a.balance,

        carried: known(a.carried)
          ? a.carried
          : null,

        pending: known(a.pending)
          ? a.pending
          : null
      };
    }

  } catch {}

  // HUD DE DINERO

  const money = document.createElement('div');

  money.id = 'wallet08';

  const notice = document.createElement('div');

  notice.id = 'notice08';
  notice.hidden = true;

  notice.setAttribute('role', 'status');

  const drinkButton = document.createElement('button');

  drinkButton.id = 'drink08';
  drinkButton.textContent = '🥤';
  drinkButton.title = 'Beber';
  drinkButton.hidden = true;

  document.body.append(
    money,
    notice,
    drinkButton
  );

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

  // COBRAR DINERO

  function spend(n) {

    if (

      !Number.isSafeInteger(n) ||

      n < 1 ||

      state.balance < n

    ) {

      toast('Saldo insuficiente');

      return false;
    }

    state.balance -= n;

    save();

    return true;
  }

  // INGRESAR DINERO VIRTUAL

  function credit(n) {

    if (Number.isSafeInteger(n) && n > 0) {

      state.balance = Math.min(

        Number.MAX_SAFE_INTEGER,

        state.balance + n
      );

      save();
    }
  }

  const pay = () => spend(1);

  const refund = () => credit(1);

  // ==========================================
  // BEBIDAS
  // ==========================================

  const getDrink = () =>
    drinks.find(
      d => d.id === state.carried
    ) || null;

  const pending = () =>
    drinks.find(
      d => d.id === state.pending
    ) || null;

  function buy(id) {

    if (

      !known(id) ||

      state.pending ||

      state.carried ||

      !pay()

    ) return false;

    state.pending = id;

    save();

    window.PROGRESS10?.add(15, 'compra');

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

    const d = getDrink();

    if (!d) return null;

    state.carried = null;

    save();

    return d;
  }

  // ==========================================
  // GEOMETRÍA DE LAS LATAS
  // ==========================================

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
  }

  // ==========================================
  // ÚNICA MÁQUINA EXPENDEDORA
  // ==========================================

  function decorate(
    g, machines, furniture, sign, R
  ) {

    furniture.push({

      x: vending.x,

      z: vending.z,

      w: 1.55,

      d: .88,

      h: 2.55

    });

    g.place = vending;

    g.layer = 3;

    // CUERPO PRINCIPAL

    g.box(
      0, 1.27, 0,
      1.55, 2.54, .88,
      '#29546a'
    );

    g.box(
      0, 1.27, .45,
      1.42, 2.37, .10,
      '#163244'
    );

    g.box(
      -.20, 1.49, .52,
      1, 1.28, .06,
      '#122434'
    );

    // ESCAPARATE

    for (let row = 0; row < 3; row++) {

      const y = 1 + row * .40;

      g.box(
        -.20, y - .135, .59,
        1, .045, .15,
        '#99b6c1', .15
      );

      for (let j = 0; j < 4; j++) {

        const x = -.56 + j * .24;

        const d = drinks[(row + j) % 4];

        can(g, x, y, .60, d);

        // ETIQUETAS DE LAS LATAS

        const t = document.createElement('canvas');

        t.width = t.height = 128;

        const ctx = t.getContext('2d');

        ctx.fillStyle = d.color;

        ctx.fillRect(0, 0, 128, 128);

        ctx.fillStyle = '#fff';

        ctx.textAlign = 'center';

        ctx.font = '900 30px system-ui';

        ctx.fillText('101', 64, 51);

        ctx.font = '800 16px system-ui';

        ctx.fillText(d.label, 64, 82);

        const a = new Geometry();

        a.place = vending;

        a.layer = 3;

        a.plane(
          x, y, .676,
          .113, .155
        );

        R.mesh(a, t);
      }
    }

    // ILUMINACIÓN DEL ESCAPARATE

    for (const x of [-.72, .32]) {

      g.box(
        x, 1.5, .65,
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

    g.box(
      .48, 1.47, .56,
      .27, .87, .11,
      '#263b4c'
    );

    for (let i = 0; i < 6; i++) {

      g.box(

        .43 + i % 2 * .10,

        1.5 - Math.floor(i / 2) * .11,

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

    // BANDEJA

    g.box(
      -.05, .40, .48,
      1.10, .40, .08,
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

    g.place = null;

    sign(
      vending,
      0, 2.36, .57,
      1.28, .24,
      'REFRESH',
      '1 € / BEBIDA',
      '#73f7e6', 3
    );

    sign(
      vending,
      .48, 1.67, .66,
      .17, .13,
      '1 €',
      '',
      '#a2efb9', 3
    );
  }

  // ==========================================
  // BEBIDA EN LA BANDEJA
  // ==========================================

  let trayMesh = null;

  let lastTray = undefined;

  function updateVisuals(R) {

    const d = pending();

    const id = d?.id || null;

    if (id === lastTray) return;

    lastTray = id;

    const g = new Geometry();

    g.place = vending;

    if (d) {

      can(g, -.05, .41, .69, d);
    }

    if (!trayMesh) {

      trayMesh = R.mesh(g);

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

      const m = R.mesh(g);

      R.meshes.pop();

      trayMesh.triangles = m.triangles;
    }
  }

  // ==========================================
  // INTERFAZ DE COMPRA
  // ==========================================

  function vendorUI(parent, beep) {

    parent.replaceChildren();

    let selected = drinks[0].id;

    const title = document.createElement('strong');

    title.textContent = 'REFRESH · 1 €';

    title.className = 'vendorTitle';

    const list = document.createElement('div');

    list.className = 'vendorList';

    const status = document.createElement('p');

    status.className = 'vendorStatus';

    const action = document.createElement('button');

    parent.append(
      title,
      list,
      status,
      action
    );

    function draw() {

      list.replaceChildren();

      for (const d of drinks) {

        const b = document.createElement('button');

        b.textContent = d.name;

        b.style.borderColor =

          selected === d.id

            ? d.color

            : '#667d86';

        b.disabled =
          !!state.pending ||
          !!state.carried;

        b.onclick = () => {

          selected = d.id;

          draw();
        };

        list.append(b);
      }

      status.textContent =

        pending()

          ? pending().name + ' en la bandeja'

          : getDrink()

            ? 'Ya llevas ' + getDrink().name

            : 'Saldo: ' + state.balance + ' €';

      action.textContent =

        pending()

          ? 'Recoger bebida'

          : 'Pagar 1 €';

      action.disabled =

        !!state.carried ||

        (!state.pending && state.balance < 1);
    }

    action.onclick = () => {

      if (
        state.pending
          ? collect()
          : buy(selected)
      ) {

        beep(540);
      }

      draw();
    };

    draw();
  }

  // ==========================================
  // ILUMINACIÓN WEBGL
  // ==========================================

  function upgradeRenderer(R) {

    if (!R.gl) return false;

    const gl = R.gl;
    const old = R.program;

    let shader;
    let program;

    try {

      const vertex = gl.getAttachedShaders(old)

        .find(s =>

          gl.getShaderParameter(
            s,
            gl.SHADER_TYPE
          ) === gl.VERTEX_SHADER
        );

      shader = gl.createShader(
        gl.FRAGMENT_SHADER
      );

      gl.shaderSource(shader, `

        precision mediump float;

        varying vec3 vPos,vNormal,vColor;
        varying float vEmit;
        varying vec2 vUV;

        uniform vec3 uEye;
        uniform sampler2D uTex;
        uniform float uTextured;

        vec3 lamp(
          vec3 n,
          vec3 p,
          vec3 tint
        ){

          vec3 d=p-vPos;

          return tint *
            max(dot(n,normalize(d)),0.0) /
            (1.0+.12*dot(d,d));
        }

        void main(){

          vec3 n=normalize(vNormal);

          vec3 c=vColor*(
            .38+.25*max(n.y,0.0)
          );

          c+=vColor*(

            lamp(
              n,
              vec3(-5.,4.3,-3.),
              vec3(.92,.97,1.)
            )*1.6

            +

            lamp(
              n,
              vec3(5.,4.3,-3.),
              vec3(1.,.92,.83)
            )*1.6

            +

            lamp(
              n,
              vec3(0.,4.3,3.),
              vec3(1.,.95,.85)
            )*1.5
          );

          c=mix(
            c,vColor,
            clamp(vEmit,0.,1.)
          );

          if(uTextured>.5){

            c=texture2D(uTex,vUV).rgb;
          }

          gl_FragColor=vec4(

            mix(
              clamp(c,0.,1.),
              vec3(.07,.08,.10),
              smoothstep(
                16.,33.,
                distance(vPos,uEye)
              )
            ),

            1.
          );
        }

      `);

      gl.compileShader(shader);

      if (!gl.getShaderParameter(
        shader,
        gl.COMPILE_STATUS
      )) {

        throw Error(
          gl.getShaderInfoLog(shader)
        );
      }

      program = gl.createProgram();

      gl.attachShader(program, vertex);

      gl.attachShader(program, shader);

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

      if (shader) gl.deleteShader(shader);

      gl.useProgram(old);

      console.warn(e);

      return false;
    }
  }

  // ==========================================
  // TRAYECTORIA DE LANZAMIENTO
  // ==========================================

  const aim = document.createElement('canvas');

  aim.id = 'trajectory08';

  aim.hidden = true;

  document.body.append(aim);

  const cross = (a, b) => [

    a[1] * b[2] - a[2] * b[1],

    a[2] * b[0] - a[0] * b[2],

    a[0] * b[1] - a[1] * b[0]

  ];

  function trajectory(
    points, eye, target, fov, canvas
  ) {

    aim.hidden = !points?.length;

    if (aim.hidden) return;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    if (!w || !h) return;

    aim.width = w;
    aim.height = h;

    const c = aim.getContext('2d');

    const f = norm(sub(target, eye));

    const r = norm(cross(f, [0, 1, 0]));

    const u = cross(r, f);

    const s = h / (2 * Math.tan(fov / 2));

    for (const p of points) {

      const q = sub(p, eye);

      const z = dot(q, f);

      if (z < .13) continue;

      c.beginPath();

      c.arc(

        w / 2 + dot(q, r) * s / z,

        h / 2 - dot(q, u) * s / z,

        clamp(4 / z, 2, 5),

        0,

        Math.PI * 2
      );

      c.fillStyle = '#fff1d2';

      c.fill();

      c.strokeStyle = '#15202a';

      c.stroke();
    }
  }

  // FUNCIONES PÚBLICAS

  return {

    vending,

    drinks,

    decorate,

    upgradeRenderer,

    updateVisuals,

    vendorUI,

    pay,

    spend,

    credit,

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
