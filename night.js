// Home page: the clip holds on its last frame, and visitors can walk into a sample site.
(function () {
  var film = document.getElementById('film');
  if (film && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    film.removeAttribute('autoplay');
    film.pause();
    film.preload = 'none';
    film.poster = 'assets/police-end.jpg';
    film.load();
  }

  var svg = document.getElementById('site');
  if (!svg) return;
  var you = document.getElementById('intruder');
  var log = document.getElementById('sneak-log');
  var state = document.getElementById('sneak-state');
  var cones = Array.prototype.slice.call(svg.querySelectorAll('.cone'));
  var timers = [], raf = 0;

  var stamp = function (s) {
    return new Date(2026, 0, 1, 2, 14, 3 + s).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  };
  var add = function (s, text, hot) {
    var li = document.createElement('li');
    var time = document.createElement('time');
    var span = document.createElement('span');
    if (hot) li.className = 'hot';
    time.textContent = stamp(s);
    span.textContent = text;
    li.appendChild(time);
    li.appendChild(span);
    log.appendChild(li);
  };
  var note = function (text) {
    log.textContent = '';
    var li = document.createElement('li');
    li.className = 'idle';
    li.textContent = text;
    log.appendChild(li);
  };
  var alarm = function (cone) {
    cone.classList.add('hit');
    state.textContent = 'Alarm: ' + cone.getAttribute('data-n');
    state.className = 'hot';
    log.textContent = '';
    add(0, 'Camera alarm: ' + cone.getAttribute('data-n'));
    [[1100, 3, 'SHADOW AI: Priority, a person on site after hours'],
     [2600, 18, 'Operator takes it and watches live'],
     [4200, 52, 'Calling the first name on your list'],
     [6000, 127, 'Police dispatched, following your action plan', true]].forEach(function (step) {
      timers.push(setTimeout(function () { add(step[1], step[2], step[3]); }, step[0]));
    });
  };
  var walk = function (x, y) {
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(raf);
    cones.forEach(function (c) { c.classList.remove('hit'); });
    state.textContent = 'Someone is moving';
    state.className = '';
    note('Watching.');
    you.style.display = '';
    var from = { x: 425, y: 590 }, t0 = performance.now(), fired = false;
    var step = function (t) {
      var k = Math.max(0, Math.min(1, (t - t0) / 1400));
      var px = from.x + (x - from.x) * k, py = from.y + (y - from.y) * k;
      you.setAttribute('transform', 'translate(' + px + ' ' + py + ')');
      if (!fired && py < 540) {
        var p = svg.createSVGPoint();
        p.x = px; p.y = py;
        var hit = cones.filter(function (c) { return c.isPointInFill(p); })[0];
        if (hit) { fired = true; alarm(hit); }
      }
      if (k < 1) raf = requestAnimationFrame(step);
      else if (!fired) state.textContent = 'Between cameras here. A site survey is how we close that gap.';
    };
    raf = requestAnimationFrame(step);
  };
  svg.addEventListener('click', function (e) {
    var p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    var at = p.matrixTransform(svg.getScreenCTM().inverse());
    walk(at.x, at.y);
  });
  document.getElementById('walk-in').addEventListener('click', function () { walk(560, 430); });
})();
