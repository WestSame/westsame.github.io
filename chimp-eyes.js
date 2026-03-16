/* chimp-eyes.js — pupils follow mouse cursor */
(function () {
  'use strict';

  var svg  = document.getElementById('chimp-svg');
  var eyeL = document.getElementById('eye-l');
  var eyeR = document.getElementById('eye-r');

  if (!svg || !eyeL || !eyeR) return;

  /*
   * Eye socket centres (SVG viewBox 320×400).
   * natOx/natOy = offset of the white-highlight centre from the
   * socket centre in the base SVG (before any JS translation).
   * Left  socket (133,143), white at (138,138) → (+5, -5)
   * Right socket (187,143), white at (192,138) → (+5, -5)
   * The clamp must be applied to (natO + translate), not to translate
   * alone — otherwise the boundary is off-centre.
   */
  var EYES = [
    { cx: 133, cy: 143, natOx: 5, natOy: -5, el: eyeL },
    { cx: 187, cy: 143, natOx: 5, natOy: -5, el: eyeR }
  ];

  /* ── Tuning ───────────────────────────────────────────────────────── */
  /* Socket r=17, white r=6 → max safe effective radius = 17-6 = 11.
     Use 9 for a comfortable visual margin. */
  var EYE_MAX_R = 9;
  var EYE_LERP  = 0.12;

  /* State: translation applied to each eye group.
     Idle = (-natOx, -natOy) so the white is centred on the socket. */
  var eyeCur = [{ ox: -5, oy: 5 }, { ox: -5, oy: 5 }];
  var eyeTgt = [{ ox: -5, oy: 5 }, { ox: -5, oy: 5 }];
  var raf = null;

  /* ── Helpers ──────────────────────────────────────────────────────── */
  function svgPoint(clientX, clientY) {
    var r = svg.getBoundingClientRect();
    return {
      x: (clientX - r.left) * (320 / r.width),
      y: (clientY - r.top)  * (400 / r.height)
    };
  }

  /* Clamp a 2-D vector to a circle of radius maxR in-place */
  function clampCircle(vec, maxR) {
    var len = Math.sqrt(vec.x * vec.x + vec.y * vec.y);
    if (len > maxR) {
      vec.x = (vec.x / len) * maxR;
      vec.y = (vec.y / len) * maxR;
    }
  }

  /* ── Animation tick ───────────────────────────────────────────────── */
  function tick() {
    var dirty = false;

    for (var i = 0; i < 2; i++) {
      /* Lerp toward target */
      eyeCur[i].ox += (eyeTgt[i].ox - eyeCur[i].ox) * EYE_LERP;
      eyeCur[i].oy += (eyeTgt[i].oy - eyeCur[i].oy) * EYE_LERP;

      /* Clamp effective offset (natural + translate) to the socket circle */
      var eff = {
        x: EYES[i].natOx + eyeCur[i].ox,
        y: EYES[i].natOy + eyeCur[i].oy
      };
      clampCircle(eff, EYE_MAX_R);
      eyeCur[i].ox = eff.x - EYES[i].natOx;
      eyeCur[i].oy = eff.y - EYES[i].natOy;

      EYES[i].el.setAttribute(
        'transform',
        'translate(' + eyeCur[i].ox.toFixed(2) + ',' + eyeCur[i].oy.toFixed(2) + ')'
      );

      if (Math.abs(eyeTgt[i].ox - eyeCur[i].ox) > 0.04 ||
          Math.abs(eyeTgt[i].oy - eyeCur[i].oy) > 0.04) dirty = true;
    }

    raf = dirty ? requestAnimationFrame(tick) : null;
  }

  function schedule() { if (!raf) raf = requestAnimationFrame(tick); }

  /* ── Mouse / touch handler ────────────────────────────────────────── */
  function onMove(e) {
    var clientX = e.touches ? e.touches[0].clientX : e.clientX;
    var clientY = e.touches ? e.touches[0].clientY : e.clientY;
    var p = svgPoint(clientX, clientY);

    for (var i = 0; i < 2; i++) {
      /* Direction from socket centre to cursor */
      var dx = p.x - EYES[i].cx;
      var dy = p.y - EYES[i].cy;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;

      /* Desired effective offset: cursor direction, clamped to EYE_MAX_R */
      var r  = Math.min(d, EYE_MAX_R);
      var ex = (dx / d) * r;
      var ey = (dy / d) * r;

      /* Convert to translate (subtract natural offset) */
      eyeTgt[i].ox = ex - EYES[i].natOx;
      eyeTgt[i].oy = ey - EYES[i].natOy;
    }
    schedule();
  }

  /* ── Reset to idle (centred) on cursor leave ────────────────────── */
  function onLeave() {
    eyeTgt[0].ox = -5; eyeTgt[0].oy = 5;
    eyeTgt[1].ox = -5; eyeTgt[1].oy = 5;
    schedule();
  }

  document.addEventListener('mousemove',  onMove);
  document.addEventListener('touchmove',  onMove, { passive: true });
  document.addEventListener('mouseleave', onLeave);
}());

