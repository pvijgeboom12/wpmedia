(function () {
  'use strict';

  var VIEWS = ['invoer', 'analyse', 'uitkomst', 'hele-tekst'];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var analyseStarted = false;

  var ERRORS = {
    onbekend: {
      label: 'Onbekend',
      heading: 'Te weinig bewijs',
      text: 'We vonden geen betrouwbare bron die dit bevestigt of weerlegt. Daarom zeggen we niets stelligs.',
      button: 'Voeg zelf een bron toe',
      action: function () {
        showView('invoer');
        history.pushState(null, '', location.pathname);
        document.getElementById('checkInput').focus();
      }
    },
    link: {
      label: 'Link niet leesbaar',
      heading: 'We konden deze pagina niet openen',
      text: 'Misschien staat hij achter een login of betaalmuur. Plak de tekst hieronder en probeer het opnieuw.',
      button: 'Tekst plakken',
      action: function () {
        setMode('tekst');
        showView('invoer');
        history.pushState(null, '', location.pathname);
        document.getElementById('checkInput').focus();
      }
    },
    limiet: {
      label: 'Limiet bereikt',
      heading: 'Je hebt vandaag 3 checks gedaan',
      text: 'Morgen kun je weer. Meer checks nodig voor je team? Laat het ons weten.',
      button: 'Vraag meer checks aan',
      action: function () {
        window.location.href = 'mailto:info@waterproofmedia.com?subject=Meer%20checks%20voor%20Evidence';
      }
    }
  };

  function el(id) { return document.getElementById(id); }

  function showView(name) {
    VIEWS.forEach(function (v) {
      el('view-' + v).hidden = v !== name;
    });
    window.scrollTo(0, 0);
  }

  function showError(key) {
    var e = ERRORS[key];
    VIEWS.forEach(function (v) { el('view-' + v).hidden = true; });
    el('errorSlot').innerHTML =
      '<section class="error-state" role="alert">' +
      '<p class="error-label"><span class="verdict verdict-onbekend">' + e.label + '</span></p>' +
      '<h1 class="error-heading">' + e.heading + '</h1>' +
      '<p class="error-text">' + e.text + '</p>' +
      '<button class="btn btn-primary" id="errorAction" type="button">' + e.button + '</button>' +
      '</section>';
    el('errorAction').addEventListener('click', e.action);
  }

  function route() {
    var params = new URLSearchParams(location.search);
    var err = params.get('error');
    if (err && ERRORS[err]) {
      showError(err);
      return;
    }
    var h = location.hash.replace('#', '');
    if (h === 'analyse') {
      showView('analyse');
      startAnalyse();
    } else if (h === 'uitkomst') {
      showView('uitkomst');
    } else if (h === 'hele-tekst') {
      showView('hele-tekst');
    } else {
      showView('invoer');
    }
  }

  var MODES = {
    uitspraak: {
      placeholder: 'Bijvoorbeeld: koffie drinken droogt je lichaam uit.',
      hint: 'Eén zin of één cijfer werkt het best',
      button: 'Check deze uitspraak'
    },
    link: {
      placeholder: 'https://voorbeeldblog.nl/gezond-leven',
      hint: 'We halen de uitspraken uit de pagina',
      button: 'Check deze pagina'
    },
    tekst: {
      placeholder: 'Plak hier je blog, persbericht of nieuwsbrief.',
      hint: 'Tot 2.000 tekens. We zoeken de uitspraken erin.',
      button: 'Check deze tekst'
    }
  };

  var mode = 'uitspraak';
  var input = el('checkInput');
  var hint = el('inputHint');
  var submit = el('checkSubmit');

  function setMode(m) {
    mode = m;
    var c = MODES[m];
    input.placeholder = c.placeholder;
    hint.textContent = c.hint;
    submit.textContent = c.button;
    if (m === 'tekst') {
      input.setAttribute('maxlength', '2000');
    } else {
      input.removeAttribute('maxlength');
    }
    var radio = document.querySelector('input[name="mode"][value="' + m + '"]');
    if (radio) radio.checked = true;
  }

  Array.prototype.forEach.call(document.querySelectorAll('input[name="mode"]'), function (r) {
    r.addEventListener('change', function () { setMode(r.value); });
  });

  Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (chip) {
    chip.addEventListener('click', function () {
      input.value = chip.getAttribute('data-fill');
      setMode('uitspraak');
      input.focus();
    });
  });

  el('checkForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!input.value.trim()) {
      input.focus();
      return;
    }
    sessionStorage.setItem('evidence-mode', mode);
    history.pushState(null, '', '#analyse');
    showView('analyse');
    startAnalyse();
  });

  function startAnalyse() {
    if (analyseStarted) return;
    analyseStarted = true;

    var steps = Array.prototype.slice.call(document.querySelectorAll('.step'));
    var marks = [600, 1800, 3600, 5400, 7200, 8600];

    function set(i, state) {
      steps[i].classList.remove('waiting', 'busy', 'done');
      steps[i].classList.add(state);
    }
    steps.forEach(function (s) { s.classList.add('waiting'); });

    marks.forEach(function (t, i) {
      setTimeout(function () {
        if (i > 0) set(i - 1, 'done');
        set(i, 'busy');
      }, reduce ? i * 80 : t);
    });

    setTimeout(function () {
      set(steps.length - 1, 'done');
      var m = sessionStorage.getItem('evidence-mode') || 'uitspraak';
      var target = m === 'uitspraak' ? '#uitkomst' : '#hele-tekst';
      setTimeout(function () {
        history.pushState(null, '', target);
        showView(m === 'uitspraak' ? 'uitkomst' : 'hele-tekst');
      }, reduce ? 200 : 900);
    }, reduce ? steps.length * 80 + 100 : 9600);
  }

  window.addEventListener('popstate', route);

  Array.prototype.forEach.call(document.querySelectorAll('.js-nav'), function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var v = a.getAttribute('data-view');
      history.pushState(null, '', '#' + v);
      showView(v);
    });
  });

  var nieuweCheck = el('nieuweCheck');
  nieuweCheck.addEventListener('click', function (e) {
    e.preventDefault();
    history.pushState(null, '', location.pathname);
    showView('invoer');
  });

  var mailScroll = el('mailScroll');
  if (mailScroll) {
    mailScroll.addEventListener('click', function () {
      el('mailverslag').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      el('email').focus({ preventScroll: true });
    });
  }

  var dateEl = el('checkDate');
  if (dateEl) {
    dateEl.textContent = new Intl.DateTimeFormat('nl-NL', {
      day: 'numeric', month: 'long', year: 'numeric'
    }).format(new Date());
  }

  function copyText(text, btn) {
    function done() {
      var original = btn.textContent;
      btn.textContent = 'Gekopieerd';
      setTimeout(function () { btn.textContent = original; }, 2000);
    }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      document.body.removeChild(ta);
      done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  var copySummary = el('copySummary');
  if (copySummary) {
    var summary = [
      '“Koffie drinken droogt je lichaam uit.”',
      'Oordeel: Klopt deels (zekerheid: middel)',
      'Koffie laat je wat vaker plassen. Maar bij gewone hoeveelheden houd je netto toch vocht over. Uitdroging door een paar koppen per dag is niet aangetoond.',
      'Gecheckt: ' + (dateEl ? dateEl.textContent : '') + ' · 8 bronnen bekeken'
    ].join('\n');
    copySummary.addEventListener('click', function () { copyText(summary, copySummary); });
  }

  var copyLink = el('copyLink');
  if (copyLink) {
    copyLink.addEventListener('click', function () { copyText(location.href, copyLink); });
  }

  var downloadPdf = el('downloadPdf');
  if (downloadPdf) {
    downloadPdf.addEventListener('click', function () { window.print(); });
  }

  var mailForm = el('mailForm');
  if (mailForm) {
    mailForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = el('email').value;
      mailForm.innerHTML = '<p class="mail-confirm" role="status">Verslag verstuurd naar ' +
        email.replace(/</g, '&lt;') + '. Check je inbox.</p>';
    });
  }

  var pre = sessionStorage.getItem('evidence-mode');
  if (pre && MODES[pre]) setMode(pre);

  route();
})();
