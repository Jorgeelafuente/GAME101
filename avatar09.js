/* ==========================================

   GAME 101 V0.9
   PLAYER IDENTITY

   Avatar, tienda, inventario y visitantes

========================================== */

'use strict';

window.AVATAR09 = (() => {

  const {
    Geometry, add, sub, mul, norm,
    dot, clamp, transform, inverse, hitBox
  } = G101;

  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];

  // ==========================================
  // CONFIGURACIÓN DE LA TIENDA
  // ==========================================

  const shop = {
    id: 'outfit',
    kind: 'shop',
    title: '101 OUTFIT',
    x: 3.3,
    z: 8.03,
    rot: Math.PI
  };

  const wardrobe = {
    id: 'wardrobe',
    kind: 'wardrobe',
    title: 'Mi personaje'
  };

  const products = [

    {
      id: 'bare',
      type: 'hands',
      name: 'Manos libres',
      price: 0,
      color: '#d5a180'
    },

    {
      id: 'street',
      type: 'hands',
      name: 'Guantes Street',
      price: 2,
      color: '#263b55'
    },

    {
      id: 'neon',
      type: 'hands',
      name: 'Guantes Neon',
      price: 3,
      color: '#42c9bd'
    },

    {
      id: 'classic',
      type: 'shoes',
      name: 'Classic White',
      price: 0,
      color: '#e9e9e1'
    },

    {
      id: 'runner',
      type: 'shoes',
      name: 'Runner Red',
      price: 3,
      color: '#d85b53'
    },

    {
      id: 'pulse',
      type: 'shoes',
      name: 'Pulse Violet',
      price: 4,
      color: '#8d73cb'
    },

    {
      id: 'blue',
      type: 'jacket',
      name: 'Chaqueta original',
      price: 0,
      color: '#416886'
    },

    {
      id: 'sunset',
      type: 'jacket',
      name: 'Chaqueta Sunset',
      price: 3,
      color: '#bf7355'
    },

    {
      id: 'forest',
      type: 'jacket',
      name: 'Chaqueta Forest',
      price: 3,
      color: '#568574'
    }

  ];

  // ==========================================
  // INVENTARIO PERSISTENTE
  // ==========================================

  const storageKey = 'game101.avatar.v1';

  const defaults = {
    hands: 'bare',
    shoes: 'classic',
    jacket: 'blue'
  };

  const baseOwned = Object.values(defaults);

  let owned = new Set(baseOwned);

  let equipped = { ...defaults };

  try {

    const s = JSON.parse(
      localStorage.getItem(storageKey)
    );

    for (const id of s?.owned || []) {

      if (products.some(p => p.id === id)) {

        owned.add(id);
      }
    }

    for (const type of Object.keys(defaults)) {

      if (

        owned.has(s?.equipped?.[type]) &&

        products.some(p =>

          p.id === s.equipped[type] &&

          p.type === type
        )

      ) {

        equipped[type] = s.equipped[type];
      }
    }

  } catch {}

  function save() {

    try {

      localStorage.setItem(

        storageKey,

        JSON.stringify({

          owned: [...owned],

          equipped

        })
      );

    } catch {}
  }

  const balance = () =>

    Number.parseInt(
      ROOM08.money.textContent,
      10
    ) || 0;

  // ==========================================
  // EQUIPAR Y COMPRAR ACCESORIOS
  // ==========================================

  function equip(id) {

    const p = products.find(
      p => p.id === id
    );

    if (!p || !owned.has(id)) {

      return false;
    }

    equipped[p.type] = id;

    save();

    return true;
  }

  function buy(id) {

    const p = products.find(
      p => p.id === id
    );

    if (!p) return false;

    // Los artículos adquiridos son gratuitos
    // al volver a equiparlos.

    if (owned.has(id)) {

      return equip(id);
    }

    if (balance() < p.price) {

      ROOM08.toast('Saldo insuficiente');

      return false;
    }

    let paid = 0;

    while (paid < p.price) {

      if (!ROOM08.pay()) {

        while (paid > 0) {

          ROOM08.refund();

          paid--;
        }

        return false;
      }

      paid++;
    }

    owned.add(id);

    equip(id);

    ROOM08.toast(
      'Equipado: ' + p.name
    );

    return true;
  }

  // COLORES DEL PERSONAJE

  const palette = () => ({

    skin: '#d5a180',

    hair: '#392d2b',

    pants: '#293a4c',

    jacket: products.find(
      p => p.id === equipped.jacket
    ).color,

    glove: equipped.hands === 'bare'

      ? null

      : products.find(
          p => p.id === equipped.hands
        ).color,

    shoes: products.find(
      p => p.id === equipped.shoes
    ).color

  });

  // ==========================================
  // GEOMETRÍAS CURVAS
  // ==========================================

  function oval(
    g, p, rx, ry, rz, c,
    n = 12, m = 6
  ) {

    const point = (a, b) => [

      p[0] + rx * Math.sin(a) * Math.cos(b),

      p[1] + ry * Math.cos(a),

      p[2] + rz * Math.sin(a) * Math.sin(b)

    ];

    for (let i = 0; i < m; i++) {

      for (let j = 0; j < n; j++) {

        const a = i * Math.PI / m;

        const b = (i + 1) * Math.PI / m;

        const u = j * 2 * Math.PI / n;

        const v = (j + 1) * 2 * Math.PI / n;

        if (i === 0) {

          g.tri(

            point(a, u),

            point(b, v),

            point(b, u),

            c
          );

        } else if (i === m - 1) {

          g.tri(

            point(a, u),

            point(a, v),

            point(b, u),

            c
          );

        } else {

          g.quad(

            point(a, u),

            point(a, v),

            point(b, v),

            point(b, u),

            c
          );
        }
      }
    }
  }

  // EXTREMIDADES ARTICULADAS

  function limb(
    g, a, b, r1, r2, c, n = 8
  ) {

    const v = norm(sub(b, a));

    const u = norm(

      cross(

        v,

        Math.abs(v[1]) > .9

          ? [1, 0, 0]

          : [0, 1, 0]
      )
    );

    const w = cross(v, u);

    const p = (q, t, r) =>

      add(

        q,

        add(

          mul(u, r * Math.cos(t)),

          mul(w, r * Math.sin(t))
        )
      );

    for (let i = 0; i < n; i++) {

      const t = i * 2 * Math.PI / n;

      const s = (i + 1) * 2 * Math.PI / n;

      g.quad(

        p(a, t, r1),

        p(a, s, r1),

        p(b, s, r2),

        p(b, t, r2),

        c
      );
    }
  }

  // ==========================================
  // MODELOS DE ZAPATILLAS
  // ==========================================

  function sneaker(g, p, c) {

    // Suela.

    oval(

      g,

      add(p, [0, -.015, .035]),

      .088, .055, .16,

      '#e6e5dc', 10, 4
    );

    // Cuerpo.

    oval(

      g,

      add(p, [0, .034, .035]),

      .084, .078, .147,

      c, 10, 5
    );

    // Cordones.

    for (let i = 0; i < 3; i++) {

      g.box(

        p[0],

        p[1] + .101,

        p[2] + .025 + i * .028,

        .085, .009, .012,

        '#e9edf0'
      );
    }
  }

  // ==========================================
  // MODELO DE MANO
  // ==========================================

  function fist(g, p, c) {

    oval(
      g, p,
      .058, .071, .052,
      c, 10, 5
    );

    // Dedos.

    for (let i = 0; i < 4; i++) {

      oval(

        g,

        add(p, [

          -.035 + i * .023,

          -.026,

          .036

        ]),

        .015, .027, .022,

        c, 6, 3
      );
    }

    // Pulgar.

    oval(

      g,

      add(p, [-.046, .009, .025]),

      .022, .035, .021,

      c, 6, 3
    );
  }

  // ==========================================
  // MODELO DE BEBIDA
  // ==========================================

  function can(g, p, c) {

    g.cylinder(

      p[0], p[1], p[2],

      .062, .18,

      c, .08, 12
    );

    g.cylinder(

      p[0], p[1] + .096, p[2],

      .061, .012,

      '#d7e1e4', .1, 12
    );

    g.cylinder(

      p[0], p[1] - .094, p[2],

      .061, .012,

      '#a8b5bd', 0, 12
    );

    g.box(

      p[0], p[1] + .104, p[2],

      .033, .009, .018,

      '#5d6e7c'
    );
  }

  // ==========================================
  // MODELO DE PAPEL ARRUGADO
  // ==========================================

  function paper(g, p, r = .105) {

    const pts = Array.from(

      { length: 9 },

      (_, i) => {

        const a = i * Math.PI * 2 / 9;

        const k = r * (

          .84 + .15 * Math.sin(i * 7)

        );

        return add(p, [

          Math.cos(a) * k,

          Math.sin(i * 5) * r * .23,

          Math.sin(a) * k

        ]);
      }
    );

    const cols = [

      '#eee8d8',

      '#c0b6a4',

      '#fff9ec',

      '#d8cfc0'

    ];

    for (let i = 0; i < pts.length; i++) {

      const j = (i + 1) % pts.length;

      g.tri(

        add(p, [.01, r * .82, 0]),

        pts[j],

        pts[i],

        cols[i % 4]
      );

      g.tri(

        add(p, [-.015, -r * .77, 0]),

        pts[i],

        pts[j],

        cols[(i + 2) % 4]
      );
    }
  }

  // ==========================================
  // CONSTRUIR PERSONAJE TRIDIMENSIONAL
  // ==========================================

  function person(
    g, p, style, options = {}
  ) {

    const old = g.place;

    g.place = {

      x: p[0],

      z: p[2],

      rot: options.rot || 0

    };

    const phase = options.phase || 0;

    const movement = options.movement || 0;

    const s = Math.sin(phase) * .24 * movement;

    const bob = Math.abs(s) * .09;

    const h = options.height || 1;

    const P = (x, y, z) => [

      x,

      y * h + bob,

      z

    ];

    const skin = style.skin;

    const jacket = style.jacket;

    const glove = style.glove || skin;

    const first = !!options.first;

    // ========================================
    // CABEZA Y ROSTRO
    // ========================================

    if (!first) {

      // Sombra de contacto.

      g.cylinder(

        0, .012, 0,

        .26, .009,

        '#26333b', 0, 14
      );

      // Cabeza.

      oval(

        g, P(0, 1.64, 0),

        .132, .173 * h, .122,

        skin, 14, 7
      );

      // Pelo.

      oval(

        g, P(0, 1.77, -.018),

        .139, .092 * h, .133,

        style.hair, 14, 5
      );

      oval(

        g, P(0, 1.65, -.083),

        .133, .096, .065,

        style.hair, 12, 5
      );

      // Orejas, ojos y cejas.

      for (const d of [-1, 1]) {

        oval(

          g, P(d * .129, 1.64, 0),

          .023, .043, .027,

          skin, 8, 4
        );

        oval(

          g, P(d * .051, 1.67, .113),

          .027, .017, .012,

          '#ede7dd', 8, 4
        );

        oval(

          g, P(d * .050, 1.67, .125),

          .012, .013, .008,

          '#3b3433', 6, 4
        );

        g.box(

          d * .052,

          1.704 * h + bob,

          .113,

          .048, .009, .015,

          style.hair
        );
      }

      // Nariz.

      oval(

        g, P(0, 1.63, .127),

        .024, .033, .032,

        skin, 8, 4
      );

      // Boca.

      g.box(

        0, 1.573 * h + bob, .115,

        .049, .008, .013,

        '#995f56'
      );

      // Cuello.

      limb(

        g,

        P(0, 1.40, 0),

        P(0, 1.52, 0),

        .074, .070,

        skin
      );
    }

    // ========================================
    // CUERPO Y ROPA
    // ========================================

    if (!first) {

      oval(

        g, P(0, 1.20, 0),

        .205, .265 * h, .122,

        jacket, 12, 6
      );
    }

    oval(

      g,

      P(0, .90, first ? -.04 : 0),

      .165,

      .115 * h,

      first ? .085 : .105,

      style.pants, 10, 5
    );

    if (!first) {

      // Capucha.

      oval(

        g, P(0, 1.41, -.09),

        .148, .102, .094,

        jacket, 10, 5
      );

      // Cremallera.

      g.box(

        0, 1.20 * h + bob, .119,

        .016, .40 * h, .012,

        '#c7c7c1'
      );

      // Bolsillos.

      for (const d of [-1, 1]) {

        g.box(

          d * .105,

          1.05 * h + bob,

          .10,

          .079, .014, .025,

          '#263849'
        );
      }

      // Detalle de la chaqueta.

      g.box(

        -.11, 1.32 * h + bob, .103,

        .057, .044, .017,

        '#e9d7a7'
      );
    }

    // ========================================
    // PIERNAS Y ANIMACIÓN DE CAMINAR
    // ========================================

    for (const d of [-1, 1]) {

      const step = d * s;

      const lift = Math.max(

        0,

        Math.sin(phase + d * Math.PI / 2)

      ) * .075 * movement;

      const hip = P(

        d * .093,

        .89,

        first ? -.04 : 0
      );

      const knee = [

        d * .098,

        .47 * h + lift * .35,

        step * .45 + (first ? .13 : 0)

      ];

      const foot = [

        d * .10,

        .105 + lift,

        step + (first ? .23 : 0)

      ];

      limb(

        g, hip, knee,

        .085, .069,

        style.pants
      );

      oval(

        g, knee,

        .070, .080, .072,

        style.pants, 8, 4
      );

      limb(

        g, knee, foot,

        .067, .052,

        style.pants
      );

      sneaker(g, foot, style.shoes);

      if (first) continue;

      // ======================================
      // BRAZOS Y ANIMACIONES
      // ======================================

      let shoulder = P(

        d * .205,

        1.38,

        0
      );

      let elbow = P(

        d * .26,

        1.13,

        -step * .65
      );

      let hand = P(

        d * .28,

        .95,

        -step
      );

      // Visitante jugando a una máquina.

      if (options.act === 'play') {

        elbow = P(

          d * .25,

          1.16,

          .19
        );

        hand = P(

          d * .20,

          1.25,

          .36 + Math.sin(
            phase * 2 + d
          ) * .035
        );

      // Beber, fumar o llevar un objeto.

      } else if (

        d === 1 &&

        (

          options.act === 'drink' ||

          options.act === 'smoke' ||

          options.drinking ||

          options.item

        )

      ) {

        elbow = P(.27, 1.13, .14);

        const sip = options.drinking

          ? Math.sin(

              Math.PI *

              clamp(options.sip || 0, 0, 1)
            )

          : options.act === 'drink' ||

            options.act === 'smoke'

            ? (.5 + .5 * Math.sin(phase)) * .9

            : 0;

        hand = P(

          .19,

          1.13 + .30 * sip,

          .29
        );

      // Visitante hablando.

      } else if (

        d === 1 &&

        options.act === 'talk'

      ) {

        hand = P(

          .35,

          1.20 + Math.sin(phase) * .14,

          .20
        );
      }

      limb(

        g, shoulder, elbow,

        .085, .060,

        jacket
      );

      limb(

        g, elbow, hand,

        .060, .041,

        jacket
      );

      fist(g, hand, glove);

      // Objeto en la mano.

      if (

        d === 1 &&

        options.item === 'paper'

      ) {

        paper(

          g,

          add(hand, [0, .045, .055]),

          .082
        );
      }

      if (

        d === 1 &&

        (

          options.item === 'drink' ||

          options.act === 'drink' ||

          options.drinking

        )

      ) {

        can(

          g,

          add(hand, [0, .07, .07]),

          options.drinkColor || '#d85b53'
        );
      }

      // Animación ambiental.

      if (

        d === 1 &&

        options.act === 'smoke'

      ) {

        g.box(

          hand[0],

          hand[1] + .045,

          hand[2] + .065,

          .022, .022, .10,

          '#dad6ca'
        );

        for (let i = 0; i < 2; i++) {

          const t = (

            phase * .18 + i * .5

          ) % 1;

          oval(

            g,

            add(hand, [

              t * .07,

              .10 + t * .34,

              .09

            ]),

            .02 + t * .02,

            .025,

            .02 + t * .02,

            '#7d838c',

            6, 3
          );
        }
      }
    }

    g.place = old;
  }

  // ==========================================
  // BRAZOS TRIDIMENSIONALES EN PRIMERA PERSONA
  // ==========================================

  function arms(
    g, eye, target, fov,
    aspect, style, options
  ) {

    const local = new Geometry();

    local.layer = 5;

    const f = norm(sub(target, eye));

    const r = norm(cross(f, [0, 1, 0]));

    const u = cross(r, f);

    const back = mul(f, -1);

    // Adaptar manos al tamaño de la pantalla.

    const span = clamp(

      Math.tan(fov / 2) * aspect,

      .26, 1.2
    );

    const x = Math.min(.30, span * .36);

    const glove = style.glove || style.skin;

    const bob =

      Math.sin(options.phase || 0) *

      .023 *

      (options.movement || 0);

    for (const d of [-1, 1]) {

      const grip =

        d === 1 &&

        (options.item || options.drinking);

      const a = [

        d * (x + .10),

        -.49,

        -.13

      ];

      const elbow = [

        d * (x + .085),

        -.43,

        -.33

      ];

      const p = [

        d * x,

        -.29 + bob,

        -.54

      ];

      if (grip) {

        p[1] = -.20;

        p[2] = -.59;
      }

      // Postura para apuntar.

      if (options.aim && d === 1) {

        p[0] *= .65;

        p[1] = -.18;
      }

      // Animación de beber.

      if (options.drinking && d === 1) {

        const sip = Math.sin(

          Math.PI *

          clamp(options.sip || 0, 0, 1)
        );

        p[0] *= 1 - .60 * sip;

        p[1] += .10 * sip;

        p[2] += .24 * sip;
      }

      limb(

        local, a, elbow,

        .087, .067,

        style.jacket, 10
      );

      limb(

        local, elbow, p,

        .066, .044,

        style.jacket, 10
      );

      // Palma.

      oval(

        local, p,

        .045, .060, .052,

        glove, 12, 6
      );

      // Dedos.

      for (let i = 0; i < 4; i++) {

        oval(

          local,

          add(p, [

            -.028 + i * .018,

            .026,

            -.03

          ]),

          .013, .028, .023,

          glove, 7, 4
        );
      }

      // Pulgar.

      oval(

        local,

        add(p, [-d * .042, .014, -.008]),

        .021, .031, .023,

        glove, 8, 4
      );

      // Papel en la mano.

      if (

        d === 1 &&

        options.item === 'paper'

      ) {

        paper(

          local,

          add(p, [0, .065, -.047])
        );
      }

      // Bebida en la mano.

      if (

        d === 1 &&

        (

          options.item === 'drink' ||

          options.drinking

        )

      ) {

        can(

          local,

          add(p, [0, .076, -.035]),

          options.drinkColor || '#d85b53'
        );
      }
    }

    // Transformar desde la cámara al mundo 3D.

    const rotate = p =>

      add(

        add(

          mul(r, p[0]),

          mul(u, p[1])
        ),

        mul(back, p[2])
      );

    for (let i = 0; i < local.data.length; i += 12) {

      const p = add(

        eye,

        rotate(local.data.slice(i, i + 3))
      );

      const n = rotate(

        local.data.slice(i + 3, i + 6)
      );

      g.data.push(

        ...p,

        ...n,

        ...local.data.slice(i + 6, i + 12)
      );
    }

    for (const m of local.meta) {

      g.meta.push({

        center: add(eye, rotate(m.center)),

        layer: 5

      });
    }
  }

  // ==========================================
  // DIBUJAR EL AVATAR DEL JUGADOR
  // ==========================================

  function drawPlayer(
    g, walk, eye, target,
    fov, aspect, options, view = g
  ) {

    const style = palette();

    g.layer = options.third ? 3 : 4;

    if (options.third) {

      // Cuerpo completo.

      person(

        g,

        walk.pos,

        style,

        {

          ...options,

          rot: Math.PI - walk.yaw

        }
      );

    } else {

      // Piernas visibles al mirar hacia abajo.

      if (!options.seated) {

        person(

          g,

          walk.pos,

          style,

          {

            ...options,

            first: true,

            rot: Math.PI - walk.yaw

          }
        );
      }

      arms(

        view,

        eye,

        target,

        fov,

        aspect,

        style,

        options
      );
    }
  }

  // ==========================================
  // SEGUNDA PASADA DE RENDERIZADO WEBGL
  // ==========================================

  function drawViewmodel(R, mesh) {

    if (!R.gl || !mesh || !mesh.count) {

      return;
    }

    const gl = R.gl;

    // Evitar que las paredes oculten las manos.

    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.bindBuffer(

      gl.ARRAY_BUFFER,

      mesh.buffer
    );

    const sizes = [3, 3, 3, 1, 2];

    let offset = 0;

    R.attrs.forEach((a, i) => {

      gl.enableVertexAttribArray(a);

      gl.vertexAttribPointer(

        a,

        sizes[i],

        gl.FLOAT,

        false,

        48,

        offset * 4
      );

      offset += sizes[i];
    });

    gl.uniform1f(

      R.uniform.uTextured,

      0
    );

    gl.drawArrays(

      gl.TRIANGLES,

      0,

      mesh.count
    );
  }

  // ==========================================
  // CÁMARA DE SEGUIMIENTO
  // ==========================================

  function camera(
    walk, machines, furniture
  ) {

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

    const anchor = add(

      walk.pos,

      [0, .09, 0]
    );

    const delta = add(

      add(

        mul(f, -3.15),

        mul(r, .50)
      ),

      [0, .55, 0]
    );

    const distance = Math.hypot(...delta);

    const d = norm(delta);

    let length = distance;

    const clip = t => {

      if (Number.isFinite(t) && t > .001) {

        length = Math.min(

          length,

          Math.max(0, t - .15)
        );
      }
    };

    // Paredes.

    for (const i of [0, 2]) {

      if (Math.abs(d[i]) > 1e-6) {

        clip(

          (

            (d[i] > 0 ? 8.26 : -8.26) -

            anchor[i]

          ) / d[i]
        );
      }
    }

    // Máquinas.

    for (const m of machines) {

      const o = inverse(anchor, m);

      const v = sub(

        inverse(add(anchor, d), m),

        o
      );

      clip(

        hitBox(

          o, v,

          [

            -m.w / 2 - .12,

            0,

            m.kind ? -1.47 : -.77

          ],

          [

            m.w / 2 + .12,

            m.kind ? 2.77 : 3.26,

            m.kind ? 1.62 : 1.12

          ]
        )
      );
    }

    // Mobiliario.

    for (const q of furniture) {

      clip(

        hitBox(

          anchor, d,

          [

            q.x - q.w / 2 - .12,

            0,

            q.z - q.d / 2 - .12

          ],

          [

            q.x + q.w / 2 + .12,

            (q.h || 1.45) + .12,

            q.z + q.d / 2 + .12

          ]
        )
      );
    }

    const forward = [

      f[0] * Math.cos(walk.pitch),

      Math.sin(walk.pitch),

      f[2] * Math.cos(walk.pitch)

    ];

    // Primera persona temporal si falta espacio.

    if (length < .82) {

      return {

        eye: walk.pos.slice(),

        target: add(walk.pos, forward),

        third: false

      };
    }

    const eye = add(

      anchor,

      mul(d, length)
    );

    return {

      eye,

      target: add(

        add(

          walk.pos,

          mul(forward, 4.6)
        ),

        [0, -.55, 0]
      ),

      third: true

    };
  }

  // ==========================================
  // CONSTRUIR TIENDA 101 OUTFIT
  // ==========================================

  function decorate(
    g, furniture, sign
  ) {

    furniture.push({

      x: shop.x,

      z: shop.z,

      w: 1.70,

      d: .86,

      h: 2.48

    });

    g.place = shop;

    g.layer = 3;

    // Estructura.

    g.box(

      0, 1.24, 0,

      1.70, 2.48, .86,

      '#263d4a'
    );

    g.box(

      0, 1.24, .45,

      1.51, 2.25, .10,

      '#152635'
    );

    // Iluminación lateral.

    for (const side of [-1, 1]) {

      g.box(

        side * .79,

        1.22,

        .53,

        .055, 2.24, .06,

        '#72d5c7', .85
      );
    }

    // Baldas de madera.

    for (const y of [.45, 1.02, 1.75]) {

      g.box(

        0, y, .54,

        1.40, .065, .30,

        '#ae8b68'
      );
    }

    // Artículos del expositor.

    for (const i of [-1, 0, 1]) {

      const x = i * .44;

      // Zapatillas.

      sneaker(

        g,

        [x, .57, .60],

        [

          '#e9e9e1',

          '#d85b53',

          '#8d73cb'

        ][i + 1]
      );

      // Guantes.

      const glove = [

        '#d5a180',

        '#263b55',

        '#42c9bd'

      ][i + 1];

      oval(

        g, [x, 1.17, .62],

        .085, .095, .044,

        glove, 10, 5
      );

      for (let j = 0; j < 4; j++) {

        oval(

          g,

          [

            x - .052 + j * .035,

            1.28 - Math.abs(j - 1.5) * .012,

            .62

          ],

          .019, .063, .029,

          glove, 8, 4
        );
      }

      oval(

        g,

        [x + .087, 1.19, .62],

        .027, .049, .033,

        glove, 8, 4
      );

      g.box(

        x, 1.085, .62,

        .135, .041, .070,

        '#344553'
      );

      // Chaquetas.

      const jacket = [

        '#416886',

        '#bf7355',

        '#568574'

      ][i + 1];

      oval(

        g,

        [x, 1.96, .59],

        .120, .15, .07,

        jacket, 10, 5
      );

      for (const d of [-1, 1]) {

        limb(

          g,

          [x + d * .095, 2.045, .59],

          [x + d * .157, 1.86, .59],

          .047, .031,

          jacket
        );

        g.box(

          x + d * .157,

          1.85,

          .59,

          .056, .031, .061,

          '#263848'
        );
      }

      // Cremallera y percha.

      g.box(

        x, 1.96, .659,

        .010, .25, .012,

        '#d7cdb5'
      );

      g.box(

        x, 1.82, .59,

        .20, .030, .13,

        '#273b48'
      );

      g.box(

        x, 2.115, .58,

        .21, .012, .02,

        '#a8b1b8'
      );

      g.box(

        x, 2.15, .58,

        .015, .065, .016,

        '#a8b1b8'
      );
    }

    g.place = null;

    // Rótulo de la tienda.

    sign(

      shop,

      0, 2.34, .57,

      1.40, .22,

      '101 OUTFIT',

      'ACCESORIOS',

      '#73f7e6',

      3
    );
  }

  // ==========================================
  // INTERFAZ DE TIENDA E INVENTARIO
  // ==========================================

  function ui(parent, shopping, beep) {

    parent.replaceChildren();

    parent.classList.add('outfit09');

    let category = 'hands';

    const title = document.createElement('div');

    title.className = 'outfitTitle';

    title.textContent = shopping

      ? '101 OUTFIT'

      : 'MI INVENTARIO';

    parent.append(title);

    const tabs = document.createElement('div');

    tabs.className = 'outfitTabs';

    parent.append(tabs);

    const items = document.createElement('div');

    items.className = 'outfitItems';

    parent.append(items);

    const status = document.createElement('div');

    status.className = 'outfitStatus';

    parent.append(status);

    function render() {

      tabs.replaceChildren();

      items.replaceChildren();

      // Categorías.

      for (const [id, label] of [

        ['hands', 'Manos'],

        ['shoes', 'Zapatillas'],

        ['jacket', 'Chaquetas']

      ]) {

        const b = document.createElement('button');

        b.textContent = label;

        b.type = 'button';

        b.setAttribute(

          'aria-pressed',

          String(category === id)
        );

        b.onclick = () => {

          category = id;

          render();
        };

        tabs.append(b);
      }

      // Productos.

      for (const p of products.filter(p =>

        p.type === category &&

        (shopping || owned.has(p.id))

      )) {

        const b = document.createElement('button');

        b.type = 'button';

        b.className = 'outfitItem';

        const swatch = document.createElement('i');

        swatch.style.background = p.color;

        const label = document.createElement('strong');

        label.textContent = p.name;

        const price = document.createElement('small');

        price.textContent =

          equipped[p.type] === p.id

            ? 'Equipado'

            : owned.has(p.id)

              ? 'Equipar'

              : p.price + ' € · Comprar';

        b.disabled =

          equipped[p.type] === p.id ||

          (

            !owned.has(p.id) &&

            balance() < p.price

          );

        b.append(swatch, label, price);

        b.onclick = () => {

          if (

            shopping

              ? buy(p.id)

              : equip(p.id)

          ) {

            beep(540);
          }

          render();
        };

        items.append(b);
      }

      status.textContent =

        'Saldo: ' + balance() +

        ' € · ' + owned.size +

        ' accesorios';
    }

    render();
  }

  // ==========================================
  // NAVEGACIÓN DE VISITANTES
  // ==========================================

  function createCrowd(canWalk) {

    const N = 33;

    const step = .50;

    const points = [];

    const valid = new Uint8Array(N * N);

    const pos = i => [

      (i % N - 16) * step,

      1.72,

      (Math.floor(i / N) - 16) * step

    ];

    // Detectar puntos transitables.

    for (let i = 0; i < N * N; i++) {

      if (canWalk(pos(i))) {

        valid[i] = 1;

        points.push(i);
      }
    }

    function nearest(x, z) {

      let best = -1;

      let dist = Infinity;

      for (const i of points) {

        const p = pos(i);

        const d = Math.hypot(

          p[0] - x,

          p[2] - z
        );

        if (d < dist) {

          dist = d;

          best = i;
        }
      }

      return best;
    }

    // Búsqueda de ruta por cuadrícula.

    function route(from, to) {

      if (from < 0 || to < 0) {

        return [];
      }

      const parent = new Int32Array(N * N);

      parent.fill(-2);

      parent[from] = -1;

      const queue = [from];

      for (

        let k = 0;

        k < queue.length && parent[to] === -2;

        k++

      ) {

        const i = queue[k];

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

            !valid[j] ||

            parent[j] !== -2

          ) continue;

          const mid = mul(

            add(pos(i), pos(j)),

            .5
          );

          if (!canWalk(mid)) continue;

          parent[j] = i;

          queue.push(j);
        }
      }

      if (parent[to] === -2) {

        return [];
      }

      const path = [];

      for (

        let i = to;

        i !== from && i >= 0;

        i = parent[i]

      ) {

        path.push(pos(i));
      }

      return path.reverse();
    }

    // ========================================
    // DESTINOS DE LOS VISITANTES
    // ========================================

    const destinations = [

      [0, 2, 'talk'],

      [-4.7, -4.65, 'play'],

      [0, -4.65, 'play'],

      [4.7, -4.65, 'play'],

      [-6.3, -.2, 'play'],

      [6.3, -.2, 'play'],

      [-4.3, 6.5, 'drink'],

      [4.3, 6.5, 'drink'],

      [0, -2.5, 'talk'],

      [0, 6.6, 'idle'],

      [-5.8, 7.0, 'smoke']

    ];

    const people = destinations

      .slice(0, 7)

      .map((d, i) => ({

        p: pos(nearest(d[0], d[1])),

        rot: d[2] === 'play'

          ? (

              d[0] < -5

                ? -Math.PI / 2

                : d[0] > 5

                  ? Math.PI / 2

                  : Math.PI

            )

          : i * .8,

        phase: i,

        wait: 2 + i * .45,

        path: [],

        act: d[2],

        goal: null,

        stuck: 0,

        style: {

          jacket: [

            '#b05463',

            '#3c8495',

            '#927044',

            '#5969a0',

            '#567e60',

            '#86719d',

            '#b0a191'

          ][i],

          skin: [

            '#d4a17c',

            '#9e6d4d',

            '#e0b69a'

          ][i % 3],

          hair: [

            '#382b29',

            '#242632',

            '#806043'

          ][i % 3],

          pants: '#303e50',

          shoes: [

            '#d9d6cb',

            '#c1745b',

            '#9eb3bd'

          ][i % 3],

          glove: null

        }

      }));

    // Seleccionar siguiente actividad.

    function choose(p) {

      const d = destinations[

        Math.floor(

          Math.random() * destinations.length
        )

      ];

      p.goal = d;

      p.path = route(

        nearest(p.p[0], p.p[2]),

        nearest(d[0], d[1])
      );

      p.stuck = 0;

      if (p.path.length) {

        p.act = 'walk';

      } else {

        p.wait = 1;

        p.act = 'idle';
      }
    }

    // ========================================
    // ACTUALIZAR LOS VISITANTES
    // ========================================

    function update(g, dt, player) {

      dt = Math.min(.30, dt);

      for (const p of people) {

        p.phase += dt *

          (p.act === 'walk' ? 7 : 2);

        if (p.path.length) {

          const q = p.path[0];

          const v = sub(q, p.p);

          const dist = Math.hypot(

            v[0],

            v[2]
          );

          // Llegar al destino.

          if (dist < .055) {

            p.path.shift();

            if (!p.path.length) {

              p.act = p.goal[2];

              p.wait = 3 + Math.random() * 5;

              p.rot = p.act === 'play'

                ? Math.atan2(

                    p.p[0] < -5

                      ? -1

                      : p.p[0] > 5

                        ? 1

                        : 0,

                    Math.abs(p.p[0]) > 5

                      ? 0

                      : -1
                  )

                : Math.random() * Math.PI * 2;
            }

          } else {

            const next = add(

              p.p,

              mul(

                norm(v),

                Math.min(dist, dt * .85)
              )
            );

            // Evitar otros visitantes y al jugador.

            const blocked =

              Math.hypot(

                next[0] - player[0],

                next[2] - player[2]

              ) < .57 ||

              people.some(o =>

                o !== p &&

                Math.hypot(

                  next[0] - o.p[0],

                  next[2] - o.p[2]

                ) < .49
              );

            if (!blocked && canWalk(next)) {

              p.p = next;

              p.rot = Math.atan2(v[0], v[2]);

              p.stuck = 0;

            } else if ((p.stuck += dt) > 1.4) {

              // Buscar otra ruta si se bloquea.

              p.path = [];

              p.act = 'idle';

              p.wait = .5 + Math.random();
            }
          }

        } else if ((p.wait -= dt) <= 0) {

          choose(p);
        }

        // Construcción del personaje.

        person(

          g,

          p.p,

          p.style,

          {

            rot: p.rot,

            phase: p.phase,

            movement:

              p.act === 'walk' && p.stuck === 0

                ? 1

                : 0,

            act: p.act,

            height:

              .94 + (people.indexOf(p) % 3) * .035

          }
        );
      }
    }

    // Separación física básica del jugador.

    function allowsMove(from, to) {

      return people.every(p => {

        const a = Math.hypot(

          from[0] - p.p[0],

          from[2] - p.p[2]
        );

        const b = Math.hypot(

          to[0] - p.p[0],

          to[2] - p.p[2]
        );

        return b >= .48 || b > a;
      });
    }

    return {

      update,

      allowsMove

    };
  }

  // ==========================================
  // FUNCIONES PÚBLICAS
  // ==========================================

  return {

    shop,

    wardrobe,

    decorate,

    ui,

    drawPlayer,

    drawViewmodel,

    camera,

    createCrowd,

    buy,

    equip,

    palette

  };

})();
