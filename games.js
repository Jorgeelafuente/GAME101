/* ==========================================

   GAME 101 V0.5
   SISTEMA GENERAL DE VIDEOJUEGOS

   Catálogo vacío.
   Preparado para juegos originales.

========================================== */

'use strict';

window.GAME101 = (() => {

  // REGISTRO DE VIDEOJUEGOS

  const games = Object.create(null);

  // ESTACIONES DISPONIBLES

  const stations = [

    'SOLO',
    'DUO',
    'TRIO',
    'PARTY',
    'BATTLE',
    'CAR',
    'MOTO'

  ];

  // ==========================================
  // REGISTRAR UN NUEVO VIDEOJUEGO
  // ==========================================

  function register(game) {

    if (
      !game ||
      !/^[a-z0-9_-]+$/.test(game.id || '') ||
      games[game.id]
    ) {

      throw Error(
        'ID de juego inválido o duplicado'
      );
    }

    if (
      typeof game.title !== 'string' ||
      !Array.isArray(game.stations) ||
      !game.stations.length ||
      !game.stations.every(
        s => stations.includes(s)
      )
    ) {

      throw Error(
        'Título o estaciones inválidos'
      );
    }

    // VALIDAR NÚMERO DE JUGADORES

    if (
      !Number.isInteger(game.players) ||
      game.players < 1 ||
      game.players > 4
    ) {

      throw Error(
        'Número de jugadores inválido'
      );
    }

    // VALIDAR CONTROLES

    const touchTypes = [

      'horizontal',
      'vertical',
      'one',
      'dirs',
      'direct'

    ];

    if (!touchTypes.includes(game.touch)) {

      throw Error(
        'Tipo de control inválido'
      );
    }

    // VALIDAR FUNCIONES DEL VIDEOJUEGO

    for (
      const fn of ['create', 'update', 'draw']
    ) {

      if (typeof game[fn] !== 'function') {

        throw Error(
          'Falta la función ' + fn
        );
      }
    }

    if (
      game.touch === 'direct' &&
      typeof game.tap !== 'function'
    ) {

      throw Error(
        'Falta la función tap'
      );
    }

    // GUARDAR VIDEOJUEGO

    games[game.id] = {

      ...game,

      help: game.help || '',

      stations: [...game.stations]

    };
  }

  // ==========================================
  // FUNCIONES PÚBLICAS
  // ==========================================

  return {

    register,

    // Obtener un videojuego.

    get: id => games[id],

    // Obtener los videojuegos disponibles
    // en una determinada estación.

    forStation: station =>

      Object.values(games)

        .filter(
          g => g.stations.includes(station)
        )

        .map(g => g.id)

  };

})();
