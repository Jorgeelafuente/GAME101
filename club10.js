/* ==========================================
   GAME 101 V1.0.1
   CLUB 101 — Escena independiente
========================================== */

'use strict';

window.CLUB10 = (() => {

  const {
    Geometry, add, sub, mul, norm,
    clamp, ray, hitBox
  } = G101;

  // PUERTA DEL SALÓN PRINCIPAL

  const door = {

    id: 'clubDoor',

    kind: 'door',

    title: 'CLUB 101',

    x: 8.42,

    z: -6.65,

    rot: -Math.PI / 2

  };

  const drinks = [

    ['Boska', 2, '#d7e8ee'],

    ['Guisqui', 3, '#b67a38'],

    ['Cereveza', 2, '#e1b254'],

    ['Tekila', 3, '#d4cda1'],

    ['Verano de tinto', 2, '#913c51']

  ];

  const reels = [

    ['FRUTA', ['🍒', '🍋', '🍇', '🍉'], '#ad6249'],

    ['ORBIT', ['★', '☾', '◆', '✦'], '#5571a9'],

    ['GOLD', ['7', '♛', '♦', '●'], '#ac8c48']

  ];

  const wheel = [

    0, 32, 15, 19, 4, 21, 2, 25, 17, 34,

    6, 27, 13, 36, 11, 30, 8, 23, 10, 5,

    24, 16, 33, 1, 20, 14, 31, 9, 22, 18,

    29, 7, 28, 12, 35, 3, 26

  ];

  const red = new Set([

    1, 3, 5, 7, 9, 12, 14, 16, 18,

    19, 21, 23, 25, 27, 30, 32, 34, 36

  ]);

  const balance = () =>
    Number.parseInt(
      ROOM08.money.textContent,
      10
    ) || 0;

  // RESULTADOS ALEATORIOS

  function random(n) {

    if (!globalThis.crypto?.getRandomValues) {

      return Math.floor(Math.random() * n);
    }

    const a = new Uint32Array(1);

    const limit =
      4294967296 - 4294967296 % n;

    do {

      crypto.getRandomValues(a);

    } while (a[0] >= limit);

    return a[0] % n;
  }

  // ESTADO DEL CLUB

  let layer = null;
  let R = null;

  let canvas;
  let panel;
  let caption;
  let use;
  let drinkButton;

  let pos;
  let yaw;
  let pitch;

  let joy = [0, 0];
  let drag = null;

  let session = 0;
  let last = 0;
  let busy = false;

  let barDrink = null;
  let sip = 0;
  let cigarette = 0;

  let tobaco = 0;

  let work = 0;
  let workUntil = 0;

  let bj = null;

  const keys = new Set();

  // INVENTARIO PERSISTENTE

  try {

    const a = JSON.parse(
      localStorage.getItem('game101.club.v1')
    );

    if (Number.isSafeInteger(a?.tobaco)) {

      tobaco = clamp(a.tobaco, 0, 50);
    }

    if (Number.isFinite(a?.workUntil)) {

      workUntil = a.workUntil;
    }

  } catch {}

  function save() {

    try {

      localStorage.setItem(

        'game101.club.v1',

        JSON.stringify({
          tobaco,
          workUntil
        })
      );

    } catch {}
  }

  function status(s) {

    caption.textContent = s;
  }

  // ==========================================
  // PUERTA EN EL SALÓN PRINCIPAL
  // ==========================================

  function decorate(g, sign) {

    g.place = door;
    g.layer = 3;

    g.box(
      0, 1.25, 0,
      1.72, 2.50, .12,
      '#27353b'
    );

    g.box(
      0, 1.25, .075,
      1.45, 2.30, .08,
      '#715344'
    );

    for (const s of [-1, 1]) {

      g.box(
        s * .79, 1.26, .12,
        .08, 2.54, .07,
        '#b49a70'
      );
    }

    g.box(
      .56, 1.1, .15,
      .13, .06, .10,
      '#c7aa70'
    );

    g.place = null;

    sign(
      door,
      0, 2.75, .15,
      1.8, .34,
      'CLUB 101',
      'BAR · SALÓN',
      '#e2c893', 3
    );
  }

  // ==========================================
  // INSTALACIONES
  // ==========================================

  const objects = [

    {
      id: 'bar',
      title: 'BAR 101',
      p: [-5, 0, -3.6],
      w: 2.2,
      d: 4.7,
      h: 1.55
    },

    {
      id: 'blackjack',
      title: 'BLACKJACK',
      p: [0, 0, -2.8],
      w: 2.65,
      d: 1.65,
      h: 1.15
    },

    {
      id: 'roulette',
      title: 'RULETA EUROPEA',
      p: [3.8, 0, -2.8],
      w: 2.8,
      d: 1.7,
      h: 1.25
    },

    ...reels.map((r, i) => ({

      id: 'slot' + i,

      title: r[0],

      p: [-3 + i * 3, 0, -6.15],

      w: 1.3,

      d: 1,

      h: 2.45

    })),

    {
      id: 'smoke',
      title: 'Zona Tobaco',
      p: [4.8, 0, 3.8],
      w: 1.3,
      d: 1.2,
      h: 1.1
    },

    {
      id: 'exit',
      title: 'Volver al salón',
      p: [0, 0, 6.65],
      w: 1.7,
      d: .25,
      h: 2.5
    }

  ];

  const walls = [

    {
      p: [3, 0, 3.15],
      w: .10,
      d: 1.3,
      h: 2.4
    },

    {
      p: [3, 0, 6],
      w: .10,
      d: 1.3,
      h: 2.4
    },

    {
      p: [4.7, 0, 2.5],
      w: 3.4,
      d: .10,
      h: 2.4
    }

  ];

  // ==========================================
  // CONSTRUIR CLUB 101
  // ==========================================

  function makeScene() {

    const g = new Geometry();

    const B = (...a) => g.box(...a);

    const C = (...a) => g.cylinder(...a);

    // IMPORTANTE:
    // Los rótulos pertenecen al renderizador
    // del club, nunca al del salón principal.

    const sign = (...a) =>
      ROOM07.texture(R, ...a);

    // SUELO DE MADERA

    g.layer = 0;

    B(
      0, -.12, 0,
      14, .24, 14,
      '#483f39'
    );

    for (let i = -6; i <= 6; i++) {

      B(
        i, .005, 0,
        .022, .01, 13.8,
        '#685c4d'
      );
    }

    // PAREDES

    g.layer = 1;

    for (const s of [-1, 1]) {

      B(
        s * 7, 1.95, 0,
        .2, 3.9, 14,
        '#363435'
      );

      B(
        0, 1.95, s * 7,
        14, 3.9, .2,
        '#343334'
      );

      B(
        s * 6.86, .18, 0,
        .09, .16, 13.7,
        '#98734e'
      );

      B(
        0, .18, s * 6.86,
        13.7, .16, .09,
        '#98734e'
      );
    }

    B(
      0, 3.98, 0,
      14, .16, 14,
      '#29292b'
    );

    // LUCES

    for (const x of [-4, 0, 4]) {

      for (const z of [-4, 0, 4]) {

        B(
          x, 3.72, z,
          1.8, .12, .42,
          '#665747'
        );

        B(
          x, 3.64, z,
          1.65, .03, .30,
          '#ffe3b0', .85
        );
      }
    }

    g.layer = 2;

    B(
      0, .021, -2.6,
      8.5, .025, 4.6,
      '#49302e'
    );

    g.layer = 3;

    // ========================================
    // BARRA DEL BAR
    // ========================================

    B(
      -5, .61, -3.6,
      2.2, 1.22, 4.7,
      '#5d4031'
    );

    B(
      -5, 1.25, -3.6,
      2.34, .14, 4.8,
      '#a3825d'
    );

    B(
      -6.62, 1.85, -3.6,
      .24, 2.65, 4.7,
      '#48392e'
    );

    // BALDAS Y BOTELLAS

    for (let row = 0; row < 3; row++) {

      const y = 1.3 + row * .65;

      B(
        -6.2, y, -3.6,
        .65, .065, 4.4,
        '#a48868'
      );

      for (let i = 0; i < 8; i++) {

        const z = -5.4 + i * .5;

        const c = drinks[(i + row) % 5][2];

        C(
          -6.1, y + .22, z,
          .085, .38,
          c, 0, 12
        );

        C(
          -6.1, y + .45, z,
          .036, .13,
          c, 0, 10
        );

        C(
          -6.1, y + .53, z,
          .041, .035,
          '#c0ab78', 0, 10
        );
      }
    }

    // TABURETES

    for (const z of [-5, -3.5, -2]) {

      C(
        -3.45, .48, z,
        .055, .86,
        '#777678'
      );

      C(
        -3.45, .91, z,
        .29, .12,
        '#773d42'
      );

      C(
        -3.45, .06, z,
        .28, .09,
        '#333136'
      );
    }

    sign(
      {
        x: -6.38,
        z: -3.6,
        rot: Math.PI / 2
      },
      0, 3.25, 0,
      3.9, .48,
      'BAR 101',
      'BEBIDAS',
      '#e0c599'
    );

    // ========================================
    // BLACKJACK Y RULETA
    // ========================================

    for (const o of objects.filter(
      o => ['blackjack', 'roulette'].includes(o.id)
    )) {

      const [x, , z] = o.p;

      B(
        x, .50, z,
        .48, .96, .48,
        '#553c2e'
      );

      B(
        x, 1.01, z,
        o.w, .16, o.d,
        '#986d46'
      );

      B(
        x, 1.105, z,
        o.w - .16, .035, o.d - .16,
        '#28634f'
      );

      if (o.id === 'roulette') {

        // RULETA EUROPEA

        C(
          x - .70, 1.15, z,
          .55, .09,
          '#9b7952', 0, 32
        );

        C(
          x - .70, 1.205, z,
          .45, .04,
          '#262c2b', 0, 32
        );

        for (let i = 0; i < 37; i++) {

          const a = i * 2 * Math.PI / 37;

          const b = (i + 1) * 2 * Math.PI / 37;

          const p = (t, r) => [

            x - .70 + Math.cos(t) * r,

            1.23,

            z + Math.sin(t) * r
          ];

          g.quad(

            p(b, .23),

            p(b, .44),

            p(a, .44),

            p(a, .23),

            wheel[i] === 0

              ? '#367452'

              : red.has(wheel[i])

                ? '#a84342'

                : '#282c31'
          );
        }

        C(
          x - .70, 1.255, z,
          .085, .12,
          '#c8a86d', 0, 16
        );

        for (let i = 0; i < 12; i++) {

          B(
            x + .1 + i % 4 * .26,
            1.13,
            z - .43 + Math.floor(i / 4) * .31,
            .23, .016, .28,
            i % 2 ? '#a84342' : '#282c31'
          );
        }

      } else {

        // CARTAS SOBRE LA MESA

        for (let i = 0; i < 5; i++) {

          B(
            x - .85 + i * .42,
            1.132, z + .25,
            .20, .012, .29,
            '#e4dfd1'
          );

          B(
            x - .85 + i * .42,
            1.141, z + .25,
            .15, .008, .23,
            '#7c3e43'
          );
        }
      }

      // CRUPIER NPC

      AVATAR09.person(
        g,

        [x, 1.72, z - 1.10],

        {
          skin: '#c59475',
          hair: '#332d2c',
          pants: '#252b31',
          jacket: '#e0d9ca',
          shoes: '#272a2e',
          glove: null
        },

        {
          rot: 0,
          act: 'idle'
        }
      );

      // RÓTULO INTEGRADO EN LA MESA

      sign(

        {
          x,
          z: z + o.d / 2 + .012
        },

        0, 1.01, 0,

        1.55, .12,

        o.title,

        '',

        '#e0c599'
      );
    }

    // ========================================
    // TRAGAPERRAS
    // ========================================

    for (let i = 0; i < 3; i++) {

      const o = objects.find(
        o => o.id === 'slot' + i
      );

      const [x, , z] = o.p;

      const c = reels[i][2];

      B(
        x, 1.22, z,
        1.25, 2.4, .95,
        '#262e35'
      );

      B(
        x, 2.17, z + .52,
        1.12, .35, .1,
        c, .35
      );

      B(
        x, 1.57, z + .51,
        1.08, .67, .12,
        '#151c25'
      );

      for (let j = 0; j < 3; j++) {

        B(
          x + (j - 1) * .31,
          1.58, z + .59,
          .28, .45, .06,
          '#e1dbce'
        );

        B(
          x + (j - 1) * .31,
          1.58, z + .63,
          .13, .14, .025,
          c
        );
      }

      B(
        x, 1.03, z + .52,
        1.10, .14, .45,
        '#655749'
      );

      C(
        x, 1.14, z + .62,
        .09, .07,
        c, .4, 16
      );

      sign(
        { x, z },
        0, 2.17, .60,
        1, .29,
        o.title,
        'SLOTS',
        c
      );
    }

    // ========================================
    // ZONA TOBACO
    // ========================================

    for (const w of walls) {

      const [x, , z] = w.p;

      B(
        x, .09, z,
        w.w, .18, w.d,
        '#706e6b'
      );

      B(
        x, 2.42, z,
        w.w, .08, w.d,
        '#a7c7c7'
      );
    }

    for (const z of [2.5, 3.8, 5.35, 6.65]) {

      B(
        3, 1.25, z,
        .08, 2.5, .08,
        '#9ab7b7'
      );
    }

    for (const x of [3.1, 4.6, 6.3]) {

      B(
        x, 1.25, 2.5,
        .08, 2.5, .08,
        '#9ab7b7'
      );
    }

    B(
      4.8, .49, 3.8,
      1.3, .96, 1.2,
      '#4e4b46'
    );

    B(
      4.8, 1.02, 3.8,
      1.38, .13, 1.28,
      '#977858'
    );

    C(
      4.8, 1.12, 3.8,
      .18, .09,
      '#434848', 0, 16
    );

    sign(
      {
        x: 4.7,
        z: 2.42,
        rot: Math.PI
      },
      0, 2.67, 0,
      2.7, .34,
      'TOBACO',
      'ZONA SEPARADA',
      '#c7d8d2'
    );

    // SALIDA DEL CLUB

    B(
      0, 1.25, 6.76,
      1.7, 2.5, .12,
      '#775845'
    );

    B(
      .55, 1.15, 6.66,
      .15, .08, .08,
      '#c9ac78'
    );

    sign(
      {
        x: 0,
        z: 6.62,
        rot: Math.PI
      },
      0, 2.77, 0,
      2, .34,
      'SALIDA',
      'GAME 101',
      '#c8dfb2'
    );

    R.mesh(g);
  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  function button(label, fn) {

    const b = document.createElement('button');

    b.type = 'button';

    b.textContent = label;

    b.onclick = fn;

    panel.append(b);

    return b;
  }

  function line(text) {

    const p = document.createElement('p');

    p.textContent = text;

    panel.append(p);

    return p;
  }

  function show(title) {

    panel.replaceChildren();

    panel.hidden = false;

    keys.clear();

    joy = [0, 0];

    const h = document.createElement('h2');

    h.textContent = title;

    panel.append(h);

    line(
      'Saldo ficticio: ' +
      balance() +
      ' € · sin valor real'
    );
  }

  function closePanel() {

    if (busy) return;

    panel.hidden = true;

    keys.clear();
  }

  function select(options) {

    const s = document.createElement('select');

    for (const [v, n] of options) {

      s.add(new Option(n, v));
    }

    panel.append(s);

    return s;
  }

  function spend(n) {

    if (!ROOM08.spend(n)) {

      status('Saldo insuficiente');

      return false;
    }

    return true;
  }

  // ==========================================
  // COMPRAS EN EL BAR
  // ==========================================

  function bar() {

    show('BAR 101');

    for (const d of drinks) {

      button(
        d[0] + ' · ' + d[1] + ' €',

        () => {

          if (
            barDrink ||
            sip > 0 ||
            ROOM08.getDrink()
          ) {

            status(
              'Termina la bebida que llevas'
            );

            return;
          }

          if (!spend(d[1])) return;

          barDrink = d;

          PROGRESS10.add(15, 'compra');

          status(d[0] + ' en la mano');

          closePanel();
        }
      );
    }

    button(
      'Tobaco · 2 € (5 unidades)',

      () => {

        if (tobaco > 45) {

          status('Inventario lleno');

          return;
        }

        if (!spend(2)) return;

        tobaco += 5;

        save();

        PROGRESS10.add(15, 'compra');

        bar();
      }
    );

    button(
      'Recoger vasos · 3 €',

      () => {

        if (workUntil > Date.now()) {

          status('Vuelve en un minuto');

          return;
        }

        if (!work) work = 3;

        job();
      }
    );

    button('Volver', closePanel);
  }

  // TRABAJO REMUNERADO

  function job() {

    show('Ayuda en el bar');

    line('Vasos pendientes: ' + work);

    button(
      'Recoger vaso',

      () => {

        if (--work <= 0) {

          work = 0;

          workUntil = Date.now() + 60000;

          save();

          ROOM08.credit(3);

          status('Trabajo terminado: +3 €');

          bar();

        } else {

          job();
        }
      }
    );

    button('Volver', closePanel);
  }

  // ZONA TOBACO

  function smoke() {

    if (pos[0] < 3.25 || pos[2] < 2.75) {

      status(
        'Entra por el hueco de la mampara'
      );

      return;
    }

    show('TOBACO');

    line('Unidades: ' + tobaco);

    button(
      'Encender Tobaco',

      () => {

        if (
          cigarette > 0 ||
          !tobaco ||
          barDrink
        ) {

          status('No disponible');

          return;
        }

        tobaco--;

        save();

        cigarette = 90;

        closePanel();
      }
    );

    button(
      'Apagar',

      () => {

        cigarette = 0;

        closePanel();
      }
    );

    button('Volver', closePanel);
  }

  // ==========================================
  // BLACKJACK
  // ==========================================

  const cardName = c =>

    [
      'A', '2', '3', '4', '5', '6', '7',
      '8', '9', '10', 'J', 'Q', 'K'
    ][c % 13]

    +

    ['♠', '♥', '♦', '♣'][
      Math.floor(c / 13)
    ];

  function total(cards) {

    let t = 0;
    let a = 0;

    for (const c of cards) {

      const v = c % 13 + 1;

      if (v === 1) a++;

      t += Math.min(v, 10);
    }

    while (a-- && t + 10 <= 21) {

      t += 10;
    }

    return t;
  }

  function settleBJ(natural) {

    if (!bj || bj.done) return;

    const p = total(bj.p);

    const pn =
      bj.p.length === 2 && p === 21;

    const dn =
      bj.d.length === 2 && total(bj.d) === 21;

    while (
      !natural &&
      p <= 21 &&
      total(bj.d) < 17
    ) {

      bj.d.push(bj.deck.pop());
    }

    const d = total(bj.d);

    let award = 0;

    if (p > 21) {

      award = 0;

    } else if (pn && dn) {

      award = bj.stake;

    } else if (dn) {

      award = 0;

    } else if (pn) {

      award = bj.stake * 2.5;

    } else if (d > 21 || p > d) {

      award = bj.stake * 2;

    } else if (p === d) {

      award = bj.stake;
    }

    bj.done = true;

    ROOM08.credit(award);

    bj.result =

      award > bj.stake

        ? 'Ganancia neta: +' +
          (award - bj.stake) + ' €'

        : award === bj.stake

          ? 'Empate: apuesta devuelta'

          : 'Pierdes ' + bj.stake + ' €';

    status(bj.result);
  }

  function blackjack() {

    show('BLACKJACK · crupier NPC');

    line(
      'Crupier se planta en 17, incluido suave. Natural 3:2.'
    );

    if (!bj || bj.done) {

      if (bj) line(bj.result);

      const stake = select([

        [2, '2 €'],

        [4, '4 €'],

        [6, '6 €']

      ]);

      button(
        'Repartir cartas',

        () => {

          const n = +stake.value;

          if (!spend(n)) return;

          const deck = Array.from(
            { length: 52 },
            (_, i) => i
          );

          for (let i = 51; i > 0; i--) {

            const j = random(i + 1);

            [deck[i], deck[j]] =
              [deck[j], deck[i]];
          }

          bj = {

            deck,

            stake: n,

            p: [deck.pop(), deck.pop()],

            d: [deck.pop(), deck.pop()],

            done: false

          };

          if (
            total(bj.p) === 21 ||
            total(bj.d) === 21
          ) {

            settleBJ(true);
          }

          blackjack();
        }
      );
    }

    if (bj) {

      line(
        'Jugador: ' +
        bj.p.map(cardName).join('  ') +
        ' · ' + total(bj.p)
      );

      line(
        'Crupier: ' +

        (
          bj.done

            ? bj.d.map(cardName).join('  ') +
              ' · ' + total(bj.d)

            : cardName(bj.d[0]) + '  ▣'
        )
      );

      if (!bj.done) {

        button(
          'Pedir carta',

          () => {

            bj.p.push(bj.deck.pop());

            if (total(bj.p) >= 21) {

              settleBJ(false);
            }

            blackjack();
          }
        );

        button(
          'Plantarse',

          () => {

            settleBJ(false);

            blackjack();
          }
        );
      }
    }

    button('Volver', closePanel);
  }

  // ==========================================
  // RULETA EUROPEA
  // ==========================================

  function roulette() {

    show('RULETA EUROPEA');

    line(
      '0–36. Color/paridad 1:1; pleno 35:1. ' +
      'Cero excluido de paridad y colores.'
    );

    const stake = select([

      [1, '1 €'],

      [2, '2 €'],

      [5, '5 €']

    ]);

    const type = select([

      ['red', 'Rojo'],

      ['black', 'Negro'],

      ['even', 'Par'],

      ['odd', 'Impar'],

      ...Array.from(
        { length: 37 },
        (_, i) => ['n' + i, 'Número ' + i]
      )

    ]);

    button(
      'Girar ruleta',

      () => {

        if (busy) return;

        const n = +stake.value;

        const t = type.value;

        if (!spend(n)) return;

        const r = random(37);

        const win = t[0] === 'n'

          ? r === +t.slice(1)

          : r !== 0 && (

            t === 'red'

              ? red.has(r)

              : t === 'black'

                ? !red.has(r)

                : t === 'even'

                  ? r % 2 === 0

                  : r % 2 === 1
          );

        const award =
          win ? n * (t[0] === 'n' ? 36 : 2) : 0;

        busy = true;

        line('Girando…');

        setTimeout(() => {

          ROOM08.credit(award);

          busy = false;

          roulette();

          line(

            'Resultado: ' + r + ' · ' +

            (
              r === 0

                ? 'verde'

                : red.has(r)

                  ? 'rojo'

                  : 'negro'
            )

            + ' · ' +

            (
              award

                ? 'Premio ' + award + ' €'

                : 'Sin premio'
            )
          );

        }, 900);
      }
    );

    button('Volver', closePanel);
  }

  // ==========================================
  // TRAGAPERRAS
  // ==========================================

  function slot(i) {

    show(reels[i][0] + ' · TRAGAPERRAS');

    line(
      'Trío: 6× la apuesta; pareja: devolución. ' +
      'Tres rodillos, cuatro símbolos independientes.'
    );

    const stake = select([

      [1, '1 €'],

      [2, '2 €'],

      [5, '5 €']

    ]);

    const out = line('— — —');

    out.className = 'clubReels';

    button(
      'Girar',

      () => {

        if (busy) return;

        const n = +stake.value;

        if (!spend(n)) return;

        const a = Array.from(
          { length: 3 },
          () => random(4)
        );

        const u = new Set(a).size;

        busy = true;

        out.textContent = '◌  ◌  ◌';

        setTimeout(() => {

          ROOM08.credit(

            u === 1

              ? n * 6

              : u === 2

                ? n

                : 0
          );

          busy = false;

          slot(i);

          line(

            a.map(
              x => reels[i][1][x]
            ).join('   ')

            + ' · ' +

            (
              u === 1

                ? 'Premio ' + n * 6 + ' €'

                : u === 2

                  ? 'Apuesta devuelta'

                  : 'Sin premio'
            )
          );

        }, 800);
      }
    );

    button('Volver', closePanel);
  }

  // ==========================================
  // INTERACCIONES Y COLISIONES
  // ==========================================

  function activate(o) {

    if (!o || busy) return;

    if (o.id === 'exit') {

      close();

    } else if (o.id === 'bar') {

      bar();

    } else if (o.id === 'blackjack') {

      blackjack();

    } else if (o.id === 'roulette') {

      roulette();

    } else if (o.id === 'smoke') {

      smoke();

    } else if (o.id.startsWith('slot')) {

      slot(+o.id.slice(4));
    }
  }

  const look = () => add(pos, [

    Math.sin(yaw) * Math.cos(pitch),

    Math.sin(pitch),

    -Math.cos(yaw) * Math.cos(pitch)

  ]);

  function pick(x, y) {

    const d = ray(
      pos, look(), 1.18,
      canvas, x, y
    );

    let t = 3.0;

    let best = null;

    for (const o of objects) {

      const [X, , Z] = o.p;

      const q = hitBox(

        pos, d,

        [X - o.w / 2, 0, Z - o.d / 2],

        [X + o.w / 2, o.h, Z + o.d / 2]
      );

      if (q < t) {

        t = q;

        best = o;
      }
    }

    for (const w of walls) {

      const [X, , Z] = w.p;

      if (

        hitBox(

          pos, d,

          [X - w.w / 2, 0, Z - w.d / 2],

          [X + w.w / 2, w.h, Z + w.d / 2]

        ) < t - .02

      ) return null;
    }

    return best;
  }

  const aimed = () => pick(

    canvas.clientWidth / 2,

    canvas.clientHeight / 2
  );

  function canWalk(p) {

    return (

      Math.abs(p[0]) < 6.65 &&

      Math.abs(p[2]) < 6.65 &&

      ![

        ...objects.filter(o => o.id !== 'exit'),

        ...walls

      ].some(o =>

        Math.abs(p[0] - o.p[0]) < o.w / 2 + .24 &&

        Math.abs(p[2] - o.p[2]) < o.d / 2 + .24
      )
    );
  }

  // BEBER

  function drink() {

    if (!barDrink || sip > 0) return;

    sip = 2.2;

    PROGRESS10.add(25, 'bebida');
  }

  // ==========================================
  // REGRESAR AL SALÓN
  // ==========================================

  function close() {

    if (busy || !layer) return;

    if (barDrink) {

      status('Termina tu bebida antes de salir');

      return;
    }

    session++;

    layer.remove();

    layer = null;

    drag = null;

    keys.clear();

    joy = [0, 0];

    cigarette = 0;

    R.gl?.getExtension(
      'WEBGL_lose_context'
    )?.loseContext();

    R = null;
  }

  // ==========================================
  // ENTRAR EN CLUB 101
  // ==========================================

  function open() {

    if (layer) return;

    const id = ++session;

    pos = [0, 1.72, 5.9];

    yaw = 0;
    pitch = 0;
    last = 0;

    keys.clear();

    layer = document.createElement('section');

    layer.id = 'club10';

    layer.innerHTML = `

      <canvas aria-label="Club 101"></canvas>

      <header>

        <b>CLUB 101</b>

        <span></span>

        <button>Salir</button>

      </header>

      <div class="clubCross">+</div>

      <p class="clubStatus" role="status"></p>

      <div class="clubPad">
        <i></i>
      </div>

      <button class="clubUse">
        Interactuar
      </button>

      <button class="clubDrink" hidden>
        Beber
      </button>

      <aside class="clubPanel" hidden></aside>

    `;

    document.body.append(layer);

    canvas = layer.querySelector('canvas');

    panel = layer.querySelector('.clubPanel');

    caption = layer.querySelector('.clubStatus');

    use = layer.querySelector('.clubUse');

    drinkButton = layer.querySelector('.clubDrink');

    layer.querySelector(
      'header button'
    ).onclick = close;

    use.onclick = () => activate(aimed());

    drinkButton.onclick = drink;

    // RENDERIZADOR INDEPENDIENTE

    try {

      R = new G101.Renderer(canvas);

    } catch {

      const c = canvas.cloneNode();

      canvas.replaceWith(c);

      canvas = c;

      R = new G101.SoftwareRenderer(canvas);
    }

    ROOM08.upgradeRenderer(R);

    makeScene();

    status(
      'WASD / joystick · arrastra para mirar · E o toque'
    );

    // ========================================
    // CONTROLES DE CÁMARA
    // ========================================

    canvas.onpointerdown = e => {

      if (!panel.hidden) return;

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

      yaw += dx * .003;

      pitch = clamp(
        pitch - dy * .003,
        -1.05, 1.05
      );

      drag.x = e.clientX;
      drag.y = e.clientY;
    };

    canvas.onpointerup = e => {

      if (
        drag?.id === e.pointerId &&
        drag.m < 9
      ) {

        activate(
          pick(e.clientX, e.clientY)
        );
      }

      drag = null;
    };

    canvas.onpointercancel =
      canvas.onlostpointercapture =
        () => drag = null;

    // JOYSTICK

    const pad = layer.querySelector('.clubPad');

    function movePad(e) {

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

      pad.querySelector('i').style.transform =

        `translate(${joy[0] * 28}px,${joy[1] * 28}px)`;
    }

    pad.onpointerdown = e => {

      pad.setPointerCapture(e.pointerId);

      movePad(e);
    };

    pad.onpointermove = e => {

      if (pad.hasPointerCapture(e.pointerId)) {

        movePad(e);
      }
    };

    for (const ev of [

      'pointerup',

      'pointercancel',

      'lostpointercapture'

    ]) {

      pad.addEventListener(ev, () => {

        joy = [0, 0];

        pad.querySelector(
          'i'
        ).style.transform = 'none';
      });
    }

    // ========================================
    // ACTUALIZAR GEOMETRÍAS
    // ========================================

    let avatar = null;

    let view = null;

    let clock = 1;

    function mesh(old, g, detached = false) {

      if (!old) {

        const m = R.mesh(g);

        if (detached) R.meshes.pop();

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

    // ========================================
    // BUCLE DEL CLUB
    // ========================================

    function frame(t) {

      if (!layer || session !== id) return;

      const dt = last

        ? Math.min(.08, (t - last) / 1000)

        : .016;

      last = t;

      const f = [

        Math.sin(yaw),

        0,

        -Math.cos(yaw)

      ];

      const r = [

        Math.cos(yaw),

        0,

        Math.sin(yaw)

      ];

      let a =

        +(keys.has('w') || keys.has('arrowup')) -

        +(keys.has('s') || keys.has('arrowdown')) -

        joy[1];

      let b =

        +(keys.has('d') || keys.has('arrowright')) -

        +(keys.has('a') || keys.has('arrowleft')) +

        joy[0];

      if (!panel.hidden) a = b = 0;

      const v = mul(

        norm(add(mul(f, a), mul(r, b))),

        Math.min(
          1, Math.hypot(a, b)
        ) * 2.5 * dt
      );

      for (const k of [0, 2]) {

        const p = pos.slice();

        p[k] += v[k];

        if (canWalk(p)) pos = p;
      }

      // OBJETOS CONSUMIBLES

      if (cigarette > 0) {

        cigarette = Math.max(
          0, cigarette - dt
        );

        if (pos[0] < 3.15 || pos[2] < 2.65) {

          cigarette = 0;
        }
      }

      if (sip > 0 && (sip -= dt) <= 0) {

        sip = 0;

        barDrink = null;
      }

      const o = aimed();

      use.disabled =
        !o || !panel.hidden;

      use.textContent =

        o

          ? 'E · ' + o.title

          : 'Interactuar';

      drinkButton.hidden =

        !barDrink ||

        sip > 0 ||

        !panel.hidden;

      layer.querySelector(
        'header span'
      ).textContent =

        balance() + ' € · NVL ' +

        PROGRESS10.level();

      // PERSONAJE

      clock += dt;

      if (R.gl || clock > .04) {

        const g = new Geometry();

        const vm = R.gl

          ? new Geometry()

          : g;

        AVATAR09.drawPlayer(

          g,

          { pos, yaw, pitch },

          pos,

          look(),

          1.18,

          canvas.clientWidth /
            Math.max(1, canvas.clientHeight),

          {

            third: false,

            phase: t * .006,

            movement: Math.min(
              1, Math.hypot(a, b)
            ),

            item: barDrink ? 'drink' : null,

            drinking: sip > 0,

            sip: 1 - sip / 2.2,

            drinkColor: barDrink?.[2]

          },

          vm
        );

        // OBJETO TOBACO

        if (cigarette > 0) {

          const p = add(

            add(
              pos,
              mul(norm(sub(look(), pos)), .62)
            ),

            [.16, -.18, 0]
          );

          vm.box(
            p[0], p[1], p[2],
            .018, .018, .12,
            '#e2dac7'
          );

          vm.box(
            p[0], p[1], p[2] - .06,
            .02, .02, .025,
            '#c76c40', .5
          );
        }

        avatar = mesh(avatar, g);

        if (R.gl) {

          view = mesh(view, vm, true);
        }

        clock = 0;
      }

      R.draw(pos, look(), 1.18);

      if (R.gl) {

        AVATAR09.drawViewmodel(R, view);
      }

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  // ==========================================
  // TECLADO DEL CLUB
  // ==========================================

  window.addEventListener('keydown', e => {

    if (!layer) return;

    e.stopImmediatePropagation();

    if (

      e.target.matches('select,input,button') &&

      !panel.hidden &&

      e.key !== 'Escape'

    ) return;

    e.preventDefault();

    const k = e.key.toLowerCase();

    if (k === 'escape') {

      if (!panel.hidden) {

        closePanel();

      } else {

        close();
      }

      return;
    }

    if (

      k === 'e' &&

      !e.repeat &&

      panel.hidden

    ) {

      activate(aimed());

    } else {

      keys.add(k);
    }

  }, true);

  window.addEventListener('keyup', e => {

    if (!layer) return;

    e.stopImmediatePropagation();

    keys.delete(e.key.toLowerCase());

  }, true);

  window.addEventListener('blur', () => {

    keys.clear();

    joy = [0, 0];
  });

  return {

    door,

    decorate,

    open,

    isOpen: () => !!layer

  };

})();
