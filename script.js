// Booking page for the "Pick a time" button shown after a quote request is sent (contact page, city trailer
// pages and the home builders page all use this one line). Must start with https://. Empty = no button.
var BOOKING_URL = 'https://calendar.app.google/YcVhMFco514RWAKz5';

// Adds the "Pick a time" button to the end of a thank-you message. Does nothing while BOOKING_URL is empty.
window.addBookingButton = function (box) {
  if (!box || !/^https:\/\//.test(BOOKING_URL) || box.querySelector('.booking-link')) return;
  var link = document.createElement('a');
  link.className = 'btn btn-main booking-link';
  link.href = BOOKING_URL;
  link.textContent = 'Pick a time';
  link.style.marginTop = '12px';
  if (box.tagName === 'P') box.appendChild(document.createElement('br'));
  box.appendChild(link);
};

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

  // Lead form: submit to the Google Form and the CRM in the background and show a thank-you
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
      window.addBookingButton(success);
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

    // The same request also goes to the CRM's leads board. The Google Form stays the record of
    // last resort, so a CRM that is down never costs a request and never shows the visitor an error.
    var CRM_LEAD_URL = 'https://crm.vigilantintegratedsecurity.ai/public/lead';
    var sendToCrm = function () {
      try {
        var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
        var picked = form.querySelector('input[name="entry.961630538"]:checked');
        var chip = picked && picked.parentNode.querySelector('span');
        var ticked = function (name) { var el = form.querySelector('input[type="checkbox"][name="' + name + '"]'); return !!(el && el.checked); };
        fetch(CRM_LEAD_URL, {
          method: 'POST',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: val('f-name'), email: val('f-email'), phone: val('f-phone'),
            address: val('f-address'), state: val('f-state'),
            service: chip ? chip.textContent.trim() : '',
            message: val('f-goals'),
            consent_calls: ticked('entry.1358004538'), consent_texts: ticked('entry.351853349')
          })
        }).catch(function () {});
      } catch (err) {}
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (trap && trap.value) { showSuccess(); return; }
      if (Date.now() - loadedAt < MIN_FILL_MS) { showSuccess(); return; }
      submitBtn.disabled = true;
      statusEl.classList.remove('is-error');
      statusEl.textContent = 'Sending your request...';
      sendToCrm();
      // Built here so the address isn't sitting in the page's HTML for form-spam bots to read.
      var backupUrl = 'https://docs.google.com/forms/d/e/' + ['1FAIpQLSd6uXtL1ZwCKx9wFtKQV6', 'p0tEOZj57syOWhzwm-7Z6sCqeZTA'].join('') + '/formResponse';
      fetch(backupUrl, {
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

// Home page announcement popup: shows once, then stays closed for this visitor.
(function () {
  var dialog = document.getElementById('lcs-popup');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  var KEY = 'vis-popup-lcs-cam-2026-12';
  var seen = function () { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  var remember = function () { try { localStorage.setItem(KEY, '1'); } catch (e) {} };
  if (seen() || window.location.hash) return;

  var close = function () { remember(); if (dialog.open) dialog.close(); };
  dialog.querySelectorAll('[data-promo-close]').forEach(function (btn) {
    btn.addEventListener('click', close);
  });
  dialog.querySelectorAll('[data-promo-dismiss]').forEach(function (link) {
    link.addEventListener('click', remember);
  });
  // Esc closes the dialog natively; remember that too.
  dialog.addEventListener('cancel', remember);
  // A click on the dark backdrop closes it.
  dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });

  // On the home page it waits until the clip has finished, and never covers the mini game.
  window.setTimeout(function () {
    if (seen() || document.querySelector('.nav.is-open')) return;
    var game = document.getElementById('site');
    if (game) {
      var box = game.getBoundingClientRect();
      if (game.classList.contains('used') || (box.top < window.innerHeight * 0.6 && box.bottom > window.innerHeight * 0.4)) return;
    }
    dialog.showModal();
    var primary = dialog.querySelector('.btn-main');
    if (primary) primary.focus();
  }, document.getElementById('film') ? 14000 : 1500);
})();

// Menu groups: click or keyboard opens a group's links on desktop; one open at a time.
(function () {
  var groups = Array.prototype.slice.call(document.querySelectorAll('.nav-group'));
  if (!groups.length) return;
  var closeAll = function (except) {
    groups.forEach(function (g) {
      if (g === except) return;
      g.classList.remove('is-open');
      var b = g.querySelector('.nav-group-btn');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  };
  groups.forEach(function (g) {
    var btn = g.querySelector('.nav-group-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = !g.classList.contains('is-open');
      closeAll(g);
      g.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    g.addEventListener('focusout', function (e) {
      if (!g.contains(e.relatedTarget)) {
        g.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.nav-group')) closeAll();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = document.querySelector('.nav-group.is-open');
    closeAll();
    if (open) { var b = open.querySelector('.nav-group-btn'); if (b) b.focus(); }
  });
})();

// Quote page: a link like contact.html?service=solar picks that service on the form.
(function () {
  if (!window.URLSearchParams) return;
  var key = new URLSearchParams(window.location.search).get('service');
  if (!key) return;
  var input = document.querySelector('#lead-form input[data-key="' + key.replace(/[^a-z]/g, '') + '"]');
  if (input) input.checked = true;
})();
