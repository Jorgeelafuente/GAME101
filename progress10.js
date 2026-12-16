/* GAME 101 V1.0 — Experiencia y progresión */

'use strict';

window.PROGRESS10 = (() => {

  const key = 'game101.progress.v1';

  let xp = 0;

  try {

    const stored = JSON.parse(
      localStorage.getItem(key)
    );

    if (
      Number.isSafeInteger(stored?.xp) &&
      stored.xp >= 0
    ) {

      xp = stored.xp;
    }

  } catch {}

  function threshold(level) {

    const n = level - 1;

    return 100 * n +
      25 * n * (n - 1) +
      10 * n * (n - 1) * (2 * n - 1) / 6;
  }

  function levelOf(total) {

    let lo = 1;
    let hi = 2;

    while (threshold(hi) <= total) {

      hi *= 2;
    }

    while (hi - lo > 1) {

      const mid = Math.floor(
        (lo + hi) / 2
      );

      if (threshold(mid) <= total) {

        lo = mid;

      } else {

        hi = mid;
      }
    }

    return lo;
  }

  let level = levelOf(xp);
  let sitting = 0;

  const hud = document.createElement('div');

  hud.id = 'progress10';

  hud.innerHTML =
    '<strong></strong><span></span><i><b></b></i>';

  document.body.append(hud);

  function draw() {

    const current =
      xp - threshold(level);

    const needed =
      threshold(level + 1) - threshold(level);

    hud.querySelector('strong').textContent =
      'NVL ' + level;

    hud.querySelector('span').textContent =
      current.toLocaleString('es-ES') +
      ' / ' +
      needed.toLocaleString('es-ES') +
      ' XP';

    hud.querySelector('b').style.width =
      (100 * current / needed) + '%';
  }

  function add(amount, reason = '') {

    if (
      !Number.isSafeInteger(amount) ||
      amount <= 0
    ) return;

    const before = level;

    xp = Math.min(
      Number.MAX_SAFE_INTEGER,
      xp + amount
    );

    level = levelOf(xp);

    try {

      localStorage.setItem(
        key,
        JSON.stringify({ xp })
      );

    } catch {}

    if (level > before) {

      const milestone =
        Math.floor(level / 10) >
        Math.floor(before / 10);

      ROOM08.toast(

        '¡Nivel ' + level + '!' +

        (
          milestone
            ? ' · Ropa exclusiva desbloqueada'
            : ''
        )
      );

    } else if (reason !== 'sentado') {

      ROOM08.toast(
        '+' + amount + ' XP · ' + reason
      );
    }

    draw();
  }

  function tick(seconds, seated) {

    if (!seated) {

      sitting = 0;

      return;
    }

    if (document.hidden) return;

    sitting += Math.min(
      Math.max(0, seconds),
      2
    );

    while (sitting >= 5) {

      sitting -= 5;

      add(25, 'sentado');
    }
  }

  draw();

  return {

    add,

    tick,

    threshold,

    levelOf,

    level: () => level,

    xp: () => xp,

    hud
  };

})();
