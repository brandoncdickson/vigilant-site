// Home page: the clip holds on its last frame. The mini game below it lives in game.js.
(function () {
  var film = document.getElementById('film');
  if (film && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    film.removeAttribute('autoplay');
    film.pause();
    film.preload = 'none';
    film.poster = 'assets/police-end.jpg';
    film.load();
  }
})();
