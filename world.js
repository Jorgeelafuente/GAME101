/* ==========================================

   GAME 101 V0.6
   IMMERSIVE EXPERIENCE

   Motor general del salón recreativo

========================================== */

'use strict';

(() => {

  const $ = id => document.getElementById(id);

  const E = G101;

  const {
    Geometry, add, sub, mul, norm,
    mix, clamp, transform, inverse,
    ray, hitBox
  } = E;

  let canvas = $('scene');

  let R;

  // ==========================================
  // MOTOR GRÁFICO
  // ==========================================

  try {

    R = new E.Renderer(canvas);

  } catch {

    let c = canvas.cloneNode();

    canvas.replaceWith(c);

    canvas = c;

    try {

      R = new E.SoftwareRenderer(canvas);

    } catch {

      $('error').hidden = false;

      return;
    }
  }

  $('quality').textContent =
    (R.gl ? 'WEBGL' : 'CANVAS') + ' / V0.6';

  // ==========================================
  // CONFIGURACIÓN DE CONTROLES
  // ==========================================

  const P = [
    '#50f5e5',
    '#ff638f',
    '#ffcf69',
    '#ac87ff'
  ];

  const K = [

    ['a', 'd', 'w', 's'],

    [
      'arrowleft',
      'arrowright',
      'arrowup',
      'arrowdown'
    ],

    ['j', 'l', 'i', 'k'],

    ['f', 'h', 't', 'g']

  ];

  // ==========================================
  // ESTACIONES DEL SALÓN
  // ==========================================

  const machines = [

    [
      'SOLO', '1P', '#38e8e3',
      -4.7, -6.3, 0, 1.75
    ],

    [
      'DUO', '2P', '#69ed9a',
      0, -6.3, 0, 2.05
    ],

    [
      'TRIO', '3P', '#ffce66',
      4.7, -6.3, 0, 2.3
    ],

    [
      'PARTY', '4P', '#b08aff',
      -7.9, -.2, Math.PI / 2, 2.5
    ],

    [
      'BATTLE', 'VS', '#ff639b',
      7.9, -.2, -Math.PI / 2, 2
    ],

    [
      'CAR CLUB', 'CAR', '#ff935e',
      -7.3, -3.6, Math.PI / 2,
      1.85, 'car'
    ],

    [
      'MOTO CLUB', 'MOTO', '#61d8fc',
      7.3, -3.6, -Math.PI / 2,
      1.85, 'bike'
    ]

  ].map(([name, tag, c, x, z, rot, w, kind]) => ({

    name,
    tag,
    c,
    x,
    z,
    rot,
    w,
    kind,

    index: 0,

    games: GAME101.forStation(
      kind ? tag : name
    )

  }));

  // ==========================================
  // TEXTURAS GENERADAS LOCALMENTE
  // ==========================================

  function text(c, s, x, y, n, col = '#fff') {

    c.font = `900 ${n}px system-ui`;

    c.textAlign = 'center';

    c.textBaseline = 'middle';

    c.fillStyle = col;

    c.fillText(s, x, y);
  }

  function texture(
    m, x, y, z, w, h,
    title, sub, col, layer = 3
  ) {

    let c = document.createElement('canvas');

    c.width = 640;

    c.height = 360;

    let ctx = c.getContext('2d');

    let g = ctx.createLinearGradient(
      0, 0, 640, 360
    );

    g.addColorStop(0, '#273b50');
    g.addColorStop(.55, '#101827');
    g.addColorStop(1, '#080d17');

    ctx.fillStyle = g;

    ctx.fillRect(0, 0, 640, 360);

    ctx.strokeStyle = col;

    ctx.lineWidth = 7;

    ctx.strokeRect(12, 12, 616, 336);

    for (let i = 0; i < 8; i++) {

      ctx.strokeStyle = col + '44';

      ctx.beginPath();

      ctx.moveTo(i * 100 - 200, 360);

      ctx.lineTo(i * 100 + 80, 0);

      ctx.stroke();
    }

    ctx.shadowColor = col;

    ctx.shadowBlur = 15;

    text(
      ctx, title,
      320, 145,
      title.length > 13 ? 47 : 70,
      col
    );

    ctx.shadowBlur = 0;

    text(ctx, sub, 320, 248, 27);

    let a = new Geometry();

    a.place = m;

    a.layer = layer;

    a.plane(x, y, z, w, h);

    return R.mesh(a, c);
  }

  // ==========================================
  // CONSTRUIR SALÓN
  // ==========================================

  let geo = new Geometry();

  let furniture = [];

  LIFE.build(
    geo,
    texture,
    machines,
    furniture
  );

  // ==========================================
  // DETALLES ARQUITECTÓNICOS V0.6
  // ==========================================

  geo.layer = 2;

  for (let side of [-1, 1]) {

    // LUMINARIAS DE PARED

    for (let z of [-5, -1, 3, 7]) {

      geo.box(

        side * 8.52,
        3.35,
        z,

        .05, .36, .78,

        '#141a27'
      );

      geo.box(

        side * 8.48,
        3.35,
        z,

        .04, .055, .65,

        '#d7c6a5', .8
      );
    }

    // CARTELES DE LAS ZONAS

    texture(

      {
        x: side * 8.48,
        z: 3.2,
        rot: -side * Math.PI / 2
      },

      0, 3.0, 0,

      2.1, .56,

      side < 0 ? 'LOUNGE' : 'SPORTS',

      'GAME 101',

      side < 0 ? '#e1a3b8' : '#7fd6a9',

      2
    );
  }

  // ==========================================
  // ALFOMBRAS DE LAS ZONAS DE OCIO
  // ==========================================

  geo.layer = .25;

  for (let side of [-1, 1]) {

    geo.box(

      side * 4.8,
      .018,
      4.0,

      5.8, .018, 4.7,

      '#332e42'
    );

    for (let j = 0; j < 7; j++) {

      geo.box(

        side * 4.8,
        .030,
        2.1 + j * .63,

        5.4, .009, .035,

        '#5b5063'
      );
    }

    for (let x of [
      side * 2.08,
      side * 7.52
    ]) {

      geo.box(

        x, .032, 4,

        .035, .01, 4.4,

        '#a09184', .2
      );
    }
  }

  // ==========================================
  // SEÑALIZACIÓN RACING CLUB
  // ==========================================

  geo.layer = 2;

  for (let side of [-1, 1]) {

    texture(

      {
        x: side * 8.46,
        z: -3.6,
        rot: -side * Math.PI / 2
      },

      0, 3.55, 0,

      2.3, .55,

      'RACING CLUB',

      side < 0 ? 'CAR' : 'MOTO',

      '#ffb56d',

      2
    );

    for (let z of [-5, 0, 5]) {

      geo.box(

        side * 3.1,
        4.55,
        z,

        .15, .12, 1.3,

        '#6e7683'
      );
    }
  }

  // DETALLES DEL PASILLO CENTRAL

  geo.layer = .3;

  for (let z = -7.5; z < 8; z += .75) {

    for (let side of [-1, 1]) {

      geo.box(

        side * 1.04,
        .046,
        z,

        .10, .01, .25,

        '#8e9ba8', .18
      );
    }
  }

  R.mesh(geo);

  // ==========================================
  // ESTADO DEL SALÓN
  // ==========================================

  let mode = 'walk';

  let returnMode = 'walk';

  let active = null;

  let playing = null;

  let activity = null;

  let dirOpen = false;

  let menuOpen = false;

  let sound = false;

  let audio = null;

  let cabinet = false;

  // ==========================================
  // CÁMARAS
  // ==========================================

  let orbit = {

    yaw: 0,

    pitch: .25,

    radius: 8.7,

    center: [0, 1.75, -.7]

  };

  let walk = {

    pos: [0, 1.72, 6.6],

    yaw: 0,

    pitch: 0

  };

  let eye = walk.pos.slice();

  let target = [0, 1.72, 5.6];

  let fov = 1.35;

  // ==========================================
  // ESTADO DE LOS CONTROLES
  // ==========================================

  let keyboard = new Set();

  let held = new Map();

  let pulse = new Set();

  let pointers = new Map();

  let gesture = null;

  let joy = [0, 0];

  let joyId = null;

  let velocity = [0, 0, 0];

  let stride = 0;

  let stepClock = 0;

  // ANIMACIONES

  let last = 0;

  let frame = 0;

  let crowdClock = 0;

  let tableClock = 0;

  let crowdMesh = null;

  let tableMesh = null;

  let drinkTime = 0;

  let seatYaw = 0;

  // FUTURO JUEGO SELECCIONADO

  const spec = () =>

    active

      ? GAME101.get(
          active.games[active.index]
        )

      : null;

  // ==========================================
  // SISTEMA DE AUDIO LOCAL
  // ==========================================

  function beep(freq = 450) {

    if (!sound) return;

    try {

      audio ??= new AudioContext();

      audio.resume();

      let o = audio.createOscillator();

      let g = audio.createGain();

      o.type = 'triangle';

      o.frequency.value = freq;

      g.gain.setValueAtTime(
        .035, audio.currentTime
      );

      g.gain.exponentialRampToValueAtTime(

        .001,

        audio.currentTime + .09
      );

      o.connect(g);

      g.connect(audio.destination);

      o.start();

      o.stop(audio.currentTime + .1);

    } catch {}
  }

  // ==========================================
  // SONIDO DE PASOS
  // ==========================================

  function footstep() {

    if (

      !sound ||

      !audio ||

      audio.state !== 'running'

    ) return;

    let length = Math.floor(
      audio.sampleRate * .065
    );

    let buffer = audio.createBuffer(
      1, length, audio.sampleRate
    );

    let data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {

      data[i] =

        (Math.random() * 2 - 1) *

        (1 - i / length) ** 2;
    }

    let node = audio.createBufferSource();

    let filter = audio.createBiquadFilter();

    let gain = audio.createGain();

    node.buffer = buffer;

    filter.type = 'lowpass';

    filter.frequency.value = 420;

    gain.gain.value = .08;

    node.connect(filter);

    filter.connect(gain);

    gain.connect(audio.destination);

    node.start();
  }

  // ==========================================
  // LIMPIAR CONTROLES
  // ==========================================

  function clearKeys() {

    joy = [0, 0];

    joyId = null;

    velocity = [0, 0, 0];

    pointers.clear();

    gesture = null;

    $('stick').style.transform =
      'translate(-50%, -50%)';

    keyboard.clear();

    held.clear();

    pulse.clear();

    document.querySelectorAll('.pressed')

      .forEach(b =>
        b.classList.remove('pressed')
      );
  }

  function keys() {

    return new Set([

      ...keyboard,

      ...Array.from(
        held.values(),
        v => v.key
      ),

      ...pulse

    ]);
  }

  // ==========================================
  // PANTALLAS DE LAS MÁQUINAS
  // ==========================================

  function screen(m) {

    let ctx = m.screen.canvas.getContext('2d');

    ctx.fillStyle = '#081321';

    ctx.fillRect(0, 0, 640, 360);

    ctx.fillStyle = m.c;

    ctx.fillRect(0, 0, 640, 8);

    text(

      ctx,

      m.name + ' / SELECT GAME',

      320, 34, 25, m.c
    );

    // ESTACIÓN SIN JUEGOS

    if (!m.games.length) {

      text(
        ctx,
        'GAME 101',
        320, 105, 42, m.c
      );

      text(
        ctx,
        'SIN JUEGOS INSTALADOS',
        320, 190, 28
      );

      text(
        ctx,
        'Próximamente',
        320, 240, 20, '#9fb5cb'
      );

      R.update(m.screen);

      return;
    }

    // MENÚ DE FUTUROS VIDEOJUEGOS

    let start = clamp(

      m.index - 2,

      0,

      Math.max(0, m.games.length - 5)
    );

    m.games.slice(start, start + 5)

      .forEach((id, j) => {

        let sel = start + j === m.index;

        ctx.fillStyle =

          sel ? '#34556b' : '#15283d';

        ctx.fillRect(
          25, 60 + j * 51, 590, 46
        );

        text(

          ctx,

          (sel ? '▶ ' : '') +
            GAME101.get(id).title,

          320,

          83 + j * 51,

          23,

          sel ? m.c : '#d4e4ee'
        );
      });

    text(

      ctx,

      `${m.index + 1} / ${m.games.length}    ◀ SELECT ▶    START`,

      320, 334, 18, m.c
    );

    R.update(m.screen);
  }

  // ==========================================
  // INTERFAZ DE ZONAS INTERACTIVAS
  // ==========================================

  const panel = document.createElement('section');

  panel.id = 'zonePanel';

  panel.className = 'panel';

  panel.hidden = true;

  panel.innerHTML = `

    <small>ZONA LIBRE</small>

    <h2 id="zoneTitle"></h2>

    <p id="zoneHelp"></p>

    <div id="zoneActions"></div>

    <button id="zoneExit"
      aria-label="Salir de la zona"
      hidden>
      ↩
    </button>

  `;

  document.body.append(panel);

  // MANO CON BEBIDA

  const hand = document.createElement('div');

  hand.id = 'drinkHand';

  hand.hidden = true;

  hand.innerHTML = `

    <div class="sleeve"></div>

    <div class="fingers"></div>

    <div class="can">
      101<br>COLA
    </div>

  `;

  document.body.append(hand);

  // MANOS DEL JUGADOR

  const hands = document.createElement('div');

  hands.id = 'walkHands';

  hands.hidden = true;

  hands.innerHTML = '<i></i><i></i>';

  document.body.append(hands);

  // ==========================================
  // GENERADORES DE CONTROLES
  // ==========================================

  function button(parent, label, fn) {

    let b = document.createElement('button');

    b.type = 'button';

    b.textContent = label;

    b.onclick = fn;

    parent.append(b);

    return b;
  }

  function slider(
    parent, label, min, max, value, fn
  ) {

    let l = document.createElement('label');

    l.textContent = label;

    let a = document.createElement('input');

    a.type = 'range';

    a.min = min;

    a.max = max;

    a.step = .01;

    a.value = value;

    a.oninput = () => fn(+a.value);

    l.append(a);

    parent.append(l);

    return a;
  }

  // ==========================================
  // ENTRAR EN UNA ZONA
  // ==========================================

  function enterZone(z) {

    if (active || activity || !z) return;

    closeMenus();

    unlock();

    clearKeys();

    returnMode = mode;

    activity = z;

    mode = 'zone';

    seatYaw = 0;

    panel.hidden = false;

    $('zoneTitle').textContent = z.title;

    let a = $('zoneActions');

    a.replaceChildren();

    // ========================================
    // SENTARSE Y BEBER
    // ========================================

    if (z.kind === 'seat') {

      $('zoneHelp').textContent =

        'Arrastra para mirar alrededor.';

      button(a, 'Beber', () => {

        if (drinkTime) return;

        drinkTime = 2.2;

        hand.hidden = false;

        hand.classList.remove('sip');

        void hand.offsetWidth;

        hand.classList.add('sip');

        beep(260);

      });

    // ========================================
    // FUTBOLÍN
    // ========================================

    } else if (z.kind === 'football') {

      $('zoneHelp').textContent =

        'Mueve las barras libremente.';

      let select =
        document.createElement('select');

      for (let i = 0; i < 6; i++) {

        select.add(

          new Option('Barra ' + (i + 1), i)
        );
      }

      select.id = 'rodSelect';

      a.append(select);

      let slide = 0;

      let angle = 0;

      let x = slider(

        a,

        'Desplazar',

        -.18, .18, 0,

        v => {

          slide = v;

          angle = LIFE.getRod(
            +select.value
          ).angle;

          LIFE.setRod(
            +select.value, slide, angle
          );
        }
      );

      let y = slider(

        a,

        'Girar',

        -3.14, 3.14, 0,

        v => {

          angle = v;

          slide = LIFE.getRod(
            +select.value
          ).slide;

          LIFE.setRod(
            +select.value, slide, angle
          );
        }
      );

      x.id = 'rodSlide';

      y.id = 'rodAngle';

      select.onchange = () => {

        let q = LIFE.getRod(
          +select.value
        );

        slide = q.slide;

        angle = q.angle;

        x.value = slide;

        y.value = clamp(
          angle, -3.14, 3.14
        );
      };

      select.onchange();

      button(a, 'Girar rápido', () => {

        let q = LIFE.getRod(+select.value);

        angle = q.angle + Math.PI;

        slide = q.slide;

        LIFE.setRod(
          +select.value, slide, angle
        );

        y.value = clamp(
          angle, -3.14, 3.14
        );
      });

    // ========================================
    // BILLAR
    // ========================================

    } else {

      $('zoneHelp').textContent =

        'Elige una dirección y golpea.';

      let a0 = 0;

      slider(

        a,

        'Dirección',

        -3.14, 3.14, 0,

        v => a0 = v
      );

      button(

        a,

        'Golpear',

        () => LIFE.strike(a0)
      );
    }

    refresh();
  }

  // ==========================================
  // SALIR DE UNA ZONA
  // ==========================================

  function exitZone() {

    if (!activity) return;

    activity = null;

    panel.hidden = true;

    hand.hidden = true;

    drinkTime = 0;

    mode = returnMode;

    if (mode === 'walk') {

      eye = walk.pos.slice();

      target = add(eye, [

        Math.sin(walk.yaw),

        0,

        -Math.cos(walk.yaw)

      ]);
    }

    clearKeys();

    refresh();
  }

  $('zoneExit').onclick = exitZone;

  // ==========================================
  // GESTIÓN DE MENÚS
  // ==========================================

  function unlock() {

    if (document.pointerLockElement === canvas) {

      document.exitPointerLock?.();
    }
  }

  function closeMenus() {

    menuOpen = false;

    dirOpen = false;
  }

  function refresh() {

    let focus = !!active;

    let free = !focus && !activity && !playing;

    hands.hidden =

      mode !== 'walk' || menuOpen || dirOpen;

    $('settings').hidden = !menuOpen;

    $('menuToggle').setAttribute(

      'aria-expanded',

      String(menuOpen)
    );

    $('directory').hidden =

      !free || !dirOpen;

    $('cabUI').hidden =

      !focus || !!playing || !spec();

    $('cross').hidden =

      mode !== 'walk' ||

      !free ||

      menuOpen ||

      dirOpen;

    $('walkControls').hidden =

      mode !== 'walk' ||

      !free ||

      menuOpen ||

      dirOpen;

    $('back').hidden = free;

    $('view').disabled = !free;

    $('lock').disabled =

      mode !== 'walk' ||

      !free ||

      !canvas.requestPointerLock;

    $('directoryToggle').disabled = !free;

    $('prev').disabled =

      $('next').disabled =

        !focus || active.games.length < 2;

    $('start').disabled = !spec();
  }

  // ==========================================
  // ACCEDER A UNA MÁQUINA
  // ==========================================

  function focus(m) {

    if (!m || active || activity) return;

    closeMenus();

    unlock();

    clearKeys();

    returnMode = mode;

    mode = 'focus';

    active = m;

    screen(m);

    refresh();

    beep();
  }

  function navigate(n) {

    if (!spec() || playing) return;

    active.index = (

      active.index +

      n +

      active.games.length

    ) % active.games.length;

    screen(active);

    refresh();

    beep(330);
  }

  function leave() {

    if (!active) return;

    if (playing) {

      stopGame();

      return;
    }

    let m = active;

    active = null;

    mode = returnMode;

    if (mode === 'walk') {

      eye = walk.pos.slice();

      target = add(eye, [

        Math.sin(walk.yaw),

        0,

        -Math.cos(walk.yaw)

      ]);
    }

    clearKeys();

    screen(m);

    refresh();
  }

  // ==========================================
  // JOYSTICK ANALÓGICO VIRTUAL
  // ==========================================

  const joyBox = $('joystick');

  function joystick(e) {

    let r = joyBox.getBoundingClientRect();

    let x =

      (e.clientX - r.left - r.width / 2) /

      (r.width * .34);

    let y =

      (e.clientY - r.top - r.height / 2) /

      (r.height * .34);

    let d = Math.hypot(x, y);

    let scale = Math.max(1, d);

    x /= scale;

    y /= scale;

    joy = d < .12 ? [0, 0] : [x, y];

    $('stick').style.transform =

      `translate(
        calc(-50% + ${x * r.width * .34}px),
        calc(-50% + ${y * r.height * .34}px)
      )`;
  }

  joyBox.onpointerdown = e => {

    if (joyId !== null) return;

    e.preventDefault();

    joyId = e.pointerId;

    joyBox.setPointerCapture(e.pointerId);

    joystick(e);
  };

  joyBox.onpointermove = e => {

    if (e.pointerId === joyId) {

      joystick(e);
    }
  };

  for (let ev of [

    'pointerup',

    'pointercancel',

    'lostpointercapture'

  ]) {

    joyBox.addEventListener(ev, e => {

      if (e.pointerId === joyId) {

        joyId = null;

        joy = [0, 0];

        $('stick').style.transform =

          'translate(-50%, -50%)';
      }
    });
  }

  // ==========================================
  // SISTEMA DE CONTROLES PARA FUTUROS JUEGOS
  // ==========================================

  function bindKey(b, key) {

    b.type = 'button';

    b.onpointerdown = e => {

      e.preventDefault();

      b.setPointerCapture(e.pointerId);

      held.set(e.pointerId, { key, b });

      pulse.add(key);

      b.classList.add('pressed');
    };

    let up = e => {

      if (held.get(e.pointerId)?.b !== b) {

        return;
      }

      held.delete(e.pointerId);

      if (![...held.values()].some(
        v => v.b === b
      )) {

        b.classList.remove('pressed');
      }
    };

    for (let ev of [

      'pointerup',

      'pointercancel',

      'lostpointercapture'

    ]) {

      b.addEventListener(ev, up);
    }
  }

  function pad(parent, i, type) {

    let opts = [

      ['◀', 'left', K[i][0]],

      ['▶', 'right', K[i][1]],

      ['▲', 'up', K[i][2]],

      ['▼', 'down', K[i][3]]

    ];

    if (type === 'one') {

      let b = document.createElement('button');

      b.textContent = 'PULSAR';

      b.className = 'tapKey';

      bindKey(b, K[i][2]);

      parent.append(b);

      return;
    }

    let p = document.createElement('div');

    p.className = 'pad';

    for (let [label, cl, key] of opts) {

      let b = document.createElement('button');

      b.textContent = label;

      b.className = cl;

      b.setAttribute('aria-label', cl);

      bindKey(b, key);

      p.append(b);
    }

    parent.append(p);
  }

  // ==========================================
  // PANTALLA DE FUTUROS VIDEOJUEGOS
  // ==========================================

  let stage = $('stage');

  let play = $('playScreen');

  const overlay = document.createElement('div');

  overlay.id = 'touchZones';

  overlay.hidden = true;

  stage.append(overlay);

  function makePads() {

    let s = spec();

    let p = $('pads');

    let split =

      s.touch === 'horizontal' ||

      s.touch === 'vertical';

    p.replaceChildren();

    p.hidden = split || s.touch === 'direct';

    p.style.setProperty(
      '--players', s.players
    );

    overlay.replaceChildren();

    overlay.hidden = !split;

    overlay.className = s.touch || '';

    // DIVISIÓN DE LA PANTALLA

    if (split) {

      for (let i = 0; i < s.players; i++) {

        let b = document.createElement('div');

        b.className = 'touchPlayer';

        b.style.setProperty('--pc', P[i]);

        b.innerHTML = `

          <span>
            P${i + 1}
            ${s.touch === 'horizontal' ? '◀' : '▲'}
          </span>

          <span>
            ${s.touch === 'horizontal' ? '▶' : '▼'}
            P${i + 1}
          </span>

        `;

        overlay.append(b);
      }

    } else if (!p.hidden) {

      for (let i = 0; i < s.players; i++) {

        let b = document.createElement('div');

        b.className = 'playerPad';

        b.style.setProperty('--pc', P[i]);

        let l = document.createElement('small');

        l.textContent = 'PLAYER ' + (i + 1);

        b.append(l);

        pad(b, i, s.touch || 'dirs');

        p.append(b);
      }
    }

    resizeStage();
  }

  function resizeStage() {

    if ($('gameUI').hidden || cabinet) return;

    let r = stage.getBoundingClientRect();

    let w = Math.max(

      1,

      Math.min(r.width, r.height * 16 / 9)
    );

    play.style.width = w + 'px';

    play.style.height = w * 9 / 16 + 'px';

    overlay.style.width = w + 'px';

    overlay.style.height = w * 9 / 16 + 'px';
  }

  new ResizeObserver(resizeStage)
    .observe(stage);

  function gameTouch(e) {

    if (!playing) return;

    let s = spec();

    let r = play.getBoundingClientRect();

    let x = clamp(

      (e.clientX - r.left) / r.width,

      0, .999999
    );

    let y = clamp(

      (e.clientY - r.top) / r.height,

      0, .999999
    );

    if (s.tap) {

      if (e.type === 'pointerdown') {

        s.tap(
          playing,
          x * 640,
          y * 360
        );

        beep(440);
      }

      return;
    }

    if (![

      'horizontal',

      'vertical'

    ].includes(s.touch)) return;

    let i = Math.floor(x * s.players);

    let local = x * s.players - i;

    let key =

      s.touch === 'horizontal'

        ? K[i][local < .5 ? 0 : 1]

        : K[i][y < .5 ? 2 : 3];

    if (held.get(e.pointerId)?.key !== key) {

      pulse.add(key);
    }

    held.set(
      e.pointerId,
      { key, b: play }
    );
  }

  play.onpointerdown = e => {

    e.preventDefault();

    play.setPointerCapture(e.pointerId);

    gameTouch(e);
  };

  play.onpointermove = e => {

    if (play.hasPointerCapture(e.pointerId)) {

      gameTouch(e);
    }
  };

  for (let ev of [

    'pointerup',

    'pointercancel',

    'lostpointercapture'

  ]) {

    play.addEventListener(

      ev,

      e => held.delete(e.pointerId)
    );
  }

  function setCabinet(v) {

    cabinet = v;

    $('gameUI').classList.toggle(
      'cabinet', v
    );

    $('gameView').textContent =

      v ? 'Ampliar' : 'Vista máquina';

    clearKeys();

    if (!v) {

      requestAnimationFrame(resizeStage);
    }
  }

  // ==========================================
  // INICIAR Y CERRAR FUTUROS JUEGOS
  // ==========================================

  function start() {

    if (!spec()) return;

    closeMenus();

    unlock();

    clearKeys();

    playing = spec().create();

    $('gameUI').hidden = false;

    setCabinet(false);

    $('gameTitle').textContent =

      spec().title;

    $('gameView').hidden =

      spec().touch === 'direct' ||

      matchMedia('(pointer:coarse)').matches ||

      innerWidth < 850;

    $('gameHelp').textContent =

      spec().help +

      (

        spec().touch === 'horizontal'

          ? ' · Toca izquierda/derecha de tu zona.'

          : spec().touch === 'vertical'

            ? ' · Toca arriba/abajo de tu lado.'

            : ''
      );

    makePads();

    spec().draw(

      play.getContext('2d'),

      playing
    );

    refresh();

    beep(680);
  }

  function stopGame() {

    playing = null;

    setCabinet(false);

    clearKeys();

    $('gameUI').hidden = true;

    screen(active);

    refresh();
  }

  // ==========================================
  // DETECCIÓN DE OBJETOS TRIDIMENSIONALES
  // ==========================================

  function machineBounds(m) {

    return [

      [
        -m.w / 2,
        0,
        m.kind ? -1.35 : -.65
      ],

      [
        m.w / 2,
        m.kind ? 2.65 : 3.14,
        m.kind ? 1.5 : 1
      ]

    ];
  }

  function pick(x, y, limit = Infinity) {

    const d = ray(
      eye, target, fov, canvas, x, y
    );

    let best = null;

    // MÁQUINAS

    for (const m of machines) {

      const o = inverse(eye, m);

      const v = sub(

        inverse(add(eye, d), m),

        o
      );

      const t = hitBox(

        o, v,

        ...machineBounds(m)
      );

      if (t < limit) {

        limit = t;

        best = m;
      }
    }

    // ZONAS INTERACTIVAS

    for (const z of LIFE.zones) {

      const o = inverse(eye, z);

      const v = sub(

        inverse(add(eye, d), z),

        o
      );

      const t = hitBox(

        o, v,

        z.kind === 'seat'

          ? [-1.6, 0, -.7]

          : [-.8, 0, -1.25],

        z.kind === 'seat'

          ? [1.6, 1.4, .7]

          : [.8, 1.45, 1.25]
      );

      if (t < limit) {

        limit = t;

        best = z;
      }
    }

    if (!best) return null;

    // IMPEDIR SELECCIÓN A TRAVÉS DE MUEBLES

    for (const f of furniture) {

      if (

        best.id &&

        Math.hypot(
          f.x - best.x,
          f.z - best.z
        ) < .1

      ) continue;

      const t = hitBox(

        eye,

        d,

        [
          f.x - f.w / 2,
          0,
          f.z - f.d / 2
        ],

        [
          f.x + f.w / 2,
          1.25,
          f.z + f.d / 2
        ]
      );

      if (t < limit - .08) {

        return null;
      }
    }

    return best;
  }

  function activate(o) {

    if (!o) return;

    if (o.id) {

      enterZone(o);

    } else {

      focus(o);
    }
  }

  // OBJETO APUNTADO POR EL JUGADOR

  function aimed() {

    return pick(

      canvas.clientWidth / 2,

      canvas.clientHeight / 2,

      mode === 'walk' ? 4.2 : Infinity
    );
  }

  function interact() {

    if (

      !active &&

      !activity &&

      !menuOpen &&

      !dirOpen

    ) {

      activate(aimed());
    }
  }

  // ==========================================
  // BOTONES FÍSICOS DE LAS RECREATIVAS
  // ==========================================

  function physical(x, y) {

    if (!active.buttons) return;

    let d = ray(
      eye, target, fov, canvas, x, y
    );

    let o = inverse(eye, active);

    let v = sub(

      inverse(add(eye, d), active),

      o
    );

    let best = Infinity;

    let act;

    for (let [a, c, k] of active.buttons) {

      let t = hitBox(

        o, v,

        [a - .12, 1.37, .64],

        [a + .12, 1.57, .94]
      );

      if (t < best) {

        best = t;

        act = k;
      }
    }

    if (act === 'prev') navigate(-1);

    if (act === 'next') navigate(1);

    if (act === 'start') start();

    if (act === 'back') leave();
  }

  // ==========================================
  // SISTEMA DE COLISIONES
  // ==========================================

  function canWalk(p) {

    // PAREDES

    if (

      Math.abs(p[0]) > 8.35 ||

      Math.abs(p[2]) > 8.35

    ) return false;

    // MUEBLES

    if (furniture.some(f =>

      Math.abs(p[0] - f.x) < f.w / 2 + .24 &&

      Math.abs(p[2] - f.z) < f.d / 2 + .24

    )) return false;

    // MÁQUINAS

    return !machines.some(m => {

      let q = inverse(p, m);

      let [a, b] = machineBounds(m);

      return (

        Math.abs(q[0]) < m.w / 2 + .24 &&

        q[2] > a[2] - .24 &&

        q[2] < b[2] + .24
      );
    });
  }

  // ==========================================
  // CAMBIO DE PERSPECTIVA
  // ==========================================

  function changeView() {

    if (active || activity) return;

    closeMenus();

    unlock();

    clearKeys();

    mode = mode === 'orbit'

      ? 'walk'

      : 'orbit';

    refresh();
  }

  // ==========================================
  // MOVIMIENTO DE LA CÁMARA
  // ==========================================

  function lookDelta(dx, dy) {

    let sens = +$('sensitivity').value;

    walk.yaw += dx * .003 * sens;

    walk.pitch = clamp(

      walk.pitch - dy * .003 * sens,

      -1.15, 1.15
    );
  }

  // ==========================================
  // RATÓN Y PANTALLA TÁCTIL
  // ==========================================

  canvas.onpointerdown = e => {

    // RATÓN CAPTURADO

    if (document.pointerLockElement === canvas) {

      if (e.button === 0) {

        interact();
      }

      return;
    }

    // CERRAR MENÚS AL TOCAR EL SALÓN

    if (menuOpen || dirOpen) {

      closeMenus();

      refresh();

      return;
    }

    if (e.button !== 0) return;

    canvas.setPointerCapture(e.pointerId);

    pointers.set(e.pointerId, {

      x: e.clientX,

      y: e.clientY

    });

    if (pointers.size === 1) {

      gesture = {

        total: 0,

        pinch: false

      };

      // SELECCIONAR BARRA DEL FUTBOLÍN

      if (activity?.kind === 'football') {

        let d = ray(

          eye, target, fov,

          canvas,

          e.clientX, e.clientY
        );

        let t = (1.34 - eye[1]) / d[1];

        if (t > 0 && Number.isFinite(t)) {

          let q = inverse(

            add(eye, mul(d, t)),

            activity
          );

          let i = Math.round(
            (q[2] + .87) / .35
          );

          if (

            i >= 0 && i < 6 &&

            Math.abs(q[0]) < 1.2 &&

            Math.abs(

              q[2] - (-.87 + i * .35)

            ) < .16

          ) {

            gesture.rod = i;

            $('rodSelect').value = i;

            $('rodSelect').onchange();
          }
        }
      }

    } else if (gesture) {

      gesture.pinch = true;
    }
  };

  canvas.onpointermove = e => {

    let p = pointers.get(e.pointerId);

    if (!p || !gesture) {

      // CAMBIAR PUNTERO SOBRE OBJETOS

      if (

        e.pointerType === 'mouse' &&

        !active &&

        !activity &&

        !menuOpen &&

        !dirOpen &&

        document.pointerLockElement !== canvas

      ) {

        canvas.style.cursor =

          pick(

            e.clientX,

            e.clientY,

            mode === 'walk' ? 4.2 : Infinity

          )

          ? 'pointer'

          : 'default';
      }

      return;
    }

    let dx = e.clientX - p.x;

    let dy = e.clientY - p.y;

    gesture.total +=

      Math.abs(dx) + Math.abs(dy);

    // ZOOM CON DOS DEDOS

    if (

      pointers.size === 2 &&

      mode === 'orbit'

    ) {

      let q = [...pointers.entries()]

        .find(([id]) => id !== e.pointerId)[1];

      orbit.radius = clamp(

        orbit.radius - (

          Math.hypot(

            e.clientX - q.x,

            e.clientY - q.y

          ) -

          Math.hypot(

            p.x - q.x,

            p.y - q.y
          )

        ) * .025,

        5.8, 9.3
      );

    } else if (

      pointers.size === 1 &&

      !gesture.pinch

    ) {

      // VISTA LIBRE

      if (mode === 'orbit') {

        orbit.yaw -= dx * .004;

        orbit.pitch = clamp(

          orbit.pitch + dy * .003,

          .13, .37
        );

      // PRIMERA PERSONA

      } else if (mode === 'walk') {

        lookDelta(dx, dy);

      // FUTBOLÍN

      } else if (

        activity?.kind === 'football' &&

        gesture.rod !== undefined

      ) {

        let i = gesture.rod;

        let r = LIFE.getRod(i);

        LIFE.setRod(

          i,

          r.slide + dx * .004,

          r.angle - dy * .04
        );

        let q = LIFE.getRod(i);

        $('rodSlide').value = q.slide;

        $('rodAngle').value = clamp(

          q.angle,

          -3.14, 3.14
        );

      // MIRAR ALREDEDOR SENTADO

      } else if (activity?.kind === 'seat') {

        seatYaw = clamp(

          seatYaw + dx * .004,

          -1.1, 1.1
        );
      }
    }

    p.x = e.clientX;

    p.y = e.clientY;
  };

  // ==========================================
  // SELECCIÓN DIRECTA CON CLIC O TOQUE
  // ==========================================

  function release(e, click) {

    if (!pointers.has(e.pointerId)) return;

    let valid =

      click &&

      pointers.size === 1 &&

      gesture &&

      !gesture.pinch &&

      gesture.total < 9;

    pointers.delete(e.pointerId);

    if (!pointers.size) {

      gesture = null;
    }

    if (valid && !activity) {

      if (active) {

        if (!playing) {

          physical(
            e.clientX,
            e.clientY
          );
        }

      } else {

        activate(

          pick(

            e.clientX,

            e.clientY,

            mode === 'walk' ? 4.2 : Infinity
          )
        );
      }
    }
  }

  canvas.onpointerup = e => release(e, true);

  canvas.onpointercancel = e => release(e, false);

  // ZOOM DE ORDENADOR

  canvas.addEventListener('wheel', e => {

    e.preventDefault();

    if (mode === 'orbit') {

      orbit.radius = clamp(

        orbit.radius + e.deltaY * .008,

        5.8, 9.3
      );
    }

  }, { passive: false });

  // ==========================================
  // POINTER LOCK
  // ==========================================

  document.addEventListener('mousemove', e => {

    if (

      document.pointerLockElement === canvas &&

      mode === 'walk' &&

      !menuOpen &&

      !dirOpen

    ) {

      lookDelta(
        e.movementX,
        e.movementY
      );
    }
  });

  document.addEventListener(
    'pointerlockchange',
    () => {

      clearKeys();

      $('lock').textContent =

        document.pointerLockElement === canvas

          ? 'Soltar ratón'

          : 'Capturar ratón';
    }
  );

  // ==========================================
  // CONTROLES DE TECLADO
  // ==========================================

  window.addEventListener('keydown', e => {

    if (

      e.ctrlKey ||

      e.altKey ||

      e.metaKey ||

      e.key === 'Tab' ||

      ['INPUT', 'SELECT'].includes(
        e.target.tagName
      ) ||

      (

        e.target.tagName === 'BUTTON' &&

        ['Enter', ' '].includes(e.key)
      )

    ) return;

    let k = e.key.toLowerCase();

    if ([

      ...K.flat(),

      'enter',

      'escape',

      'v',

      'e',

      ' ',

      'shift'

    ].includes(k)) {

      e.preventDefault();
    }

    keyboard.add(k);

    if (e.repeat) return;

    // ESCAPE

    if (k === 'escape') {

      if (menuOpen || dirOpen) {

        closeMenus();

        clearKeys();

        refresh();

      } else if (activity) {

        exitZone();

      } else if (playing) {

        stopGame();

      } else if (active) {

        leave();

      } else if (

        document.pointerLockElement !== canvas

      ) {

        menuOpen = true;

        refresh();
      }

    // INICIAR FUTURO JUEGO

    } else if (

      k === 'enter' && active &&

      (!playing || playing.end)

    ) {

      start();

    // CAMBIAR CÁMARA

    } else if (k === 'v' && !active) {

      changeView();

    // INTERACTUAR

    } else if (k === 'e' && !active) {

      interact();

    // SELECCIÓN DE JUEGOS

    } else if (

      active && !playing &&

      k === 'arrowleft'

    ) {

      navigate(-1);

    } else if (

      active && !playing &&

      k === 'arrowright'

    ) {

      navigate(1);
    }
  });

  window.addEventListener(

    'keyup',

    e => keyboard.delete(
      e.key.toLowerCase()
    )
  );

  window.addEventListener('blur', clearKeys);

  document.addEventListener(

    'visibilitychange',

    () => {

      if (document.hidden) clearKeys();
    }
  );

  // ==========================================
  // DIRECTORIO DE INSTALACIONES
  // ==========================================

  for (let m of machines) {

    screen(m);

    let b = button(

      $('machines'),

      '',

      () => focus(m)
    );

    b.className = 'machine';

    b.style.setProperty('--mc', m.c);

    b.innerHTML = `

      <b>${m.tag}</b>

      <span>

        ${m.name}

        <small>

          ${m.games.length
            ? m.games.length + ' juegos'
            : 'Sin juegos'}

        </small>

      </span>

    `;
  }

  let zTitle = document.createElement('small');

  zTitle.textContent = 'ZONAS INTERACTIVAS';

  $('machines').append(zTitle);

  for (let z of LIFE.zones) {

    button(

      $('machines'),

      z.title,

      () => enterZone(z)

    ).className = 'machine';
  }

  // ==========================================
  // MENÚ GENERAL
  // ==========================================

  $('menuToggle').onclick = () => {

    unlock();

    clearKeys();

    dirOpen = false;

    menuOpen = !menuOpen;

    refresh();
  };

  $('view').onclick = changeView;

  $('lock').onclick = () => {

    if (

      mode !== 'walk' ||

      active ||

      activity

    ) return;

    closeMenus();

    refresh();

    try {

      canvas.requestPointerLock?.()
        ?.catch(() => {});

    } catch {}
  };

  $('directoryToggle').onclick = () => {

    if (!active && !activity) {

      menuOpen = false;

      dirOpen = true;

      clearKeys();

      refresh();
    }
  };

  $('comfort').onchange = () => {

    document.body.classList.toggle(

      'no-bob',

      $('comfort').checked
    );
  };

  // ==========================================
  // BOTONES CONTEXTUALES
  // ==========================================

  $('interact').onclick = interact;

  $('prev').onclick = () => navigate(-1);

  $('next').onclick = () => navigate(1);

  $('start').onclick = start;

  $('back').onclick = () => {

    closeMenus();

    if (activity) {

      exitZone();

    } else {

      leave();
    }
  };

  $('restart').onclick = start;

  $('gameView').onclick = () =>

    setCabinet(!cabinet);

  $('exitGame').onclick = stopGame;

  $('sound').onclick = () => {

    sound = !sound;

    $('sound').textContent =

      sound

        ? 'Sonido activado'

        : 'Sonido desactivado';

    $('sound').setAttribute(

      'aria-pressed',

      String(sound)
    );

    beep();
  };

  $('full').onclick = () => {

    try {

      (

        document.fullscreenElement

          ? document.exitFullscreen()

          : document.documentElement.requestFullscreen?.()

      )?.catch(() => {});

    } catch {}
  };

  // ==========================================
  // CÁMARA ORBITAL CON COLISIONES
  // ==========================================

  function orbitEye() {

    let {

      center: c,

      yaw: a,

      pitch: p,

      radius: r

    } = orbit;

    let d = [

      Math.sin(a) * Math.cos(p),

      Math.sin(p),

      Math.cos(a) * Math.cos(p)

    ];

    // PAREDES

    for (let i of [0, 2]) {

      if (Math.abs(d[i]) > 1e-6) {

        r = Math.min(

          r,

          ((d[i] > 0 ? 8.35 : -8.35) - c[i]) /

          d[i]
        );
      }
    }

    // TECHO

    r = Math.min(

      r,

      (4.30 - c[1]) / d[1]
    );

    // MÁQUINAS

    for (let m of machines) {

      let o = inverse(c, m);

      let v = sub(

        inverse(add(c, d), m),

        o
      );

      let t = hitBox(

        o, v,

        ...machineBounds(m)
      );

      if (t < r) {

        r = Math.max(.5, t - .3);
      }
    }

    // MOBILIARIO

    for (let q of furniture) {

      let t = hitBox(

        c, d,

        [

          q.x - q.w / 2 - .1,

          0,

          q.z - q.d / 2 - .1

        ],

        [

          q.x + q.w / 2 + .1,

          1.55,

          q.z + q.d / 2 + .1

        ]
      );

      if (t < r) {

        r = Math.max(.5, t - .3);
      }
    }

    return add(c, mul(d, r));
  }

  // ==========================================
  // GEOMETRÍAS DINÁMICAS
  // ==========================================

  function replaceMesh(old, g) {

    if (!old) return R.mesh(g);

    if (R.gl) {

      let gl = R.gl;

      gl.bindBuffer(

        gl.ARRAY_BUFFER,

        old.buffer
      );

      gl.bufferData(

        gl.ARRAY_BUFFER,

        new Float32Array(g.data),

        gl.DYNAMIC_DRAW
      );

      old.count = g.data.length / 12;

    } else {

      let m = R.mesh(g);

      R.meshes.pop();

      old.triangles = m.triangles;
    }

    return old;
  }

  // ==========================================
  // BUCLE PRINCIPAL DE GAME 101
  // ==========================================

  function animate(t) {

    let dt = last

      ? Math.min(.08, (t - last) / 1000)

      : .016;

    last = t;

    frame++;

    let k = keys();

    pulse.clear();

    // ========================================
    // FUTUROS VIDEOJUEGOS
    // ========================================

    if (playing) {

      spec().update(

        playing,

        dt,

        k,

        beep
      );

      spec().draw(

        play.getContext('2d'),

        playing
      );

      if (!cabinet) {

        requestAnimationFrame(animate);

        return;
      }

      active.screen.canvas

        .getContext('2d')

        .drawImage(play, 0, 0);

      R.update(active.screen);
    }

    let dest;

    let look;

    let desired = 1.35;

    // ========================================
    // VISTA ORBITAL
    // ========================================

    if (mode === 'orbit') {

      dest = orbitEye();

      look = orbit.center;

      desired =

        innerWidth / innerHeight < .85

          ? 1.5

          : 1.35;

    // ========================================
    // PRIMERA PERSONA
    // ========================================

    } else if (mode === 'walk') {

      let f = [

        Math.sin(walk.yaw),

        0,

        -Math.cos(walk.yaw)

      ];

      let r = [

        Math.cos(walk.yaw),

        0,

        Math.sin(walk.yaw)

      ];

      // TECLADO Y JOYSTICK ANALÓGICO

      let a =

        +(k.has('w') || k.has('arrowup')) -

        +(k.has('s') || k.has('arrowdown')) -

        joy[1];

      let b =

        +(k.has('d') || k.has('arrowright')) -

        +(k.has('a') || k.has('arrowleft')) +

        joy[0];

      // PAUSAR MOVIMIENTO EN MENÚS

      if (menuOpen || dirOpen) {

        a = 0;

        b = 0;

        velocity = [0, 0, 0];
      }

      // DIRECCIÓN DE MOVIMIENTO

      let input = add(

        mul(f, a),

        mul(r, b)
      );

      let strength = Math.min(

        1,

        Math.hypot(...input)
      );

      // CAMINAR O CORRER

      let desiredVelocity = mul(

        norm(input),

        strength *

        (k.has('shift') ? 4.8 : 2.8)
      );

      // ACELERACIÓN Y DESACELERACIÓN

      velocity = mix(

        velocity,

        desiredVelocity,

        1 - Math.exp(-dt * 12)
      );

      let old = walk.pos.slice();

      // MOVIMIENTO CON COLISIONES

      for (let i of [0, 2]) {

        let q = walk.pos.slice();

        q[i] += velocity[i] * dt;

        if (canWalk(q)) {

          walk.pos = q;

        } else {

          velocity[i] = 0;
        }
      }

      // DISTANCIA RECORRIDA

      let traveled = Math.hypot(

        ...sub(walk.pos, old)
      );

      stride += traveled * 6;

      stepClock += traveled;

      // SONIDO DE PASOS

      if (stepClock > .75) {

        stepClock = 0;

        footstep();
      }

      // ANIMACIÓN DE MANOS

      hands.classList.toggle(

        'moving',

        traveled > .001
      );

      // BALANCEO DE CÁMARA

      dest = add(walk.pos, [

        0,

        $('comfort').checked

          ? 0

          : Math.sin(stride) *

            Math.min(.025, traveled * .5),

        0

      ]);

      look = add(dest, [

        Math.sin(walk.yaw) *

          Math.cos(walk.pitch),

        Math.sin(walk.pitch),

        -Math.cos(walk.yaw) *

          Math.cos(walk.pitch)

      ]);

      desired = 1.23;

    // ========================================
    // ZONAS INTERACTIVAS
    // ========================================

    } else if (activity) {

      let z = activity;

      // SENTADO

      if (z.kind === 'seat') {

        dest = transform(

          [0, 1.12, .32],

          z
        );

        look = transform([

          Math.sin(seatYaw) * 3,

          1.36,

          Math.cos(seatYaw) * 3

        ], z);

        desired = 1.18;

      // FUTBOLÍN O BILLAR

      } else {

        dest = transform(

          [0, 2.4, 2.6],

          z
        );

        look = transform(

          [0, 1.1, 0],

          z
        );

        desired = .99;
      }

    // ========================================
    // MÁQUINAS Y SIMULADORES
    // ========================================

    } else {

      let m = active;

      if (m.kind) {

        dest = transform(

          [0, 1.45, .86],

          m
        );

        look = transform(

          [0, 1.7, -.7],

          m
        );

        desired = 1.12;

      } else {

        let portrait =

          innerWidth / innerHeight < .85;

        dest = transform(

          [0, 2.07, portrait ? 4.1 : 3.05],

          m
        );

        look = transform(

          [0, 1.96, .5],

          m
        );

        desired = portrait ? 1.22 : 1.02;
      }
    }

    // ========================================
    // TRANSICIONES DE CÁMARA
    // ========================================

    let f = 1 - Math.exp(-dt * 6);

    eye =

      mode === 'walk'

        ? dest.slice()

        : mix(eye, dest, f);

    // EVITAR CÁMARA DENTRO DE MÁQUINAS

    if (

      mode !== 'zone' &&

      !active &&

      machines.some(m => {

        let q = inverse(eye, m);

        let [a, b] = machineBounds(m);

        return q.every((v, i) =>

          v > a[i] && v < b[i]
        );
      })

    ) {

      eye = dest.slice();
    }

    // LÍMITES DE LA SALA

    eye[0] = clamp(
      eye[0], -8.35, 8.35
    );

    eye[1] = clamp(
      eye[1], 1.05, 4.30
    );

    eye[2] = clamp(
      eye[2], -8.35, 8.35
    );

    target =

      mode === 'walk'

        ? look.slice()

        : mix(target, look, f);

    if (

      Math.hypot(...sub(target, eye)) < .08

    ) {

      target = look.slice();
    }

    fov += (desired - fov) * f;

    // ========================================
    // ANIMACIÓN DE BEBER
    // ========================================

    if (

      drinkTime > 0 &&

      (drinkTime -= dt) <= 0

    ) {

      hand.hidden = true;

      drinkTime = 0;
    }

    // ========================================
    // FÍSICA DE LAS INSTALACIONES
    // ========================================

    LIFE.physics(dt);

    crowdClock += dt;

    tableClock += dt;

    // ========================================
    // VISITANTES AUTÓNOMOS
    // ========================================

    if (

      !crowdMesh ||

      crowdClock > (R.gl ? .09 : .25)

    ) {

      let g = new Geometry();

      LIFE.crowd(g, crowdClock);

      crowdClock = 0;

      crowdMesh = replaceMesh(

        crowdMesh,

        g
      );
    }

    // ========================================
    // ELEMENTOS MÓVILES
    // ========================================

    if (

      !tableMesh ||

      tableClock > (R.gl ? .055 : .15)

    ) {

      let g = new Geometry();

      LIFE.tables(g);

      tableClock = 0;

      tableMesh = replaceMesh(

        tableMesh,

        g
      );
    }

    // ========================================
    // NUEVO INDICADOR DE INTERACCIÓN
    // ========================================

    if (

      mode === 'walk' &&

      !menuOpen &&

      !dirOpen

    ) {

      let ready = !!aimed();

      $('cross').classList.toggle(

        'ready',

        ready
      );

      $('interact').classList.toggle(

        'ready',

        ready
      );

      $('interact').disabled = !ready;

    } else {

      $('cross').classList.remove('ready');

      $('interact').classList.remove('ready');
    }

    // ========================================
    // RENDERIZAR ESCENARIO
    // ========================================

    R.draw(

      eye,

      target,

      fov
    );

    requestAnimationFrame(animate);
  }

  // ==========================================
  // INICIAR GAME 101
  // ==========================================

  refresh();

  requestAnimationFrame(animate);

  // ==========================================
  // FUNCIONAMIENTO OFFLINE
  // ==========================================

  if (

    'serviceWorker' in navigator &&

    location.protocol !== 'file:'

  ) {

    navigator.serviceWorker

      .register('./sw.js')

      .catch(() => {});
  }

})();
