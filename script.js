(function () {
  // Mobile menu
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav-toggle');
  if (nav && toggle) {
    var setOpen = function (open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', function () {
      setOpen(!nav.classList.contains('is-open'));
    });
    nav.querySelectorAll('.nav-links a').forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
  }

  // Lead form: submit to the Google Form in the background and show a thank-you
  var form = document.getElementById('lead-form');
  var success = document.getElementById('form-success');
  if (form && success && window.fetch && window.URLSearchParams) {
    var statusEl = form.querySelector('.form-status');
    var submitBtn = form.querySelector('.btn-submit');
    var trap = document.getElementById('f-website');
    // Bots that fill and submit a form within a second or two of loading it are dropped.
    var loadedAt = Date.now();
    var MIN_FILL_MS = 3000;

    var showSuccess = function () {
      var nameInput = document.getElementById('f-name');
      var first = nameInput && nameInput.value.trim() ? nameInput.value.trim().split(/\s+/)[0] : '';
      document.getElementById('success-name').textContent = first ? ', ' + first : '';
      form.hidden = true;
      success.hidden = false;
      success.focus();
    };

    // The Google Form only knows its original service choices. Choices it
    // doesn't have go in as "Not sure yet", with the real choice added to the
    // top of the site description so nothing is lost.
    var leadPayload = function () {
      var params = new URLSearchParams(new FormData(form));
      var picked = form.querySelector('input[name="entry.961630538"]:checked');
      var service = picked && picked.getAttribute('data-service');
      if (service) {
        var goals = params.get('entry.1416668270') || '';
        params.set('entry.1416668270', 'Service: ' + service + (goals ? '\n\n' + goals : ''));
      }
      return params;
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (trap && trap.value) { showSuccess(); return; }
      if (Date.now() - loadedAt < MIN_FILL_MS) { showSuccess(); return; }
      submitBtn.disabled = true;
      statusEl.classList.remove('is-error');
      statusEl.textContent = 'Sending your request...';
      fetch(form.action, {
        method: 'POST',
        mode: 'no-cors',
        body: leadPayload()
      }).then(function () {
        statusEl.textContent = '';
        showSuccess();
      }).catch(function () {
        submitBtn.disabled = false;
        statusEl.classList.add('is-error');
        statusEl.textContent = 'We could not send your request. Please try again or call (704) 796-3820.';
      });
    });
  }
})();
