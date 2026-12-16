/* GAME 101 V1.0 — Vestuario y colecciones */

'use strict';

window.FASHION10 = (() => {

  const categories = [

    ['hands', 'Guantes', 'hands', 2],
    ['hat', 'Gorro', 'head', 2],
    ['scarf', 'Bufanda', 'neck', 2],
    ['tee', 'Camiseta', 'jacket', 2],
    ['hoodie', 'Sudadera', 'jacket', 3],
    ['sweater', 'Jersey', 'jacket', 3],
    ['long', 'Pantalón', 'pants', 3],
    ['short', 'Pantalón corto', 'pants', 2],
    ['skirt', 'Falda', 'pants', 3],
    ['sneaker', 'Zapatillas', 'shoes', 3],
    ['sandal', 'Sandalias', 'shoes', 2]

  ];

  const themes = [

    ['Carbón', '#333b43', '#aeb6ba', 'solid'],
    ['Marfil', '#e4dfce', '#8d887a', 'solid'],
    ['Coral', '#be514d', '#f6b6a4', 'solid'],
    ['Océano', '#28617c', '#82c4d6', 'solid'],
    ['Lavanda', '#8c76b2', '#e1caff', 'solid'],
    ['Esmeralda', '#387d63', '#a9d8a1', 'solid'],

    ['Vintage roto', '#57738b', '#c7b294', 'torn'],
    ['Taller sucio', '#82745b', '#46382c', 'dirty'],
    ['Arcoíris', '#c76b86', '#e5c958', 'rainbow'],
    ['Cromo', '#8495a8', '#e5eff8', 'shine'],
    ['Neón', '#243444', '#41f5ce', 'neon'],

    ['Navidad', '#a93841', '#e9ede2', 'winter'],
    ['Halloween', '#663f86', '#ff943a', 'halloween'],
    ['Verano', '#e6ac58', '#4cb7c0', 'summer'],

    ['Hojarasca', '#597443', '#b5b563', 'leaf'],
    ['Arbusto', '#416145', '#85a85e', 'leaf'],
    ['Troglodita', '#aa7a49', '#493825', 'hide'],
    ['Galaxia', '#3a416e', '#d4a0f4', 'shine']

  ];

  const label = {

    hands: 'Guantes',

    head: 'Gorros',

    neck: 'Bufandas',

    jacket: 'Torso',

    pants: 'Piernas',

    shoes: 'Calzado'
  };

  const catalog = [];

  for (
    const [kind, name, type, price]
    of categories
  ) {

    themes.forEach(

      ([theme, color, accent, pattern], i) => {

        catalog.push({

          id: `f10-${kind}-${i}`,

          kind,

          type,

          name: name + ' ' + theme,

          price: price + (i >= 8 ? 1 : 0),

          color,

          accent,

          pattern
        });
      }
    );
  }

  // RECOMPENSAS EXCLUSIVAS CADA 10 NIVELES

  function reward(level) {

    if (
      !Number.isSafeInteger(level) ||
      level < 10 ||
      level % 10
    ) return null;

    const n = level / 10 - 1;

    const [kind, name, type] =
      categories[n % categories.length];

    const hue =
      (n * 137.508 + 42) % 360;

    function rgb(h, s, l) {

      const a = s * Math.min(l, 1 - l);

      const f = k => {

        const x = (k + h / 30) % 12;

        return Math.round(

          255 * (

            l - a * Math.max(
              -1,
              Math.min(x - 3, 9 - x, 1)
            )
          )

        ).toString(16).padStart(2, '0');
      };

      return '#' + f(0) + f(8) + f(4);
    }

    return {

      id: 'reward10-' + level,

      kind,

      type,

      name: name + ' Élite · ' + level,

      price: 0,

      color: rgb(hue, .56, .42),

      accent: rgb(
        (hue + 80) % 360,
        .75,
        .73
      ),

      pattern: 'neon',

      reward: level
    };
  }

  // MINIATURAS DE LOS PRODUCTOS

  function preview(p) {

    const kind = p.kind || ({

      hands: 'hands',

      shoes: 'sneaker',

      jacket: 'hoodie',

      head: 'hat',

      neck: 'scarf',

      pants: 'long'

    }[p.type]);

    const shapes = {

      hands:
        'M24 64 16 42 9 29Q10 22 17 26L26 35V14Q30 8 35 14V27L38 8Q43 4 46 10V28L51 13Q56 9 58 16V31L63 21Q69 19 70 27L66 48 59 64Z',

      hat:
        'M14 48Q13 13 40 11Q67 13 66 48L68 57H12Z',

      scarf:
        'M14 13Q40 6 65 14L64 32 49 35 54 68H39L34 34 15 33Z',

      tee:
        'M27 8 10 16 3 35 17 42 24 31 24 64H56V31L63 42 77 35 70 16 53 8 40 16Z',

      hoodie:
        'M27 8 10 19 3 58 17 63 24 35V65H56V35L63 63 77 58 70 19 53 8 40 16Z',

      sweater:
        'M26 10 10 19 4 58 18 62 25 32V65H55V32L62 62 76 58 70 19 54 10 40 14Z',

      long:
        'M21 7H59L64 68H45L40 32 35 68H16Z',

      short:
        'M21 10H59L63 48H43L40 34 37 48H17Z',

      skirt:
        'M26 9H54L70 63H10Z',

      sneaker:
        'M9 49 15 20 32 20 42 35 65 40Q77 40 78 54L76 60H8Z',

      sandal:
        'M8 49Q8 38 18 37L43 37 57 41Q78 38 78 54L76 60H8Z',

      none:
        'M20 20L60 60M60 20L20 60'
    };

    const d =
      shapes[kind] || shapes.hoodie;

    const accent =
      p.accent || '#e4e6e1';

    const clip = 'clip-' + p.id;

    const bands = p.pattern === 'rainbow'

      ? [
          '#e75f62',
          '#f3ac52',
          '#e7d16b',
          '#5fa887',
          '#639bd2',
          '#a57ac8'
        ]

      : [accent];

    const motifs =

      p.pattern && p.pattern !== 'solid'

        ? bands.map((c, i) =>

            `<path
              d="M0 ${27 + i * 5}H80"
              stroke="${c}"
              stroke-width="${bands.length > 1 ? 5 : 6}"
            />`

          ).join('')

        : '';

    return `

      <svg viewBox="0 0 80 74"
        aria-hidden="true">

        <defs>
          <clipPath id="${clip}">
            <path d="${d}"/>
          </clipPath>
        </defs>

        <path
          d="${d}"
          fill="${p.color}"
          stroke="#b6c4ca"
          stroke-width="1.5"/>

        <g clip-path="url(#${clip})">

          ${motifs}

          <path
            d="M16 12L27 64"
            stroke="#ffffff"
            stroke-opacity=".17"
            stroke-width="7"/>

        </g>

      </svg>
    `;
  }

  return {

    catalog,

    reward,

    label,

    preview
  };

})();
