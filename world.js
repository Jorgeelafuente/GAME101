/* ==========================================
   GAME 101 V1.0.1
   CLEAN ARCHITECTURE
   Control único del salón
========================================== */

'use strict';

(() => {

  const $ = id => document.getElementById(id);

  const {
    Geometry, add, sub, mul, norm,
    mix, clamp, transform, inverse,
    ray, hitBox
  } = G101;

  let canvas = $('scene');

  let R;

  // ==========================================
  // MOTOR GRÁFICO
  // ==========================================

  try {

    R = new G101.Renderer(canvas);

  } catch {

    const c = canvas.cloneNode();

    canvas.replaceWith(c);

    canvas = c;

    R = new G101.SoftwareRenderer(canvas);
  }

  const hd = ROOM08.upgradeRenderer(R);

  AVATAR09.setSmooth(!!R.gl);

  $('quality').textContent = (

    hd

      ? 'WEBGL HD'

      : R.gl

        ? 'WEBGL'

        : 'CANVAS'

  ) + ' / V1.0.1';

  try {

    sessionStorage.removeItem('game101.101');

  } catch {}

  // ==========================================
  // MÁQUINAS RECREATIVAS
  // ==========================================

  const machines = [

    [
      'SOLO', '1P', '#53c6be',
      -4.7, -6.3, 0, 1.35
    ],

    [
      'DUO', '2P', '#77bd94',
      0, -6.3, 0, 1.50
    ],

    [
      'TRIO', '3P', '#cfb46f',
      4.7, -6.3, 0, 1.65
    ],

    [
      'PARTY', '4P', '#a090c4',
      -7.9, -.2, Math.PI / 2, 1.75
    ],

    [
      'BATTLE', 'VS', '#c66e81',
      7.9, -.2, -Math.PI / 2, 1.50
    ],

    [
      'CAR CLUB', 'CAR', '#ca956e',
      -7.3, -3.6, Math.PI / 2,
      1.65, 'car'
    ],

    [
      'MOTO CLUB', 'MOTO', '#72b5c3',
      7.3, -3.6, -Math.PI / 2,
      1.55, 'bike'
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
  // CONSTRUCCIÓN ÚNICA DEL ESCENARIO
  // ==========================================

  const furniture = [];

  const g = new Geometry();

  const sign = (...a) =>
    ROOM07.texture(R, ...a);

  LIFE.build(
    g,
    sign,
    machines,
    furniture
  );

  // No ejecutar ROOM07.decorate().
  // Su decoración antigua ya está retirada.

  ROOM08.decorate(
    g,
    machines,
    furniture,
    sign,
    R
  );

  AVATAR09.decorate(
    g,
    furniture,
    sign
  );

  CLUB10.decorate(g, sign);

  R.mesh(g);

  const zones = [

    ...LIFE.zones,

    ROOM08.vending,

    AVATAR09.shop,

    CLUB10.door

  ];

  // ==========================================
  // ESTADO GENERAL DEL JUGADOR
  // ==========================================

  const walk = {

    pos: [0, 1.72, 6.6],

    yaw: 0,

    pitch: 0

  };

  const orbit = {

    yaw: 0,

    pitch: .25,

    radius: 8.7,

    center: [0, 1.75, -.7]

  };

  let perspective = 'first';

  let mode = 'walk';

  let returnMode = 'walk';

  let active = null;

  let activity = null;

  let playing = null;

  let rewarded = false;

  let cabinet = false;

  let eye = walk.pos.slice();

  let target = [0, 1.72, 5.6];

  let fov = 1.23;

  let third = false;

  let velocity = [0, 0, 0];

  let stride = 0;

  let joy = [0, 0];

  let seatYaw = 0;

  // AUDIO Y ANIMACIONES

  let sound = false;

  let audio = null;

  let drinkTime = 0;

  let sipColor = '#e04c52';

  let aiming = false;

  let aimSource = null;

  let aimPointer = null;

  let cinema = null;

  let page101 = null;

  let frameLast = 0;

  let crowdClock = 0;

  let tableClock = 0;

  let avatarClock = 0;

  let crowdMesh = null;

  let tableMesh = null;

  let avatarMesh = null;

  let viewMesh = null;

  // CONTROLES

  const keys = new Set();

  const held = new Map();

  const pulse = new Set();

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

  const free = () =>

    mode === 'walk' ||

    mode === 'orbit';

  const menus = () =>

    !$('settings').hidden ||

    !$('directory').hidden;

  const exploring = () =>

    mode === 'walk' &&

    !menus() &&

    !CLUB10.isOpen();

  const direction = () =>
    norm(sub(target, eye));

  const spec = () =>

    active

      ? GAME101.get(
          active.games[active.index]
        )

      : null;

  // ==========================================
  // COLISIONES
  // ==========================================

  const bounds = m => [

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

  function canWalk(p) {

    if (

      Math.abs(p[0]) > 8.35 ||

      Math.abs(p[2]) > 8.35

    ) return false;

    if (furniture.some(f =>

      Math.abs(p[0] - f.x) < f.w / 2 + .24 &&

      Math.abs(p[2] - f.z) < f.d / 2 + .24

    )) return false;

    return !machines.some(m => {

      const q = inverse(p, m);

      const [a, b] = bounds(m);

      return (

        Math.abs(q[0]) < m.w / 2 + .24 &&

        q[2] > a[2] - .24 &&

        q[2] < b[2] + .24
      );
    });
  }

  // SISTEMAS ESPECIALIZADOS

  const secret = ROOM07.create(

    R,

    machines,

    furniture,

    beginExit
  );

  const crowd = VISITORS10.create(

    canWalk,

    machines,

    LIFE.zones
  );

  // ==========================================
  // INTERFAZ DE INSTALACIONES
  // ==========================================

  const panel = document.createElement('section');

  panel.id = 'zonePanel';

  panel.className = 'panel';

  panel.hidden = true;

  panel.innerHTML = `

    <h2 id="zoneTitle"></h2>

    <div id="zoneActions"></div>

    <button id="zoneExit">
      Volver
    </button>

  `;

  document.body.append(panel);

  // ==========================================
  // AUDIO
  // ==========================================

  function beep(freq = 450) {

    if (!sound) return;

    try {

      audio ??= new AudioContext();

      audio.resume();

      const o = audio.createOscillator();

      const v = audio.createGain();

      o.type = 'triangle';

      o.frequency.value = freq;

      v.gain.setValueAtTime(
        .035,
        audio.currentTime
      );

      v.gain.exponentialRampToValueAtTime(
        .001,
        audio.currentTime + .09
      );

      o.connect(v);

      v.connect(audio.destination);

      o.start();

      o.stop(audio.currentTime + .1);

    } catch {}
  }

  function button(parent, text, fn) {

    const b = document.createElement('button');

    b.type = 'button';

    b.textContent = text;

    b.onclick = fn;

    parent.append(b);

    return b;
  }

  // ==========================================
  // ESTADOS DE CONTROL
  // ==========================================

  function closeMenus() {

    $('settings').hidden = true;

    $('directory').hidden = true;
  }

  function unlock() {

    if (document.pointerLockElement === canvas) {

      document.exitPointerLock?.();
    }
  }

  function cancelAim() {

    aiming = false;

    aimSource = null;

    aimPointer = null;

    secret.launch.classList.remove('aiming');

    ROOM08.trajectory(null);
  }

  function clear() {

    keys.clear();

    held.clear();

    pulse.clear();

    joy = [0, 0];

    velocity = [0, 0, 0];

    $('stick').style.transform =
      'translate(-50%,-50%)';

    cancelAim();
  }

  function refresh() {

    $('back').hidden =

      free() ||

      mode === 'cinema';

    $('menuToggle').hidden =
      mode === 'cinema';

    $('cross').hidden =
      $('walkControls').hidden =
        !exploring();

    $('view').textContent =

      'Cámara: ' +

      (

        mode === 'orbit'

          ? 'Orbital'

          : perspective === 'third'

            ? 'Tercera persona'

            : 'Primera persona'

      ) + ' (V)';

    $('view').disabled =

      $('inventory09').disabled =

        $('directoryToggle').disabled =

          !free();

    $('lock').disabled =

      mode !== 'walk' ||

      !canvas.requestPointerLock;

    $('cabUI').hidden =

      mode !== 'focus' ||

      !spec();

    $('prev').disabled =

      $('next').disabled =

        !active ||

        active.games.length < 2;

    $('start').disabled = !spec();

    $('gameUI').hidden = !playing;
  }

  // ==========================================
  // MONITORES DE LAS RECREATIVAS
  // ==========================================

  function screen(m) {

    const c = m.screen.canvas.getContext('2d');

    c.fillStyle = '#12212b';

    c.fillRect(0, 0, 640, 360);

    function text(
      s, y, n, color = '#e4e9e9'
    ) {

      c.font = `800 ${n}px system-ui`;

      c.textAlign = 'center';

      c.textBaseline = 'middle';

      c.fillStyle = color;

      c.fillText(s, 320, y, 600);
    }

    text(m.name, 38, 27, m.c);

    if (!m.games.length) {

      text(
        'SIN JUEGOS INSTALADOS',
        178, 30
      );

      text(
        'Próximamente',
        231, 20,
        '#9fb5cb'
      );

    } else {

      const from = clamp(

        m.index - 2,

        0,

        Math.max(0, m.games.length - 5)
      );

      m.games.slice(from, from + 5)

        .forEach((id, i) => {

          text(

            (from + i === m.index ? '▶ ' : '') +

            GAME101.get(id).title,

            80 + i * 47,

            22,

            from + i === m.index

              ? m.c

              : '#ddd'
          );
        });
    }

    text(
      'GAME 101 · 1 € / PARTIDA',
      325, 15, m.c
    );

    R.update(m.screen);
  }

  // ACCESO A MÁQUINAS

  function focus(m) {

    if (!free()) return;

    closeMenus();

    unlock();

    clear();

    returnMode = mode;

    active = m;

    mode = 'focus';

    screen(m);

    refresh();
  }

  function navigate(n) {

    if (!active?.games.length || playing) {

      return;
    }

    active.index = (

      active.index +

      n +

      active.games.length

    ) % active.games.length;

    screen(active);

    refresh();
  }

  // ==========================================
  // INSTALACIONES INTERACTIVAS
  // ==========================================

  function enterZone(z) {

    if (!free()) return;

    closeMenus();

    unlock();

    clear();

    // ACCESO DIRECTO A CLUB 101

    if (z === CLUB10.door) {

      CLUB10.open();

      refresh();

      return;
    }

    returnMode = mode;

    mode = 'zone';

    activity = z;

    seatYaw = 0;

    panel.hidden = false;

    $('zoneTitle').textContent = z.title;

    const a = $('zoneActions');

    a.className = '';

    a.replaceChildren();

    // SOFÁS

    if (z.kind === 'seat') {

      button(a, 'Beber', drink);

    // REFRESH

    } else if (z.kind === 'vending') {

      ROOM08.vendorUI(a, beep);

    // TIENDA E INVENTARIO

    } else if (

      z.kind === 'shop' ||

      z.kind === 'wardrobe'

    ) {

      AVATAR09.ui(

        a,

        z.kind === 'shop',

        beep
      );

    // FUTBOLÍN

    } else if (z.kind === 'football') {

      const sel = document.createElement('select');

      for (let i = 0; i < 6; i++) {

        sel.add(
          new Option('Barra ' + (i + 1), i)
        );
      }

      a.append(sel);

      function slider(label, min, max) {

        const l = document.createElement('label');

        const r = document.createElement('input');

        l.textContent = label;

        r.type = 'range';

        r.min = min;

        r.max = max;

        r.step = .01;

        l.append(r);

        a.append(l);

        return r;
      }

      const slide = slider(
        'Desplazar', -.18, .18
      );

      const angle = slider(
        'Girar', -3.14, 3.14
      );

      const sync = () => {

        const r = LIFE.getRod(+sel.value);

        slide.value = r.slide;

        angle.value = clamp(
          r.angle,
          -3.14, 3.14
        );
      };

      sel.onchange = sync;

      slide.oninput = () => LIFE.setRod(

        +sel.value,

        +slide.value,

        LIFE.getRod(+sel.value).angle
      );

      angle.oninput = () => LIFE.setRod(

        +sel.value,

        +slide.value,

        +angle.value
      );

      button(

        a,

        'Girar rápido',

        () => {

          LIFE.setRod(

            +sel.value,

            +slide.value,

            LIFE.getRod(+sel.value).angle +

              Math.PI
          );

          sync();
        }
      );

      sync();

    // BILLAR

    } else if (z.kind === 'pool') {

      const r = document.createElement('input');

      r.type = 'range';

      r.min = -3.14;

      r.max = 3.14;

      r.step = .01;

      r.value = 0;

      a.append(r);

      button(
        a,
        'Golpear',
        () => LIFE.strike(+r.value)
      );
    }

    refresh();
  }

  // SALIR DE UNA INSTALACIÓN

  function leave() {

    if (playing) {

      stopGame();

      return;
    }

    if (menus()) {

      closeMenus();

      refresh();

      return;
    }

    if (activity || active) {

      panel.hidden = true;

      activity = null;

      active = null;

      mode = returnMode;

      clear();

      refresh();

    } else if (free()) {

      $('settings').hidden = false;

      clear();

      refresh();
    }
  }

  // ==========================================
  // CONSUMIR BEBIDA Y EXPERIENCIA
  // ==========================================

  function drink() {

    if (

      drinkTime ||

      secret.isHeld() ||

      (
        !exploring() &&
        activity?.kind !== 'seat'
      )

    ) return;

    const d = ROOM08.consume();

    if (!d) {

      ROOM08.toast(
        'Compra una bebida en REFRESH'
      );

      return;
    }

    sipColor = d.color;

    drinkTime = 2.2;

    PROGRESS10.add(25, 'bebida');

    beep(260);
  }

  ROOM08.drinkButton.onclick = drink;

  $('zoneExit').onclick = leave;

  // ==========================================
  // PERSPECTIVAS
  // ==========================================

  function changeView() {

    if (!free()) return;

    closeMenus();

    unlock();

    clear();

    if (secret.isHeld() || mode === 'orbit') {

      mode = 'walk';

      perspective = 'first';

    } else if (perspective === 'first') {

      perspective = 'third';

    } else {

      mode = 'orbit';
    }

    refresh();
  }

  // ==========================================
  // SELECCIÓN TRIDIMENSIONAL
  // ==========================================

  function pick(x, y) {

    const d = ray(
      eye, target, fov,
      canvas, x, y
    );

    let limit = mode === 'orbit'

      ? Infinity

      : 4.2 + (

        third

          ? Math.hypot(...sub(eye, walk.pos))

          : 0
      );

    let best = null;

    function test(o, lo, hi) {

      const p = inverse(eye, o);

      const v = sub(

        inverse(add(eye, d), o),

        p
      );

      const t = hitBox(p, v, lo, hi);

      if (t < limit) {

        limit = t;

        best = o;
      }
    }

    for (const m of machines) {

      test(m, ...bounds(m));
    }

    for (const z of zones) {

      if (z === CLUB10.door) {

        test(
          z,
          [-.90, 0, -.16],
          [.90, 2.7, .28]
        );

      } else if (

        z.kind === 'vending' ||

        z.kind === 'shop'

      ) {

        test(
          z,
          [-.87, 0, -.48],
          [.87, 2.55, .77]
        );

      } else if (z.kind === 'seat') {

        test(
          z,
          [-1.6, 0, -.7],
          [1.6, 1.45, .7]
        );

      } else {

        test(
          z,
          [-.85, 0, -1.3],
          [.85, 1.45, 1.3]
        );
      }
    }

    if (mode === 'walk' && !third) {

      const q = secret.pick(
        eye,
        d,
        limit
      );

      if (q) {

        best = q.o;

        limit = q.t;
      }
    }

    if (!best) return null;

    if (

      third &&

      Math.hypot(

        ...sub(
          add(eye, mul(d, limit)),
          walk.pos
        )

      ) > 4.2

    ) return null;

    // EVITAR INTERACCIONES A TRAVÉS DE MUEBLES

    for (const f of furniture) {

      if (

        best.id &&

        Number.isFinite(best.x) &&

        Math.hypot(
          f.x - best.x,
          f.z - best.z
        ) < .1

      ) continue;

      if (

        hitBox(

          eye, d,

          [
            f.x - f.w / 2,
            0,
            f.z - f.d / 2
          ],

          [
            f.x + f.w / 2,
            f.h || 1.45,
            f.z + f.d / 2
          ]

        ) < limit - .08

      ) return null;
    }

    return best;
  }

  const aimed = () => pick(

    canvas.clientWidth / 2,

    canvas.clientHeight / 2
  );

  function activate(o) {

    if (!o || !free() || menus()) return;

    if (secret.interact(o)) {

      perspective = 'first';

      refresh();

      beep();

      return;
    }

    if (zones.includes(o)) {

      enterZone(o);

    } else if (machines.includes(o)) {

      focus(o);
    }
  }

  function interact() {

    if (free() && !menus()) {

      activate(aimed());
    }
  }

  // ==========================================
  // LANZAMIENTO DEL PAPEL
  // ==========================================

  function startAim(source) {

    if (

      !exploring() ||

      !secret.isHeld() ||

      aiming

    ) return false;

    aiming = true;

    aimSource = source;

    secret.launch.classList.add('aiming');

    return true;
  }

  function finishAim() {

    if (!aiming) return;

    cancelAim();

    if (exploring()) {

      secret.throwBall(
        eye,
        direction()
      );
    }
  }

  secret.launch.onpointerdown = e => {

    if (startAim('pointer')) {

      e.preventDefault();

      aimPointer = e.pointerId;

      secret.launch.setPointerCapture(
        e.pointerId
      );
    }
  };

  secret.launch.onpointerup = e => {

    if (e.pointerId === aimPointer) {

      finishAim();
    }
  };

  secret.launch.onpointercancel = cancelAim;

  secret.launch.onlostpointercapture = cancelAim;

  // ==========================================
  // BOTONES FÍSICOS DE RECREATIVAS
  // ==========================================

  function physical(x, y) {

    if (!active?.buttons) return;

    const d = ray(
      eye, target, fov,
      canvas, x, y
    );

    const o = inverse(eye, active);

    const v = sub(

      inverse(add(eye, d), active),

      o
    );

    let best = Infinity;

    let act;

    for (const [a, c, k] of active.buttons) {

      const t = hitBox(

        o, v,

        [a - .085, 1.36, .68],

        [a + .085, 1.55, .90]
      );

      if (t < best) {

        best = t;

        act = k;
      }
    }

    if (act === 'prev') navigate(-1);

    if (act === 'next') navigate(1);

    if (act === 'start') startGame();

    if (act === 'back') leave();
  }

  // ==========================================
  // CONTROLES DE CÁMARA
  // ==========================================

  let drag = null;

  function lookDelta(dx, dy) {

    const s = +$('sensitivity').value;

    walk.yaw += dx * .003 * s;

    walk.pitch = clamp(

      walk.pitch - dy * .003 * s,

      -1.15,

      1.15
    );
  }

  canvas.onpointerdown = e => {

    if (
      mode === 'cinema' ||
      CLUB10.isOpen()
    ) return;

    if (menus()) {

      closeMenus();

      refresh();

      return;
    }

    if (document.pointerLockElement === canvas) {

      interact();

      return;
    }

    canvas.setPointerCapture(e.pointerId);

    drag = {

      id: e.pointerId,

      x: e.clientX,

      y: e.clientY,

      m: 0
    };
  };

  canvas.onpointermove = e => {

    if (drag?.id !== e.pointerId) return;

    const dx = e.clientX - drag.x;

    const dy = e.clientY - drag.y;

    drag.m += Math.abs(dx) + Math.abs(dy);

    drag.x = e.clientX;

    drag.y = e.clientY;

    if (mode === 'walk') {

      lookDelta(dx, dy);

    } else if (mode === 'orbit') {

      orbit.yaw -= dx * .004;

      orbit.pitch = clamp(

        orbit.pitch + dy * .003,

        .13, .37
      );

    } else if (activity?.kind === 'seat') {

      seatYaw = clamp(

        seatYaw + dx * .004,

        -1.1, 1.1
      );
    }
  };

  canvas.onpointerup = e => {

    if (drag?.id !== e.pointerId) return;

    if (drag.m < 9) {

      if (mode === 'focus') {

        physical(e.clientX, e.clientY);

      } else {

        activate(
          pick(e.clientX, e.clientY)
        );
      }
    }

    drag = null;
  };

  canvas.onpointercancel =
    canvas.onlostpointercapture =
      () => drag = null;

  canvas.addEventListener('wheel', e => {

    e.preventDefault();

    if (mode === 'orbit') {

      orbit.radius = clamp(

        orbit.radius + e.deltaY * .008,

        5.8,

        9.3
      );
    }

  }, { passive: false });

  document.addEventListener('mousemove', e => {

    if (

      document.pointerLockElement === canvas &&

      exploring()

    ) {

      lookDelta(
        e.movementX,
        e.movementY
      );
    }
  });

  document.addEventListener(
    'pointerlockchange',
    clear
  );

  // ==========================================
  // JOYSTICK DEL SALÓN
  // ==========================================

  const pad = $('joystick');

  function joystick(e) {

    const r = pad.getBoundingClientRect();

    const x =

      (e.clientX - r.left - r.width / 2) /

      (r.width * .34);

    const y =

      (e.clientY - r.top - r.height / 2) /

      (r.height * .34);

    const n = Math.max(
      1, Math.hypot(x, y)
    );

    joy = [x / n, y / n];

    $('stick').style.transform =

      `translate(
        calc(-50% + ${joy[0] * 34}px),
        calc(-50% + ${joy[1] * 34}px)
      )`;
  }

  pad.onpointerdown = e => {

    pad.setPointerCapture(e.pointerId);

    joystick(e);
  };

  pad.onpointermove = e => {

    if (pad.hasPointerCapture(e.pointerId)) {

      joystick(e);
    }
  };

  for (const name of [

    'pointerup',

    'pointercancel',

    'lostpointercapture'

  ]) {

    pad.addEventListener(name, () => {

      joy = [0, 0];

      $('stick').style.transform =
        'translate(-50%,-50%)';
    });
  }

  // ==========================================
  // FUTUROS VIDEOJUEGOS
  // GAME101.register
  // ==========================================

  const play = $('playScreen');

  function bind(b, key) {

    b.onpointerdown = e => {

      e.preventDefault();

      b.setPointerCapture(e.pointerId);

      held.set(e.pointerId, key);

      pulse.add(key);
    };

    for (const ev of [

      'pointerup',

      'pointercancel',

      'lostpointercapture'

    ]) {

      b.addEventListener(
        ev,
        e => held.delete(e.pointerId)
      );
    }
  }

  function makePads() {

    const s = spec();

    const p = $('pads');

    p.replaceChildren();

    p.hidden = [

      'horizontal',

      'vertical',

      'direct'

    ].includes(s.touch);

    if (p.hidden) return;

    for (let i = 0; i < s.players; i++) {

      const a = document.createElement('div');

      a.className = 'playerPad';

      a.textContent = 'P' + (i + 1);

      p.append(a);

      for (

        const j of s.touch === 'one'

          ? [2]

          : [0, 1, 2, 3]

      ) {

        bind(

          button(

            a,

            s.touch === 'one'

              ? 'Pulsar'

              : ['◀', '▶', '▲', '▼'][j],

            () => {}
          ),

          K[i][j]
        );
      }
    }
  }

  function gameTouch(e) {

    if (!playing) return;

    const s = spec();

    const r = play.getBoundingClientRect();

    const x = clamp(

      (e.clientX - r.left) / r.width,

      0, .999999
    );

    const y = clamp(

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
      }

      return;
    }

    if (![

      'horizontal',

      'vertical'

    ].includes(s.touch)) return;

    const i = Math.floor(x * s.players);

    const j = s.touch === 'horizontal'

      ? (x * s.players - i < .5 ? 0 : 1)

      : (y < .5 ? 2 : 3);

    const key = K[i][j];

    if (held.get(e.pointerId) !== key) {

      pulse.add(key);
    }

    held.set(e.pointerId, key);
  }

  play.onpointerdown = e => {

    play.setPointerCapture(e.pointerId);

    gameTouch(e);
  };

  play.onpointermove = e => {

    if (play.hasPointerCapture(e.pointerId)) {

      gameTouch(e);
    }
  };

  for (const ev of [

    'pointerup',

    'pointercancel',

    'lostpointercapture'

  ]) {

    play.addEventListener(

      ev,

      e => held.delete(e.pointerId)
    );
  }

  // INICIAR PARTIDA

  function startGame() {

    const s = spec();

    if (!s || !ROOM08.pay()) return;

    try {

      const next = s.create();

      if (!next || typeof next !== 'object') {

        throw Error('Estado inválido');
      }

      playing = next;

    } catch (e) {

      ROOM08.refund();

      ROOM08.toast(
        'No se pudo iniciar'
      );

      return;
    }

    clear();

    rewarded = false;

    mode = 'game';

    cabinet = false;

    $('gameUI').classList.remove('cabinet');

    $('gameTitle').textContent = s.title;

    $('gameHelp').textContent = s.help || '';

    $('gameView').hidden =

      matchMedia('(pointer:coarse)').matches ||

      s.touch === 'direct';

    makePads();

    refresh();
  }

  function stopGame() {

    playing = null;

    cabinet = false;

    mode = 'focus';

    $('gameUI').classList.remove('cabinet');

    clear();

    screen(active);

    refresh();
  }

  $('gameView').onclick = () => {

    cabinet = !cabinet;

    $('gameUI').classList.toggle(
      'cabinet',
      cabinet
    );

    clear();
  };

  $('exitGame').onclick = stopGame;

  $('restart').onclick = startGame;

  $('prev').onclick = () => navigate(-1);

  $('next').onclick = () => navigate(1);

  $('start').onclick = startGame;

  // ==========================================
  // CONTROLES DE TECLADO
  // ==========================================

  window.addEventListener('keydown', e => {

    if (CLUB10.isOpen() || page101) return;

    if (

      e.ctrlKey ||

      e.altKey ||

      e.metaKey ||

      ['INPUT', 'SELECT', 'TEXTAREA'].includes(
        e.target.tagName
      )

    ) return;

    const k = e.key.toLowerCase();

    // APUNTAR CON EL PAPEL

    if (

      k === ' ' &&

      secret.isHeld() &&

      exploring()

    ) {

      e.preventDefault();

      if (!e.repeat) {

        startAim('key');
      }

      return;
    }

    if (

      e.target.tagName === 'BUTTON' &&

      [' ', 'enter'].includes(k)

    ) return;

    if ([

      ...K.flat(),

      'shift',

      'e',

      'v',

      'escape',

      'enter',

      ' '

    ].includes(k)) {

      e.preventDefault();
    }

    keys.add(k);

    if (e.repeat) return;

    if (k === 'escape') {

      leave();

    } else if (k === 'v') {

      changeView();

    } else if (k === 'e') {

      interact();

    } else if (mode === 'focus') {

      if (k === 'enter') startGame();

      if (k === 'arrowleft') navigate(-1);

      if (k === 'arrowright') navigate(1);
    }
  });

  window.addEventListener('keyup', e => {

    keys.delete(
      e.key.toLowerCase()
    );

    if (
      e.key === ' ' &&
      aimSource === 'key'
    ) {

      finishAim();
    }
  });

  window.addEventListener('blur', clear);

  document.addEventListener(
    'visibilitychange',

    () => {

      if (document.hidden) clear();
    }
  );

  // ==========================================
  // MENÚ PRINCIPAL
  // ==========================================

  $('menuToggle').onclick = () => {

    if (!free()) return;

    const hidden = $('settings').hidden;

    closeMenus();

    unlock();

    clear();

    $('settings').hidden = !hidden;

    refresh();
  };

  $('view').onclick = changeView;

  $('inventory09').onclick = () =>

    enterZone(AVATAR09.wardrobe);

  $('directoryToggle').onclick = () => {

    closeMenus();

    $('directory').hidden = false;

    clear();

    refresh();
  };

  $('lock').onclick = () => {

    closeMenus();

    refresh();

    try {

      canvas.requestPointerLock?.()

        ?.catch(() => {});

    } catch {}
  };

  $('sound').onclick = () => {

    sound = !sound;

    $('sound').textContent =

      sound

        ? 'Sonido activado'

        : 'Sonido desactivado';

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

  $('interact').onclick = interact;

  $('back').onclick = leave;

  // DIRECTORIO

  for (const m of machines) {

    screen(m);

    button(

      $('machines'),

      m.tag + ' ' + m.name,

      () => focus(m)
    );
  }

  for (const z of zones) {

    button(

      $('machines'),

      z.title,

      () => enterZone(z)
    );
  }

  // ==========================================
  // CÁMARA ORBITAL
  // ==========================================

  function orbitEye() {

    const c = orbit.center;

    const d = [

      Math.sin(orbit.yaw) *
        Math.cos(orbit.pitch),

      Math.sin(orbit.pitch),

      Math.cos(orbit.yaw) *
        Math.cos(orbit.pitch)

    ];

    let n = orbit.radius;

    for (const i of [0, 2]) {

      if (Math.abs(d[i]) > 1e-6) {

        n = Math.min(

          n,

          ((d[i] > 0 ? 8.3 : -8.3) - c[i]) /

          d[i]
        );
      }
    }

    n = Math.min(

      n,

      (4.3 - c[1]) / d[1]
    );

    for (const m of machines) {

      const o = inverse(c, m);

      const v = sub(

        inverse(add(c, d), m),

        o
      );

      const t = hitBox(
        o, v, ...bounds(m)
      );

      if (t < n) {

        n = Math.max(.5, t - .3);
      }
    }

    return add(c, mul(d, n));
  }

  // ==========================================
  // RECORRIDO DE SALIDA
  // ==========================================

  function exitPath(start) {

    const N = 57;

    const step = .30;

    const p = i => [

      (i % N - 28) * step,

      1.72,

      (Math.floor(i / N) - 28) * step

    ];

    const parent =
      new Int32Array(N * N).fill(-2);

    const q = [];

    let near = -1;

    let best = Infinity;

    for (let i = 0; i < N * N; i++) {

      const a = p(i);

      const d = Math.hypot(
        ...sub(a, start)
      );

      if (canWalk(a) && d < best) {

        near = i;

        best = d;
      }
    }

    if (near < 0) return null;

    const goal = 54 * N + 28;

    parent[near] = -1;

    q.push(near);

    for (

      let k = 0;

      k < q.length && parent[goal] === -2;

      k++

    ) {

      const i = q[k];

      const x = i % N;

      const z = Math.floor(i / N);

      for (const [dx, dz] of [

        [1, 0],

        [-1, 0],

        [0, 1],

        [0, -1]

      ]) {

        const X = x + dx;

        const Z = z + dz;

        const j = Z * N + X;

        if (

          X < 0 ||

          X >= N ||

          Z < 0 ||

          Z >= N ||

          parent[j] !== -2 ||

          !canWalk(p(j)) ||

          !canWalk(
            mul(add(p(i), p(j)), .5)
          )

        ) continue;

        parent[j] = i;

        q.push(j);
      }
    }

    if (parent[goal] === -2) return null;

    const path = [];

    for (

      let i = goal;

      i >= 0;

      i = parent[i]

    ) {

      path.push(p(i));
    }

    path.reverse();

    path.push([0, 1.72, 8.9]);

    return path;
  }

  function beginExit() {

    closeMenus();

    unlock();

    clear();

    panel.hidden = true;

    active = null;

    activity = null;

    mode = 'cinema';

    const path = exitPath(walk.pos);

    cinema = {

      p: path

        ? walk.pos.slice()

        : [0, 1.72, 7.8],

      path: path || [[0, 1.72, 8.9]],

      i: 0,

      door: 0,

      yaw: walk.yaw

    };

    refresh();
  }

  // ==========================================
  // PANTALLA INTERNA 101
  // ==========================================

  function open101() {

    if (page101) return;

    try {

      sessionStorage.setItem(
        'game101.101',
        '1'
      );

    } catch {}

    const a = document.createElement('div');

    a.style.cssText =

      'position:fixed;inset:0;' +

      'z-index:2147483000;' +

      'background:#030408';

    const f = document.createElement('iframe');

    f.title = 'GAME 101';

    f.src = './101.html';

    f.style.cssText =

      'width:100%;height:100%;border:0';

    const b = button(

      a,

      'Regresar al salón',

      () => location.reload()
    );

    b.style.cssText =

      'position:absolute;bottom:15px;right:15px';

    a.prepend(f);

    window.addEventListener('message', e => {

      if (

        e.origin === location.origin &&

        e.source === f.contentWindow &&

        e.data === '101:return'

      ) {

        location.reload();
      }

      if (

        e.origin === location.origin &&

        e.source === f.contentWindow &&

        e.data === '101:ready'

      ) {

        b.hidden = true;
      }
    });

    document.body.append(a);

    page101 = a;
  }

  // CINEMÁTICA

  function cinematic(dt) {

    const c = cinema;

    const q = c.path[c.i];

    if (q) {

      const d = sub(q, c.p);

      const dist = Math.hypot(...d);

      if (dist < .055) {

        c.i++;

      } else {

        const v = norm(d);

        c.p = add(

          c.p,

          mul(v, Math.min(dist, dt * 3.7))
        );

        const y = Math.atan2(
          v[0],
          -v[2]
        );

        c.yaw += Math.atan2(

          Math.sin(y - c.yaw),

          Math.cos(y - c.yaw)

        ) * (1 - Math.exp(-dt * 7));
      }

    } else {

      open101();
    }

    if (

      c.p[2] > 6.8 &&

      Math.abs(c.p[0]) < 1.6

    ) {

      c.door = Math.min(
        1,
        c.door + dt * 1.6
      );
    }

    secret.fade.style.opacity = String(

      clamp(
        (c.p[2] - 8) / .72,
        0, 1
      )
    );

    return [

      c.p.slice(),

      add(c.p, [

        Math.sin(c.yaw),

        0,

        -Math.cos(c.yaw)

      ])

    ];
  }

  // ==========================================
  // GEOMETRÍAS DINÁMICAS
  // ==========================================

  function mesh(old, g, detach = false) {

    if (!old) {

      const m = R.mesh(g);

      if (detach) R.meshes.pop();

      return m;
    }

    if (R.gl) {

      const gl = R.gl;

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

      const m = R.mesh(g);

      R.meshes.pop();

      old.triangles = m.triangles;
    }

    return old;
  }

  // ==========================================
  // BUCLE PRINCIPAL
  // ==========================================

  function animate(t) {

    if (page101) return;

    // PAUSAR EL SALÓN AL ENTRAR EN EL CLUB

    if (CLUB10.isOpen()) {

      frameLast = 0;

      PROGRESS10.tick(0, false);

      requestAnimationFrame(animate);

      return;
    }

    const elapsed = frameLast

      ? Math.min(
          2,
          (t - frameLast) / 1000
        )

      : .016;

    const dt = Math.min(.08, elapsed);

    frameLast = t;

    // EXPERIENCIA

    PROGRESS10.tick(

      elapsed,

      activity?.kind === 'seat' &&

      mode === 'zone'
    );

    PROGRESS10.hud.hidden =

      mode === 'cinema' ||

      !!playing && !cabinet;

    ROOM08.money.hidden =

      mode === 'cinema' ||

      !!playing && !cabinet;

    const k = new Set([

      ...keys,

      ...held.values(),

      ...pulse

    ]);

    pulse.clear();

    // FUTUROS VIDEOJUEGOS

    if (playing) {

      const s = spec();

      s.update(
        playing,
        dt,
        k,
        beep
      );

      s.draw(
        play.getContext('2d'),
        playing
      );

      if (playing.end && !rewarded) {

        rewarded = true;

        PROGRESS10.add(
          50,
          'partida completada'
        );
      }

      if (!cabinet) {

        requestAnimationFrame(animate);

        return;
      }

      active.screen.canvas

        .getContext('2d')

        .drawImage(play, 0, 0);

      R.update(active.screen);
    }

    secret.step(dt);

    let dest;

    let look;

    let desired = 1.23;

    third = false;

    // ========================================
    // CINEMÁTICA
    // ========================================

    if (mode === 'cinema') {

      [dest, look] = cinematic(dt);

    // CÁMARA ORBITAL

    } else if (mode === 'orbit') {

      dest = orbitEye();

      look = orbit.center;

      desired = 1.35;

    // ========================================
    // MOVIMIENTO DEL JUGADOR
    // ========================================

    } else if (mode === 'walk') {

      const f = [

        Math.sin(walk.yaw),

        0,

        -Math.cos(walk.yaw)

      ];

      const r = [

        Math.cos(walk.yaw),

        0,

        Math.sin(walk.yaw)

      ];

      let a =

        +(k.has('w') || k.has('arrowup')) -

        +(k.has('s') || k.has('arrowdown')) -

        joy[1];

      let b =

        +(k.has('d') || k.has('arrowright')) -

        +(k.has('a') || k.has('arrowleft')) +

        joy[0];

      if (menus()) {

        a = b = 0;

        velocity = [0, 0, 0];
      }

      const v = add(

        mul(f, a),

        mul(r, b)
      );

      velocity = mix(

        velocity,

        mul(

          norm(v),

          Math.min(
            1,
            Math.hypot(...v)
          ) *

          (k.has('shift') ? 4.8 : 2.8)
        ),

        1 - Math.exp(-dt * 12)
      );

      const old = walk.pos.slice();

      for (const i of [0, 2]) {

        const p = walk.pos.slice();

        p[i] += velocity[i] * dt;

        if (

          canWalk(p) &&

          crowd.allowsMove(walk.pos, p)

        ) {

          walk.pos = p;

        } else {

          velocity[i] = 0;
        }
      }

      const dist = Math.hypot(

        ...sub(walk.pos, old)
      );

      stride += dist * 7.2;

      dest = add(walk.pos, [

        0,

        $('comfort').checked

          ? 0

          : Math.sin(stride) *
            Math.min(.025, dist * .5),

        0

      ]);

      look = add(dest, [

        f[0] * Math.cos(walk.pitch),

        Math.sin(walk.pitch),

        f[2] * Math.cos(walk.pitch)

      ]);

      // TERCERA PERSONA

      if (

        perspective === 'third' &&

        !secret.isHeld()

      ) {

        const c = AVATAR09.camera(

          walk,

          machines,

          furniture
        );

        dest = c.eye;

        look = c.target;

        third = c.third;
      }

    // ========================================
    // ZONAS INTERACTIVAS
    // ========================================

    } else if (activity) {

      // INVENTARIO

      if (activity.kind === 'wardrobe') {

        const c = AVATAR09.camera(

          {

            ...walk,

            yaw: walk.yaw + Math.PI,

            pitch: 0

          },

          machines,

          furniture
        );

        const a = c.third

          ? c

          : AVATAR09.camera(

              walk,

              machines,

              furniture
            );

        dest = a.eye;

        look = a.third

          ? [
              walk.pos[0],
              1.05,
              walk.pos[2]
            ]

          : a.target;

        third = a.third;

        desired = 1.02;

      // SOFÁS

      } else if (activity.kind === 'seat') {

        dest = transform(

          [0, 1.12, .32],

          activity
        );

        look = transform(

          [

            Math.sin(seatYaw) * 3,

            1.36,

            Math.cos(seatYaw) * 3

          ],

          activity
        );

      // TIENDAS

      } else if ([

        'vending',

        'shop'

      ].includes(activity.kind)) {

        dest = transform(

          [0, 1.48, 3.2],

          activity
        );

        look = transform(

          [0, 1.40, .55],

          activity
        );

        desired = 1.15;

      // FUTBOLÍN Y BILLAR

      } else {

        dest = transform(

          [0, 2.4, 2.6],

          activity
        );

        look = transform(

          [0, 1.1, 0],

          activity
        );

        desired = .99;
      }

    // ========================================
    // RECREATIVAS Y SIMULADORES
    // ========================================

    } else if (active) {

      dest = transform(

        active.kind

          ? [0, 1.45, .86]

          : [

              0,

              2.07,

              innerWidth / innerHeight < .85

                ? 3.7

                : 2.8

            ],

        active
      );

      look = transform(

        active.kind

          ? [0, 1.7, -.7]

          : [0, 1.96, .5],

        active
      );

      desired = 1.10;
    }

    // ========================================
    // TRANSICIONES DE CÁMARA
    // ========================================

    const s = 1 - Math.exp(-dt * 7);

    const instant = [

      'walk',

      'cinema'

    ].includes(mode);

    eye = instant

      ? dest.slice()

      : mix(eye, dest, s);

    target = instant

      ? look.slice()

      : mix(target, look, s);

    if (mode !== 'cinema') {

      eye[0] = clamp(
        eye[0],
        -8.35, 8.35
      );

      eye[2] = clamp(
        eye[2],
        -8.35, 8.35
      );

      eye[1] = clamp(
        eye[1],
        1.05, 4.3
      );
    }

    fov += s * (desired - fov);

    // ========================================
    // FÍSICAS Y ANIMACIONES
    // ========================================

    drinkTime = Math.max(
      0,
      drinkTime - dt
    );

    LIFE.physics(dt);

    crowdClock += elapsed;

    tableClock += dt;

    avatarClock += dt;

    // VISITANTES

    if (

      !crowdMesh ||

      crowdClock > (R.gl ? .09 : .25)

    ) {

      const a = new Geometry();

      crowd.update(

        a,

        crowdClock,

        walk.pos,

        activity?.kind === 'seat'

          ? activity.id

          : null
      );

      crowdClock = 0;

      crowdMesh = mesh(
        crowdMesh,
        a
      );
    }

    // FUTBOLÍN Y BILLAR

    if (

      !tableMesh ||

      tableClock > (R.gl ? .055 : .15)

    ) {

      const a = new Geometry();

      LIFE.tables(a);

      tableClock = 0;

      tableMesh = mesh(
        tableMesh,
        a
      );
    }

    // EXPENDEDORA Y PUERTAS

    ROOM08.updateVisuals(R);

    secret.draw(

      dt,

      exploring(),

      mode === 'cinema'

        ? cinema.door

        : crowd.door()
    );

    const ready =

      exploring() && !!aimed();

    $('cross').classList.toggle(
      'ready',
      ready
    );

    $('interact').disabled = !ready;

    ROOM08.drinkButton.hidden =

      !exploring() ||

      secret.isHeld() ||

      !ROOM08.getDrink() ||

      drinkTime > 0;

    // TRAYECTORIA

    if (aiming && !exploring()) {

      cancelAim();
    }

    ROOM08.trajectory(

      aiming

        ? secret.predict(
            eye,
            direction()
          )

        : null,

      eye,

      target,

      fov,

      canvas
    );

    // ========================================
    // AVATAR Y MANOS TRIDIMENSIONALES
    // ========================================

    if (

      R.gl ||

      avatarClock > .04 ||

      !avatarMesh

    ) {

      const a = new Geometry();

      const v = R.gl

        ? new Geometry()

        : a;

      if (

        mode === 'walk' ||

        ['seat', 'wardrobe'].includes(
          activity?.kind
        )

      ) {

        AVATAR09.drawPlayer(

          a,

          walk,

          eye,

          target,

          fov,

          canvas.clientWidth /
            Math.max(1, canvas.clientHeight),

          {

            third,

            seated: activity?.kind === 'seat',

            phase: stride,

            movement: Math.min(

              1,

              Math.hypot(...velocity) / 2.8
            ),

            item: secret.isHeld()

              ? 'paper'

              : ROOM08.getDrink() || drinkTime > 0

                ? 'drink'

                : null,

            aim: aiming,

            drinking: drinkTime > 0,

            sip: 1 - drinkTime / 2.2,

            drinkColor: drinkTime

              ? sipColor

              : ROOM08.getDrink()?.color

          },

          v
        );
      }

      avatarMesh = mesh(
        avatarMesh,
        a
      );

      if (R.gl) {

        viewMesh = mesh(

          viewMesh,

          v,

          true
        );
      }

      avatarClock = 0;
    }

    // RENDERIZADO FINAL

    if (!page101) {

      R.draw(
        eye,
        target,
        fov
      );

      AVATAR09.drawViewmodel(
        R,
        viewMesh
      );

      requestAnimationFrame(animate);
    }
  }

  // ==========================================
  // INICIAR GAME 101
  // ==========================================

  refresh();

  requestAnimationFrame(animate);

  // FUNCIONAMIENTO OFFLINE

  if (

    'serviceWorker' in navigator &&

    location.protocol !== 'file:'

  ) {

    navigator.serviceWorker

      .register('./sw.js')

      .catch(console.warn);
  }

})();
