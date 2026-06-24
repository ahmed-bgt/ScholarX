(function () {
  var STORAGE_KEY = 'striv-grade-tracker';

  function uid() {
    return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var d = raw ? JSON.parse(raw) : {};
      if (!d || typeof d !== 'object' || !Array.isArray(d.subjects)) return { subjects: [] };
      return { subjects: d.subjects };
    } catch (_) {
      return { subjects: [] };
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pct(score, max) {
    max = parseFloat(max) || 100;
    if (max <= 0) max = 100;
    var x = (parseFloat(score) / max) * 100;
    if (x !== x) return 0;
    return Math.max(0, Math.min(100, Math.round(x)));
  }

  function render() {
    var root = document.getElementById('grade-tracker-root');
    if (!root) return;
    var state = loadState();
    var subjects = state.subjects || [];

    var html = '';
    html += '<div class="grade-tracker-add">';
    html += '<div class="grade-tracker-add-row">';
    html +=
      '<label class="grade-tracker-sr" for="grade-new-subject">New subject name</label>' +
      '<input type="text" id="grade-new-subject" class="grade-tracker-input" placeholder="Subject name" maxlength="64" />';
    html +=
      '<label class="grade-tracker-sr" for="grade-new-max">Out of</label>' +
      '<input type="number" id="grade-new-max" class="grade-tracker-input grade-tracker-input--narrow" min="1" max="10000" value="100" title="Maximum marks for this subject" />';
    html += '<button type="button" class="grade-tracker-btn" id="grade-add-subject">Add subject</button>';
    html += '</div>';
    html += '<p class="grade-tracker-msg" id="grade-tracker-msg" aria-live="polite"></p>';
    html += '</div>';

    if (!subjects.length) {
      html += '<p class="grade-tracker-empty">No subjects yet. Add your first class above.</p>';
      root.innerHTML = html;
      bindAdd(root);
      return;
    }

    html += '<ul class="grade-tracker-list">';
    subjects.forEach(function (sub) {
      var max = parseFloat(sub.max) || 100;
      if (max < 1) max = 100;
      var entries = Array.isArray(sub.entries) ? sub.entries.slice().sort(function (a, b) {
        return String(a.date).localeCompare(String(b.date));
      }) : [];
      var lastN = entries.slice(-12);
      var sum = 0;
      entries.forEach(function (e) {
        sum += parseFloat(e.score) || 0;
      });
      var avg = entries.length ? Math.round((sum / entries.length) * 10) / 10 : null;
      var avgPct = entries.length ? Math.round(pct(sum / entries.length, max)) : null;

      html += '<li class="grade-tracker-card" data-subject-id="' + esc(sub.id) + '">';
      html += '<div class="grade-tracker-card-top">';
      html +=
        '<div class="grade-tracker-name-block">' +
        '<label class="grade-tracker-field-label" for="grade-name-' +
        esc(sub.id) +
        '">Subject</label>' +
        '<input type="text" id="grade-name-' +
        esc(sub.id) +
        '" class="grade-tracker-input grade-tracker-name" value="' +
        esc(sub.name || '') +
        '" data-field="name" maxlength="64" />' +
        '</div>';
      html +=
        '<div class="grade-tracker-max-block">' +
        '<label class="grade-tracker-field-label" for="grade-max-' +
        esc(sub.id) +
        '">Out of</label>' +
        '<input type="number" id="grade-max-' +
        esc(sub.id) +
        '" class="grade-tracker-input grade-tracker-input--narrow" min="1" max="10000" value="' +
        esc(String(max)) +
        '" data-field="max" />' +
        '</div>';
      html +=
        '<button type="button" class="grade-tracker-btn grade-tracker-btn--danger grade-remove-subject" data-id="' +
        esc(sub.id) +
        '">Remove</button>';
      html += '</div>';

      html += '<div class="grade-tracker-stats">';
      html +=
        '<span class="grade-tracker-stat">Entries: <strong>' +
        entries.length +
        '</strong></span>';
      if (avg != null) {
        html +=
          '<span class="grade-tracker-stat">Average: <strong>' +
          avg +
          '</strong> / ' +
          max +
          ' (' +
          avgPct +
          '%)</span>';
      }
      html += '</div>';

      html += '<div class="grade-tracker-chart" role="img" aria-label="Recent marks as percentage">';
      if (!lastN.length) {
        html += '<span class="grade-tracker-chart-empty">Add a mark to see progress bars.</span>';
      } else {
        lastN.forEach(function (e) {
          var p = pct(e.score, max);
          html +=
            '<div class="grade-tracker-bar-wrap" title="' +
            esc(e.date) +
            ': ' +
            esc(String(e.score)) +
            ' / ' +
            max +
            '">' +
            '<span class="grade-tracker-bar-pct">' +
            p +
            '%</span>' +
            '<div class="grade-tracker-bar-track"><div class="grade-tracker-bar-fill" style="width:' +
            p +
            '%"></div></div>' +
            '</div>';
        });
      }
      html += '</div>';

      html += '<div class="grade-tracker-add-mark">';
      html +=
        '<label class="grade-tracker-field-label" for="grade-score-' +
        esc(sub.id) +
        '">New mark</label>' +
        '<input type="number" id="grade-score-' +
        esc(sub.id) +
        '" class="grade-tracker-input grade-tracker-input--score" min="0" step="0.5" placeholder="Score" data-sub="' +
        esc(sub.id) +
        '" />';
      html +=
        '<label class="grade-tracker-field-label" for="grade-date-' +
        esc(sub.id) +
        '">Date</label>' +
        '<input type="date" id="grade-date-' +
        esc(sub.id) +
        '" class="grade-tracker-input grade-tracker-input--date" data-sub="' +
        esc(sub.id) +
        '" />';
      html +=
        '<button type="button" class="grade-tracker-btn grade-tracker-btn--primary grade-add-mark" data-id="' +
        esc(sub.id) +
        '">Add mark</button>';
      html += '</div>';

      if (entries.length) {
        html += '<ul class="grade-tracker-entries">';
        for (var i = entries.length - 1; i >= 0; i--) {
          var en = entries[i];
          html +=
            '<li class="grade-tracker-entry"><span class="grade-tracker-entry-date">' +
            esc(en.date) +
            '</span><span class="grade-tracker-entry-score">' +
            esc(String(en.score)) +
            ' / ' +
            max +
            '</span>' +
            '<button type="button" class="grade-tracker-entry-del grade-delete-mark" data-subject="' +
            esc(sub.id) +
            '" data-entry="' +
            esc(en.id) +
            '">×</button></li>';
        }
        html += '</ul>';
      }

      html += '</li>';
    });
    html += '</ul>';

    root.innerHTML = html;

    var today = new Date().toISOString().slice(0, 10);
    subjects.forEach(function (sub) {
      var de = document.getElementById('grade-date-' + sub.id);
      if (de && !de.value) de.value = today;
    });

    bindAdd(root);
    bindCards(root);
  }

  function setMsg(text, isError) {
    var m = document.getElementById('grade-tracker-msg');
    if (!m) return;
    m.textContent = text || '';
    m.className = 'grade-tracker-msg' + (isError ? ' grade-tracker-msg--error' : '');
  }

  function bindAdd(root) {
    var btn = root.querySelector('#grade-add-subject');
    var nameIn = root.querySelector('#grade-new-subject');
    var maxIn = root.querySelector('#grade-new-max');
    if (!btn || !nameIn) return;
    btn.addEventListener('click', function () {
      var name = (nameIn.value || '').trim();
      if (!name) {
        setMsg('Enter a subject name.', true);
        return;
      }
      var max = parseFloat(maxIn && maxIn.value) || 100;
      if (max < 1) max = 100;
      var state = loadState();
      state.subjects.push({ id: uid(), name: name, max: max, entries: [] });
      saveState(state);
      nameIn.value = '';
      if (maxIn) maxIn.value = '100';
      setMsg('Subject added.', false);
      render();
    });
  }

  function bindCards(root) {
    root.querySelectorAll('.grade-remove-subject').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id');
        if (!id || !confirm('Remove this subject and all its marks?')) return;
        var state = loadState();
        state.subjects = (state.subjects || []).filter(function (s) {
          return s.id !== id;
        });
        saveState(state);
        render();
      });
    });

    root.querySelectorAll('.grade-tracker-name, .grade-tracker-max-block input').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var card = inp.closest('.grade-tracker-card');
        if (!card) return;
        var sid = card.getAttribute('data-subject-id');
        var state = loadState();
        var sub = (state.subjects || []).find(function (s) {
          return s.id === sid;
        });
        if (!sub) return;
        if (inp.getAttribute('data-field') === 'name') sub.name = (inp.value || '').trim() || sub.name;
        if (inp.getAttribute('data-field') === 'max') {
          var mx = parseFloat(inp.value) || 100;
          if (mx < 1) mx = 100;
          sub.max = mx;
        }
        saveState(state);
        render();
      });
    });

    root.querySelectorAll('.grade-add-mark').forEach(function (b) {
      b.addEventListener('click', function () {
        var sid = b.getAttribute('data-id');
        var card = root.querySelector('.grade-tracker-card[data-subject-id="' + sid + '"]');
        if (!card) return;
        var scoreIn = card.querySelector('.grade-tracker-input--score');
        var dateIn = card.querySelector('.grade-tracker-input--date');
        var score = parseFloat(scoreIn && scoreIn.value);
        var dateStr = (dateIn && dateIn.value) || new Date().toISOString().slice(0, 10);
        if (score !== score) {
          setMsg('Enter a numeric mark.', true);
          return;
        }
        var state = loadState();
        var sub = (state.subjects || []).find(function (s) {
          return s.id === sid;
        });
        if (!sub) return;
        var max = parseFloat(sub.max) || 100;
        if (score < 0 || score > max * 1.5) {
          setMsg('Mark looks out of range. Check the “out of” value.', true);
          return;
        }
        if (!Array.isArray(sub.entries)) sub.entries = [];
        sub.entries.push({ id: uid(), date: dateStr, score: score });
        saveState(state);
        setMsg('Mark saved.', false);
        if (scoreIn) scoreIn.value = '';
        render();
      });
    });

    root.querySelectorAll('.grade-delete-mark').forEach(function (b) {
      b.addEventListener('click', function () {
        var sid = b.getAttribute('data-subject');
        var eid = b.getAttribute('data-entry');
        var state = loadState();
        var sub = (state.subjects || []).find(function (s) {
          return s.id === sid;
        });
        if (!sub || !Array.isArray(sub.entries)) return;
        sub.entries = sub.entries.filter(function (e) {
          return e.id !== eid;
        });
        saveState(state);
        render();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    render();
    window.addEventListener('hashchange', function () {
      if ((location.hash || '').replace(/^#\/?/, '').trim() === 'progress') render();
    });
  });
})();
