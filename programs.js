(function () {
  function isAdminEmail(email) {
    if (!email) return false;
    try {
      var raw = localStorage.getItem('striv-admin-emails');
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
      var lower = String(email).toLowerCase();
      return list.some(function (e) { return String(e || '').toLowerCase() === lower; });
    } catch (_) {
      return false;
    }
  }

  function showAdminUi() {
    var user = window.strivSync && window.strivSync.getCurrentUser ? window.strivSync.getCurrentUser() : null;
    var card = document.getElementById('programs-admin-card');
    if (!card) return;
    var email = user && user.email;
    card.hidden = !isAdminEmail(email);
    try {
      if (sessionStorage.getItem('striv-is-admin') === '1') card.hidden = false;
    } catch (_) {}
  }

  function render(list) {
    var ul = document.getElementById('programs-list');
    var empty = document.getElementById('programs-empty');
    if (!ul) return;
    ul.innerHTML = '';
    if (!list || !list.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    list.forEach(function (p) {
      var li = document.createElement('li');
      li.className = 'programs-list-item';

      var title = document.createElement('div');
      title.className = 'programs-list-title';
      title.textContent = p.name || 'Untitled guide';

      var rules = document.createElement('div');
      rules.className = 'programs-list-rules';
      rules.textContent = p.rules || '';

      var fold = document.createElement('details');
      fold.className = 'programs-list-details';

      var sum = document.createElement('summary');
      sum.textContent = 'Outline & details';

      var body = document.createElement('div');
      body.className = 'programs-list-body';
      body.textContent = p.details || '';

      fold.appendChild(sum);
      fold.appendChild(body);
      li.appendChild(title);
      li.appendChild(rules);
      li.appendChild(fold);
      ul.appendChild(li);
    });
  }

  function reload() {
    if (!window.strivSync || !window.strivSync.loadSharedPrograms) return;
    window.strivSync.loadSharedPrograms().then(render).catch(function () {
      render([]);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    showAdminUi();

    reload();
    window.addEventListener('striv-auth-change', showAdminUi);
    window.addEventListener('hashchange', function () {
      if ((location.hash || '').replace('#', '') === 'library') reload();
    });

    var saveBtn = document.getElementById('program-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var nameEl = document.getElementById('program-name');
        var rulesEl = document.getElementById('program-rules');
        var detEl = document.getElementById('program-details');
        var msg = document.getElementById('program-save-msg');
        var entry = {
          name: nameEl ? nameEl.value.trim() : '',
          rules: rulesEl ? rulesEl.value.trim() : '',
          details: detEl ? detEl.value.trim() : '',
          ts: Date.now()
        };
        if (!entry.name) {
          if (msg) { msg.textContent = 'Enter a guide title.'; msg.classList.add('is-error'); }
          return;
        }
        window.strivSync.loadSharedPrograms().then(function (list) {
          var next = Array.isArray(list) ? list.slice() : [];
          next.unshift(entry);
          return window.strivSync.saveSharedPrograms(next);
        }).then(function () {
          if (nameEl) nameEl.value = '';
          if (rulesEl) rulesEl.value = '';
          if (detEl) detEl.value = '';
          if (msg) { msg.textContent = 'Published.'; msg.classList.remove('is-error'); }
          reload();
        }).catch(function (e) {
          if (msg) {
            msg.textContent = e && e.message ? e.message : 'Could not publish.';
            msg.classList.add('is-error');
          }
        });
      });
    }
  });
})();
