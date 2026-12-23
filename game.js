// Home page mini game: get to the copper without a camera seeing you. There is no way to do it:
// the trailer's four fixed cameras cover every side of the copper. The outer cameras sweep, so you can get close.
// A sample site for fun. It is not a real camera layout and records nothing.
(function (root) {
  var W = 720, H = 640, R = 11, SPEED = 150, GRACE = 0.2;
  var START = { x: 360, y: 618 };
  var COPPER = { x: 360, y: 215 };
  var MAST = { x: 360, y: 265 };
  var SITE = { x0: 34, y0: 34, x1: 686, y1: 588 };
  var GATE = { x0: 300, x1: 420 };
  // Buildings block both walking and a camera's view. None sits inside the trailer's circle, so it has no shadows.
  var BUILDINGS = [
    { x: 62, y: 76, w: 118, h: 112, n: 'HOUSE' },
    { x: 522, y: 118, w: 140, h: 56, n: 'CONTAINER' },
    { x: 96, y: 444, w: 140, h: 46, n: 'LUMBER' },
    { x: 468, y: 438, w: 140, h: 74, n: 'DUMPSTER' },
    { x: 80, y: 286, w: 76, h: 56, n: '' }
  ];
  var TRAILER = { x: MAST.x - 26, y: MAST.y - 18, w: 52, h: 36 };
  var FENCE = [
    { x: 28, y: 28, w: 664, h: 6 }, { x: 28, y: 28, w: 6, h: 566 }, { x: 686, y: 28, w: 6, h: 566 },
    { x: 28, y: 588, w: GATE.x0 - 28, h: 6 }, { x: GATE.x1, y: 588, w: 692 - GATE.x1, h: 6 }
  ];
  // Angles in degrees, 0 = right, 90 = down. "swing" goes back and forth; without it the camera is fixed.
  var CAMS = [45, 135, 225, 315].map(function (a, i) {
    return { x: MAST.x, y: MAST.y, name: 'trailer camera ' + (i + 1), a: a, fov: 45.5, range: 150, mast: true };
  }).concat([
    { x: 660, y: 62, name: 'the corner camera', a: 130, swing: 42, per: 8, fov: 20, range: 400 },
    { x: 52, y: 562, name: 'the gate camera', a: 325, swing: 36, per: 6, phase: -Math.PI / 2, fov: 20, range: 360 },
    { x: 668, y: 340, name: 'the fence camera', a: 182, swing: 48, per: 7, fov: 18, range: 300 }
  ]);

  function angle(cam, t) {
    if (!cam.swing) return cam.a;
    return cam.a + cam.swing * Math.sin(t / cam.per * 2 * Math.PI + (cam.phase || 0));
  }
  // Distance along a ray until it hits a box, or Infinity.
  function hitBox(ox, oy, dx, dy, b) {
    var t0 = 0, t1 = Infinity, lo, hi, s;
    if (Math.abs(dx) < 1e-9) { if (ox < b.x || ox > b.x + b.w) return Infinity; }
    else {
      lo = (b.x - ox) / dx; hi = (b.x + b.w - ox) / dx;
      if (lo > hi) { s = lo; lo = hi; hi = s; }
      t0 = Math.max(t0, lo); t1 = Math.min(t1, hi);
    }
    if (Math.abs(dy) < 1e-9) { if (oy < b.y || oy > b.y + b.h) return Infinity; }
    else {
      lo = (b.y - oy) / dy; hi = (b.y + b.h - oy) / dy;
      if (lo > hi) { s = lo; lo = hi; hi = s; }
      t0 = Math.max(t0, lo); t1 = Math.min(t1, hi);
    }
    return t0 <= t1 ? t0 : Infinity;
  }
  function reach(cam, dx, dy) {
    var d = cam.range;
    for (var i = 0; i < BUILDINGS.length; i++) d = Math.min(d, hitBox(cam.x, cam.y, dx, dy, BUILDINGS[i]));
    return d;
  }
  function onSite(x, y) { return x > SITE.x0 && x < SITE.x1 && y > SITE.y0 && y < SITE.y1; }
  function sees(cam, t, x, y) {
    if (!onSite(x, y)) return false;
    var vx = x - cam.x, vy = y - cam.y, d = Math.sqrt(vx * vx + vy * vy);
    if (d > cam.range) return false;
    var off = ((Math.atan2(vy, vx) * 180 / Math.PI - angle(cam, t)) % 360 + 540) % 360 - 180;
    if (Math.abs(off) > cam.fov) return false;
    return d === 0 || reach(cam, vx / d, vy / d) >= d;
  }
  function seenBy(t, x, y) {
    for (var i = 0; i < CAMS.length; i++) if (sees(CAMS[i], t, x, y)) return CAMS[i];
    return null;
  }
  function blocked(x, y) {
    if (x < R || x > W - R || y < R || y > H - R) return true;
    var all = BUILDINGS.concat(FENCE, [TRAILER]);
    for (var i = 0; i < all.length; i++) {
      var b = all[i];
      if (x > b.x - R && x < b.x + b.w + R && y > b.y - R && y < b.y + b.h + R) return true;
    }
    return false;
  }

  var core = { W: W, H: H, R: R, SPEED: SPEED, GRACE: GRACE, START: START, COPPER: COPPER, SITE: SITE, GATE: GATE,
    MAST: MAST, CAMS: CAMS, angle: angle, seenBy: seenBy, blocked: blocked };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }

  var svg = root.document.getElementById('site');
  if (!svg) return;
  var doc = root.document;
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return doc.getElementById(id); };
  var log = $('sneak-log'), state = $('sneak-state'), go = $('sneak-go');
  var calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The $50-a-camera installation code: shown once the player is caught. The CRM emails it and files the lead.
  var OFFER_URL = 'https://crm.vigilantintegratedsecurity.ai/public/offer';
  var offer = $('offer'), form = $('offer-form'), reopen = $('offer-reopen'), asked = false, closed = false;
  var openOffer = function () {
    if (offer.open) return;
    if (offer.showModal) offer.showModal(); else offer.setAttribute('open', '');
  };
  var closeOffer = function () {
    if (offer.close) offer.close(); else { offer.removeAttribute('open'); afterClose(); }
  };
  // Once someone closes the box it stays closed; a button under the game brings it back.
  var afterClose = function () {
    if (asked) return;
    closed = true;
    reopen.hidden = mode !== 'over';
  };
  if (offer) {
    offer.addEventListener('close', afterClose);
    offer.addEventListener('click', function (e) { if (e.target === offer) closeOffer(); });
    $('offer-close').addEventListener('click', closeOffer);
    reopen.addEventListener('click', function () { reopen.hidden = true; openOffer(); });
  }
  var tellOffer = function (s, bad) {
    var el = $('offer-status');
    el.textContent = s;
    el.className = bad ? 'offer-status bad' : 'offer-status';
  };
  if (offer) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var box = $('offer-email'), button = form.querySelector('[type=submit]');
    if (!box.value || !box.checkValidity()) { tellOffer('Enter your email address.', true); box.focus(); return; }
    button.disabled = true;
    tellOffer('Sending...');
    root.fetch(OFFER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: box.value.trim(), website: $('offer-website').value })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      asked = true;
      offer.classList.add('sent');
      reopen.hidden = true;
      tellOffer('Check your email. Your code is on its way.');
    }).catch(function () {
      button.disabled = false;
      tellOffer('We couldn\u2019t send it. Call (704) 796-3820 and ask for the $50 installation offer.', true);
    });
  });

  var flash = doc.body.appendChild(doc.createElement('div'));
  var flashTimer = 0;
  flash.className = 'police-flash';
  flash.setAttribute('aria-hidden', 'true');
  var lights = function (on) {
    clearTimeout(flashTimer);
    flash.classList.remove('on');
    if (!on) return;
    void flash.offsetWidth; // restart the animation
    flash.classList.add('on');
    flashTimer = setTimeout(function () { flash.classList.remove('on'); }, 2600);
  };

  var make = function (tag, attrs, parent) {
    var el = doc.createElementNS(NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(el);
    return el;
  };
  var text = function (x, y, s, cls, parent) {
    var el = make('text', { x: x, y: y, 'class': cls || 'lbl' }, parent);
    el.textContent = s;
    return el;
  };

  // The map
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  make('path', { d: 'M' + GATE.x0 + ' 591H31V31H689V591H' + GATE.x1, 'class': 'fence' });
  text(GATE.x0 + 6, 610, 'GATE');
  var coneLayer = make('g', {});
  make('circle', { cx: MAST.x, cy: MAST.y, r: CAMS[0].range, 'class': 'cone near' }, coneLayer);
  BUILDINGS.forEach(function (b) {
    make('rect', { x: b.x, y: b.y + b.h - 14, width: b.w, height: 14, 'class': 'wall' });
    make('rect', { x: b.x, y: b.y - 12, width: b.w, height: b.h - 2, 'class': 'bld' });
    if (b.n) text(b.x + 12, b.y + 10, b.n);
  });
  make('rect', { x: TRAILER.x, y: TRAILER.y, width: TRAILER.w, height: TRAILER.h, fill: '#eef1f6' });
  text(MAST.x - 30, MAST.y + 38, 'TRAILER', 'lbl bright');
  var camLayer = make('g', {});
  var cones = CAMS.map(function (cam) {
    var cone = cam.mast ? null : make('path', { 'class': 'cone' }, coneLayer);
    make('circle', { cx: cam.x, cy: cam.y, r: cam.mast ? 7 : 8, 'class': 'cam' }, camLayer);
    return cone;
  });
  var copper = make('g', { transform: 'translate(' + COPPER.x + ' ' + COPPER.y + ')' });
  make('circle', { r: 15, 'class': 'spool' }, copper);
  make('circle', { r: 5, 'class': 'spool' }, copper);
  text(-30, -23, 'COPPER', 'lbl gold', copper);
  var you = make('g', {});
  var halo = make('circle', { r: 20, 'class': 'halo' }, you);
  var dot = make('circle', { r: R, 'class': 'you' }, you);
  var box = make('g', { 'class': 'found' }, you);
  make('rect', { x: -22, y: -26, width: 44, height: 52 }, box);
  make('path', { d: 'M-23 -50h136v24h-136z' }, box);
  text(-16, -33, 'Person detected', 'tag', box);

  var mode = 'ready', t = 0, seen = 0, last = 0, visible = true, tries = 0, best = Infinity, near = Infinity;
  var pos, target, held = false, keys = {}, timers = [];

  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    mode = 'ready';
    t = 0; seen = 0; near = Infinity; held = false; keys = {};
    pos = { x: START.x, y: START.y };
    target = { x: START.x, y: START.y };
    box.style.display = 'none';
    svg.classList.remove('playing', 'alarmed');
    lights(false);
    if (offer) reopen.hidden = true;
    note('Nothing yet. The site is quiet.');
    draw();
  }
  function say(s, hot) {
    state.textContent = s;
    state.className = hot ? 'hot' : '';
  }
  function note(s) {
    log.textContent = '';
    var li = doc.createElement('li');
    li.className = 'idle';
    li.textContent = s;
    log.appendChild(li);
  }
  function entry(s, what, hot) {
    var li = doc.createElement('li');
    var time = doc.createElement('time');
    var span = doc.createElement('span');
    if (hot) li.className = 'hot';
    time.textContent = new Date(2026, 0, 1, 2, 14, 3 + s).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    span.textContent = what;
    li.appendChild(time);
    li.appendChild(span);
    log.appendChild(li);
  }

  function draw() {
    CAMS.forEach(function (cam, i) {
      if (cam.mast) return;
      var mid = angle(cam, t), d = 'M' + cam.x + ' ' + cam.y;
      for (var k = 0; k <= 36; k++) {
        var a = (mid - cam.fov + cam.fov * 2 * k / 36) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), r = reach(cam, dx, dy);
        d += 'L' + (cam.x + dx * r).toFixed(1) + ' ' + (cam.y + dy * r).toFixed(1);
      }
      cones[i].setAttribute('d', d + 'Z');
    });
    you.setAttribute('transform', 'translate(' + pos.x.toFixed(1) + ' ' + pos.y.toFixed(1) + ')');
    halo.style.opacity = mode === 'play' ? 0.3 + 0.7 * Math.min(1, seen / GRACE) : 0.5;
  }

  function move(dt) {
    var kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (kx || ky) target = { x: pos.x + kx * 30, y: pos.y + ky * 30 };
    var vx = target.x - pos.x, vy = target.y - pos.y, d = Math.sqrt(vx * vx + vy * vy);
    if (d < 0.5) return;
    var s = Math.min(d, SPEED * dt), nx = pos.x + vx / d * s, ny = pos.y + vy / d * s;
    if (!blocked(nx, ny)) pos = { x: nx, y: ny };
    else if (Math.abs(vx) > 1 && !blocked(pos.x + (vx > 0 ? s : -s), pos.y)) pos = { x: pos.x + (vx > 0 ? s : -s), y: pos.y };
    else if (Math.abs(vy) > 1 && !blocked(pos.x, pos.y + (vy > 0 ? s : -s))) pos = { x: pos.x, y: pos.y + (vy > 0 ? s : -s) };
  }

  function caught(cam) {
    mode = 'over';
    svg.classList.remove('playing');
    svg.classList.add('alarmed');
    lights(true);
    if (offer && !asked) {
      // a moment first, so the player sees what caught them
      if (closed) reopen.hidden = false;
      else timers.push(setTimeout(openOffer, 1200));
    }
    box.style.display = '';
    // keep the label inside the map
    var shift = Math.min(0, W - 8 - (pos.x + 113));
    box.lastChild.setAttribute('x', -16 + shift);
    box.childNodes[1].setAttribute('d', 'M' + (-23 + shift) + ' -50h136v24h-136z');
    tries++;
    var closer = near < best;
    best = Math.min(best, near);
    var steps = Math.max(1, Math.round(near / 10));
    say('Caught ' + steps + ' steps from the copper.' + (tries >= 3 ? ' There is no way in.' : closer && tries > 1 ? ' Your closest yet.' : ''), true);
    go.textContent = 'Try again';
    log.textContent = '';
    entry(0, 'Camera alarm: ' + cam.name.replace(/^the /, ''));
    [[900, 3, 'SHADOW AI: Priority, a person on site after hours'],
     [2000, 18, 'Operator takes it and watches live'],
     [3200, 52, 'Calling the first name on your list'],
     [4600, 127, 'Police dispatched, following your action plan', true],
     [6000, 150, 'We put the trailer where it covers what you can\u2019t afford to lose']].forEach(function (step) {
      timers.push(setTimeout(function () { entry(step[1], step[2], step[3]); }, step[0]));
    });
  }
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    root.requestAnimationFrame(frame);
    if (!visible || mode === 'over') return;
    if (mode === 'ready') {
      if (!calm) { t += dt * 0.5; draw(); }
      return;
    }
    t += dt;
    move(dt);
    near = Math.min(near, Math.sqrt(Math.pow(pos.x - COPPER.x, 2) + Math.pow(pos.y - COPPER.y, 2)));
    var cam = seenBy(t, pos.x, pos.y);
    seen = cam ? seen + dt : Math.max(0, seen - dt * 2);
    draw();
    if (seen >= GRACE && cam) caught(cam);
  }

  function start() {
    reset();
    mode = 'play';
    svg.classList.add('playing', 'used');
    say('Get to the copper. Stay out of the light');
    go.textContent = 'Restart';
    svg.focus({ preventScroll: true });
    // bring the whole map into view before the player has to use it
    var box = svg.parentNode.getBoundingClientRect();
    if (box.top < 0 || box.bottom > root.innerHeight) svg.parentNode.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }
  go.addEventListener('click', start);

  var point = function (e) {
    var p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  };
  svg.addEventListener('pointerdown', function (e) {
    if (mode === 'ready') start();
    if (mode !== 'play') return;
    held = true;
    var at = point(e);
    target = { x: at.x, y: at.y };
    if (svg.setPointerCapture) svg.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  svg.addEventListener('pointermove', function (e) {
    if (!held || mode !== 'play') return;
    var at = point(e);
    target = { x: at.x, y: at.y };
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { svg.addEventListener(n, function () { held = false; }); });

  var KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
  var key = function (down) {
    return function (e) {
      var k = KEYS[e.key];
      if (!k || mode !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
      keys[k] = down;
      if (!down) target = { x: pos.x, y: pos.y };
      e.preventDefault();
    };
  };
  svg.addEventListener('keydown', key(true));
  svg.addEventListener('keyup', key(false));
  svg.addEventListener('blur', function () { keys = {}; });

  if (root.IntersectionObserver) {
    new root.IntersectionObserver(function (list) { visible = list[0].isIntersecting; }, { threshold: 0.15 }).observe(svg);
  }

  reset();
  say('A sample jobsite');
  root.requestAnimationFrame(frame);
})(typeof window !== 'undefined' ? window : this);
