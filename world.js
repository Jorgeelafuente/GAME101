/* ==========================================
   GAME 101 V0.9 - PLAYER IDENTITY
   Control general del salón recreativo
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

  // MOTOR GRÁFICO

  try {

    R = new E.Renderer(canvas);

  } catch {

    const c = canvas.cloneNode();

    canvas.replaceWith(c);
    canvas = c;

    try {

      R = new E.SoftwareRenderer(canvas);

    } catch {

      $('error').hidden = false;
      return;
    }
  }

  const upgraded = ROOM08.upgradeRenderer(R);

  $('quality').textContent = (

    upgraded
      ? 'WEBGL HD'
      : R.gl
        ? 'WEBGL'
        : 'CANVAS'

  ) + ' / V0.9';

  try {

    sessionStorage.removeItem('game101.101');
    sessionStorage.removeItem('game101.secret.open');

  } catch {}

  // CONFIGURACIÓN DE CONTROLES

  const colors = [
    '#50f5e5',
    '#ff638f',
    '#ffcf69',
    '#ac87ff'
  ];

  const K = [
    ['a', 'd', 'w', 's'],
    ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'],
    ['j', 'l', 'i', 'k'],
    ['f', 'h', 't', 'g']
  ];

  // ==========================================
  // ESTACIONES RECREATIVAS
  // ==========================================

  const machines = [

    ['SOLO', '1P', '#38e8e3',
      -4.7, -6.3, 0, 1.75],

    ['DUO', '2P', '#69ed9a',
      0, -6.3, 0, 2.05],

    ['TRIO', '3P', '#ffce66',
      4.7, -6.3, 0, 2.3],

    ['PARTY', '4P', '#b08aff',
      -7.9, -.2, Math.PI / 2, 2.5],

    ['BATTLE', 'VS', '#ff639b',
      7.9, -.2, -Math.PI / 2, 2],

    ['CAR CLUB', 'CAR', '#ff935e',
      -7.3, -3.6, Math.PI / 2, 1.85, 'car'],

    ['MOTO CLUB', 'MOTO', '#61d8fc',
      7.3, -3.6, -Math.PI / 2, 1.85, 'bike']

  ].map(([name, tag, c, x, z, rot, w, kind]) => ({

    name, tag, c, x, z, rot, w, kind,

    index: 0,

    games: GAME101.forStation(
      kind ? tag : name
    )

  }));

  // ==========================================
  // CONSTRUIR ESCENARIO
  // ==========================================

  const furniture = [];
  const geo = new Geometry();

  const texture = (...args) => {

    if (args[7] === 'GAME 101 / FREE PLAY') {

      args[7] = 'GAME 101 / 1 € POR PARTIDA';
    }

    return ROOM07.texture(R, ...args);
  };

  LIFE.build(
    geo, texture, machines, furniture
  );

  ROOM07.decorate(
    geo, machines, furniture, texture
  );

  ROOM08.decorate(
    geo, machines, furniture, texture, R
  );

  // Nueva tienda de accesorios.

  AVATAR09.decorate(
    geo, furniture, texture
  );

  R.mesh(geo);

  // ==========================================
  // ESTADO DEL JUGADOR
  // ==========================================

  let perspective = 'first';
  let thirdRender = false;

  let avatarMesh = null;
  let viewMesh = null;
  let avatarClock = 1;
  let sipColor = '#e04c52';

  let mode = 'walk';
  let returnMode = 'walk';

  let active = null;
  let activity = null;
  let playing = null;

  let menuOpen = false;
  let dirOpen = false;

  let sound = false;
  let audio = null;
  let cabinet = false;

  // Primera persona.

  let walk = {
    pos: [0, 1.72, 6.6],
    yaw: 0,
    pitch: 0
  };

  // Cámara orbital.

  let orbit = {
    yaw: 0,
    pitch: .25,
    radius: 8.7,
    center: [0, 1.75, -.7]
  };

  let eye = walk.pos.slice();
  let target = [0, 1.72, 5.6];
  let fov = 1.23;

  // Movimiento.

  let velocity = [0, 0, 0];
  let joy = [0, 0];
  let joyId = null;
  let stride = 0;
  let steps = 0;

  let keyboard = new Set();
  let held = new Map();
  let pulse = new Set();
  let pointers = new Map();
  let gesture = null;

  // Animaciones.

  let last = 0;
  let crowdClock = 0;
  let tableClock = 0;
  let crowdMesh = null;
  let tableMesh = null;
  let drinkTime = 0;
  let seatYaw = 0;

  let cinema = null;
  let page101 = null;

  let aiming = false;
  let aimPointer = null;
  let aimSource = null;
  let aimClock = 1;
  let aimPoints = null;

  // Módulos del salón.

  const secret = ROOM07.create(
    R, machines, furniture, beginExit
  );

  const crowd09 = AVATAR09.createCrowd(
    canWalk
  );

  const spec = () => active

    ? GAME101.get(
        active.games[active.index]
      )

    : null;

  const free = () =>

    !active &&
    !activity &&
    mode !== 'cinema' &&
    !playing;

  const exploring = () =>

    free() &&
    mode === 'walk' &&
    !menuOpen &&
    !dirOpen;

  const viewDir = () =>
    norm(sub(target, eye));

  // Pantalla de videojuegos futuros.

  const stage = $('stage');
  const play = $('playScreen');

  const overlay = document.createElement('div');

  overlay.id = 'touchZones';
  overlay.hidden = true;

  stage.append(overlay);

  // ==========================================
  // AUDIO
  // ==========================================

  function beep(freq = 450) {

    if (!sound) return;

    try {

      audio ??= new AudioContext();

      audio.resume();

      const o = audio.createOscillator();
      const g = audio.createGain();

      o.type = 'triangle';
      o.frequency.value = freq;

      g.gain.setValueAtTime(
        .035, audio.currentTime
      );

      g.gain.exponentialRampToValueAtTime(
        .001, audio.currentTime + .09
      );

      o.connect(g);
      g.connect(audio.destination);

      o.start();
      o.stop(audio.currentTime + .1);

    } catch {}
  }

  function footstep() {

    if (
      !sound ||
      !audio ||
      audio.state !== 'running'
    ) return;

    const len = Math.floor(
      audio.sampleRate * .065
    );

    const b = audio.createBuffer(
      1, len, audio.sampleRate
    );

    const d = b.getChannelData(0);

    for (let i = 0; i < len; i++) {

      d[i] =

        (Math.random() * 2 - 1) *

        (1 - i / len) ** 2;
    }

    const n = audio.createBufferSource();
    const f = audio.createBiquadFilter();
    const g = audio.createGain();

    n.buffer = b;

    f.type = 'lowpass';
    f.frequency.value = 420;

    g.gain.value = .08;

    n.connect(f);
    f.connect(g);
    g.connect(audio.destination);

    n.start();
  }

  // ==========================================
  // GESTIÓN DE CONTROLES
  // ==========================================

  function clearKeys() {

    cancelAim();

    keyboard.clear();
    held.clear();
    pulse.clear();
    pointers.clear();

    gesture = null;

    velocity = [0, 0, 0];

    joy = [0, 0];
    joyId = null;

    $('stick').style.transform =
      'translate(-50%, -50%)';

    document.querySelectorAll('.pressed')

      .forEach(b =>
        b.classList.remove('pressed')
      );
  }

  const keys = () => new Set([

    ...keyboard,

    ...Array.from(
      held.values(), v => v.key
    ),

    ...pulse

  ]);

  function unlock() {

    if (document.pointerLockElement === canvas) {

      document.exitPointerLock?.();
    }
  }

  function closeMenus() {

    menuOpen = false;
    dirOpen = false;
  }

  // ==========================================
  // PANTALLAS DE LAS MÁQUINAS
  // ==========================================

  function text(c, s, x, y, n, col = '#fff') {

    c.font = `800 ${n}px system-ui`;

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = col;

    c.fillText(s, x, y);
  }

  function screen(m) {

    const c = m.screen.canvas.getContext('2d');

    const bg = c.createLinearGradient(
      0, 0, 640, 360
    );

    bg.addColorStop(0, '#152438');
    bg.addColorStop(1, '#080e17');

    c.fillStyle = bg;
    c.fillRect(0, 0, 640, 360);

    c.fillStyle = m.c;
    c.fillRect(0, 0, 640, 7);

    text(c, m.name, 320, 36, 26, m.c);

    // Máquina sin videojuegos.

    if (!m.games.length) {

      c.strokeStyle = m.c;
      c.lineWidth = 2;

      c.strokeRect(278, 84, 84, 53);
      c.strokeRect(305, 137, 30, 7);

      text(
        c, 'SIN JUEGOS INSTALADOS',
        320, 192, 27
      );

      text(
        c, 'Próximamente',
        320, 237, 19, '#9fb5cb'
      );

      text(
        c, 'GAME 101  /  1 € POR PARTIDA',
        320, 327, 15, m.c
      );

    } else {

      const start = clamp(

        m.index - 2,

        0,

        Math.max(0, m.games.length - 5)
      );

      m.games.slice(start, start + 5)

        .forEach((id, j) => {

          const selected =
            start + j === m.index;

          c.fillStyle = selected

            ? '#34556b'
            : '#15283d';

          c.fillRect(
            25, 60 + j * 51, 590, 46
          );

          text(

            c,

            (selected ? '▶ ' : '') +
              GAME101.get(id).title,

            320,

            83 + j * 51,

            23,

            selected ? m.c : '#d4e4ee'
          );
        });

      text(

        c,

        `${m.index + 1} / ${m.games.length}    ◀ SELECT ▶    1 € / PARTIDA`,

        320, 334, 18, m.c
      );
    }

    R.update(m.screen);
  }

  // ==========================================
  // INTERFAZ CONTEXTUAL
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

    <button id="zoneExit" hidden>
      ↩
    </button>

  `;

  document.body.append(panel);

  // Elementos de compatibilidad visual.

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

  const hands = document.createElement('div');

  hands.id = 'walkHands';
  hands.hidden = true;
  hands.innerHTML = '<i></i><i></i>';

  document.body.append(hands);

  function button(parent, label, fn) {

    const b = document.createElement('button');

    b.type = 'button';
    b.textContent = label;
    b.onclick = fn;

    parent.append(b);

    return b;
  }

  function slider(
    parent, label, min, max, value, fn
  ) {

    const l = document.createElement('label');
    const a = document.createElement('input');

    l.textContent = label;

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
  // ACTUALIZAR INTERFAZ
  // ==========================================

  function refresh() {

    const f = free();
    const explore = exploring();

    $('settings').hidden = !menuOpen;

    $('menuToggle').hidden =
      mode === 'cinema';

    $('menuToggle').setAttribute(

      'aria-expanded',

      String(menuOpen)
    );

    $('directory').hidden =
      !f || !dirOpen;

    $('cabUI').hidden =
      !active || !!playing || !spec();

    $('cross').hidden = !explore;

    $('walkControls').hidden = !explore;

    hands.hidden =
      !explore || secret.isHeld();

    $('back').hidden =
      f || mode === 'cinema';

    $('view').disabled = !f;

    $('view').textContent =

      'Cámara: ' +

      (

        mode === 'orbit'

          ? 'Orbital'

          : perspective === 'third'

            ? 'Tercera persona'

            : 'Primera persona'

      ) + ' (V)';

    $('inventory09').disabled = !f;

    $('directoryToggle').disabled = !f;

    $('lock').disabled =

      !f ||
      mode !== 'walk' ||
      !canvas.requestPointerLock;

    $('prev').disabled =
      $('next').disabled =
        !active || active.games.length < 2;

    $('start').disabled = !spec();

    $('start').title = 'Jugar · 1 €';

    $('start').setAttribute(

      'aria-label',

      'Iniciar juego por 1 euro virtual'
    );

    document.body.classList.toggle(

      'cinematic',

      mode === 'cinema'
    );
  }

  // ==========================================
  // ACCESO A LAS ZONAS INTERACTIVAS
  // ==========================================

  function enterZone(z) {

    if (!free()) return;

    closeMenus();
    unlock();
    clearKeys();

    hand.hidden = true;
    drinkTime = 0;

    returnMode = mode;

    activity = z;
    mode = 'zone';

    seatYaw = 0;

    panel.hidden = false;

    $('zoneTitle').textContent = z.title;

    const a = $('zoneActions');

    a.replaceChildren();

    a.classList.remove(
      'vendor08', 'outfit09'
    );

    // Sofás.

    if (z.kind === 'seat') {

      button(a, 'Beber', drink);

    // REFRESH.

    } else if (z.kind === 'vending') {

      ROOM08.vendorUI(a, beep);

    // Tienda y guardarropa.

    } else if (

      z.kind === 'shop' ||

      z.kind === 'wardrobe'

    ) {

      AVATAR09.ui(

        a,

        z.kind === 'shop',

        beep
      );

    // Futbolín libre.

    } else if (z.kind === 'football') {

      const select = document.createElement('select');

      select.id = 'rodSelect';

      for (let i = 0; i < 6; i++) {

        select.add(

          new Option('Barra ' + (i + 1), i)
        );
      }

      a.append(select);

      const x = slider(

        a, 'Desplazar', -.18, .18, 0,

        v => LIFE.setRod(

          +select.value,

          v,

          LIFE.getRod(+select.value).angle
        )
      );

      const y = slider(

        a, 'Girar', -3.14, 3.14, 0,

        v => LIFE.setRod(

          +select.value,

          LIFE.getRod(+select.value).slide,

          v
        )
      );

      x.id = 'rodSlide';
      y.id = 'rodAngle';

      select.onchange = () => {

        const r = LIFE.getRod(
          +select.value
        );

        x.value = r.slide;

        y.value = clamp(
          r.angle, -3.14, 3.14
        );
      };

      select.onchange();

      button(a, 'Girar rápido', () => {

        const i = +select.value;
        const r = LIFE.getRod(i);

        LIFE.setRod(

          i,

          r.slide,

          r.angle + Math.PI
        );

        select.onchange();
      });

    // Billar libre.

    } else {

      let angle = 0;

      slider(

        a, 'Dirección', -3.14, 3.14, 0,

        v => angle = v
      );

      button(

        a, 'Golpear',

        () => LIFE.strike(angle)
      );
    }

    refresh();
  }

  // ==========================================
  // CONSUMIR BEBIDA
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
        'Compra una bebida en la expendedora'
      );

      return;
    }

    const can = hand.querySelector('.can');

    can.textContent = '101 ' + d.label;

    can.style.background =

      `linear-gradient(
        90deg,
        #0007,
        transparent 35%,
        #fff4 50%,
        #0005
      ),${d.color}`;

    sipColor = d.color;

    drinkTime = 2.2;

    hand.hidden = false;

    hand.classList.remove('sip');

    void hand.offsetWidth;

    hand.classList.add('sip');

    beep(260);
  }

  ROOM08.drinkButton.onclick = drink;

  function exitZone() {

    if (!activity) return;

    activity = null;

    panel.hidden = true;
    hand.hidden = true;

    drinkTime = 0;

    mode = returnMode;

    clearKeys();

    refresh();
  }

  $('zoneExit').onclick = exitZone;

  // ==========================================
  // ENTRAR Y SALIR DE MÁQUINAS
  // ==========================================

  function focus(m) {

    if (!m || !free()) return;

    hand.hidden = true;
    drinkTime = 0;

    closeMenus();
    unlock();
    clearKeys();

    returnMode = mode;

    active = m;
    mode = 'focus';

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

    const m = active;

    active = null;

    mode = returnMode;

    clearKeys();

    screen(m);

    refresh();
  }

  // ==========================================
  // JOYSTICK ANALÓGICO DEL SALÓN
  // ==========================================

  const joyBox = $('joystick');

  function joystick(e) {

    const r = joyBox.getBoundingClientRect();

    let x =

      (e.clientX - r.left - r.width / 2) /

      (r.width * .34);

    let y =

      (e.clientY - r.top - r.height / 2) /

      (r.height * .34);

    const d = Math.hypot(x, y);

    const s = Math.max(1, d);

    x /= s;
    y /= s;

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

  for (const ev of [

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
  // CONTROLES DE FUTUROS VIDEOJUEGOS
  // ==========================================

  function bindKey(b, key) {

    b.onpointerdown = e => {

      e.preventDefault();

      b.setPointerCapture(e.pointerId);

      held.set(e.pointerId, { key, b });

      pulse.add(key);

      b.classList.add('pressed');
    };

    for (const ev of [

      'pointerup',
      'pointercancel',
      'lostpointercapture'

    ]) {

      b.addEventListener(ev, e => {

        if (held.get(e.pointerId)?.b !== b) {

          return;
        }

        held.delete(e.pointerId);

        if (![...held.values()].some(
          v => v.b === b
        )) {

          b.classList.remove('pressed');
        }
      });
    }
  }

  function makePads() {

    const s = spec();

    const p = $('pads');

    const split = [

      'horizontal',
      'vertical'

    ].includes(s.touch);

    p.replaceChildren();

    p.hidden =
      split || s.touch === 'direct';

    p.style.setProperty(
      '--players', s.players
    );

    overlay.replaceChildren();

    overlay.hidden = !split;

    overlay.className = s.touch;

    for (let i = 0; i < s.players; i++) {

      if (split) {

        const b = document.createElement('div');

        b.className = 'touchPlayer';

        b.style.setProperty('--pc', colors[i]);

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

      } else if (!p.hidden) {

        const b = document.createElement('div');

        b.className = 'playerPad';

        b.style.setProperty('--pc', colors[i]);

        const l = document.createElement('small');

        l.textContent = 'PLAYER ' + (i + 1);

        b.append(l);

        if (s.touch === 'one') {

          const key = button(

            b, 'PULSAR', () => {}

          );

          key.className = 'tapKey';

          bindKey(key, K[i][2]);

        } else {

          const pad = document.createElement('div');

          pad.className = 'pad';

          ['left', 'right', 'up', 'down']

            .forEach((cl, j) => {

              const key = button(

                pad,

                ['◀', '▶', '▲', '▼'][j],

                () => {}

              );

              key.className = cl;

              key.setAttribute(
                'aria-label', cl
              );

              bindKey(key, K[i][j]);
            });

          b.append(pad);
        }

        p.append(b);
      }
    }

    resizeStage();
  }

  function resizeStage() {

    if ($('gameUI').hidden || cabinet) {

      return;
    }

    const r = stage.getBoundingClientRect();

    const w = Math.max(

      1,

      Math.min(r.width, r.height * 16 / 9)
    );

    play.style.width =
      overlay.style.width = w + 'px';

    play.style.height =
      overlay.style.height = w * 9 / 16 + 'px';
  }

  new ResizeObserver(resizeStage)
    .observe(stage);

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
          playing, x * 640, y * 360
        );

        beep(440);
      }

      return;
    }

    if (![

      'horizontal',
      'vertical'

    ].includes(s.touch)) return;

    const i = Math.floor(x * s.players);

    const local = x * s.players - i;

    const key = s.touch === 'horizontal'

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
  // INICIAR FUTUROS JUEGOS
  // ==========================================

  function start() {

    if (!spec()) return;

    // Cobro único de la partida.

    if (!ROOM08.pay()) return;

    let next;

    try {

      next = spec().create();

      if (!next || typeof next !== 'object') {

        throw Error('Estado inválido');
      }

    } catch (e) {

      ROOM08.refund();

      ROOM08.toast(
        'No se pudo iniciar el juego'
      );

      console.error(e);

      return;
    }

    closeMenus();
    unlock();
    clearKeys();

    playing = next;

    $('gameUI').hidden = false;

    setCabinet(false);

    $('gameTitle').textContent =
      spec().title;

    $('restart').textContent =
      'Reiniciar · 1 €';

    $('gameHelp').textContent =
      spec().help;

    $('gameView').hidden =

      spec().touch === 'direct' ||

      matchMedia('(pointer:coarse)').matches ||

      innerWidth < 850;

    makePads();

    spec().draw(
      play.getContext('2d'), playing
    );

    refresh();

    beep(680);
  }

  function stopGame() {

    playing = null;

    setCabinet(false);

    $('gameUI').hidden = true;

    screen(active);

    refresh();
  }

  // ==========================================
  // SELECCIÓN TRIDIMENSIONAL
  // ==========================================

  function bounds(m) {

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

      eye, target, fov,

      canvas, x, y
    );

    if (mode === 'walk' && thirdRender) {

      limit += Math.hypot(
        ...sub(eye, walk.pos)
      );
    }

    let best = null;

    // Estaciones.

    for (const m of machines) {

      const o = inverse(eye, m);

      const v = sub(

        inverse(add(eye, d), m),

        o
      );

      const t = hitBox(

        o, v, ...bounds(m)
      );

      if (t < limit) {

        limit = t;
        best = m;
      }
    }

    // Instalaciones y tiendas.

    for (const z of [

      ...LIFE.zones,

      ROOM08.vending,

      AVATAR09.shop

    ]) {

      const o = inverse(eye, z);

      const v = sub(

        inverse(add(eye, d), z),

        o
      );

      const t = z.kind === 'shop'

        ? hitBox(

            o, v,

            [-.87, 0, -.45],

            [.87, 2.50, .77]
          )

        : z.kind === 'vending'

          ? hitBox(

              o, v,

              [-.79, 0, -.45],

              [.79, 2.55, .70]
            )

          : hitBox(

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

    // Interacciones especiales.

    if (mode === 'walk' && !thirdRender) {

      const q = secret.pick(

        eye, d, limit
      );

      if (q) {

        best = q.o;
        limit = q.t;
      }
    }

    if (!best) return null;

    // Limitar alcance en tercera persona.

    if (

      mode === 'walk' &&

      thirdRender &&

      Math.hypot(

        ...sub(

          add(eye, mul(d, limit)),

          walk.pos
        )

      ) > 4.2

    ) return null;

    // Impedir seleccionar a través de muebles.

    for (const f of furniture) {

      if (

        best.id &&

        Number.isFinite(best.x) &&

        Math.hypot(

          f.x - best.x,

          f.z - best.z

        ) < .1

      ) continue;

      const t = hitBox(

        eye, d,

        [

          f.x - f.w / 2,

          0,

          f.z - f.d / 2

        ],

        [

          f.x + f.w / 2,

          f.h || 1.25,

          f.z + f.d / 2

        ]
      );

      if (t < limit - .08) {

        return null;
      }
    }

    return best;
  }

  function aimed() {

    return pick(

      canvas.clientWidth / 2,

      canvas.clientHeight / 2,

      mode === 'walk' ? 4.2 : Infinity
    );
  }

  function activate(o) {

    if (!o || !free()) return;

    if (secret.interact(o)) {

      beep(360);

      refresh();

      return;
    }

    if (o.id) {

      enterZone(o);

    } else {

      focus(o);
    }
  }

  function interact() {

    if (free() && !menuOpen && !dirOpen) {

      activate(aimed());
    }
  }

  // ==========================================
  // LANZAMIENTO DE PAPEL
  // ==========================================

  function launch() {

    if (

      exploring() &&

      secret.throwBall(eye, viewDir())

    ) {

      beep(180);

      refresh();
    }
  }

  function cancelAim() {

    aiming = false;
    aimPointer = null;
    aimSource = null;
    aimPoints = null;

    secret.launch.classList.remove('aiming');

    ROOM08.trajectory(null);
  }

  function beginAim(source) {

    if (!exploring() || !secret.isHeld()) {

      return false;
    }

    aiming = true;

    aimSource = source;

    aimClock = 1;

    secret.launch.classList.add('aiming');

    return true;
  }

  function finishAim() {

    if (!aiming) return;

    cancelAim();

    launch();
  }

  secret.launch.onpointerdown = e => {

    if (

      e.button !== 0 ||

      aiming ||

      !beginAim('pointer')

    ) return;

    e.preventDefault();

    aimPointer = e.pointerId;

    secret.launch.setPointerCapture(
      e.pointerId
    );
  };

  secret.launch.onpointerup = e => {

    if (aimPointer === e.pointerId) {

      e.preventDefault();

      finishAim();
    }
  };

  for (const ev of [

    'pointercancel',

    'lostpointercapture'

  ]) {

    secret.launch.addEventListener(ev, e => {

      if (aimPointer === e.pointerId) {

        cancelAim();
      }
    });
  }

  secret.launch.onclick = e => {

    if (e.detail === 0 && !aiming) {

      launch();
    }
  };

  // ==========================================
  // BOTONES FÍSICOS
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
  // COLISIONES DEL JUGADOR
  // ==========================================

  function canWalk(p) {

    // Paredes.

    if (

      Math.abs(p[0]) > 8.35 ||

      Math.abs(p[2]) > 8.35

    ) return false;

    // Mobiliario.

    if (furniture.some(f =>

      Math.abs(p[0] - f.x) < f.w / 2 + .24 &&

      Math.abs(p[2] - f.z) < f.d / 2 + .24

    )) return false;

    // Máquinas.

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

  // ==========================================
  // NUEVO SISTEMA DE PERSPECTIVAS
  // ==========================================

  function changeView() {

    if (!free()) return;

    closeMenus();
    unlock();
    clearKeys();

    // Mantener precisión en el lanzamiento.

    if (secret.isHeld()) {

      mode = 'walk';

      perspective = 'first';

      ROOM08.toast(
        'Papel: cámara en primera persona'
      );

    } else if (mode === 'orbit') {

      mode = 'walk';

      perspective = 'first';

    } else if (perspective === 'first') {

      perspective = 'third';

    } else {

      mode = 'orbit';

      perspective = 'first';
    }

    refresh();
  }

  function lookDelta(dx, dy) {

    const s = +$('sensitivity').value;

    walk.yaw += dx * .003 * s;

    walk.pitch = clamp(

      walk.pitch - dy * .003 * s,

      -1.15, 1.15
    );
  }

  // ==========================================
  // RATÓN Y PANTALLA TÁCTIL
  // ==========================================

  canvas.onpointerdown = e => {

    if (mode === 'cinema') return;

    if (document.pointerLockElement === canvas) {

      if (e.button === 0) {

        interact();
      }

      return;
    }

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

      // Selección de barras del futbolín.

      if (activity?.kind === 'football') {

        const d = ray(

          eye, target, fov,

          canvas,

          e.clientX, e.clientY
        );

        const t = (1.34 - eye[1]) / d[1];

        if (t > 0 && Number.isFinite(t)) {

          const q = inverse(

            add(eye, mul(d, t)),

            activity
          );

          const i = Math.round(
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

    if (mode === 'cinema') return;

    const p = pointers.get(e.pointerId);

    if (!p || !gesture) {

      if (

        e.pointerType === 'mouse' &&

        free() &&

        !menuOpen &&

        !dirOpen &&

        document.pointerLockElement !== canvas

      ) {

        canvas.style.cursor =

          pick(

            e.clientX,

            e.clientY,

            mode === 'walk' ? 4.2 : Infinity

          ) ? 'pointer' : 'default';
      }

      return;
    }

    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;

    gesture.total +=

      Math.abs(dx) + Math.abs(dy);

    // Zoom táctil de cámara orbital.

    if (

      pointers.size === 2 &&

      mode === 'orbit'

    ) {

      const q = [...pointers.entries()]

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

      if (mode === 'orbit') {

        orbit.yaw -= dx * .004;

        orbit.pitch = clamp(

          orbit.pitch + dy * .003,

          .13, .37
        );

      } else if (mode === 'walk') {

        lookDelta(dx, dy);

      } else if (

        activity?.kind === 'football' &&

        gesture.rod !== undefined

      ) {

        const i = gesture.rod;

        const r = LIFE.getRod(i);

        LIFE.setRod(

          i,

          r.slide + dx * .004,

          r.angle - dy * .04
        );

        $('rodSelect').onchange();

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

  function release(e, click) {

    if (!pointers.has(e.pointerId)) {

      return;
    }

    const valid =

      click &&

      pointers.size === 1 &&

      gesture &&

      !gesture.pinch &&

      gesture.total < 9;

    pointers.delete(e.pointerId);

    if (!pointers.size) {

      gesture = null;
    }

    if (

      valid &&

      !activity &&

      mode !== 'cinema'

    ) {

      if (active && !playing) {

        physical(e.clientX, e.clientY);

      } else if (!active) {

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

  canvas.onpointerup = e =>
    release(e, true);

  canvas.onpointercancel = e =>
    release(e, false);

  canvas.addEventListener(

    'lostpointercapture',

    e => release(e, false)
  );

  canvas.addEventListener('wheel', e => {

    e.preventDefault();

    if (mode === 'orbit') {

      orbit.radius = clamp(

        orbit.radius + e.deltaY * .008,

        5.8, 9.3
      );
    }

  }, { passive: false });

  // Captura del ratón.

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

    () => {

      clearKeys();

      $('lock').textContent =

        document.pointerLockElement === canvas

          ? 'Soltar ratón'

          : 'Capturar ratón';
    }
  );

  // ==========================================
  // TECLADO
  // ==========================================

  window.addEventListener('keydown', e => {

    if (mode === 'cinema') {

      e.preventDefault();

      return;
    }

    if (

      e.ctrlKey ||

      e.altKey ||

      e.metaKey ||

      e.key === 'Tab' ||

      ['INPUT', 'SELECT'].includes(
        e.target.tagName
      )

    ) return;

    // Mantener Espacio para apuntar.

    if (

      e.key === ' ' &&

      exploring() &&

      secret.isHeld()

    ) {

      e.preventDefault();

      if (!e.repeat && !aiming) {

        beginAim('keyboard');
      }

      return;
    }

    if (

      e.target.tagName === 'BUTTON' &&

      ['Enter', ' '].includes(e.key)

    ) return;

    const k = e.key.toLowerCase();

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

        clearKeys();

        refresh();
      }

    } else if (

      k === 'enter' &&

      active &&

      (!playing || playing.end)

    ) {

      start();

    } else if (k === 'v' && !active) {

      changeView();

    } else if (k === 'e' && !active) {

      interact();

    } else if (

      active && !playing && k === 'arrowleft'

    ) {

      navigate(-1);

    } else if (

      active && !playing && k === 'arrowright'

    ) {

      navigate(1);
    }
  });

  window.addEventListener('keyup', e => {

    keyboard.delete(
      e.key.toLowerCase()
    );

    if (

      e.key === ' ' &&

      aimSource === 'keyboard'

    ) {

      e.preventDefault();

      finishAim();
    }
  });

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

  for (const m of machines) {

    screen(m);

    const b = button(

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

  const zTitle = document.createElement('small');

  zTitle.textContent = 'ZONAS INTERACTIVAS';

  $('machines').append(zTitle);

  for (const z of [

    ...LIFE.zones,

    ROOM08.vending,

    AVATAR09.shop

  ]) {

    button(

      $('machines'),

      z.title,

      () => enterZone(z)

    ).className = 'machine';
  }

  // ==========================================
  // MENÚ DE OPCIONES
  // ==========================================

  $('menuToggle').onclick = () => {

    if (mode === 'cinema') return;

    unlock();

    clearKeys();

    dirOpen = false;

    menuOpen = !menuOpen;

    refresh();
  };

  $('view').onclick = changeView;

  // Nuevo inventario.

  $('inventory09').onclick = () =>

    enterZone(AVATAR09.wardrobe);

  $('lock').onclick = () => {

    if (!free() || mode !== 'walk') {

      return;
    }

    closeMenus();

    refresh();

    try {

      canvas.requestPointerLock?.()

        ?.catch(() => {});

    } catch {}
  };

  $('directoryToggle').onclick = () => {

    if (free()) {

      menuOpen = false;

      dirOpen = true;

      clearKeys();

      refresh();
    }
  };

  $('comfort').onchange = () =>

    document.body.classList.toggle(

      'no-bob',

      $('comfort').checked
    );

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
  // CÁMARA ORBITAL
  // ==========================================

  function orbitEye() {

    const {

      center: c,

      yaw: a,

      pitch: p

    } = orbit;

    let r = orbit.radius;

    const d = [

      Math.sin(a) * Math.cos(p),

      Math.sin(p),

      Math.cos(a) * Math.cos(p)

    ];

    for (const i of [0, 2]) {

      if (Math.abs(d[i]) > 1e-6) {

        r = Math.min(

          r,

          ((d[i] > 0 ? 8.35 : -8.35) - c[i]) /

          d[i]
        );
      }
    }

    r = Math.min(

      r,

      (4.30 - c[1]) / d[1]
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

      if (t < r) {

        r = Math.max(.5, t - .3);
      }
    }

    for (const f of furniture) {

      const t = hitBox(

        c, d,

        [

          f.x - f.w / 2 - .1,

          0,

          f.z - f.d / 2 - .1

        ],

        [

          f.x + f.w / 2 + .1,

          f.h || 1.55,

          f.z + f.d / 2 + .1

        ]
      );

      if (t < r) {

        r = Math.max(.5, t - .3);
      }
    }

    return add(c, mul(d, r));
  }

  // ==========================================
  // CINEMÁTICA DEL SALÓN
  // ==========================================

  function exitPath(start) {

    const step = .30;

    const N = 57;

    const toP = (x, z) => [

      (x - 28) * step,

      1.72,

      (z - 28) * step

    ];

    const index = (x, z) => z * N + x;

    const valid = (x, z) =>

      x >= 0 && x < N &&

      z >= 0 && z < N;

    const goal = [28, 54];

    const goalId = index(...goal);

    const parent = new Int32Array(N * N);

    parent.fill(-2);

    const queue = [];

    const sx = clamp(

      Math.round(start[0] / step) + 28,

      0, N - 1
    );

    const sz = clamp(

      Math.round(start[2] / step) + 28,

      0, N - 1
    );

    const clear = (a, b) => {

      const d = sub(b, a);

      const n = Math.max(

        1,

        Math.ceil(Math.hypot(...d) / .10)
      );

      for (let i = 0; i <= n; i++) {

        if (!canWalk(

          add(a, mul(d, i / n))

        )) return false;
      }

      return true;
    };

    // Encontrar punto de inicio accesible.

    for (let r = 0; r <= 3 && !queue.length; r++) {

      for (let x = sx - r; x <= sx + r; x++) {

        for (let z = sz - r; z <= sz + r; z++) {

          if (

            valid(x, z) &&

            clear(start, toP(x, z))

          ) {

            const id = index(x, z);

            parent[id] = -1;

            queue.push(id);
          }
        }
      }
    }

    // Encontrar recorrido.

    for (

      let i = 0;

      i < queue.length && parent[goalId] === -2;

      i++

    ) {

      const id = queue[i];

      const x = id % N;

      const z = Math.floor(id / N);

      for (const [dx, dz] of [

        [1, 0],

        [-1, 0],

        [0, 1],

        [0, -1]

      ]) {

        const X = x + dx;

        const Z = z + dz;

        if (!valid(X, Z)) continue;

        const q = index(X, Z);

        if (

          parent[q] !== -2 ||

          !clear(toP(x, z), toP(X, Z))

        ) continue;

        parent[q] = id;

        queue.push(q);
      }
    }

    if (parent[goalId] === -2) {

      return null;
    }

    const path = [];

    for (

      let i = goalId;

      i >= 0;

      i = parent[i]

    ) {

      path.push(

        toP(i % N, Math.floor(i / N))
      );
    }

    path.reverse();

    const smooth = [];

    let p = start;

    for (let i = 0; i < path.length;) {

      let j = path.length - 1;

      while (j > i && !clear(p, path[j])) {

        j--;
      }

      smooth.push(path[j]);

      p = path[j];

      i = j + 1;
    }

    smooth.push([0, 1.72, 8.9]);

    return smooth;
  }

  function beginExit() {

    closeMenus();

    unlock();

    clearKeys();

    panel.hidden = true;

    hand.hidden = true;

    drinkTime = 0;

    if (playing) stopGame();

    active = null;

    activity = null;

    mode = 'cinema';

    const start = walk.pos.slice();

    const path = exitPath(start);

    cinema = {

      p: path

        ? start

        : [0, 1.72, 7.8],

      path: path || [[0, 1.72, 8.9]],

      i: 0,

      door: 0,

      yaw: walk.yaw

    };

    refresh();
  }

  function cinematic(dt) {

    const c = cinema;

    let q = c.path[c.i];

    if (q) {

      let d = sub(q, c.p);

      let dist = Math.hypot(...d);

      if (dist < .08) {

        c.i++;

        q = c.path[c.i];

        if (q) {

          d = sub(q, c.p);

          dist = Math.hypot(...d);
        }
      }

      if (q && dist > 0) {

        const dir = norm(d);

        c.p = add(

          c.p,

          mul(

            dir,

            Math.min(dist, dt * 3.7)
          )
        );

        const y = Math.atan2(

          dir[0],

          -dir[2]
        );

        const delta = Math.atan2(

          Math.sin(y - c.yaw),

          Math.cos(y - c.yaw)
        );

        c.yaw += delta *

          (1 - Math.exp(-dt * 7));
      }
    }

    // Puertas automáticas.

    if (

      c.p[2] > 6.8 &&

      Math.abs(c.p[0]) < 1.6

    ) {

      c.door = Math.min(
        1, c.door + dt * 1.6
      );
    }

    // Fundido.

    if (

      c.p[2] > 8.0 &&

      Math.abs(c.p[0]) < 1.6

    ) {

      secret.fade.style.opacity = String(

        clamp(

          (c.p[2] - 8.0) / .72,

          0, 1
        )
      );
    }

    if (

      c.i >= c.path.length &&

      !c.navigated

    ) {

      c.navigated = true;

      secret.fade.style.opacity = '1';

      open101();
    }

    const bob = Math.sin(

      c.p[0] * 12 +

      c.p[2] * 12

    ) * .015;

    const p = add(c.p, [0, bob, 0]);

    return [

      p,

      add(p, [

        Math.sin(c.yaw),

        0,

        -Math.cos(c.yaw)

      ])

    ];
  }

  // ==========================================
  // VISTA INTERNA 101
  // ==========================================

  function open101() {

    if (page101) return;

    try {

      sessionStorage.setItem(

        'game101.101',

        '1'
      );

    } catch {}

    const layer = document.createElement('div');

    layer.id = 'page101';

    Object.assign(layer.style, {

      position: 'fixed',

      inset: '0',

      zIndex: '2147483000',

      background: '#030408',

      display: 'block'

    });

    const frame = document.createElement('iframe');

    frame.title = 'GAME 101';

    frame.src = './101.html';

    Object.assign(frame.style, {

      position: 'absolute',

      inset: '0',

      width: '100%',

      height: '100%',

      border: '0',

      display: 'block',

      background: '#eee9dd'

    });

    const fallback = document.createElement('button');

    fallback.type = 'button';

    fallback.textContent = 'Regresar al salón';

    fallback.hidden = true;

    Object.assign(fallback.style, {

      position: 'absolute',

      right: '16px',

      bottom: '16px',

      zIndex: '2',

      padding: '12px 16px',

      background: '#172433',

      color: '#fff'

    });

    const back = () => {

      try {

        sessionStorage.removeItem(
          'game101.101'
        );

      } catch {}

      location.reload();
    };

    fallback.onclick = back;

    const timeout = setTimeout(

      () => {

        fallback.hidden = false;
      },

      5000
    );

    window.addEventListener('message', event => {

      if (

        event.origin !== location.origin ||

        event.source !== frame.contentWindow

      ) return;

      if (event.data === '101:ready') {

        clearTimeout(timeout);

        fallback.hidden = true;

        frame.focus();

      } else if (event.data === '101:return') {

        clearTimeout(timeout);

        back();
      }
    });

    layer.append(frame, fallback);

    page101 = layer;

    document.body.append(layer);
  }

  // ==========================================
  // ACTUALIZACIÓN DE GEOMETRÍAS
  // ==========================================

  function replaceMesh(old, g) {

    if (!old) return R.mesh(g);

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

    // Pausar renderizado de la sala.

    if (page101) return;

    const dt = last

      ? Math.min(.08, (t - last) / 1000)

      : .016;

    last = t;

    const k = keys();

    pulse.clear();

    // Futuros videojuegos.

    if (playing) {

      spec().update(

        playing, dt, k, beep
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

    secret.step(dt);

    let dest;

    let look;

    let desired = 1.35;

    thirdRender = false;

    // ========================================
    // CINEMÁTICA
    // ========================================

    if (mode === 'cinema') {

      [dest, look] = cinematic(dt);

      desired = 1.12;

    // ========================================
    // VISTA ORBITAL
    // ========================================

    } else if (mode === 'orbit') {

      dest = orbitEye();

      look = orbit.center;

      desired =

        innerWidth / innerHeight < .85

          ? 1.5

          : 1.35;

    // ========================================
    // MOVIMIENTO DEL AVATAR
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

      if (menuOpen || dirOpen) {

        a = b = 0;

        velocity = [0, 0, 0];
      }

      const input = add(

        mul(f, a),

        mul(r, b)
      );

      const speed =

        Math.min(

          1,

          Math.hypot(...input)

        ) *

        (k.has('shift') ? 4.8 : 2.8);

      // Aceleración y frenado.

      velocity = mix(

        velocity,

        mul(norm(input), speed),

        1 - Math.exp(-dt * 12)
      );

      const old = walk.pos.slice();

      // Colisión con objetos y visitantes.

      for (const i of [0, 2]) {

        const q = walk.pos.slice();

        q[i] += velocity[i] * dt;

        if (

          canWalk(q) &&

          crowd09.allowsMove(walk.pos, q)

        ) {

          walk.pos = q;

        } else {

          velocity[i] = 0;
        }
      }

      const dist = Math.hypot(

        ...sub(walk.pos, old)
      );

      stride += dist * 6;

      steps += dist;

      if (steps > .75) {

        steps = 0;

        footstep();
      }

      hands.classList.toggle(

        'moving',

        dist > .001
      );

      // Primera persona.

      dest = add(walk.pos, [

        0,

        $('comfort').checked

          ? 0

          : Math.sin(stride) *

            Math.min(.025, dist * .5),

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

      // Tercera persona de seguimiento.

      if (

        perspective === 'third' &&

        !secret.isHeld()

      ) {

        const cam = AVATAR09.camera(

          walk, machines, furniture
        );

        dest = cam.eye;

        look = cam.target;

        thirdRender = cam.third;

        desired = 1.24;
      }

    // ========================================
    // INSTALACIONES
    // ========================================

    } else if (activity) {

      // Vista del personaje en el inventario.

      if (activity.kind === 'wardrobe') {

        const cam = AVATAR09.camera(

          {

            ...walk,

            yaw: walk.yaw + Math.PI,

            pitch: 0

          },

          machines,

          furniture
        );

        const alt = cam.third

          ? cam

          : AVATAR09.camera(

              walk, machines, furniture
            );

        dest = alt.eye;

        look = alt.third

          ? [walk.pos[0], 1.05, walk.pos[2]]

          : alt.target;

        thirdRender = alt.third;

        desired = 1.02;

      // Tienda 101 OUTFIT.

      } else if (activity.kind === 'shop') {

        dest = transform(

          [

            0,

            1.42,

            innerWidth / innerHeight < .85

              ? 3.5

              : 3.3

          ],

          activity
        );

        look = transform(

          [0, 1.35, .55],

          activity
        );

        desired = 1.14;

      // REFRESH.

      } else if (activity.kind === 'vending') {

        dest = transform(

          [

            0,

            1.48,

            innerWidth / innerHeight < .85

              ? 3.0

              : 2.9

          ],

          activity
        );

        look = transform(

          [0, 1.40, .55],

          activity
        );

        desired =

          innerWidth / innerHeight < .85

            ? 1.26

            : 1.10;

      // Sofás.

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

        desired = 1.18;

      // Futbolín y billar.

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
    // MÁQUINAS RECREATIVAS
    // ========================================

    } else if (active) {

      if (active.kind) {

        dest = transform(

          [0, 1.45, .86],

          active
        );

        look = transform(

          [0, 1.7, -.7],

          active
        );

        desired = 1.12;

      } else {

        const portrait =

          innerWidth / innerHeight < .85;

        dest = transform(

          [

            0,

            2.07,

            portrait ? 4.1 : 3.05

          ],

          active
        );

        look = transform(

          [0, 1.96, .5],

          active
        );

        desired = portrait

          ? 1.22

          : 1.02;
      }
    }

    // ========================================
    // TRANSICIONES Y LÍMITES DE CÁMARA
    // ========================================

    const smooth = 1 - Math.exp(-dt * 6);

    const instant =

      mode === 'walk' ||

      mode === 'cinema';

    eye = instant

      ? dest.slice()

      : mix(eye, dest, smooth);

    target = instant

      ? look.slice()

      : mix(target, look, smooth);

    if (mode !== 'cinema') {

      eye[0] = clamp(
        eye[0], -8.35, 8.35
      );

      eye[1] = clamp(
        eye[1], 1.05, 4.30
      );

      eye[2] = clamp(
        eye[2], -8.35, 8.35
      );
    }

    if (

      Math.hypot(...sub(target, eye)) < .08

    ) {

      target = look.slice();
    }

    fov += (desired - fov) * smooth;

    // Consumo de bebida.

    if (

      drinkTime > 0 &&

      (drinkTime -= dt) <= 0

    ) {

      hand.hidden = true;

      drinkTime = 0;
    }

    // ========================================
    // FÍSICA Y VISITANTES
    // ========================================

    LIFE.physics(dt);

    crowdClock += dt;

    tableClock += dt;

    // Nuevos visitantes V0.9.

    if (

      !crowdMesh ||

      crowdClock > (R.gl ? .09 : .25)

    ) {

      const g = new Geometry();

      crowd09.update(

        g,

        crowdClock,

        walk.pos
      );

      crowdClock = 0;

      crowdMesh = replaceMesh(

        crowdMesh, g
      );
    }

    // Futbolín y billar.

    if (

      !tableMesh ||

      tableClock > (R.gl ? .055 : .15)

    ) {

      const g = new Geometry();

      LIFE.tables(g);

      tableClock = 0;

      tableMesh = replaceMesh(

        tableMesh, g
      );
    }

    // ========================================
    // CONTROLES CONTEXTUALES
    // ========================================

    const ready =

      exploring() && !!aimed();

    $('cross').classList.toggle(

      'ready', ready
    );

    $('interact').classList.toggle(

      'ready', ready
    );

    $('interact').disabled = !ready;

    hands.hidden =

      !exploring() ||

      secret.isHeld() ||

      drinkTime > 0 ||

      !!ROOM08.getDrink();

    ROOM08.updateVisuals(

      R,

      exploring() &&

      !secret.isHeld() &&

      !drinkTime
    );

    secret.draw(

      dt,

      exploring(),

      cinema?.door || 0
    );

    ROOM08.drinkButton.hidden =

      !exploring() ||

      secret.isHeld() ||

      !ROOM08.getDrink() ||

      drinkTime > 0;

    ROOM08.money.hidden =

      mode === 'cinema';

    // ========================================
    // TRAYECTORIA
    // ========================================

    if (!exploring() && aiming) {

      cancelAim();
    }

    aimClock += dt;

    if (aiming && aimClock > .05) {

      aimPoints = secret.predict(

        eye,

        viewDir()
      );

      aimClock = 0;
    }

    ROOM08.trajectory(

      aiming ? aimPoints : null,

      eye,

      target,

      fov,

      canvas
    );

    // ========================================
    // NUEVO AVATAR TRIDIMENSIONAL V0.9
    // ========================================

    const visibleAvatar =

      mode === 'walk' ||

      activity?.kind === 'wardrobe' ||

      activity?.kind === 'seat';

    const item = secret.isHeld()

      ? 'paper'

      : ROOM08.getDrink() || drinkTime > 0

        ? 'drink'

        : null;

    avatarClock += dt;

    if (visibleAvatar || avatarMesh) {

      // Limitar la reconstrucción en Canvas.

      if (

        R.gl ||

        avatarClock >= .04 ||

        !avatarMesh ||

        !visibleAvatar

      ) {

        const g = new Geometry();

        const view = R.gl

          ? new Geometry()

          : g;

        if (visibleAvatar) {

          AVATAR09.drawPlayer(

            g,

            walk,

            eye,

            target,

            fov,

            canvas.clientWidth /

              Math.max(1, canvas.clientHeight),

            {

              third: thirdRender,

              seated: activity?.kind === 'seat',

              phase: stride,

              movement: Math.min(

                1,

                Math.hypot(...velocity) / 2.8
              ),

              item,

              aim: aiming,

              drinking: drinkTime > 0,

              sip: 1 - drinkTime / 2.2,

              drinkColor:

                drinkTime > 0

                  ? sipColor

                  : ROOM08.getDrink()?.color

            },

            view
          );
        }

        avatarMesh = replaceMesh(

          avatarMesh,

          g
        );

        // Segunda pasada para brazos WebGL.

        if (R.gl) {

          if (!viewMesh) {

            viewMesh = R.mesh(view);

            R.meshes.pop();

          } else {

            viewMesh = replaceMesh(

              viewMesh,

              view
            );
          }
        }

        avatarClock = 0;
      }
    }

    // ========================================
    // RENDERIZADO FINAL
    // ========================================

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
  // REGRESAR AL SALÓN
  // ==========================================

  window.addEventListener('pageshow', e => {

    if (

      e.persisted &&

      mode === 'cinema'

    ) {

      location.reload();
    }
  });

  // ==========================================
  // INICIAR GAME 101
  // ==========================================

  refresh();

  requestAnimationFrame(animate);

  // Funcionamiento offline.

  if (

    'serviceWorker' in navigator &&

    location.protocol !== 'file:'

  ) {

    navigator.serviceWorker

      .register('./sw.js')

      .catch(() => {});
  }

})();
