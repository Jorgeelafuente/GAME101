/* ==========================================
   GAME 101 V1.0.1
   Escenario único y mobiliario
========================================== */

'use strict';

window.LIFE = (() => {

  const {
    add, sub, mul, norm, clamp, transform
  } = G101;

  const zones = [

    {
      id: 'seatL',
      title: 'Sofá izquierdo',
      x: -7,
      z: 5,
      rot: Math.PI / 2,
      kind: 'seat'
    },

    {
      id: 'seatR',
      title: 'Sofá derecho',
      x: 7,
      z: 5,
      rot: -Math.PI / 2,
      kind: 'seat'
    },

    {
      id: 'football',
      title: 'Futbolín libre',
      x: -3.4,
      z: 3.3,
      rot: 0,
      kind: 'football'
    },

    {
      id: 'pool',
      title: 'Billar libre',
      x: 3.4,
      z: 3.3,
      rot: 0,
      kind: 'pool'
    }

  ];

  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];

  // GEOMETRÍAS CURVAS

  function oval(
    g, x, y, z, rx, ry, rz, c,
    n = 12, m = 6
  ) {

    const p = (a, b) => [
      x + rx * Math.sin(a) * Math.cos(b),
      y + ry * Math.cos(a),
      z + rz * Math.sin(a) * Math.sin(b)
    ];

    for (let i = 0; i < m; i++) {

      for (let j = 0; j < n; j++) {

        const a = i * Math.PI / m;
        const b = (i + 1) * Math.PI / m;
        const u = j * 2 * Math.PI / n;
        const v = (j + 1) * 2 * Math.PI / n;

        g.quad(
          p(a, u),
          p(a, v),
          p(b, v),
          p(b, u),
          c
        );
      }
    }
  }

  function tube(g, a, b, r, c) {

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

    const p = (q, t) => add(
      q,
      add(
        mul(u, r * Math.cos(t)),
        mul(w, r * Math.sin(t))
      )
    );

    for (let i = 0; i < 8; i++) {

      const t = i * Math.PI / 4;
      const s = (i + 1) * Math.PI / 4;

      g.quad(
        p(a, t),
        p(a, s),
        p(b, s),
        p(b, t),
        c
      );
    }
  }

  // ==========================================
  // CONSTRUIR SALÓN
  // ==========================================

  function build(g, sign, machines, furniture) {

    const B = (...a) => g.box(...a);

    const C = (...a) => g.cylinder(...a);

    const block = (x, z, w, d, h) =>
      furniture.push({ x, z, w, d, h });

    // SUELO CONTINUO

    g.layer = 0;

    B(
      0, -.15, 0,
      18, .30, 18,
      '#344d53'
    );

    g.layer = .08;

    let seed = 101;

    const rand = () => (
      (seed = (
        Math.imul(seed, 1664525) + 1013904223
      ) >>> 0) / 4294967296
    );

    for (let i = 0; i < 500; i++) {

      const x = rand() * 17.4 - 8.7;
      const z = rand() * 17.4 - 8.7;
      const r = .025 + rand() * .05;

      g.tri(

        [x, .004, z + r],

        [x + r, .004, z - r],

        [x - r, .004, z - r],

        [
          '#537780',
          '#456671',
          '#6c8688',
          '#9b947f'
        ][i % 4]
      );
    }

    // PASILLO Y ALFOMBRAS

    g.layer = .2;

    B(
      0, .018, 0,
      2.4, .02, 16.5,
      '#29353b'
    );

    for (const s of [-1, 1]) {

      B(
        s * 1.17, .039, 0,
        .045, .02, 16.5,
        '#69c8c0', .7
      );

      B(
        s * 4.8, .019, 4,
        5.8, .018, 4.7,
        '#403d43'
      );

      B(
        s * 4.8, .032, 1.8,
        5.5, .008, .035,
        '#97816c'
      );

      B(
        s * 4.8, .032, 6.2,
        5.5, .008, .035,
        '#97816c'
      );
    }

    // ========================================
    // PAREDES Y ENTRADA
    // ========================================

    g.layer = 1;

    B(
      0, 2.4, -9,
      18.3, 4.8, .22,
      '#363e43'
    );

    B(
      -5.325, 2.4, 9,
      7.65, 4.8, .22,
      '#363e43'
    );

    B(
      5.325, 2.4, 9,
      7.65, 4.8, .22,
      '#363e43'
    );

    B(
      0, 3.8, 9,
      3, 2, .22,
      '#363e43'
    );

    B(
      0, -.12, 9.3,
      3.2, .24, 1.3,
      '#33474a'
    );

    B(
      0, 1.35, 9.65,
      3.1, 2.7, .1,
      '#10171d'
    );

    for (const s of [-1, 1]) {

      B(
        s * 9, 2.4, 0,
        .22, 4.8, 18,
        '#353f45'
      );

      for (let v = -7.6; v < 8.5; v += 2) {

        B(
          s * 8.83, 2.2, v,
          .13, 3.8, 1.8,
          '#41494f'
        );

        B(
          s * 8.72, 2.2, v + .94,
          .17, 4.4, .12,
          '#626970'
        );

        if (s < 0 || Math.abs(v) > 2.45) {

          B(
            v, 2.2, s * 8.83,
            1.8, 3.8, .13,
            '#41494f'
          );
        }
      }

      // ILUMINACIÓN PERIMETRAL

      for (const y of [.22, 3.8, 4.38]) {

        B(
          s * 8.61, y, 0,
          .05, .05, 17.2,
          '#79b9b8', .7
        );

        if (s < 0 || y > 2.8) {

          B(
            0, y, s * 8.61,
            17.2, .045, .05,
            '#79b9b8', .7
          );

        } else {

          for (const a of [-1, 1]) {

            B(
              a * 5.15, y, 8.61,
              6.9, .045, .05,
              '#79b9b8', .7
            );
          }
        }
      }
    }

    // TECHO Y LUMINARIAS

    B(
      0, 4.85, 0,
      18, .20, 18,
      '#272e36'
    );

    for (const z of [-7, -3.5, 0, 3.5, 7]) {

      B(
        0, 4.66, z,
        17.7, .22, .24,
        '#414854'
      );

      for (const x of [-5, 0, 5]) {

        B(
          x, 4.49, z,
          2.7, .12, .34,
          '#1b242c'
        );

        B(
          x, 4.41, z,
          2.5, .04, .22,
          '#ffe6c4', 1
        );
      }
    }

    // ÚNICOS CARTELES GENERALES

    g.layer = 2;

    sign(
      { x: 0, z: -8.48 },
      0, 3.98, 0,
      7, .65,
      'GAME 101',
      'ARCADE LIFE',
      '#73f7e6', 2
    );

    sign(
      { x: 0, z: 8.55, rot: Math.PI },
      0, 3.02, 0,
      2.2, .38,
      'SALIDA',
      'EXIT',
      '#69ed9a', 2
    );

    // INTERRUPTOR

    B(
      2.05, 1.34, 8.48,
      .23, .34, .075,
      '#4e5864'
    );

    B(
      2.05, 1.34, 8.435,
      .18, .27, .028,
      '#dfdcd2'
    );

    // MARCO DE LA PUERTA

    for (const s of [-1, 1]) {

      B(
        s * 1.57, 1.35, 8.68,
        .12, 2.7, .15,
        '#737b83'
      );
    }

    B(
      0, 2.72, 8.68,
      3.25, .12, .15,
      '#737b83'
    );

    // ========================================
    // ZONAS DE DESCANSO
    // ========================================

    g.layer = 3;

    for (const s of [-1, 1]) {

      const x = s * 7;
      const z = 5;
      const tx = s * 5.25;

      block(x, z, 1.5, 3.2, 1.45);

      B(
        x, .33, z,
        1.3, .42, 3.05,
        '#483041'
      );

      B(
        x + s * .55, 1, z,
        .23, .9, 3.1,
        '#75475b'
      );

      for (const dz of [-.9, 0, .9]) {

        B(
          x - s * .04, .65, z + dz,
          1.06, .22, .86,
          '#ab737e'
        );

        B(
          x + s * .38, 1.03, z + dz,
          .21, .56, .86,
          '#966476'
        );
      }

      for (const dz of [-1.4, 1.4]) {

        B(
          x, .82, z + dz,
          1.28, .32, .25,
          '#82546a'
        );
      }

      // MESAS

      block(tx, z, 1.45, 1.45, .94);

      C(
        tx, .83, z,
        .68, .12,
        '#a5815f', 0, 24
      );

      C(
        tx, .43, z,
        .09, .8,
        '#87919f'
      );

      C(
        tx, .05, z,
        .39, .09,
        '#282e3a'
      );

      C(
        tx - .2, 1, z + .2,
        .065, .22,
        '#b74558', 0, 12
      );

      C(
        tx + .23, 1, z - .15,
        .065, .22,
        '#458ac9', 0, 12
      );

      // LÁMPARAS DE PIE

      const lx = s * 8.03;
      const lz = 6.1;

      C(
        lx, .045, lz,
        .23, .09,
        '#27353e'
      );

      C(
        lx, .9, lz,
        .035, 1.7,
        '#ad9c84'
      );

      B(
        lx, 1.84, lz,
        .46, .36, .46,
        '#d6ae78', .3
      );

      block(lx, lz, .48, .48, 2.05);

      // PAPELERAS HUECAS

      const bx = s * 7.9;
      const bz = 7.3;

      const p = (a, r, y) => [

        bx + Math.cos(a) * r,

        y,

        bz + Math.sin(a) * r

      ];

      for (let i = 0; i < 20; i++) {

        const a = i * Math.PI / 10;
        const b = (i + 1) * Math.PI / 10;

        g.quad(
          p(b, .32, .04),
          p(a, .32, .04),
          p(a, .32, .87),
          p(b, .32, .87),
          '#4d5965'
        );

        g.quad(
          p(a, .225, .06),
          p(b, .225, .06),
          p(b, .225, .87),
          p(a, .225, .87),
          '#20262e'
        );

        g.quad(
          p(a, .34, .87),
          p(a, .225, .87),
          p(b, .225, .87),
          p(b, .34, .87),
          '#929da5'
        );
      }

      C(
        bx, .055, bz,
        .225, .035,
        '#11161d', 0, 20
      );

      block(bx, bz, .7, .7, .87);
    }

    // ========================================
    // FUTBOLÍN Y BILLAR
    // ========================================

    for (const q of zones.filter(
      q => q.kind !== 'seat'
    )) {

      block(q.x, q.z, 1.65, 2.6, 1.45);

      g.place = q;

      for (const x of [-.61, .61]) {

        for (const z of [-1.03, 1.03]) {

          B(
            x, .46, z,
            .15, .9, .15,
            '#3b2927'
          );
        }
      }

      B(
        0, .96, 0,
        1.55, .18, 2.45,
        '#835f43'
      );

      B(
        0, 1.065, 0,
        1.36, .04, 2.21,
        '#2e6a51'
      );

      for (const s of [-1, 1]) {

        B(
          s * .73, 1.15, 0,
          .12, .22, 2.45,
          '#856344'
        );

        B(
          0, 1.15, s * 1.17,
          1.5, .22, .12,
          '#856344'
        );
      }

      if (q.kind === 'football') {

        B(
          0, 1.09, 0,
          1.34, .012, .025,
          '#e7e5cd'
        );

      } else {

        for (const x of [-.65, .65]) {

          for (const z of [-1.08, 0, 1.08]) {

            C(
              x, 1.1, z,
              .085, .025,
              '#11171d', 0, 12
            );
          }
        }
      }

      g.place = null;
    }

    // ========================================
    // MÁQUINAS RECREATIVAS
    // Una sola construcción por máquina
    // ========================================

    for (const m of machines) {

      const w = m.w;
      const c = m.c;

      g.place = m;

      B(
        0, .055, 0,
        w + .08, .11,
        m.kind ? 2.9 : 1.55,
        '#151c21'
      );

      // SIMULADORES

      if (m.kind) {

        B(
          0, .36, .15,
          w, .52, 2.65,
          '#354048'
        );

        B(
          0, 1.75, -.87,
          w - .16, 1.12, .23,
          '#465368'
        );

        B(
          0, 1.75, -.735,
          w - .28, .94, .06,
          '#080d16'
        );

        B(
          0, 2.44, -.87,
          w, .33, .28,
          '#242f42'
        );

        if (m.kind === 'car') {

          for (const x of [-.65, .65]) {

            for (const z of [-.65, .83]) {

              oval(
                g, x, .32, z,
                .15, .25, .25,
                '#171c24'
              );
            }
          }

          B(
            0, .8, .82,
            .82, .28, .7,
            '#323943'
          );

          B(
            0, 1.2, 1.15,
            .82, .8, .22,
            '#4e6073'
          );

          B(
            0, 1.13, -.13,
            1.25, .25, .4,
            '#303b4f'
          );

          // VOLANTE

          for (let i = 0; i < 20; i++) {

            const p = a => [

              .23 * Math.cos(a),

              1.34 + .23 * Math.sin(a),

              .13
            ];

            tube(
              g,
              p(i * Math.PI / 10),
              p((i + 1) * Math.PI / 10),
              .045,
              '#161c27'
            );
          }

        } else {

          // MOTOCICLETA

          for (const z of [-.48, 1]) {

            oval(
              g, 0, .34, z,
              .15, .31, .31,
              '#151921'
            );
          }

          oval(
            g, 0, .77, .35,
            .33, .33, .79,
            c
          );

          B(
            0, 1.02, .58,
            .35, .16, .65,
            '#212937'
          );

          tube(
            g,
            [-.42, 1.24, -.3],
            [.42, 1.24, -.3],
            .042,
            '#9aa5b1'
          );
        }

        g.place = null;

        sign(
          m, 0, 2.44, -.71,
          w - .12, .28,
          m.name,
          'SIMULADOR',
          c
        );

        m.screen = sign(
          m, 0, 1.75, -.697,
          w - .34, .87,
          '', '', c
        );

        continue;
      }

      // CUERPO DE LA RECREATIVA CLÁSICA

      g.cabinet(

        w,

        [
          [0, -.62],
          [0, .66],
          [1.08, .66],
          [1.23, .99],
          [1.39, .99],
          [1.50, .47],
          [2.43, .47],
          [2.60, .69],
          [2.98, .69],
          [3.10, .48],
          [3.10, -.62]
        ],

        '#22292c',

        '#303c40'
      );

      B(
        0, .62, .685,
        w - .23, .88, .065,
        '#353f43'
      );

      B(
        0, .64, .768,
        w * .42, .47, .026,
        '#151c20'
      );

      // MONEDERO

      for (const x of [-w * .12, w * .12]) {

        B(
          x, .71, .790,
          .13, .115, .025,
          '#879398'
        );

        B(
          x, .73, .806,
          .058, .018, .012,
          '#0c1012'
        );
      }

      // MOLDURAS LATERALES

      for (const s of [-1, 1]) {

        B(
          s * (w / 2 - .035), 1.98, .52,
          .06, 1.18, .12,
          '#454d50'
        );

        B(
          s * (w / 2 - .035), 2.82, .73,
          .06, .47, .12,
          '#879398'
        );

        B(
          s * (w / 2 + .009), 1.75, -.1,
          .025, 2.25, .78,
          c, .12
        );
      }

      // MONITOR

      B(
        0, 2.04, .49,
        w - .14, 1.14, .20,
        '#4a5458'
      );

      B(
        0, 2.04, .61,
        w - .25, 1.02, .08,
        '#0d1418'
      );

      B(
        0, 2.83, .71,
        w - .13, .46, .12,
        '#20272b'
      );

      // PANEL DE MANDOS ÚNICO

      B(
        0, 1.35, .76,
        w - .08, .10, .46,
        '#232e33'
      );

      B(
        0, 1.30, 1,
        w - .08, .06, .04,
        '#879398'
      );

      C(
        -w * .32, 1.50, .77,
        .026, .18,
        '#afb6b6', 0, 16
      );

      oval(
        g, -w * .32, 1.62, .77,
        .074, .074, .074,
        c
      );

      m.buttons = [

        [-w * .10, '#4e8ea9', 'prev'],

        [w * .07, '#c59b57', 'next'],

        [w * .24, '#c75d5d', 'start'],

        [w * .39, '#77aa83', 'back']

      ];

      for (const [x, color] of m.buttons) {

        C(
          x, 1.415, .79,
          .073, .033,
          '#12191c', 0, 16
        );

        C(
          x, 1.444, .79,
          .057, .035,
          color, .12, 16
        );
      }

      g.place = null;

      // TEXTOS INTEGRADOS

      sign(
        m, 0, 2.83, .78,
        w - .22, .35,
        m.tag + ' ' + m.name,
        'GAME 101',
        c
      );

      sign(
        m, 0, .26, .73,
        w - .28, .16,
        'GAME 101',
        'ARCADE SERIES',
        '#a1bfc2'
      );

      m.screen = sign(
        m, 0, 2.04, .657,
        w - .32, .91,
        '', '', c
      );
    }
  }

  // ==========================================
  // FÍSICA DE FUTBOLÍN Y BILLAR
  // ==========================================

  const rods = Array.from(
    { length: 6 },
    () => ({ slide: 0, angle: 0 })
  );

  const balls = Array.from(
    { length: 6 },
    (_, i) => ({

      x: i ? (i % 3 - 1) * .15 : 0,

      z: i
        ? -.4 - Math.floor(i / 3) * .17
        : .5,

      vx: 0,

      vz: 0

    })
  );

  const fb = {
    x: 0,
    z: 0,
    vx: 0,
    vz: 0
  };

  function physics(dt) {

    for (const b of [...balls, fb]) {

      b.x += b.vx * dt;
      b.z += b.vz * dt;

      if (Math.abs(b.x) > .58) {

        b.x = clamp(b.x, -.58, .58);
        b.vx *= -.8;
      }

      if (Math.abs(b.z) > 1) {

        b.z = clamp(b.z, -1, 1);
        b.vz *= -.8;
      }

      b.vx *= Math.exp(-dt * 1.4);
      b.vz *= Math.exp(-dt * 1.4);
    }

    // COLISIONES ENTRE BOLAS

    for (let i = 0; i < balls.length; i++) {

      for (let j = i + 1; j < balls.length; j++) {

        const a = balls[i];
        const b = balls[j];

        const dx = b.x - a.x;
        const dz = b.z - a.z;

        const d = Math.hypot(dx, dz);

        if (d > 0 && d < .105) {

          const nx = dx / d;
          const nz = dz / d;

          const v =
            (a.vx - b.vx) * nx +
            (a.vz - b.vz) * nz;

          a.x -= nx * (.105 - d) / 2;
          a.z -= nz * (.105 - d) / 2;

          b.x += nx * (.105 - d) / 2;
          b.z += nz * (.105 - d) / 2;

          if (v > 0) {

            a.vx -= v * nx;
            a.vz -= v * nz;

            b.vx += v * nx;
            b.vz += v * nz;
          }
        }
      }
    }
  }

  function tables(g) {

    g.place = zones[2];

    rods.forEach((r, i) => {

      const z = -.87 + i * .35;

      tube(
        g,
        [-.94 + r.slide, 1.34, z],
        [.94 + r.slide, 1.34, z],
        .024,
        '#b9c3cf'
      );

      g.box(
        (i % 2 ? .92 : -.92) + r.slide,
        1.34, z,
        .15, .065, .065,
        '#222734'
      );

      for (let x of [-.42, 0, .42]) {

        x += r.slide;

        tube(
          g,
          [x, 1.34, z],
          [
            x,
            1.34 - .18 * Math.cos(r.angle),
            z + .18 * Math.sin(r.angle)
          ],
          .055,
          i % 2 ? '#cc5b65' : '#65a8d1'
        );

        oval(
          g, x, 1.40, z,
          .06, .06, .06,
          i % 2 ? '#e98a79' : '#9bd8f1',
          6, 4
        );
      }
    });

    oval(
      g, fb.x, 1.12, fb.z,
      .045, .045, .045,
      '#f3e8cc', 8, 4
    );

    g.place = zones[3];

    balls.forEach((b, i) => {

      oval(
        g, b.x, 1.14, b.z,
        .052, .052, .052,
        [
          '#ffffff',
          '#e4bc4d',
          '#c45c58',
          '#568dc9',
          '#755caf',
          '#dd8846'
        ][i],
        8, 5
      );
    });

    g.place = null;
  }

  function setRod(i, slide, angle) {

    const r = rods[i];

    r.slide = clamp(slide, -.18, .18);

    if (

      Math.abs(angle - r.angle) > .2 &&

      Math.abs(fb.z - (-.87 + i * .35)) < .25 &&

      [-.42, 0, .42].some(
        x => Math.abs(fb.x - x - r.slide) < .15
      )

    ) {

      fb.vz =
        (angle > r.angle ? 1 : -1) * 1.7;

      fb.vx = r.slide * 2;
    }

    r.angle = angle;
  }

  function strike(angle) {

    balls[0].vx = Math.sin(angle) * 2;

    balls[0].vz = Math.cos(angle) * 2;
  }

  return {

    zones,

    build,

    tables,

    physics,

    setRod,

    strike,

    getRod: i => ({ ...rods[i] })

  };

})();
